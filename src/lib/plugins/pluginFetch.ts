/**
 * zam.network.fetch: HTTP requests for a plugin that CORS does not limit,
 * through the desktop app's main process (electron/pluginFetch.cjs). Every
 * request and every redirect is checked against the manifest's `fetch`
 * (fetchRules.ts) before it is made. Without that bridge (web, phones, an
 * older desktop shell) it is the browser's own fetch, CORS included. Requests
 * still running when the plugin unloads are aborted (`closeAll`).
 */
import { fetchAllowed, parseFetchRule, type FetchRule } from "./fetchRules";
import type { PluginFetchInit } from "./types";

type Bridge = NonNullable<NonNullable<Window["desktop"]>["pluginFetch"]>;

const MAX_REDIRECTS = 20;
/** Statuses a Response may not have a body with. */
const NO_BODY = new Set([204, 205, 304]);
let nextId = 1;

function bridge(): Bridge | undefined {
    return typeof window === "undefined"
        ? undefined
        : window.desktop?.pluginFetch;
}

export function fetchAvailable(): boolean {
    return !!bridge();
}

export interface PluginFetchHost {
    fetch(url: string | URL, init?: PluginFetchInit): Promise<Response>;
    /** Abort everything still running (the plugin unloaded). */
    closeAll(): void;
}

export function createPluginFetch(
    pluginId: string,
    declared: readonly string[] | undefined,
): PluginFetchHost {
    const rules = (declared ?? [])
        .map(parseFetchRule)
        .filter((r): r is FetchRule => r !== null);
    const running = new Set<AbortController>();
    let closed = false;

    const need = (url: URL) => {
        if (!fetchAllowed(rules, url))
            throw new Error(`${url.origin} is not in the manifest's "fetch"`);
        if (url.username || url.password)
            throw new TypeError("a URL with a password can't be fetched");
    };

    /** One request, as a Response whose body is pulled as it is read. */
    async function hop(
        b: Bridge,
        url: URL,
        method: string,
        headers: Headers,
        body: Uint8Array | null,
        cache: RequestCache | undefined,
        signal: AbortSignal,
        done: () => void,
    ): Promise<{ response: Response; redirect?: string }> {
        signal.throwIfAborted();
        const id = nextId++;
        const cancel = () => void b.cancel(id);
        signal.addEventListener("abort", cancel, { once: true });
        const settle = () => {
            signal.removeEventListener("abort", cancel);
            done();
        };
        const r = await b.open({
            id,
            pluginId,
            url: url.href,
            method,
            headers: [...headers],
            body,
            cache,
        });
        // An abort that crossed the answer: main has dropped the request.
        signal.throwIfAborted();
        if (!r.ok || r.status === undefined)
            throw new TypeError(`Failed to fetch: ${r.error ?? "no answer"}`);
        const init = {
            status: r.status,
            statusText: r.statusText,
            headers: r.headers,
        };
        if (r.redirect !== undefined || NO_BODY.has(r.status)) {
            // Main has already ended a redirect.
            if (r.redirect === undefined) cancel();
            signal.removeEventListener("abort", cancel);
            if (r.redirect === undefined) done();
            return { response: new Response(null, init), redirect: r.redirect };
        }
        const stream = new ReadableStream<Uint8Array<ArrayBuffer>>(
            {
                start(controller) {
                    signal.addEventListener(
                        "abort",
                        () => {
                            try {
                                controller.error(signal.reason);
                            } catch {
                                // Already read to the end.
                            }
                        },
                        { once: true },
                    );
                },
                async pull(controller) {
                    const chunk = await b.read(id);
                    if (signal.aborted) return;
                    if (!chunk.ok) {
                        settle();
                        controller.error(
                            new TypeError(`Failed to fetch: ${chunk.error}`),
                        );
                    } else if (chunk.data) controller.enqueue(chunk.data);
                    else {
                        settle();
                        controller.close();
                    }
                },
                cancel() {
                    cancel();
                    settle();
                },
            },
            { highWaterMark: 0 },
        );
        return { response: new Response(stream, init) };
    }

    return {
        async fetch(input, init = {}) {
            if (closed) throw new Error("the plugin has unloaded");
            let url = new URL(input);
            need(url);

            const own = new AbortController();
            const outer = init.signal;
            const onOuter = () => own.abort(outer?.reason);
            if (outer?.aborted) onOuter();
            else outer?.addEventListener("abort", onOuter, { once: true });
            running.add(own);
            const done = () => {
                running.delete(own);
                outer?.removeEventListener("abort", onOuter);
            };

            try {
                const b = bridge();
                if (!b) {
                    const response = await window.fetch(url, {
                        ...init,
                        credentials: "omit",
                        signal: outer ?? undefined,
                    });
                    done();
                    return response;
                }
                let method = (init.method ?? "GET").toUpperCase();
                const headers = new Headers(init.headers);
                let body: Uint8Array | null = null;
                if (init.body != null) {
                    if (method === "GET" || method === "HEAD")
                        throw new TypeError(`${method} can't have a body`);
                    // Response turns any body type into bytes and its type.
                    const packed = new Response(init.body);
                    const type = packed.headers.get("content-type");
                    if (type && !headers.has("content-type"))
                        headers.set("content-type", type);
                    body = new Uint8Array(await packed.arrayBuffer());
                }
                for (let hops = 0; ; hops++) {
                    const { response, redirect } = await hop(
                        b,
                        url,
                        method,
                        headers,
                        body,
                        init.cache,
                        own.signal,
                        done,
                    );
                    if (redirect === undefined || init.redirect === "manual") {
                        if (redirect !== undefined) done();
                        Object.defineProperties(response, {
                            url: { value: url.href },
                            redirected: { value: hops > 0 },
                        });
                        return response;
                    }
                    if (init.redirect === "error")
                        throw new TypeError("Failed to fetch: redirected");
                    if (hops >= MAX_REDIRECTS)
                        throw new TypeError("Failed to fetch: redirect loop");
                    const next = new URL(redirect, url);
                    need(next);
                    // As browsers do: these turn into a GET without the body,
                    // and secrets stay with the site they were meant for.
                    const { status } = response;
                    if (
                        (status === 303 && method !== "HEAD") ||
                        ((status === 301 || status === 302) &&
                            method === "POST")
                    ) {
                        method = "GET";
                        body = null;
                        headers.delete("content-type");
                    }
                    if (next.origin !== url.origin) {
                        headers.delete("authorization");
                        headers.delete("cookie");
                    }
                    url = next;
                }
            } catch (err) {
                done();
                throw err;
            }
        },

        closeAll() {
            closed = true;
            for (const c of [...running])
                c.abort(new Error("the plugin has unloaded"));
            running.clear();
        },
    };
}
