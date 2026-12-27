// Renderer side of notifications while the desktop app is quit. The setting
// and the registration live in the Electron main process
// (electron/desktopPush.cjs), because a push can start Zam with no page to
// ask. Every function is safe to call on web and mobile, where it does nothing.

export interface DesktopPushStatus {
    enabled: boolean;
    distributor: string | null;
    distributors: { name: string; label: string }[];
    endpoint: string | null;
    /** The Matrix gateway to pair with the endpoint. */
    gateway: string | null;
    /** Why there is no endpoint: "NO_DISTRIBUTOR", "UNREGISTERED", "FAILED" or
     *  the distributor's own reason ("ACTION_REQUIRED", "NETWORK", ...). */
    error: string | null;
}

function bridge() {
    return typeof window !== "undefined" ? window.desktop?.push : undefined;
}

/** This platform has a push service Zam can use (Linux: UnifiedPush). */
export function hasDesktopPush(): boolean {
    return bridge()?.supported === true;
}

export async function getDesktopPushStatus(): Promise<DesktopPushStatus | null> {
    return (await bridge()?.info()) ?? null;
}

export async function setDesktopPushEnabled(
    enabled: boolean,
    distributor?: string,
): Promise<DesktopPushStatus | null> {
    return (await bridge()?.setEnabled(enabled, distributor)) ?? null;
}

/** Follow registration changes; returns an unsubscribe. */
export function onDesktopPushStatus(
    cb: (status: DesktopPushStatus) => void,
): () => void {
    return bridge()?.onStatus(cb) ?? (() => {});
}

/** A notification shown before the window existed was clicked: its room, as a
 *  deep-link hash (utils/deepLinkHash.ts). Returns an unsubscribe. */
export function onDesktopPushOpen(cb: (hash: string) => void): () => void {
    return bridge()?.onOpen(cb) ?? (() => {});
}
