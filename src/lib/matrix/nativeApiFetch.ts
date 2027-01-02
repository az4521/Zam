/**
 * Homeserver API requests made by the desktop app's main process
 * (electron/pluginFetch.cjs) instead of the page.
 *
 * The page is on another origin than the homeserver, so the browser asks for
 * permission (a CORS preflight) before every request with a token. It remembers
 * the answer per exact URL, and a sync's URL changes each time (`pos`), as does
 * that of a sent message or a receipt: every one of them cost two round trips.
 * Over Tor that made messages seconds late. Main has no preflights, and goes
 * through the same session, so the user's proxy applies as before.
 *
 * Everything else is left to the page's own fetch: media (cached and streamed
 * by the browser), uploads, requests that must outlive the page (keepalive),
 * and every request where the shell has no such bridge. On Android the app
 * answers the preflight itself (PreflightAnswer.java).
 */
import { isMediaDownloadUrl } from "$lib/utils/usageLimits";
import {
    requestUrlOf,
    type PriorityRequestInit,
} from "$lib/utils/requestLanes";

export type NativeApiBridge = NonNullable<
    NonNullable<Window["desktop"]>["pluginFetch"]
>;

/** The name main counts these requests under (its limit is per name). */
const CALLER = "zam.homeserver";
const MAX_RUNNING = 48; // below main's limit of 64
/** Statuses a Response may not have a body with. */
const NO_BODY = new Set([204, 205, 304]);
// The body arrives decoded, so these no longer describe it.
const DROPPED_HEADERS = new Set([
    "content-encoding",
    "content-length",
    "transfer-encoding",
]);

// Plugins number their own requests from 1 up in the same table.
let nextId = 2 ** 40;

/** Whether the desktop app should make this request instead of the page. */
export function goesNative(
    url: string,
    init: RequestInit | undefined,
    pageOrigin: string,
): boolean {
    let target: URL;
    try {
        target = new URL(url);
    } catch {
        return false;
    }
    if (!/^https?:$/.test(target.protocol) || target.origin === pageOrigin)
        return false; // same origin: no preflight
    if (!target.pathname.includes("/_matrix/client/")) return false;
    if (isMediaDownloadUrl(url)) return false;
    if (init?.keepalive) return false;
    return init?.body == null || typeof init.body === "string";
}

/** Electron's priority for a fetch priority. Without one Electron would send
 *  the request as "idle", behind everything else. */
export function nativePriority(
    priority: PriorityRequestInit["priority"],
): "lowest" | "medium" | "highest" {
    if (priority === "high") return "highest";
    if (priority === "low") return "lowest";
    return "medium"; // what the page's own fetch gets
}

function toHeaders(list: [string, string][] | undefined): Headers {
    const headers = new Headers();
    for (const [name, value] of list ?? []) {
        if (DROPPED_HEADERS.has(name.toLowerCase())) continue;
        try {
            headers.append(name, value);
        } catch {
            // Not a header a Response can hold.
        }
    }
    return headers;
}

export function createNativeApiFetch(
    bridge: NativeApiBridge | undefined,
    ordinary: typeof fetch,
    pageOrigin: string,
): typeof fetch {
    if (!bridge) return ordinary;
    let running = 0;

    return async (input, init) => {
        const url = requestUrlOf(input);
        if (
            (typeof input !== "string" && !(input instanceof URL)) ||
            running >= MAX_RUNNING ||
            !goesNative(url, init, pageOrigin)
        )
            return ordinary(input, init);

        const signal = init?.signal ?? undefined;
        signal?.throwIfAborted();
        const id = nextId++;
        const cancel = () => void bridge.cancel(id);
        running++;
        let finished = false;
        const finish = () => {
            if (finished) return;
            finished = true;
            running--;
        };

        const headers = new Headers(init?.headers);
        const body = typeof init?.body === "string" ? init.body : null;
        if (body !== null && !headers.has("content-type"))
            headers.set("content-type", "text/plain;charset=UTF-8");

        let onAbort: (() => void) | undefined;
        const aborted = new Promise<never>((_, reject) => {
            onAbort = () => {
                cancel();
                finish();
                reject(signal!.reason);
            };
            signal?.addEventListener("abort", onAbort, { once: true });
        });
        aborted.catch(() => {}); // heard through the race below, or the stream
        const unhook = () => signal?.removeEventListener("abort", onAbort!);

        let answer: Awaited<ReturnType<NativeApiBridge["open"]>>;
        try {
            answer = await Promise.race([
                bridge.open({
                    id,
                    pluginId: CALLER,
                    url,
                    method: (init?.method ?? "GET").toUpperCase(),
                    headers: [...headers] as [string, string][],
                    body: body === null ? null : new TextEncoder().encode(body),
                    cache: init?.cache,
                    priority: nativePriority(
                        (init as PriorityRequestInit | undefined)?.priority,
                    ),
                }),
                aborted,
            ]);
        } catch (err) {
            unhook();
            finish();
            throw err;
        }
        if (!answer.ok || answer.status === undefined) {
            unhook();
            finish();
            throw new TypeError(
                `Failed to fetch: ${answer.error ?? "no answer"}`,
            );
        }
        if (answer.redirect !== undefined) {
            // Main has dropped it. The browser knows the rules for following.
            unhook();
            finish();
            return ordinary(input, init);
        }
        const responseInit = {
            status: answer.status,
            statusText: answer.statusText,
            headers: toHeaders(answer.headers),
        };
        if (NO_BODY.has(answer.status)) {
            cancel();
            unhook();
            finish();
            return new Response(null, responseInit);
        }
        const end = () => {
            unhook();
            finish();
        };
        const stream = new ReadableStream<Uint8Array<ArrayBuffer>>(
            {
                start(controller) {
                    aborted.catch((reason) => {
                        try {
                            controller.error(reason);
                        } catch {
                            // Already read to the end.
                        }
                    });
                },
                async pull(controller) {
                    const chunk = await bridge.read(id);
                    if (finished) return;
                    if (!chunk.ok) {
                        end();
                        controller.error(
                            new TypeError(`Failed to fetch: ${chunk.error}`),
                        );
                    } else if (chunk.data) controller.enqueue(chunk.data);
                    else {
                        end();
                        controller.close();
                    }
                },
                cancel() {
                    cancel();
                    end();
                },
            },
            { highWaterMark: 0 },
        );
        const response = new Response(stream, responseInit);
        Object.defineProperty(response, "url", { value: url });
        return response;
    };
}
