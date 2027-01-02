<script lang="ts">
    import { t, type MessageKey } from "$lib/i18n";
    import { placeBelow } from "$lib/actions/placeBelow";
    import Portal from "$lib/components/ui/Portal.svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import { focusTrap } from "$lib/actions/focusTrap";
    import { dismissOnOutsidePointer } from "$lib/actions/dismissOnOutsidePointer";
    import { jumpIntent } from "$lib/utils/jumpIntent";
    import {
        loadNotificationsPanel,
        loadPinnedMessagesPanel,
        loadRoomMediaPanel,
        loadRoomSettings,
        loadThreadsListPanel,
        loadWidgetsPanel,
        warmView,
    } from "$lib/components/layout/viewLoaders";
    import {
        roomHeaderMenuRows,
        type RoomHeaderMenuKey,
        type PluginHeaderMenuRow,
    } from "$lib/utils/roomHeaderMenu";
    import {
        MessageSquareText,
        Pin,
        Bell,
        Image,
        Users,
        AppWindow,
        LayoutGrid,
        Settings,
    } from "lucide-svelte";

    interface Props {
        /** `interfaceState.sidebar` — which panel is currently open. */
        activeSidebar: string | null;
        threadMentions: number;
        threadAnyUnread: boolean;
        pinnedCount: number;
        /** The room has widgets, or the user may add one (adds the row). */
        hasWidgets?: boolean;
        /** Live games in the room: a count badge on the Widgets row. */
        liveGames?: number;
        pluginRows?: PluginHeaderMenuRow[];
        onChoose: (key: RoomHeaderMenuKey) => void;
        onChoosePlugin?: (key: string) => void;
        /** Adds a "Room settings" row below the panels. */
        onOpenSettings?: () => void;
        onClose: () => void;
        /**
         * Desktop: the "⋯" button. The menu drops down from it instead of
         * rising as a bottom sheet.
         */
        anchor?: HTMLElement | null;
        /** Only these rows (the buttons that did not fit). All when absent. */
        keys?: ReadonlySet<string>;
    }
    let {
        activeSidebar,
        threadMentions,
        threadAnyUnread,
        pinnedCount,
        hasWidgets = false,
        liveGames = 0,
        pluginRows = [],
        onChoose,
        onChoosePlugin,
        onOpenSettings,
        onClose,
        anchor = null,
        keys,
    }: Props = $props();

    const rows = $derived(
        roomHeaderMenuRows({
            activeSidebar,
            threadMentions,
            threadAnyUnread,
            pinnedCount,
            hasWidgets,
            liveGames,
        }).filter((r) => !keys || keys.has(r.key)),
    );
    const plugins = $derived(
        pluginRows.filter((r) => !keys || keys.has(r.key)),
    );

    // The same lucide outline icons the desktop header buttons use, so the two
    // layouts read as the same controls.
    const ICONS: Record<RoomHeaderMenuKey, typeof Pin> = {
        threads: MessageSquareText,
        pinned: Pin,
        notifications: Bell,
        media: Image,
        members: Users,
        widgets: LayoutGrid,
    };

    // The panel each row opens. The member list loads with the room itself.
    const LOADERS: Partial<Record<RoomHeaderMenuKey, () => Promise<unknown>>> =
        {
            threads: loadThreadsListPanel,
            pinned: loadPinnedMessagesPanel,
            notifications: loadNotificationsPanel,
            media: loadRoomMediaPanel,
            widgets: loadWidgetsPanel,
        };

    function warmRow(key: RoomHeaderMenuKey) {
        const load = LOADERS[key];
        if (load) warmView(load);
    }

    // What each row's badge is counting, for screen readers. The visible pill
    // is a bare number, which on its own announces as "Threads, 3".
    // Partial: the widgets row announces its live games from the real count
    // (see badgeAnnouncement), so it has no noun here.
    const BADGE_NOUNS: Partial<Record<RoomHeaderMenuKey, MessageKey>> = {
        threads: "roomHeaderOverflowMenu.badgeThreads",
        pinned: "roomHeaderOverflowMenu.badgePinned",
        notifications: "roomHeaderOverflowMenu.badgeNotifications",
        media: "roomHeaderOverflowMenu.badgeMedia",
        members: "roomHeaderOverflowMenu.badgeMembers",
    };

    // `badge` is pill *text*, not a count: the model caps it at "99+", so the
    // only value that is ever singular is the literal "1". Comparing the string
    // keeps "99+" out of Number() (which would yield NaN) without needing to
    // parse anything.
    function badgeAnnouncement(key: RoomHeaderMenuKey, badge: string): string {
        if (key === "widgets") {
            return t("widgets.liveGamesCount", { count: liveGames });
        }
        const noun = BADGE_NOUNS[key];
        if (!noun) return badge;
        // The plural form is picked from the count; `badge` is shown as-is so
        // the "99+" cap survives into the announcement.
        return t(noun, {
            count: badge === "1" ? 1 : 2,
            badge,
        });
    }

    // The threads pill keeps `bg-zam-danger` because it counts unread
    // *mentions* — the same thing the desktop threads badge paints red. Every
    // other row's badge is a neutral total (pinned messages are not urgent), so
    // it gets a plain chip: `divider` reads as a raised surface against the
    // sheet's `backgroundTertiary` in both themes, and `textPrimary` on it
    // clears WCAG AA in both without depending on how bright `textMuted` is.
    const BADGE_CLASSES: Record<RoomHeaderMenuKey, string> = {
        threads: "bg-zam-danger text-white",
        pinned: "bg-zam-divider text-zam-textPrimary",
        notifications: "bg-zam-divider text-zam-textPrimary",
        media: "bg-zam-divider text-zam-textPrimary",
        members: "bg-zam-divider text-zam-textPrimary",
        // Live games: the accent marks them as something happening now.
        widgets: "bg-zam-accent text-white",
    };

    function choose(key: RoomHeaderMenuKey) {
        // Close this sheet FIRST, mirroring ComposerActionsMenu. These keys
        // open a *sidebar*, which `closeModal` never touches, but openSettings
        // below claims the single modal slot, which closing afterwards would
        // immediately tear back down.
        onClose();
        onChoose(key);
    }

    function choosePlugin(key: string) {
        onClose();
        onChoosePlugin?.(key);
    }

    function openSettings() {
        onClose();
        onOpenSettings?.();
    }
