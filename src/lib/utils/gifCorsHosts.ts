/**
 * GIF media hosts that answer with `Access-Control-Allow-Origin: *`. A tile
 * asks for them with `crossorigin="anonymous"`, so the one request the tile
 * already makes is readable by a canvas (its still is cached from it). Any
 * other host gets no attribute: a host without CORS would fail the load.
 */
const CORS_GIF_HOSTS: readonly string[] = [
    "static.klipy.com",
    "static2.klipy.com",
    "media.tenor.com",
    "media.giphy.com",
    "i.giphy.com",
];

/** Exact host or a subdomain of one, over https only. */
export function isCorsGifHost(url: string | null | undefined): boolean {
    if (!url) return false;
    let u: URL;
    try {
        u = new URL(url);
    } catch {
        return false;
    }
    if (u.protocol !== "https:") return false;
    const host = u.hostname;
    return CORS_GIF_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
}

/** The `crossorigin` value for a tile's media URL, or undefined for none. */
export function corsModeFor(
    url: string | null | undefined,
): "anonymous" | undefined {
    return isCorsGifHost(url) ? "anonymous" : undefined;
}
