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

/** `Version/16.4` (Safari's reported OS version), or null. */
function safariVersion(userAgent: string): [number, number] | null {
    const m = /Version\/(\d+)(?:[._](\d+))?/i.exec(userAgent);
    return m ? [Number(m[1]), Number(m[2] ?? 0)] : null;
}

/**
 * iPadOS asks for desktop sites by default, sending a Macintosh UA; only the
 * touch platform gives it away.
 */
export function isIpadDesktopUA(
    userAgent: string,
    platform: string | undefined,
    maxTouchPoints: number,
): boolean {
    return (
        /Macintosh/i.test(userAgent) &&
        platform === "MacIntel" &&
        maxTouchPoints > 1
    );
}

/**
 * iOS/iPadOS version from the UA ("iPhone OS 16_4" -> [16, 4]), or null.
 * With `isIpadDesktop` a desktop-mode iPad's Version/ token is read instead.
 */
export function iosVersion(
    userAgent: string,
    isIpadDesktop = false,
): [number, number] | null {
    const m = /(?:iPhone|iPad|iPod).*? OS (\d+)_(\d+)/i.exec(userAgent);
    if (m) return [Number(m[1]), Number(m[2])];
    if (isIpadDesktop) return safariVersion(userAgent);
    return null;
}

/**
 * Whether a plain WebM (with sound) is known to be unplayable by this
 * browser's own <video>, so it should go straight to the WebCodecs player
 * instead of waiting for a <video> that stalls without an error. iOS only
 * learned WebM in 17.4; before that canPlayType may still claim VP9.
 */
export function videoElementLacksWebm(
    userAgent: string,
    canPlayVp9: string,
    isIpadDesktop = false,
): boolean {
    if (canPlayVp9 === "") return true;
    const ios = iosVersion(userAgent, isIpadDesktop);
    if (!ios) return false;
    return ios[0] < 17 || (ios[0] === 17 && ios[1] < 4);
}

/**
 * Safari 16.4 through 16.x draw a WebCodecs VideoFrame to a 2D canvas
 * without invalidating the canvas (WebKit bug 109100283), so the visible
 * canvas stays frozen until something else repaints it. Drawing the frame
 * onto a scratch canvas first and then drawing that canvas gives the
 * visible canvas an ordinary source, which does invalidate.
 */
export function canvasNeedsScratchDraw(
    userAgent: string,
    isIpadDesktop = false,
): boolean {
    if (!isWebKitEngine(userAgent)) return false;
    const v = iosVersion(userAgent, isIpadDesktop) ?? safariVersion(userAgent);
    if (!v) return isIpadDesktop;
    return v[0] === 16 && v[1] >= 4;
}

let cachedCanPlayVp9: string | null = null;

function canPlayVp9(): string {
    if (cachedCanPlayVp9 === null) {
        cachedCanPlayVp9 =
            typeof document === "undefined"
                ? ""
                : document
                      .createElement("video")
                      .canPlayType('video/webm; codecs="vp9"');
    }
    return cachedCanPlayVp9;
}

/** Whether this device's native media elements are known to lack WebM. */
export function deviceLacksWebm(): boolean {
    if (typeof navigator === "undefined") return false;
    const ua = navigator.userAgent;
    return videoElementLacksWebm(
        ua,
        canPlayVp9(),
        isIpadDesktopUA(ua, navigator.platform, navigator.maxTouchPoints),
    );
}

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
    return canvasWebmWanted({
        mimetype,
        userAgent: navigator.userAgent,
        canPlayVp9: canPlayVp9(),
        hasVideoDecoder: true,
        forced,
    });
}

/** Whether a plain WebM should skip <video> and use the WebCodecs player. */
export function skipVideoElementForWebm(
    mimetype: string | null | undefined,
): boolean {
    if (!needsCanvasWebmPlayer(mimetype)) return false;
    return deviceLacksWebm();
}
