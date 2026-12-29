// Pure navigation model for the app-settings dialog.
//
// Settings are organized into three groups (Account / App / Advanced), each
// containing related tabs. Desktop renders a persistent grouped sidebar beside
// the active panel. Mobile (< 768px) instead drills down: a root list of grouped
// categories that pushes a full-screen sub-page. `settingsNavView` is the single
// place that decides which of those three surfaces is showing, so the component
// stays declarative and the behaviour is unit-testable. No Svelte, no SDK imports.
import { t } from "$lib/i18n";

export type SettingsTab =
    | "account"
    | "security"
    | "privacy"
    | "rich-presence"
    | "appearance"
    | "messages-media"
    | "notifications"
    | "voice"
    | "keybinds"
    | "emotes"
    | "general"
    | "plugins"
    | "server"
    | "about"
    | "debug"
    // A plugin's page (zam.ui.addSettingsPage), by registry entry id.
    | `plugin:${number}`;

export interface SettingsTabEntry {
    id: SettingsTab;
    label: string;
}

/**
 * The settings groups and their tabs, in display order. This is the source of truth
 * for the grouped navigation structure (Account / App / Advanced).
 */
export const SETTINGS_GROUPS: readonly {
    title: string;
    tabs: readonly SettingsTabEntry[];
}[] = [
    {
        title: t("settingsNav.account"),
        tabs: [
            { id: "account", label: t("settingsNav.account") },
            { id: "security", label: t("settingsNav.securitySessions") },
            { id: "privacy", label: t("settingsNav.privacySafety") },
            { id: "rich-presence", label: t("richPresence.heading") },
        ],
    },
    {
        title: t("settingsNav.app"),
        tabs: [
            { id: "general", label: t("settingsNav.general") },
            { id: "appearance", label: t("settingsNav.appearance") },
            { id: "messages-media", label: t("settingsNav.messagesMedia") },
            { id: "notifications", label: t("common.notifications") },
            { id: "voice", label: t("settingsNav.voiceVideo") },
            { id: "keybinds", label: t("settingsNav.keybinds") },
            { id: "emotes", label: t("settingsNav.emotes") },
        ],
    },
    {
        title: t("settingsNav.advanced"),
        tabs: [
            { id: "plugins", label: t("settingsNav.plugins") },
            { id: "server", label: t("settingsNav.server") },
            { id: "about", label: t("settingsNav.about") },
            { id: "debug", label: t("settingsNav.debug") },
        ],
    },
];

/** The settings categories, in display order (derived from groups). */
export const SETTINGS_TABS: readonly SettingsTabEntry[] =
    SETTINGS_GROUPS.flatMap((g) => g.tabs);

/** Tab the desktop layout falls back to before the user picks one. */
export const DEFAULT_SETTINGS_TAB: SettingsTab = "account";

/** Human label for a tab id; falls back to the id so a new tab can never
 *  render as an empty header. */
export function settingsTabLabel(id: SettingsTab): string {
    return SETTINGS_TABS.find((t) => t.id === id)?.label ?? id;
}

export type SettingsNavView =
    /** Desktop: sidebar + panel side by side. */
    | { mode: "desktop"; tab: SettingsTab }
    /** Mobile root: the vertical category list. */
    | { mode: "list" }
    /** Mobile sub-page: one category full-screen, with a back arrow. */
    | { mode: "detail"; tab: SettingsTab };

/**
 * Decide which settings surface to render.
 *
 * `selectedTab === null` means "the user has not drilled in yet" — on desktop
 * that is simply the default tab (the sidebar is always visible), on mobile it
 * is the root list. WHICH TAB is selected survives a viewport change in both
 * directions, so rotating a phone or resizing a window keeps the same category
 * open. The panel itself does NOT survive: crossing 768px swaps `{#if}`
 * branches in AppSettings, remounting the panel subtree, so panel-local
 * unsaved state is lost.
 */
export function settingsNavView(args: {
    isMobile: boolean;
    selectedTab: SettingsTab | null;
}): SettingsNavView {
    const { isMobile, selectedTab } = args;
    if (!isMobile) {
        return { mode: "desktop", tab: selectedTab ?? DEFAULT_SETTINGS_TAB };
    }
    if (selectedTab === null) return { mode: "list" };
    return { mode: "detail", tab: selectedTab };
}

/** Platform facts that decide which tabs have any content. */
export interface SettingsPlatform {
    /** Packaged Electron with the tray bridge (`isDesktopTray()`). */
    desktopTray: boolean;
    desktopPush: boolean;
    /** A browser or installed PWA. */
    browser?: boolean;
    /** The Capacitor Android app. */
    nativeApp: boolean;
    /** The desktop app's rich presence bridge exists (`richPresenceAvailable()`),
     *  or a plugin has published rich presence. */
    richPresence: boolean;
    /** Shortcuts can be pressed: a computer, or a phone with a keyboard. */
    keyboard: boolean;
}

/**
 * Whether a tab has content on this platform. General holds the desktop
 * tray toggles and the proxy setting (desktop and Android), so the web hides
 * it (and its search entries) instead of showing an empty panel; Rich
 * presence needs the desktop bridge, and Keybinds a keyboard.
 */
export function isSettingsTabAvailable(
    tab: SettingsTab,
    platform: SettingsPlatform,
): boolean {
    if (tab === "general") return platform.desktopTray || platform.nativeApp;
    if (tab === "rich-presence") return platform.richPresence;
    if (tab === "keybinds") return platform.keyboard;
    return true;
}

/** SETTINGS_GROUPS minus tabs this platform can't show; empty groups dropped. */
export function visibleSettingsGroups(
    platform: SettingsPlatform,
): typeof SETTINGS_GROUPS {
    return SETTINGS_GROUPS.map((g) => ({
        title: g.title,
        tabs: g.tabs.filter((t) => isSettingsTabAvailable(t.id, platform)),
    })).filter((g) => g.tabs.length > 0);
}
