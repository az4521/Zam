<script lang="ts">
    // Emoji confetti rising from a call participant while they play a
    // soundboard sound, so a lit speaking ring from the soundboard reads
    // differently from their voice. Sits in a `relative` parent and draws
    // over it; never takes pointer events. With reduced motion, one still
    // emoji badge instead.
    import { voiceCallState } from "$lib/stores/voiceCall.svelte";
    import { renderEmoji, isEmojiOnly } from "$lib/utils/twemoji";
    import { motionOK } from "$lib/utils/motionPreference";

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
    const emoji = $derived(mark?.emoji ?? FALLBACK_EMOJI);
    const html = $derived(
        isEmojiOnly(emoji)
            ? renderEmoji(emoji, "sound-confetti-twemoji")
            : null,
    );

    /** Spread, drift and delay for each piece; new for every play. */
    function pieces(n: number, r: number) {
        return Array.from({ length: n }, (_, i) => ({
            x:
                ((i + 0.5) / n - 0.5) * r * 1.2 +
                (Math.random() - 0.5) * r * 0.2,
            drift: (Math.random() - 0.5) * r * 0.5,
            rise: r * (0.9 + Math.random() * 0.5),
            spin: (Math.random() - 0.5) * 80,
            delay: Math.random() * 250,
            scale: 0.8 + Math.random() * 0.5,
        }));
    }
</script>

{#snippet glyph()}
    {#if html}
        <!-- twemoji output for a validated, emoji-only string -->
        <span
            class="sound-confetti-glyph"
            style:width="{size}px"
            style:height="{size}px">{@html html}</span
        >
    {:else}
        <span style:font-size="{size}px" style:line-height="{size}px"
            >{emoji}</span
        >
    {/if}
{/snippet}

{#if mark}
    {#key mark.seq}
        <span class="sound-confetti" aria-hidden="true">
            {#if motionOK()}
                {#each pieces(count, range) as p, i (i)}
                    <span
                        class="sound-confetti-piece"
                        style:--x="{p.x}px"
                        style:--drift="{p.drift}px"
                        style:--rise="{p.rise}px"
                        style:--spin="{p.spin}deg"
                        style:--scale={p.scale}
                        style:animation-delay="{p.delay}ms"
                        >{@render glyph()}</span
                    >
                {/each}
            {:else}
                <span class="sound-confetti-still">{@render glyph()}</span>
            {/if}
        </span>
    {/key}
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
        animation: sound-confetti-rise 1.4s ease-out forwards;
    }
    .sound-confetti-still {
        position: absolute;
        right: -4px;
        bottom: -4px;
        display: flex;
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
