// Settings > General > Network: one interface over the desktop bridge
// (electron/proxy.cjs via window.desktop.proxy) and the Android plugin
// (ZamProxy.java via ProxyPlugin). Null on the web, where the browser owns
// the proxy.

import { Capacitor, registerPlugin } from "@capacitor/core";
import type { HostAnswer, HostRequest } from "./utils/hostFetch";
import { isMobileNative } from "./utils/mobileNative";

export type ProxyBridge = NonNullable<NonNullable<Window["desktop"]>["proxy"]>;

interface AndroidProxyPlugin {
    info(): Promise<DesktopProxyInfo>;
    set(prefs: DesktopProxyPrefs): Promise<DesktopProxyInfo>;
    callTargets(options: { hosts: string[] }): Promise<void>;
    account(options: { name: string }): Promise<void>;
    /** No `answer` when accounts aren't kept apart. */
    accountRequest(
        request: HostRequest,
    ): Promise<{ answer?: Exclude<HostAnswer, null> }>;
    accountCancel(options: { id: string }): Promise<void>;
}

let android: ProxyBridge | null = null;

function androidBridge(): ProxyBridge {
    if (!android) {
        const plugin = registerPlugin<AndroidProxyPlugin>("Proxy");
        android = {
            info: () => plugin.info(),
            set: (prefs) => plugin.set(prefs),
            callTargets: (hosts) => plugin.callTargets({ hosts }),
            account: (name) => plugin.account({ name }),
            accountRequest: async (request) => {
                try {
                    return (
                        (await plugin.accountRequest(request)).answer ?? null
                    );
                } catch (err) {
                    // An app older than this page: as it always did.
                    if ((err as { code?: unknown })?.code === "UNIMPLEMENTED")
                        return null;
                    throw err;
                }
            },
            accountCancel: (id) => {
                plugin.accountCancel({ id }).catch(() => {});
            },
            // No resolveProxy in WebView: the call debug panel leaves the
            // Proxy rows out.
        };
    }
    return android;
}

export function proxyBridge(): ProxyBridge | null {
    if (typeof window === "undefined") return null;
    const desktop = window.desktop?.proxy;
    if (desktop) return desktop;
    if (Capacitor.isNativePlatform() && isMobileNative())
        return androidBridge();
    return null;
}

/** Name the account whose requests follow ("" while signing in), so the
 *  proxy can keep accounts on separate Tor circuits. Call it before the
 *  account's first request. Never throws. */
export async function setProxyAccount(name: string): Promise<void> {
    try {
        await proxyBridge()?.account?.(name);
    } catch {
        /* a native app older than this page */
    }
}
