/**
 * Request lanes: keep the sync long-poll ahead of media, and keep media from
 * filling the browser's connection pool. Pure except for the thin
 * performance-timeline reader at the bottom.
 *
 * Why: priority only orders a browser's queue, it never preempts. On HTTP/1.1
 * a host gets about six connections, so a room full of images can hold all of
 * them and the sync poll waits. Sync is marked high priority, media low, and
 * media is capped to a few in-flight requests per origin.
 */

/** A fetch init that may carry `priority` (not yet in every DOM lib). */
export type PriorityRequestInit = RequestInit & {
    priority?: "high" | "low" | "auto";
};

// Classic /sync (v3, or the legacy r0) and sliding sync (MSC4186, POST).
// Anchored on the end so /sync_something and /keys/query never match.
const SYNC_PATH =
    /\/_matrix\/client\/(?:v3|r0|unstable\/org\.matrix\.simplified_msc3575)\/sync$/;

/** True for the classic and sliding sync endpoints. Query string is ignored. */
export function isSyncRequestUrl(url: string): boolean {
    let pathname: string;
    try {
        pathname = new URL(url, "http://localhost/").pathname;
    } catch {
        return false;
    }
    return SYNC_PATH.test(pathname);
}

/**
 * The init for a request to `url`: sync gets `priority: "high"`, everything
 * else is returned as given (an explicit priority on a non-sync request is
 * kept).
 */
export function withSyncPriority(
    url: string,
    init?: RequestInit,
): RequestInit | undefined {
    if (!isSyncRequestUrl(url)) return init;
    const out: PriorityRequestInit = { ...init, priority: "high" };
    return out;
}

/** The URL string of a fetch input (string, URL or Request). */
export function requestUrlOf(input: RequestInfo | URL): string {
    if (typeof input === "string") return input;
    if (input instanceof URL) return input.href;
    return (input as Request).url ?? "";
}

/**
 * Wrap a fetch so sync requests are sent at high priority. Everything else
 * passes through untouched.
 */
export function withSyncPriorityFetch(inner: typeof fetch): typeof fetch {
    return (input, init) =>
        inner(input, withSyncPriority(requestUrlOf(input), init));
}

function abortReasonOf(signal: AbortSignal): unknown {
    return signal.reason ?? new DOMException("Aborted", "AbortError");
}

interface Waiter {
    grant(): void;
    urgent?: () => boolean;
}

/** Slots past the limit that only an urgent request may take, so that it does
 *  not wait for the downloads already running either. */
const URGENT_EXTRA_SLOTS = 1;

/**
 * A FIFO counting semaphore. `run` waits for a free slot, runs `fn`, and
 * frees the slot in `finally`. A waiter whose signal aborts leaves the queue
 * and rejects with the signal's reason. The limit is read on every acquire
 * and release, so it can change while requests are queued. A waiter whose
 * `urgent` says so goes first; call `recheck` when its answer may have changed.
 */