</script>

{#snippet items(menuClass: string)}
    <div
        role="menu"
        aria-label={t("roomHeaderOverflowMenu.moreRoomOptions")}
        class={menuClass}
    >
        {#each rows as row (row.key)}
            {@const Icon = ICONS[row.key]}
            <!--
              menuitemcheckbox, not menuitem: each row toggles a panel, and
              `aria-checked` is what carries "this one is open" to anything
              that cannot see the accent colour (WCAG 1.4.1).
            -->
            <button
                role="menuitemcheckbox"
                aria-checked={row.active}
                use:jumpIntent={() => warmRow(row.key)}
                onclick={() => choose(row.key)}
                class="w-full flex items-center gap-3 px-4 {anchor
                    ? 'py-2'
                    : 'py-3'} text-start text-sm transition-colors hover:bg-hover {row.active
                    ? 'text-zam-accent'
                    : 'text-zam-textPrimary'}"
            >
                <Icon
                    size={20}
                    class="flex-shrink-0 {row.active
                        ? 'text-zam-accent'
                        : 'text-zam-textMuted'}"
                />
                <span class="flex-1 truncate">{row.label}</span>
                <!--
                  The pill and the dot are both hidden from assistive tech
                  and re-announced by an adjacent sr-only span: `aria-label`
                  is not valid on a generic-role span (it only ever worked
                  here by accident), and an unlabelled "3" says nothing
                  about what was counted.
                -->
                {#if row.badge}
                    <span
                        aria-hidden="true"
                        class="flex-shrink-0 {BADGE_CLASSES[
                            row.key
                        ]} text-[10px] leading-none font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center"
                        >{row.badge}</span
                    >
                    <span class="sr-only"
                        >{badgeAnnouncement(row.key, row.badge)}</span
                    >
                {:else if row.dot}
                    <span
                        aria-hidden="true"
                        class="flex-shrink-0 w-2 h-2 rounded-full bg-zam-accent"
                    ></span>
                    <span class="sr-only"
                        >{t("roomHeaderOverflowMenu.unread")}</span
                    >
                {/if}
            </button>
        {/each}
        {#each plugins as row (row.key)}
            <button
                role="menuitemcheckbox"
                aria-checked={row.active}
                onclick={() => choosePlugin(row.key)}
                class="w-full flex items-center gap-3 px-4 {anchor
                    ? 'py-2'
                    : 'py-3'} text-start text-sm transition-colors hover:bg-hover {row.active
                    ? 'text-zam-accent'
                    : 'text-zam-textPrimary'}"
            >
                <AppWindow
                    size={20}
                    class="flex-shrink-0 {row.active
                        ? 'text-zam-accent'
                        : 'text-zam-textMuted'}"
                />
                <span class="flex-1 truncate">{row.label}</span>
            </button>
        {/each}
        {#if onOpenSettings}
            <!-- Opens a dialog instead of toggling a panel, so it is a plain
                 menuitem, set apart from the rows above. -->
            <div role="separator" class="my-1 h-px bg-zam-divider"></div>
            <button
                role="menuitem"
                use:jumpIntent={() => warmView(loadRoomSettings)}
                onclick={openSettings}
                class="w-full flex items-center gap-3 px-4 {anchor
                    ? 'py-2'
                    : 'py-3'} text-start text-sm text-zam-textPrimary transition-colors hover:bg-hover"
            >
                <Settings size={20} class="flex-shrink-0 text-zam-textMuted" />
                <span class="flex-1 truncate">{t("roomList.roomSettings")}</span
                >
            </button>
        {/if}
    </div>
{/snippet}

<Portal>
    {#if anchor}
        <div
            use:placeBelow={anchor}
            use:focusTrap={{ onEscape: onClose }}
            use:dismissOnOutsidePointer={{ onDismiss: onClose, ignore: anchor }}
            class="fixed z-50 min-w-56 max-w-80 overflow-y-auto rounded-lg border border-zam-divider bg-zam-backgroundTertiary py-1 shadow-xl"
        >
            {@render items("")}
        </div>
    {:else}
        <BottomSheet {onClose}>
            {@render items("pb-1")}
        </BottomSheet>
    {/if}
</Portal>
