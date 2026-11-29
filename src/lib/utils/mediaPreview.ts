/**
 * Tiny previews of loaded images, kept with their learned size
 * (utils/learnedMediaSize) so an image's placeholder after a restart can show
 * a blurred version of it instead of an empty box. See
 * utils/mediaPreviewFormat for the stored form.
 */
import { learnedMediaPreview, learnMediaPreview } from "./learnedMediaSize";
import { encodeMediaPreview, previewSize } from "./mediaPreviewFormat";

/**
 * The stored preview of `source` (natural size w×h), or null when it cannot be
 * made: a cross-origin image taints the canvas, the image has transparency,
 * no 2D context.
 */
export function makeMediaPreview(
    source: CanvasImageSource,
    w: number,
    h: number,
): string | null {
    if (!w || !h) return null;
    try {
        const size = previewSize(w, h);
        const canvas = document.createElement("canvas");
        canvas.width = size.w;
        canvas.height = size.h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return null;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(source, 0, 0, size.w, size.h);
        const { data } = ctx.getImageData(0, 0, size.w, size.h);
        return encodeMediaPreview(data, size.w, size.h);
    } catch {
        return null;
    }
}

const idle: (cb: () => void) => void =
    typeof requestIdleCallback === "function"
        ? (cb) => requestIdleCallback(cb, { timeout: 2000 })
        : (cb) => setTimeout(cb, 0);

/**
 * For an image tile's onload: once `img` has loaded, remember a preview of it
 * under `key`, unless one is already kept. The scaling runs when idle.
 */
export function rememberImagePreview(
    key: string | null | undefined,
    img: HTMLImageElement,
): void {
    if (!key || learnedMediaPreview(key)) return;
    idle(() => {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!img.isConnected || !w || !h) return;
        const preview = makeMediaPreview(img, w, h);
        if (preview) learnMediaPreview(key, w, h, preview);
    });
}
