<script lang="ts">
    // EmojiPicker on demand. Its module and emoji catalog load the first time
    // a picker opens and stay cached after that. Every prop passes through.
    import type { ComponentProps } from "svelte";
    import type EmojiPickerModule from "./EmojiPicker.svelte";
    import PickerPlaceholder from "./PickerPlaceholder.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import { lazyOnce } from "$lib/utils/lazyOnce";

    const loadEmojiPicker = lazyOnce(() => import("./EmojiPicker.svelte"));

    let props: ComponentProps<typeof EmojiPickerModule> = $props();
</script>

{#await loadEmojiPicker()}
    {#if interfaceState.isTouchscreen}
        <!-- The picker's own size, so the sheet does not grow once it loads. -->
        <div
            class="w-full flex flex-col rounded-t-xl bg-zam-backgroundSecondary border border-zam-divider"
            style="height: 50vh; height: 50dvh;"
        >
            <div class="px-3 pt-3 pb-2">
                <div class="field !h-[34px]"></div>
            </div>
            <PickerPlaceholder kind="emoji" />
        </div>
    {/if}
{:then { default: EmojiPicker }}
    <EmojiPicker {...props} />
{/await}
