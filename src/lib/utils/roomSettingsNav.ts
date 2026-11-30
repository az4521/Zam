// Pure navigation model for the room/space settings dialog.
//
// Desktop renders a persistent category sidebar beside the active panel.
// Mobile (< 768px) instead drills down: a root list of categories that pushes
// a full-screen sub-page. Mirrors `settingsNav.ts` (the app-settings dialog),
// with the two things room settings needs and app settings does not: the
// visible tab set depends on whether the room is a space, and a selection that
// is invalid for the current room falls back instead of rendering nothing.
// No Svelte, no SDK imports.
import { t } from "$lib/i18n";

export type RoomSettingsTab =
    | "general"
    | "access"
    | "notifications"
    | "security"
    | "permissions"
    | "members"
    | "emotes"
    | "mentionGroups"
    | "audit"
    | "rooms"
    // A plugin's tab (zam.room.addSettingsTab), by registry entry id.
    | `plugin:${number}`;

export interface RoomSettingsTabEntry {
    id: RoomSettingsTab;
    label: string;
}

/** Tab the desktop layout falls back to before the user picks one. */
export const DEFAULT_ROOM_SETTINGS_TAB: RoomSettingsTab = "general";

const LABELS: Record<string, string> = {
    general: t("roomSettingsNav.general"),
    access: t("roomSettingsNav.access"),
    notifications: t("common.notifications"),
    security: t("roomSettingsNav.security"),
    permissions: t("roomSettingsNav.permissions"),
    members: t("roomSettingsNav.members"),
    emotes: t("roomSettingsNav.emotes"),
    mentionGroups: t("roomSettingsNav.mentionGroups"),
    audit: t("roomSettingsNav.audit"),
    rooms: t("roomSettingsNav.rooms"),
};

/**
 * The categories this room offers, in display order.
 *
 * Encryption is a room concept, not a space one, so spaces hide Security;
 * only spaces have child rooms, so ordinary rooms hide Rooms.
 */
export function roomSettingsTabs(args: {
    isSpace: boolean;
    /** Plugin tabs, after Zam's own. */
    pluginTabs?: readonly RoomSettingsTabEntry[];
    /**
     * The Audit log tab. The caller decides whether this user may see it (at
     * least the room's kick or ban level, whichever is lower).
     */
    auditLog?: boolean;
}): readonly RoomSettingsTabEntry[] {
    const { isSpace } = args;
    const ids: RoomSettingsTab[] = [
        "general",
        "access",
        "notifications",
        ...(isSpace ? [] : (["security"] as RoomSettingsTab[])),
        "permissions",
        "members",
        "emotes",
        "mentionGroups",
        ...(args.auditLog ? (["audit"] as RoomSettingsTab[]) : []),
        ...(isSpace ? (["rooms"] as RoomSettingsTab[]) : []),
    ];
    return [
        ...ids.map((id) => ({ id, label: LABELS[id] })),
        ...(args.pluginTabs ?? []),
    ];
}

/** Human label for a tab id; falls back to the id so a new tab can never
 *  render as an empty header. */
export function roomSettingsTabLabel(
    id: RoomSettingsTab,
    pluginTabs: readonly RoomSettingsTabEntry[] = [],
): string {
    return LABELS[id] ?? pluginTabs.find((t) => t.id === id)?.label ?? id;
}

export type RoomSettingsNavView =
    /** Desktop: sidebar + panel side by side. */
    | { mode: "desktop"; tab: RoomSettingsTab }
    /** Mobile root: the vertical category list. */
    | { mode: "list" }
    /** Mobile sub-page: one category full-screen, with a back arrow. */
    | { mode: "detail"; tab: RoomSettingsTab };

/**
 * Decide which settings surface to render.
 *
 * `selectedTab === null` means "the user has not drilled in yet" — on desktop
 * that is simply the default tab (the sidebar is always visible), on mobile it
 * is the root list. WHICH TAB is selected survives a viewport change in both
 * directions, so rotating a phone or resizing a window keeps the same category
 * open.
 *
 * A selection the current room cannot show is treated as no selection at all.
 * The `room` prop can swap under a mounted dialog (AppShell renders one
 * `<RoomSettings>` inside a single `{#if}`, and RoomList closes and reopens it
 * in the same tick), so a space's "Rooms" selection can outlive the space.
 */
export function roomSettingsNavView(args: {
    isMobile: boolean;
    isSpace: boolean;
    selectedTab: RoomSettingsTab | null;
    pluginTabs?: readonly RoomSettingsTabEntry[];
    auditLog?: boolean;
}): RoomSettingsNavView {
    const { isMobile, isSpace, selectedTab, pluginTabs, auditLog } = args;
    const visible = roomSettingsTabs({ isSpace, pluginTabs, auditLog }).some(
        (t) => t.id === selectedTab,
    );
    const tab = visible ? (selectedTab as RoomSettingsTab) : null;
    if (!isMobile) {
        return { mode: "desktop", tab: tab ?? DEFAULT_ROOM_SETTINGS_TAB };
    }
    if (tab === null) return { mode: "list" };
    return { mode: "detail", tab };
}
