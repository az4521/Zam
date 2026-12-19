/**
 * The app icon badge in the iOS shell. WKWebView has no Badging API, so the
 * native AppBadge plugin (ios/App/App/Plugins/AppBadgePlugin.swift) stands in
 * for navigator.setAppBadge / clearAppBadge in `syncAppBadge`.
 */
import { registerPlugin } from "@capacitor/core";
import type { BadgeNavigatorLike } from "$lib/utils/appBadge";
import { isIos } from "$lib/utils/mobileNative";

interface AppBadgePlugin {
    set(options: { count: number }): Promise<void>;
}

const AppBadge = registerPlugin<AppBadgePlugin>("AppBadge");

const iosBadge: BadgeNavigatorLike = {
    setAppBadge: (count) => AppBadge.set({ count: count ?? 0 }),
    clearAppBadge: () => AppBadge.set({ count: 0 }),
};

/** The badge backend for this platform: the native one on iOS, else the browser's. */
export function badgeNavigator(): BadgeNavigatorLike {
    return isIos() ? iosBadge : navigator;
}
