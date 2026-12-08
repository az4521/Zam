/**
 * Progress math for the loading rim drawn round a media box (LoadingRim.svelte).
 *
 * The rim spins continuously as a gradient arc starting at RIM_MIN_ARC_DEGREES
 * and grows smoothly to 360deg as bytes arrive (rimArcDegrees). For reduced
 * motion, rimSweepDegrees drives a static clockwise fill instead. Its input is
 * the byte counter a download already reports (downloadProgress.ts); this turns
 * it into one clamped fraction, or null when there is no total to measure
 * against.
 */

import type { DownloadProgress } from "./downloadProgress";

/**
 * The share of a download that has arrived, 0 to 1, or null when it cannot be
 * measured: no report yet, or no usable total. Counts are clamped so a report
 * that runs past its total (or a negative or non-finite count) never draws
 * outside the ring.
 */
export function rimFraction(
    progress: DownloadProgress | null | undefined,
): number | null {
    if (!progress) return null;
    const total = progress.total;
    if (typeof total !== "number" || !Number.isFinite(total) || total <= 0) {
        return null;
    }
    const loaded = Number.isFinite(progress.loaded) ? progress.loaded : 0;
    return Math.min(1, Math.max(0, loaded / total));
}

/** Starting arc length (degrees) while progress is unknown or 0. */
export const RIM_MIN_ARC_DEGREES = 80;

/** The arc a fraction covers, in degrees, rounded to 0.01 so the inline style
 *  stays short. Null stays null (indeterminate). */
export function rimSweepDegrees(fraction: number | null): number | null {
    if (fraction === null) return null;
    const clamped = Math.min(1, Math.max(0, fraction));
    return Math.round(clamped * 360 * 100) / 100;
}

/**
 * Length in degrees of the unified spinning gradient arc: starts at
 * RIM_MIN_ARC_DEGREES when indeterminate or 0, and grows linearly to 360deg
 * as fraction approaches 1, rounded to hundredths.
 */
export function rimArcDegrees(fraction: number | null): number {
    if (fraction === null || !Number.isFinite(fraction)) {
        return RIM_MIN_ARC_DEGREES;
    }
    const clamped = Math.min(1, Math.max(0, fraction));
    const deg = RIM_MIN_ARC_DEGREES + clamped * (360 - RIM_MIN_ARC_DEGREES);
    return Math.round(deg * 100) / 100;
}
