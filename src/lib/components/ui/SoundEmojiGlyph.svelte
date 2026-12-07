<script lang="ts">
    // A soundboard sound's emoji, drawn the way a reaction is: a custom emoji
    // as its image, an emoji as twemoji, and any other text as text, cut off
    // when it is too long for the space.
    import QuickReactionGlyph from "$lib/components/messages/QuickReactionGlyph.svelte";
    import { isEmojiOnly } from "$lib/utils/twemoji";
    import { isCustomSoundEmoji, soundEmojiGlyph } from "$lib/utils/soundboard";

    interface Props {
        emoji: string;
        /** Edge length in CSS pixels. */
        size?: number;
        /** Widest a text emoji may grow, in CSS pixels. */
        maxTextWidth?: number;
    }
    let { emoji, size = 16, maxTextWidth = 96 }: Props = $props();

    const drawn = $derived(isCustomSoundEmoji(emoji) || isEmojiOnly(emoji));
</script>

{#if drawn}
    <QuickReactionGlyph item={soundEmojiGlyph(emoji)} {size} />
{:else}
    <span
        class="inline-block truncate align-bottom"
        style:font-size="{Math.round(size * 0.8)}px"
        style:line-height="{size}px"
        style:max-width="{maxTextWidth}px"
        title={emoji}>{emoji}</span
    >
{/if}
