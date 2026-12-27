<script lang="ts">
    import LoadingMessage from "$lib/components/ui/LoadingMessage.svelte";

    export type PickerKind = "emoji" | "sticker" | "gif";

    interface Props {
        kind: PickerKind;
        /** Leave out the row of categories, where the real one is already there. */
        gridOnly?: boolean;
    }

    let { kind, gridOnly = false }: Props = $props();

    const EMOJI_COUNT = 63;
    const STICKER_COLUMNS = 4;
    const STICKER_ROWS = 4;
    const categoryCount = $derived(kind === "emoji" ? 9 : 4);
    const range = (length: number) => Array.from({ length }, (_, i) => i);
</script>

<!-- Grey shapes at the size and place of the picker content that is loading, so
     nothing moves when it arrives. GIFs only get a line of text: big grey blocks
     look worse than an empty grid. -->
<div aria-hidden={kind !== "gif"} class="flex-1 min-h-0 overflow-hidden">
    {#if !gridOnly && kind !== "gif"}
        <div class="h-9 px-3.5 pt-1.5 flex gap-3.5 zam-sk-blur">
            {#each range(categoryCount) as i (i)}
                <i class="shape w-5 h-5 rounded-full"></i>
            {/each}
        </div>
    {/if}

    {#if kind === "emoji"}
        <div class="px-3 py-2 zam-sk-blur">
            <i class="shape w-[130px] h-3 rounded"></i>
        </div>
        <div
            class="grid gap-3.5 px-3 py-2 zam-sk-blur"
            style="grid-template-columns: repeat(auto-fill, minmax(30px, 1fr))"
        >
            {#each range(EMOJI_COUNT) as i (i)}
                <i class="shape aspect-square rounded-full"></i>
            {/each}
        </div>
    {:else if kind === "sticker"}
        <div
            class="grid gap-2 px-3 py-2 zam-sk-blur"
            style="grid-template-columns: repeat({STICKER_COLUMNS}, 1fr)"
        >
            {#each range(STICKER_COLUMNS * STICKER_ROWS) as i (i)}
                <i class="shape aspect-square rounded-lg"></i>
            {/each}
        </div>
    {:else}
        <LoadingMessage size="xs" class="justify-center py-3" />
    {/if}
</div>

<style>
    /* Theme colours are CSS variables, which Tailwind can't give an alpha. */
    .shape {
        display: block;
        background-color: var(--zam-text-muted);
        opacity: 0.15;
    }
</style>
