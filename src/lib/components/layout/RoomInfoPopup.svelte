<script lang="ts">
    import type { Room } from "matrix-js-sdk";
    import { t } from "$lib/i18n";
    import { Settings, X } from "lucide-svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import type { ChannelIconKind } from "$lib/utils/bridgedChannels";
    import RoomInfoBody from "$lib/components/layout/RoomInfoBody.svelte";
    import { jumpIntent } from "$lib/utils/jumpIntent";
    import {
        loadRoomSettings,
        warmView,
    } from "$lib/components/layout/viewLoaders";

    interface Props {
        room: Room;
        roomName: string;
        topic: string | null;
        iconKind: ChannelIconKind;
        isMobile: boolean;
        /** Adds a "Room settings" button under the details. */
        onOpenSettings?: () => void;
        onClose: () => void;
        onShare?: (text: string) => void;
    }
    let {
        room,
        roomName,
        topic,
        iconKind,
        isMobile,
        onOpenSettings,
        onClose,
        onShare,
    }: Props = $props();

    function openSettings() {
        // Close first: settings takes over the same modal slot.
        onClose();
        onOpenSettings?.();
    }
</script>

{#snippet settingsButton()}
    {#if onOpenSettings}
        <div class="mt-3 border-t border-zam-divider pt-3">
            <button
                type="button"
                use:jumpIntent={() => warmView(loadRoomSettings)}
                onclick={openSettings}
                class="w-full flex items-center gap-3 rounded px-2 py-2 touch:py-3 text-start text-sm text-zam-textPrimary transition-colors hover:bg-hover"
            >
                <Settings size={20} class="flex-shrink-0 text-zam-textMuted" />
                <span class="flex-1 truncate">{t("roomList.roomSettings")}</span
                >
            </button>
        </div>
    {/if}
{/snippet}

<Portal>
    {#if isMobile}
        <BottomSheet {onClose}>
            <div class="px-4 pb-4 pt-1 max-h-[70vh] overflow-y-auto">
                <RoomInfoBody
                    {room}
                    {roomName}
                    {topic}
                    {iconKind}
                    {onShare}
                    onOpenSettings={onOpenSettings ? openSettings : undefined}
                />
                {@render settingsButton()}
            </div>
        </BottomSheet>
    {:else}
        <ModalDialog
            {onClose}
            labelledBy="room-info-title"
            panelClass="relative w-[min(440px,calc(100vw-2rem))] max-h-[80vh] overflow-y-auto bg-zam-backgroundSecondary rounded-lg shadow-xl p-5"
        >
            <button
                type="button"
                onclick={onClose}
                aria-label={t("common.close")}
                class="icon-button absolute top-3 end-3 p-1.5"
            >
                <X size={18} />
            </button>
            <RoomInfoBody
                {room}
                {roomName}
                {topic}
                {iconKind}
                {onShare}
                onOpenSettings={onOpenSettings ? openSettings : undefined}
            />
            {@render settingsButton()}
        </ModalDialog>
    {/if}
</Portal>
