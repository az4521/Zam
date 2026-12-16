/**
 * How long the page waits for the native share helper's port. Mirrors
 * electron/nativeShare.cjs startTimeoutMs (3 s, plus 6 s with the OBS hook,
 * plus 4.5 s with GDI capture), with a margin for the port's trip to the page.
 * Main kills a helper that hasn't started by then, so waiting less here drops
 * a helper that is about to start, and the share runs on Chromium's bordered
 * capture.
 */
export const NATIVE_START_BASE_MS = 3000;
export const NATIVE_START_OBS_EXTRA_MS = 6000;
export const NATIVE_START_GDI_EXTRA_MS = 4500;
const PORT_MARGIN_MS = 500;

export function nativeShareStartWaitMs(opts: {
    obs: boolean;
    gdi: boolean;
}): number {
    return (
        NATIVE_START_BASE_MS +
        (opts.obs ? NATIVE_START_OBS_EXTRA_MS : 0) +
        (opts.gdi ? NATIVE_START_GDI_EXTRA_MS : 0) +
        PORT_MARGIN_MS
    );
}
