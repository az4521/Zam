<script lang="ts">
    // The notifications panel on screens without a room: a side column on
    // desktop, a drawer over the page on mobile. Shares the sidebar slot with
    // MessageArea's panels, so Escape and back close it.
    import { fade } from "svelte/transition";
    import NotificationsPanel from "$lib/components/layout/NotificationsPanel.svelte";
    import {
        closeGlobalSearch,
        closeSidebar,
        interfaceState,
    } from "$lib/stores/interface.svelte";
    import { motionOK } from "$lib/utils/motionPreference";

    const fadeOptions = { duration: motionOK() ? 150 : 0 };

    // The panel only closes itself after opening a message. The search page
    // must go too: it stays put when the message is in the room behind it.
    function onOpened() {
        closeSidebar();
        closeGlobalSearch();
    }
</script>

{#if interfaceState.isMobile}
    <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
    <div
        class="absolute inset-0 z-30 bg-black/50"
        transition:fade={fadeOptions}
        onclick={closeSidebar}
    ></div>
    <div
        class="absolute inset-y-0 end-0 z-40 w-[min(320px,calc(100%_-_48px))] pt-safe pb-safe bg-zam-backgroundSecondary shadow-2xl"
        transition:fade={fadeOptions}
    >
        <NotificationsPanel onClose={onOpened} onJumpTo={() => {}} />
    </div>
{:else}
    <NotificationsPanel onClose={onOpened} onJumpTo={() => {}} />
{/if}
