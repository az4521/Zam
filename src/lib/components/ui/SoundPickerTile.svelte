<script lang="ts">
    import { t } from "$lib/i18n";
    import { onDestroy } from "svelte";
    import { AudioLines, Play, Square } from "lucide-svelte";
    import { SoundPlayer } from "$lib/audio/soundPlayer.svelte";
    import SoundEmojiGlyph from "$lib/components/ui/SoundEmojiGlyph.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import type { Sound } from "$lib/utils/soundboard";

    interface Props {
        sound: Sound;
        onSend: (sound: Sound) => void;
    }
    let { sound, onSend }: Props = $props();

    // One player per tile; it downloads the clip only on the first preview.
    // svelte-ignore state_referenced_locally
    const player = new SoundPlayer(sound.mxcUrl);
    onDestroy(() => player.destroy());
</script>

<div class="relative group min-w-0">
    <button
        type="button"
        onclick={() => onSend(sound)}
        title={sound.body ?? sound.name}
        aria-label={t("soundPicker.send", { name: sound.name })}
        class="flex w-full min-w-0 flex-col items-center gap-1 px-1 py-2 rounded bg-zam-backgroundSecondary hover:bg-zam-accent hover:text-white text-zam-textPrimary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zam-accent"
    >
        <span
            class="flex h-7 items-center justify-center leading-none"
            aria-hidden="true"
        >
            {#if sound.emoji}
                <SoundEmojiGlyph
                    emoji={sound.emoji}
                    size={26}
                    maxTextWidth={56}
                />
            {:else}
                <AudioLines size={22} />
            {/if}
        </span>
        <span
            class="max-w-full truncate text-[11px] leading-tight"
            aria-hidden="true">{sound.name}</span
        >
    </button>
    <button
        type="button"
        onclick={() => player.toggle()}
        aria-label={t(
            player.playing ? "soundMessage.stop" : "soundPicker.preview",
            { name: sound.name },
        )}
        title={t(player.playing ? "soundMessage.stop" : "soundPicker.preview", {
            name: sound.name,
        })}
        class="absolute -top-1 -end-1 flex h-5 w-5 items-center justify-center rounded-full border border-zam-divider bg-zam-backgroundTertiary text-zam-textPrimary shadow transition-opacity focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zam-accent disabled:opacity-50 {player.playing ||
        interfaceState.isTouchscreen
            ? 'opacity-100'
            : 'opacity-0 group-hover:opacity-100'}"
        disabled={player.loading}
    >
        {#if player.playing}
            <Square size={9} fill="currentColor" />
        {:else}
            <Play size={10} fill="currentColor" />
        {/if}
    </button>
</div>
