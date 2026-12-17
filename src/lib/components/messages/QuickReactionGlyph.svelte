<script lang="ts">
    import { tokenSafeSrc } from "$lib/stores/mediaAuth.svelte";
    // One recently used emoji, drawn the way reactions are: a custom emoji as
    // its image, a standard one as twemoji. Used by the quick-reaction buttons
    // in the desktop hover bar and the touch actions sheet.
    import { mxcToHttp } from "$lib/matrix/client";
    import { renderEmoji, isEmojiOnly } from "$lib/utils/twemoji";
    import type { RecentEmoji } from "$lib/utils/recentEmoji";
    import { EMOJI_THUMB_SIZE } from "$lib/utils/pickerThumbCache";

    interface Props {
        item: RecentEmoji;
        /** Edge length in CSS pixels. */
        size?: number;
    }
    let { item, size = 16 }: Props = $props();

    const imgSrc = $derived(
        item.kind === "custom"
            ? // Small sizes (<= 96) come back as a square crop; see EMOJI_THUMB_SIZE.
              mxcToHttp(item.url, EMOJI_THUMB_SIZE, EMOJI_THUMB_SIZE, "scale")
            : null,
    );
</script>

{#if imgSrc}
    <img
        src={tokenSafeSrc(imgSrc)}
        alt=""
        class="object-contain"
        style:width="{size}px"
        style:height="{size}px"
    />
{:else if item.kind === "custom"}
    <span class="text-xs text-zam-textMuted truncate">:{item.shortcode}:</span>
{:else if isEmojiOnly(item.emoji)}
    <!-- Recent entries are validated (parseRecentEmoji rejects markup
         characters) and isEmojiOnly holds, so this is twemoji output only. -->
    <span
        class="quick-reaction-glyph flex items-center justify-center"
        style:width="{size}px"
        style:height="{size}px"
        >{@html renderEmoji(item.emoji, "quick-reaction-twemoji")}</span
    >
{:else}
    <span style:font-size="{size}px" style:line-height="{size}px"
        >{item.emoji}</span
    >
{/if}

<style>
    .quick-reaction-glyph :global(.quick-reaction-twemoji) {
        width: 100%;
        height: 100%;
        object-fit: contain;
    }
</style>
