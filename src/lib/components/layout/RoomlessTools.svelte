<script lang="ts">
    // Header buttons that work without a room, for the screens shown when none
    // is open: message search and the notifications list. Rooms have their own
    // in the header (MessageArea).
    import { Bell, Search } from "lucide-svelte";
    import { t } from "$lib/i18n";
    import { searchState } from "$lib/stores/search.svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { jumpIntent } from "$lib/utils/jumpIntent";
    import {
        loadMessageSearchPanel,
        loadRoomlessNotifications,
        warmView,
    } from "$lib/components/layout/viewLoaders";
    import {
        closeSidebar,
        interfaceState,
        openGlobalSearch,
        openSidebar,
    } from "$lib/stores/interface.svelte";

    let {
        search = "icon",
    }: {
        /** How to show search; "none" on the search page itself. */
        search?: "icon" | "label" | "none";
    } = $props();

    const notificationsOpen = $derived(
        interfaceState.sidebar === "notifications",
    );

    function startSearch() {
        openGlobalSearch(roomsState.activeSpaceId ?? undefined);
    }

    function toggleNotifications() {
        if (notificationsOpen) closeSidebar();
        else openSidebar("notifications", () => {});
    }
</script>

<div class="ms-auto shrink-0 flex items-center gap-2">
    {#if search !== "none" && !searchState.unsupported}
        {#if search === "label"}
            <button
                type="button"
                use:jumpIntent={() => warmView(loadMessageSearchPanel)}
                onclick={startSearch}
                class="button button-secondary shrink-0"
            >
                <Search size={16} />
                {t("roomList.searchMessages")}
            </button>
        {:else}
            <button
                type="button"
                use:jumpIntent={() => warmView(loadMessageSearchPanel)}
                onclick={startSearch}
                title={t("messageArea.searchMessages")}
                aria-label={t("messageArea.searchMessages")}
                class="icon-button p-1.5"
            >
                <Search size={20} />
            </button>
        {/if}
    {/if}
    <button
        type="button"
        use:jumpIntent={() => warmView(loadRoomlessNotifications)}
        onclick={toggleNotifications}
        aria-pressed={notificationsOpen}
        title={t("messageArea.notificationsInbox")}
        aria-label={t("messageArea.notificationsInbox")}
        class="p-1.5 rounded transition-colors {notificationsOpen
            ? 'text-zam-accent bg-zam-messageHover'
            : 'text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover'}"
    >
        <Bell size={20} />
    </button>
</div>
