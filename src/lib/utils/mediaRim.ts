/**
 * Progress math for the loading rim drawn round a media box (LoadingRim.svelte).
 *
 * The rim fills clockwise from the top centre as bytes arrive. Its input is the
 * byte counter a download already reports (downloadProgress.ts); this turns it
 * into one clamped fraction, or null when there is no total to measure against
 * (the rim then travels round the border instead of filling).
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

/** The arc a fraction covers, in degrees, rounded to 0.01 so the inline style
 *  stays short. Null stays null (indeterminate). */
export function rimSweepDegrees(fraction: number | null): number | null {
    if (fraction === null) return null;
    const clamped = Math.min(1, Math.max(0, fraction));
    return Math.round(clamped * 360 * 100) / 100;
}
