type Progress = (loaded: number, total: number) => void;

/**
 * One progress bar for a file that is first prepared (by a plugin, say) and
 * then uploaded. Preparing fills the first half and the upload the second. If
 * onPrepare is never called, the upload gets the whole bar.
 */
export function splitProgress(
    size: number,
    report: Progress | undefined,
): { onPrepare: (fraction: number) => void; onUpload: Progress } {
    let prepared = false;
    return {
        onPrepare(fraction) {
            prepared = true;
            const clamped = Math.min(1, Math.max(0, fraction));
            report?.((clamped / 2) * size, size);
        },
        onUpload(loaded, total) {
            if (!prepared || total <= 0) {
                report?.(loaded, total);
                return;
            }
            report?.((0.5 + loaded / total / 2) * size, size);
        },
    };
}
