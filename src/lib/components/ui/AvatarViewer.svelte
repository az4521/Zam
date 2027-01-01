<script lang="ts">
    // A room or person's picture, full size, over whatever opened it. It takes
    // the sheet layer, not the modal slot: claiming that would close the card
    // or settings underneath.
    import { onMount } from "svelte";
    import { t } from "$lib/i18n";
    import { X } from "lucide-svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import { focusTrap } from "$lib/actions/focusTrap";
    import { getDirectRoomIds } from "$lib/matrix/client";
    import { accountsState } from "$lib/stores/accounts.svelte";
    import { clearSheetIfOwner, openSheet } from "$lib/stores/interface.svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import { streamerBlursAvatar } from "$lib/utils/streamerPrivacy";

    interface Props {
        src: string;
        alt: string;
        /** Whose picture it is (a user or room ID), for streamer mode. */
        id: string;
        onClose: () => void;
    }
    let { src, alt, id, onClose }: Props = $props();

    // Escape and the back button close the picture before what is under it.
    onMount(() => {
        const close = () => onClose();
        openSheet(close);
        return () => clearSheetIfOwner(close);
    });

    // Blurred in streamer mode like the small picture that was tapped.
    const blurred = $derived(
        streamerBlursAvatar(id, {
            streamerMode: settingsState.streamerMode,
            ownUserIds: new Set(
                accountsState.registry.accounts.map((a) => a.userId),
            ),
            isDmRoom: (roomId) => (
                void roomsState.roomsTick,
                getDirectRoomIds().has(roomId)
            ),
        }),
    );
</script>

<Portal>
    <div
        class="fixed inset-0 z-[9998] flex items-center justify-center p-6"
        role="dialog"
        aria-modal="true"
        aria-label={alt}
        use:focusTrap={{ onEscape: onClose }}
    >
        <button
            type="button"
            tabindex="-1"
            aria-label={t("common.close")}
            onclick={onClose}
            class="absolute inset-0 w-full h-full cursor-default bg-black/80"
        ></button>
        <img
            {src}
            {alt}
            style:filter={blurred ? "blur(4rem)" : undefined}
            class="relative w-[min(32rem,90vw,80dvh)] aspect-square object-contain rounded-lg shadow-2xl"
        />
        <button
            type="button"
            onclick={onClose}
            aria-label={t("common.close")}
            title={t("common.close")}
            class="absolute top-[max(1rem,env(safe-area-inset-top,0px))] end-4 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
        >
            <X size={22} />
        </button>
    </div>
</Portal>
