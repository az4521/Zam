/**
 * Thumbnail pixel size for a profile banner drawn at `cssWidth` x `cssHeight`
 * CSS pixels (issue #75).
 *
 * The homeserver thumbnails to a size at or above the request, so asking for the
 * CSS size on a 2x or 3x screen gets an image that is upscaled and looks blurry.
 * Scale by the device pixel ratio (clamped to 1..3, so a bogus value cannot
 * request a huge image) and never go below the CSS size.
 */
export function bannerThumbSize(
    cssWidth: number,
    cssHeight: number,
    devicePixelRatio: number | undefined,
): { width: number; height: number } {
    const raw = devicePixelRatio ?? 1;
    const dpr =
        Number.isFinite(raw) && raw > 0 ? Math.min(Math.max(raw, 1), 3) : 1;
    return {
        width: Math.ceil(cssWidth * dpr),
        height: Math.ceil(cssHeight * dpr),
    };
}