export function createRequestLimiter(getLimit: () => number) {
    const queue: Waiter[] = [];
    let active = 0;

    const limit = (): number => {
        const n = getLimit();
        return n >= 1 ? Math.floor(n) : 1;
    };

    const pump = () => {
        while (queue.length > 0) {
            const free = limit() - active;
            if (free + URGENT_EXTRA_SLOTS <= 0) return;
            const i = queue.findIndex((w) => w.urgent?.());
            if (i >= 0) queue.splice(i, 1)[0].grant();
            else if (free > 0) queue.shift()!.grant();
            else return;
        }
    };

    const acquire = (
        signal?: AbortSignal,
        urgent?: () => boolean,
    ): Promise<void> => {
        if (signal?.aborted) return Promise.reject(abortReasonOf(signal));
        if (queue.length === 0 && active < limit()) {
            active++;
            return Promise.resolve();
        }
        if (active < limit() + URGENT_EXTRA_SLOTS && urgent?.()) {
            active++;
            return Promise.resolve();
        }
        return new Promise<void>((resolve, reject) => {
            const onAbort = () => {
                const i = queue.indexOf(waiter);
                if (i >= 0) queue.splice(i, 1);
                reject(abortReasonOf(signal!));
            };
            const waiter: Waiter = {
                grant() {
                    signal?.removeEventListener("abort", onAbort);
                    active++;
                    resolve();
                },
                urgent,
            };
            queue.push(waiter);
            signal?.addEventListener("abort", onAbort, { once: true });
        });
    };

    const release = () => {
        active--;
        pump();
    };

    return {
        /** Slots in use right now (for tests and diagnostics). */
        get active() {
            return active;
        },
        /** Requests waiting for a slot (for tests and diagnostics). */
        get waiting() {
            return queue.length;
        },
        /** Serve waiters that have become urgent since they queued. */
        recheck: pump,
        async run<T>(
            fn: () => Promise<T>,
            signal?: AbortSignal,
            urgent?: () => boolean,
        ): Promise<T> {
            await acquire(signal, urgent);
            try {
                return await fn();
            } finally {
                release();
            }
        },
    };
}

/**
 * In-flight media requests allowed per origin. HTTP/1.x gets two, leaving the
 * rest of Chromium's six connections per host to sync. HTTP/2 and HTTP/3
 * multiplex, so six is safe. Unknown gets three: one lane still leaves half
 * the connections for sync and API calls, and an h2 host is not throttled to
 * two.
 *
 * Why unknown is common: resource timing hides nextHopProtocol for cross-origin
 * requests without Timing-Allow-Origin (checked in Chromium: example.com
 * fetching matrix.crafty.moe gave "", same-origin gave "h2"). Electron (file or
 * app origin) and Android (Capacitor localhost origin) are always cross-origin,
 * so there the protocol is never known.
 */
export function mediaLimitForProtocol(p: string | undefined): number {
    const v = (p ?? "").toLowerCase();
    if (v.startsWith("h2") || v.startsWith("h3")) return 6;
    if (v.startsWith("http/1")) return 2;
    return 3;
}

/** The subset of PerformanceResourceTiming this module reads. */
export interface ResourceTimingLike {
    name: string;
    nextHopProtocol?: string;
}

/**
 * The protocol the homeserver at `origin` was last fetched over, from resource
 * timing entries (in the order the browser lists them). Entries whose URL is
 * not under that origin are ignored. Empty protocols (cross-origin entries
 * without Timing-Allow-Origin report none) are skipped. Undefined if no entry
 * says.
 */
export function homeserverProtocol(
    entries: readonly ResourceTimingLike[],
    origin: string,
): string | undefined {
    let found: string | undefined;
    for (const e of entries) {
        if (!isUnderOrigin(e.name, origin)) continue;
        if (e.nextHopProtocol) found = e.nextHopProtocol;
    }
    return found;
}

function isUnderOrigin(name: string, origin: string): boolean {
    if (!name.startsWith(origin)) return false;
    const rest = name.slice(origin.length);
    return rest === "" || /^[/?#]/.test(rest);
}

const protocolByOrigin = new Map<string, string>();

/**
 * The homeserver's protocol as the page last saw it, read from
 * `performance`. Once a protocol is found it is remembered for that origin.
 * Undefined until a request to the origin has shown one.
 */
export function currentHomeserverProtocol(origin: string): string | undefined {
    const known = protocolByOrigin.get(origin);
    if (known) return known;
    try {
        const entries =
            typeof performance !== "undefined"
                ? performance.getEntriesByType("resource")
                : [];
        const p = homeserverProtocol(entries, origin);
        // Never cache "" or undefined: keep re-reading until a real value shows.
        if (p) protocolByOrigin.set(origin, p);
        return p;
    } catch {
        return undefined;
    }
}

/** The media limit for the homeserver at `origin`, from its known protocol. */
export function homeserverMediaLimit(origin: string): number {
    return mediaLimitForProtocol(currentHomeserverProtocol(origin));
}
