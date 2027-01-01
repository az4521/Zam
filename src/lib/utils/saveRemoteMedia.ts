// Save third-party media (a GIF site, a tweet's photo or video) as the host
// serves it, through the same save path as everything else.

import { isTextOrJsonMime } from "./attachmentMime";
import { saveBlob } from "./saveFile";

/**
 * Fetch `src` without a referrer and save it as `name`. Resolves false when
 * the fetch itself is refused (CORS or network), so the caller can open the
 * URL instead. Throws for an error response or an error body, which is not
 * the media, and for a failed save.
 */
export async function saveRemoteMedia(
    src: string,
    name: string,
    opts: { quiet?: boolean } = {},
): Promise<boolean> {
    let res: Response;
    try {
        res = await fetch(src, { referrerPolicy: "no-referrer" });
    } catch {
        return false;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const mime = res.headers.get("content-type") ?? blob.type;
    if (isTextOrJsonMime(mime)) {
        throw new Error(`Refusing to save a ${mime} body as media`);
    }
    await saveBlob(blob, name, { quiet: opts.quiet, mime: mime || undefined });
    return true;
}
