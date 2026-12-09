<script lang="ts">
    import { t } from "$lib/i18n";
    import { onDestroy } from "svelte";
    import { AudioLines, Check, Plus, Square, Play } from "lucide-svelte";
    import { SoundPlayer } from "$lib/audio/soundPlayer.svelte";
    import SoundEmojiGlyph from "$lib/components/ui/SoundEmojiGlyph.svelte";
    import {
        hasUserSound,
        importSoundsToUserPack,
    } from "$lib/matrix/soundboard";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";
    import type { SoundMessage } from "$lib/utils/soundMessage";
    import { soundNameFromText } from "$lib/utils/soundboard";

    interface Props {
        sound: SoundMessage;
    }
    let { sound }: Props = $props();

    // svelte-ignore state_referenced_locally
    const player = new SoundPlayer(sound.mxcUrl);
    onDestroy(() => player.destroy());

    /** Already in the user's own pack, so no add button. */
    const mine = $derived.by(() => {
        void roomsState.roomsTick;
        return hasUserSound(sound.mxcUrl);
    });
    let adding = $state(false);

    async function addToMine() {
        if (adding || mine) return;
        adding = true;
        try {
            const [added] = await importSoundsToUserPack([
                {
                    name: soundNameFromText(sound.name) || "sound",
                    mxcUrl: sound.mxcUrl,
                    info: sound.info,
                    ...(sound.emoji ? { emoji: sound.emoji } : {}),
                },
            ]);
            roomsState.roomsTick++;
            if (added) {
                showToast(t("soundMessage.added", { name: added }), {
                    tone: "accent",
                });
            }
        } catch {
            showErrorToast(t("soundboard.copyFailed"));
        } finally {
            adding = false;
        }
    }
</script>

<div
    class="flex items-center gap-3 p-3 bg-zam-backgroundTertiary rounded-lg mt-1 max-w-sm w-full"
    data-sound-message
>
    <span
        class="flex h-8 w-8 flex-shrink-0 items-center justify-center text-zam-textPrimary"
        aria-hidden="true"
    >
        {#if sound.emoji}
            <SoundEmojiGlyph emoji={sound.emoji} size={24} maxTextWidth={32} />
        {:else}
            <AudioLines size={22} />
        {/if}
    </span>
    <div class="flex-1 min-w-0">
        <p class="text-zam-textPrimary text-sm font-medium truncate">
            {sound.name}
        </p>
        <div
            class="mt-1.5 h-1 rounded-full bg-zam-backgroundSecondary overflow-hidden"
            role="progressbar"
            aria-label={t("soundMessage.label")}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={Math.round(player.progress * 100)}
        >
            <div
                class="h-full bg-zam-accent"
                style="width: {player.progress * 100}%"
            ></div>
        </div>
    </div>
    <button
        type="button"
        onclick={() => player.toggle()}
        disabled={player.loading}
        class="w-8 h-8 rounded-full bg-zam-accent flex-shrink-0 flex items-center justify-center text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zam-accent"
        aria-label={t(
            player.playing ? "soundMessage.stop" : "soundMessage.play",
            { name: sound.name },
        )}
        title={t(player.playing ? "soundMessage.stop" : "soundMessage.play", {
            name: sound.name,
        })}
    >
        {#if player.playing}
            <Square size={12} fill="currentColor" />
        {:else}
            <Play size={14} fill="currentColor" class="ms-0.5" />
        {/if}
    </button>
    {#if mine}
        <span
            class="p-1.5 text-zam-textMuted flex-shrink-0"
            title={t("soundMessage.alreadyMine")}
            aria-label={t("soundMessage.alreadyMine")}
        >
            <Check size={16} />
        </span>
    {:else}
        <button
            type="button"
            onclick={addToMine}
            disabled={adding}
            class="p-1.5 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors flex-shrink-0 disabled:opacity-40"
            title={t("soundMessage.addToMine", { name: sound.name })}
            aria-label={t("soundMessage.addToMine", { name: sound.name })}
        >
            <Plus size={16} />
        </button>
    {/if}
</div>
