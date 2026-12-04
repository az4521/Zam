// Renderer-side bridge to the desktop "hide from screen capture" switch. The
// main process applies Electron's setContentProtection to every window
// (electron/main.cjs): on Windows 10 2004+ that is WDA_EXCLUDEFROMCAPTURE, so
// screenshots and recordings see what is behind the window while the user
// still sees it; on macOS it is NSWindowSharingNone. Linux has no equivalent,
// and web/Android have no bridge, so every function no-ops there.

function bridge() {
    return typeof window !== "undefined"
        ? window.desktop?.captureProtection
        : undefined;
}

/** Whether this platform can hide Zam's windows from screen capture. */
export function captureProtectionSupported(): boolean {
    return bridge()?.supported === true;
}

/** Hide (true) or show (false) every Zam window in screen capture. */
export function setCaptureProtection(enabled: boolean): void {
    bridge()?.set(enabled);
}
