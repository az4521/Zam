<script lang="ts">
    // Emoji confetti rising from a call participant while they play a
    // soundboard sound, so a lit speaking ring from the soundboard reads
    // differently from their voice. Sits in a `relative` parent and draws
    // over it; never takes pointer events. With reduced motion, one still
    // emoji badge instead.
    import { voiceCallState } from "$lib/stores/voiceCall.svelte";
    import { renderEmoji, isEmojiOnly } from "$lib/utils/twemoji";
    import { motionOK } from "$lib/utils/motionPreference";
    import { mxcToHttp } from "$lib/matrix/client";
    import { isCustomSoundEmoji } from "$lib/utils/soundboard";
    import { EMOJI_THUMB_SIZE } from "$lib/utils/pickerThumbCache";
    import { confettiPieces } from "$lib/utils/soundConfetti";

    interface Props {
        userId: string;
        /** Emoji edge length in CSS pixels. */
        size?: number;
        /** How many pieces per play. */
        count?: number;
        /** How far the pieces travel, in CSS pixels. */
        range?: number;
    }
    let { userId, size = 14, count = 6, range = 36 }: Props = $props();

    /** Shown for a sound that has no emoji of its own. */
    const FALLBACK_EMOJI = "🎵";

    const mark = $derived(voiceCallState.soundPlays[userId] ?? null);
    const bursts = $derived(voiceCallState.soundConfetti[userId] ?? []);

    interface BurstVisual {
        emoji: string;
        isCustom: boolean;
        imgSrc: string | null;
        html: string | null;
    }

    function burstVisual(rawEmoji: string | null): BurstVisual {
        const emoji = rawEmoji ?? FALLBACK_EMOJI;
        const isCustom = isCustomSoundEmoji(emoji);
        return {
            emoji,
            isCustom,
            imgSrc: isCustom
                ? mxcToHttp(emoji, EMOJI_THUMB_SIZE, EMOJI_THUMB_SIZE, "scale")
                : null,
            html:
                !isCustom && isEmojiOnly(emoji)
                    ? renderEmoji(emoji, "sound-confetti-twemoji")
                    : null,
        };
    }
</script>

{#snippet glyph(visual: BurstVisual)}
    {#if visual.imgSrc}
        <img
            src={visual.imgSrc}
            alt=""
            class="object-contain"
            style:width="{size}px"
            style:height="{size}px"
        />
    {:else if visual.isCustom}
        <span style:font-size="{size}px" style:line-height="{size}px"
            >{FALLBACK_EMOJI}</span
        >
    {:else if visual.html}
        <!-- twemoji output for a validated, emoji-only string -->
        <span
            class="sound-confetti-glyph"
            style:width="{size}px"
            style:height="{size}px">{@html visual.html}</span
        >
    {:else}
        <span
            class="sound-confetti-text"
            style:font-size="{size}px"
            style:line-height="{size}px"
            style:max-width="{size * 6}px">{visual.emoji}</span
        >
    {/if}
{/snippet}

{#if motionOK()}
    {#each bursts as burst (burst.seq)}
        {@const visual = burstVisual(burst.emoji)}
        <span class="sound-confetti" aria-hidden="true">
            {#each confettiPieces(burst.seq, count, range) as p, i (i)}
                <span
                    class="sound-confetti-piece"
                    style:--x="{p.x}px"
                    style:--drift="{p.drift}px"
                    style:--rise="{p.rise}px"
                    style:--spin="{p.spin}deg"
                    style:--scale={p.scale}
                    style:animation-delay="{p.delay}ms"
                    >{@render glyph(visual)}</span
                >
            {/each}
        </span>
    {/each}
{:else if mark}
    {@const visual = burstVisual(mark.emoji)}
    <span class="sound-confetti" aria-hidden="true">
        <span class="sound-confetti-still">{@render glyph(visual)}</span>
    </span>
{/if}

<style>
    .sound-confetti {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 2;
    }
    .sound-confetti-piece {
        position: absolute;
        left: 50%;
        top: 50%;
        display: flex;
        opacity: 0;
        transform: translate(-50%, -50%);
        /* Duration matches CONFETTI_ANIMATION_MS in utils/soundConfetti.ts. */
        animation: sound-confetti-rise 1.4s ease-out forwards;
    }
    .sound-confetti-still {
        position: absolute;
        right: -4px;
        bottom: -4px;
        display: flex;
    }
    .sound-confetti-text {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .sound-confetti-glyph {
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .sound-confetti-glyph :global(.sound-confetti-twemoji) {
        width: 100%;
        height: 100%;
        object-fit: contain;
    }
    @keyframes sound-confetti-rise {
        0% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(0.4) rotate(0deg);
        }
        15% {
            opacity: 1;
            transform: translate(
                    calc(-50% + var(--x) * 0.3),
                    calc(-50% - var(--rise) * 0.2)
                )
                scale(var(--scale)) rotate(calc(var(--spin) * 0.2));
        }
        100% {
            opacity: 0;
            transform: translate(
                    calc(-50% + var(--x) + var(--drift)),
                    calc(-50% - var(--rise))
                )
                scale(var(--scale)) rotate(var(--spin));
        }
    }
</style>
