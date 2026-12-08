/**
 * Whether a WebM GIF should be drawn by the canvas player (webmCanvasPlayer.ts)
 * instead of a <video> element. WebKit either cannot play WebM at all (older
 * iOS) or plays a VP9 WebM and drops its alpha channel, so there the canvas
 * path is used. Everywhere else the <video> element keeps the alpha.
 */

/** WebKit with no Chromium or Firefox token in the UA; every iOS browser is WebKit. */
export function isWebKitEngine(userAgent: string): boolean {
    return (
        /AppleWebKit/i.test(userAgent) &&
        !/Chrome|Chromium|Firefox|Android/i.test(userAgent)
    );
}

export interface CanvasWebmInput {
    mimetype: string | null | undefined;
    userAgent: string;
    /** `canPlayType('video/webm; codecs="vp9"')`: "" when the engine refuses it. */
    canPlayVp9: string;
    hasVideoDecoder: boolean;
    /** The debug override (localStorage zam.forceCanvasWebm = "1"). */
    forced: boolean;
}

/** Pure decision behind {@link needsCanvasWebmPlayer}. */
export function canvasWebmWanted(input: CanvasWebmInput): boolean {
    if (!input.hasVideoDecoder) return false;
    const mime = (input.mimetype ?? "").split(";")[0].trim().toLowerCase();
    if (mime !== "video/webm" && mime !== "video/matroska") return false;
    if (input.forced) return true;
    return isWebKitEngine(input.userAgent) || input.canPlayVp9 === "";
}

let cachedCanPlayVp9: string | null = null;

/** Whether the canvas player should draw a WebM of `mimetype` in this browser. */
export function needsCanvasWebmPlayer(
    mimetype: string | null | undefined,
): boolean {
    if (typeof document === "undefined" || typeof navigator === "undefined")
        return false;
    if (typeof VideoDecoder === "undefined") return false;
    let forced = false;
    try {
        forced =
            globalThis.localStorage?.getItem("zam.forceCanvasWebm") === "1";
    } catch {
        // Storage can be blocked; the default decision stands.
    }
    if (cachedCanPlayVp9 === null) {
        cachedCanPlayVp9 = document
            .createElement("video")
            .canPlayType('video/webm; codecs="vp9"');
    }
    return canvasWebmWanted({
        mimetype,
        userAgent: navigator.userAgent,
        canPlayVp9: cachedCanPlayVp9,
        hasVideoDecoder: true,
        forced,
    });
}
