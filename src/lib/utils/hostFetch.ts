// A `fetch` whose requests the native app makes, so it can send them over an
// account's own Tor circuits (Separate Tor circuits per account). The hosts:
// electron/accountRequests.cjs, AccountRequest.java, ProxyPlugin.swift.
//
// Also part of the push bundle (scripts/build-push-decrypt.mjs): no app
// imports.

export interface HostRequest {
    id: string;
    /** The user id it is made for: picks the circuits. */
    account: string;
    url: string;
    method: string;
    headers: [string, string][];
    body: string | null;
}

export type HostAnswer =
    | {
          ok: true;
          status: number;
          headers: [string, string][];
          /** Base64 where the bridge only carries text. */
          body: Uint8Array | string;
      }
    | { ok: false; error: string }
    /** Accounts aren't kept apart: the ordinary fetch will do. */
    | null;

export interface HostTransport {
    request(request: HostRequest): Promise<HostAnswer>;
    cancel(id: string): void;
}

const MAX_REDIRECTS = 5;
const REDIRECTS = new Set([301, 302, 303, 307, 308]);
const NO_BODY = new Set([204, 205, 304]);
// The body arrives decoded, so these no longer describe it.
const DROPPED_HEADERS = new Set([
    "content-encoding",
    "content-length",
    "transfer-encoding",
]);

let nextId = 1;
// Several pages (and the worker) may share one host.
const idPrefix = Math.random().toString(36).slice(2);

function bytesOf(body: Uint8Array | string): Uint8Array<ArrayBuffer> {
    if (typeof body !== "string") return new Uint8Array(body);
    const text = atob(body);
    const out = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
    return out;
}

function toResponse(answer: Extract<HostAnswer, { ok: true }>): Response {
    const headers = new Headers();
    for (const [name, value] of answer.headers) {
        if (DROPPED_HEADERS.has(name.toLowerCase())) continue;
        try {
            headers.append(name, value);
        } catch {
            // Not a header a Response can hold.
        }
    }
    return new Response(
        NO_BODY.has(answer.status) ? null : bytesOf(answer.body),
        {
            status: answer.status,
            headers,
        },
    );
}

/**
 * `fetch` for one account's requests. Takes text bodies only. When the host
 * can't make a request it fails; it is never sent over the shared connection
 * instead, unless the host says accounts aren't kept apart.
 */
export function createHostFetch(
    transport: HostTransport,
    account: string,
    ordinaryFetch: typeof fetch = (input, init) => fetch(input, init),
): typeof fetch {
    return async (input, init = {}) => {
        let url = new URL(input instanceof Request ? input.url : input);
        const headers = new Headers(init.headers);
        const method = (init.method ?? "GET").toUpperCase();
        let body: string | null = null;
        if (init.body instanceof URLSearchParams) {
            body = init.body.toString();
            if (!headers.has("Content-Type"))
                headers.set(
                    "Content-Type",
                    "application/x-www-form-urlencoded;charset=UTF-8",
                );
        } else if (typeof init.body === "string") body = init.body;
        else if (init.body != null) throw new TypeError("text bodies only");

        const { signal } = init;
        for (let hops = 0; ; hops++) {
            if (signal?.aborted) throw signal.reason;
            const id = `${idPrefix}-${nextId++}`;
            let onAbort: (() => void) | undefined;
            const answer = await Promise.race([
                transport.request({
                    id,
                    account,
                    url: url.href,
                    method,
                    headers: [...headers] as [string, string][],
                    body,
                }),
                new Promise<never>((_, reject) => {
                    onAbort = () => {
                        transport.cancel(id);
                        reject(signal!.reason);
                    };
                    signal?.addEventListener("abort", onAbort, { once: true });
                }),
            ]).finally(() => signal?.removeEventListener("abort", onAbort!));
            if (!answer)
                return ordinaryFetch(url.href, {
                    ...init,
                    headers,
                });
            if (!answer.ok) throw new TypeError(answer.error);
            const location = answer.headers.find(
                ([name]) => name.toLowerCase() === "location",
            )?.[1];
            if (!location || !REDIRECTS.has(answer.status))
                return toResponse(answer);
            if (method !== "GET" || hops >= MAX_REDIRECTS)
                throw new TypeError("redirect not followed");
            const next = new URL(location, url);
            if (!/^https?:$/.test(next.protocol))
                throw new TypeError("redirect not followed");
            // As fetch does: the token is for the host it was sent to.
            if (next.origin !== url.origin) headers.delete("Authorization");
            url = next;
        }
    };
}
