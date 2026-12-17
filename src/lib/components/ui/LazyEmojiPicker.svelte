<script lang="ts">
    // EmojiPicker on demand. Its module and emoji catalog load the first time
    // a picker opens and stay cached after that. Every prop passes through.
    import type { ComponentProps } from "svelte";
    import type EmojiPickerModule from "./EmojiPicker.svelte";
    import { lazyOnce } from "$lib/utils/lazyOnce";

    const loadEmojiPicker = lazyOnce(() => import("./EmojiPicker.svelte"));

    let props: ComponentProps<typeof EmojiPickerModule> = $props();
</script>

{#await loadEmojiPicker() then { default: EmojiPicker }}
    <EmojiPicker {...props} />
{/await}
