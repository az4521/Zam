// Theme font transport: fetch a theme font's bytes through the authenticated
// media path, cache them on the device, upload a font to the user's own media
// repo, and copy a font from a share code onto that repo.
//
// Bytes are cached in Cache Storage (the same mechanism as soundCache.ts), keyed
// by mxc, so a restart does not refetch. Only bytes that parse as a font are
// cached. The loader is handed to utils/themeFont when the app shell mounts
// (installThemeFontLoader), which keeps this module out of the settings store's
// import graph (media.ts already imports the store).

import { fetchMediaBytes, mxcToHttp, uploadContent } from "./media";
import {
    THEME_FONT_MAX_BYTES,
    loadFontFace,
    setThemeFontLoader,
    sniffFontMimetype,
    type ThemeFont,
} from "$lib/utils/themeFont";

export const THEME_FONT_CACHE_NAME = "zam-theme-fonts-v1";
const HOST = "https://themefont.invalid/";

const entryRequest = (mxc: string) =>
    new Request(`${HOST}${encodeURIComponent(mxc)}`);

async function openCache(): Promise<Cache | null> {
    if (typeof caches === "undefined") return null;
    try {
        return await caches.open(THEME_FONT_CACHE_NAME);
    } catch {
        return null; // storage blocked: every call just skips the cache
    }
}

/** Whether the bytes parse as a font. Builds a face that is never added. */
async function isUsableFont(bytes: ArrayBuffer): Promise<boolean> {
    if (typeof FontFace === "undefined") return false;
    try {
        const face = await loadFontFace("ZamThemeFontProbe", bytes);
        return face.status === "loaded";
    } catch {
        return false;
    }
}

/**
 * The bytes of a theme font: from the device cache when present, otherwise
 * fetched through the authed homeserver media path (so a font from another
 * server is fetched via our own homeserver). Rejects for an invalid mxc, a
 * failed or oversized fetch, or bytes that are not a font.
 */
export async function fetchThemeFontBytes(mxc: string): Promise<ArrayBuffer> {
    const cache = await openCache();
    if (cache) {
        try {
            const hit = await cache.match(entryRequest(mxc));
            if (hit) return await hit.arrayBuffer();
        } catch {
            /* unreadable entry: fetch again below */
        }
    }
    const http = mxcToHttp(mxc);
    if (!http) throw new Error("Invalid theme font URI");
    const bytes = await fetchMediaBytes(http, THEME_FONT_MAX_BYTES);
    if (!(await isUsableFont(bytes))) throw new Error("Not a usable font");
    if (cache) {
        try {
            await cache.put(
                entryRequest(mxc),
                new Response(bytes.slice(0), {
                    headers: { "content-type": "application/octet-stream" },
                }),
            );
        } catch {
            /* quota or blocked: the font still applies this session */
        }
    }
    return bytes;
}

/**
 * Upload font bytes to the user's own media repo and return the new mxc. The
 * file is named by a generic stem plus the extension for its mimetype, so the
 * font's display name never reaches the server as a filename.
 */
export async function uploadThemeFont(
    bytes: ArrayBuffer,
    mimetype: string,
): Promise<string> {
    const ext = mimetype.split("/").pop() || "bin";
    const file = new File([bytes], `theme-font.${ext}`, { type: mimetype });
    return uploadContent(file);
}

/**
 * Copy a font from a share code onto the user's own homeserver, so the theme
 * survives the sharer's server going away. Returns the copy with `sourceMxc`
 * set to the original. If any step fails the original font is returned
 * unchanged (no sourceMxc), and the theme still applies from the sharer's mxc.
 */
export async function copyThemeFontToOwnServer(
    font: ThemeFont,
): Promise<ThemeFont> {
    try {
        const bytes = await fetchThemeFontBytes(font.mxc);
        const mimetype = font.mimetype ?? sniffFontMimetype(bytes);
        if (!mimetype) throw new Error("Unknown font type");
        const mxc = await uploadThemeFont(bytes, mimetype);
        return {
            mxc,
            name: font.name,
            mimetype,
            sourceMxc: font.mxc,
        };
    } catch (err) {
        console.warn(
            "Could not copy the theme font to your server; keeping the original",
            err,
        );
        return font.mimetype
            ? { mxc: font.mxc, name: font.name, mimetype: font.mimetype }
            : { mxc: font.mxc, name: font.name };
    }
}

/** Connect the active preset's font to the authed fetch. Returns the disposer. */
export function installThemeFontLoader(): () => void {
    setThemeFontLoader(fetchThemeFontBytes);
    return () => setThemeFontLoader(null);
}
