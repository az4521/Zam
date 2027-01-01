/** `server/mediaId` of an mxc URI or a homeserver media URL, else null. */
export function mediaKey(url: string): string | null {
    const m =
        /^mxc:\/\/([^/?#]+)\/([^/?#]+)/.exec(url) ??
        /\/(?:download|thumbnail)\/([^/?#]+)\/([^/?#]+)/.exec(url);
    if (!m) return null;
    try {
        return `${decodeURIComponent(m[1])}/${decodeURIComponent(m[2])}`;
    } catch {
        return null;
    }
}

const MAX_DEPTH = 5;
const MAX_KEYS = 20;

/** Keys of the media a message's content points at: its file, its thumbnail,
 *  encrypted or not, and each item of a gallery. */
export function mediaKeysOf(content: unknown): string[] {
    const keys = new Set<string>();
    const walk = (value: unknown, depth: number) => {
        if (keys.size >= MAX_KEYS) return;
        if (typeof value === "string") {
            if (!value.startsWith("mxc://")) return;
            const key = mediaKey(value);
            if (key) keys.add(key);
        } else if (value && typeof value === "object" && depth < MAX_DEPTH) {
            for (const v of Object.values(value)) walk(v, depth + 1);
        }
    };
    walk(content, 0);
    return [...keys];
}
