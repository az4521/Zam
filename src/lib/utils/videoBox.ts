/**
 * Aspect ratio and box style for a timeline video.
 *
 * The played <video>, its poster and its placeholder all share one box. The
 * box has to be exactly the video's own shape, or `object-contain` draws black
 * bars. A plain `width: 100%` with `aspect-ratio` does not hold that: once the
 * height hits the `max-height` cap the width stays at full column, and the box
 * stops matching the video (a portrait clip gets pillarboxed). So the width is
 * derived from the aspect ratio under the same caps, as GIFs always did.
 */

import { safeAspectRatio } from "./mediaDimensions";

/** Ordinary landscape video: used when nothing better is known. */
export const DEFAULT_VIDEO_ASPECT = "16 / 9";

/** Largest width a video box takes (the timeline's `max-w-lg`). */
const BOX_MAX_WIDTH_REM = 32;
/** Largest height a video box takes. */
const BOX_MAX_HEIGHT_REM = 24;

/** Width and height the element actually decoded at (videoWidth/videoHeight). */
export interface MeasuredSize {
    width: number;
    height: number;
}

/**
 * The aspect ratio to draw a video at. The decoded size wins whenever it is
 * known: it already accounts for rotation metadata and for a sender whose
 * info.w/info.h describe the coded frame rather than what is shown. Otherwise
 * the sender's info.w/info.h, else the 16:9 default. Always `<int> / <int>`.
 */
export function videoBoxAspect(
    measured: MeasuredSize | null | undefined,
    infoWidth: unknown,
    infoHeight: unknown,
): string {
    if (measured) {
        const fromMeasured = safeAspectRatio(
            measured.width,
            measured.height,
            "",
        );
        if (fromMeasured) return fromMeasured;
    }
    return safeAspectRatio(infoWidth, infoHeight, DEFAULT_VIDEO_ASPECT);
}

/**
 * Inline style for a video box of the given aspect ratio. The width is the
 * largest that fits the column and the height cap while keeping the ratio, so
 * the box is never taller or wider-than-needed for its shape and `object-contain`
 * has nothing to letterbox. A malformed aspect falls back to the default rather
 * than reaching `style` (the input is normally already `<int> / <int>`).
 */
export function videoBoxStyle(aspect: string): string {
    const safe = /^[1-9][0-9]* \/ [1-9][0-9]*$/.test(aspect)
        ? aspect
        : DEFAULT_VIDEO_ASPECT;
    return `aspect-ratio: ${safe}; width: min(100%, ${BOX_MAX_WIDTH_REM}rem, calc(${BOX_MAX_HEIGHT_REM}rem * ${safe})); max-height: ${BOX_MAX_HEIGHT_REM}rem;`;
}
