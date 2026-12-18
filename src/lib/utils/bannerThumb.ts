/**
 * Thumbnail pixel size for a profile banner drawn at `cssWidth` x `cssHeight`
 * CSS pixels (issue #75).
 *
 * The homeserver thumbnails to a size at or above the request, so asking for the
 * CSS size on a 2x or 3x screen gets an image that is upscaled and looks blurry.
 * Scale by the device pixel ratio (clamped to 1..3, so a bogus value cannot
 * request a huge image) and never go below the CSS size.
 */
function clampDpr(devicePixelRatio: number | undefined): number {
    const raw = devicePixelRatio ?? 1;
    return Number.isFinite(raw) && raw > 0 ? Math.min(Math.max(raw, 1), 3) : 1;
}

export function bannerThumbSize(
    cssWidth: number,
    cssHeight: number,
    devicePixelRatio: number | undefined,
): { width: number; height: number } {
    const dpr = clampDpr(devicePixelRatio);
    return {
        width: Math.ceil(cssWidth * dpr),
        height: Math.ceil(cssHeight * dpr),
    };
}

/**
 * Power-of-two thumbnail pixel box for an avatar drawn at `size` CSS pixels,
 * shared between `<Avatar>` and avatar prefetch so both hit the same cache key.
 */
export function avatarThumbBoxPx(
    size: number,
    devicePixelRatio?: number,
): number {
    const dpr = clampDpr(devicePixelRatio);
    return Math.max(32, 2 ** Math.ceil(Math.log2(size * dpr)));
}
