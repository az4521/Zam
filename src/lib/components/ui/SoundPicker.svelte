<script lang="ts">
    import { t } from "$lib/i18n";
    import { getRoom } from "$lib/matrix/client";
    import { getAvailableSoundPacks } from "$lib/matrix/soundboard";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import SoundPickerTile from "$lib/components/ui/SoundPickerTile.svelte";
    import type { Sound } from "$lib/utils/soundboard";
    import { AudioLines } from "lucide-svelte";

    interface Props {
        roomId: string;
        /** Send the sound. The picker closes itself right after. */
        onSelect: (sound: Sound) => void;
        onClose: () => void;
    }
    let { roomId, onSelect, onClose }: Props = $props();

    // The packs this room offers: the user's own, the global ones, then the
    // room's and its spaces' (see getAvailableSoundPacks).
    const packs = $derived.by(() => {
        void roomsState.roomsTick;
        return getAvailableSoundPacks(getRoom(roomId));
    });

    function pick(sound: Sound) {
        onSelect(sound);
        onClose();
    }
</script>

<div
    class="{interfaceState.isTouchscreen
        ? 'w-full rounded-t-2xl'
        : 'w-80 rounded-lg'} relative bg-zam-backgroundSecondary border border-zam-divider shadow-2xl flex flex-col"
    style={interfaceState.isTouchscreen
        ? "height: 50vh; height: 50dvh;"
        : "max-height: min(28rem, 60vh);"}
    role="dialog"
    aria-label={t("common.sounds")}
>
    {#if packs.length === 0}
        <div
            class="flex-1 flex flex-col items-center justify-center gap-3 text-center py-8 px-4"
        >
            <AudioLines size={28} class="text-zam-textMuted" />
            <p class="text-zam-textMuted text-sm">{t("soundPicker.empty")}</p>
        </div>
    {:else}
        <div class="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-3">
            {#each packs as pack (pack.id)}
                <section class="space-y-1.5">
                    <h3
                        class="text-xs text-zam-textMuted uppercase font-semibold tracking-wide truncate"
                    >
                        {pack.name}
                    </h3>
                    <div class="grid grid-cols-4 gap-1.5">
                        {#each pack.sounds as sound (sound.name)}
                            <SoundPickerTile {sound} onSend={pick} />
                        {/each}
                    </div>
                </section>
            {/each}
        </div>
    {/if}
</div>
