<script lang="ts">
    export type PickerKind = "emoji" | "sticker" | "gif";

    interface Props {
        kind: PickerKind;
        /** Leave out the row of categories, where the real one is already there. */
        gridOnly?: boolean;
    }

    let { kind, gridOnly = false }: Props = $props();

    const EMOJI_COLUMNS = 9;
    const EMOJI_ROWS = 7;
    const STICKER_COLUMNS = 4;
    const STICKER_ROWS = 4;
    const GIF_COLUMN_HEIGHTS = [
        [92, 130, 110],
        [134, 88, 120],
    ];
    const categoryCount = $derived(kind === "emoji" ? 9 : 4);
    const range = (length: number) => Array.from({ length }, (_, i) => i);
</script>

<!-- Grey shapes at the size and place of the picker content that is loading, so
     nothing moves when it arrives. -->
<div aria-hidden="true" class="flex-1 min-h-0 overflow-hidden">
    {#if !gridOnly}
        {#if kind === "gif"}
            <div class="h-9 px-2 pb-1.5 flex gap-1">
                <i class="shape flex-1 rounded"></i>
                <i class="shape flex-1 rounded"></i>
            </div>
        {:else}
            <div class="h-9 px-3 pt-1.5 flex gap-3.5">
                {#each range(categoryCount) as i (i)}
                    <i class="shape w-5 h-5 rounded-full"></i>
                {/each}
            </div>
        {/if}
    {/if}

    {#if kind === "emoji"}
        <div class="px-3 py-2"><i class="shape w-[130px] h-3 rounded"></i></div>
        <div
            class="grid gap-3.5 px-3 py-2"
            style="grid-template-columns: repeat({EMOJI_COLUMNS}, 1fr)"
        >
            {#each range(EMOJI_COLUMNS * EMOJI_ROWS) as i (i)}
                <i class="shape aspect-square rounded-full"></i>
            {/each}
        </div>
    {:else if kind === "sticker"}
        <div
            class="grid gap-2 px-3 py-2"
            style="grid-template-columns: repeat({STICKER_COLUMNS}, 1fr)"
        >
            {#each range(STICKER_COLUMNS * STICKER_ROWS) as i (i)}
                <i class="shape aspect-square rounded-lg"></i>
            {/each}
        </div>
    {:else}
        <div class="flex gap-1 px-2">
            {#each GIF_COLUMN_HEIGHTS as heights, column (column)}
                <div class="flex-1 flex flex-col gap-1">
                    {#each heights as height, i (i)}
                        <i class="shape rounded" style="height: {height}px"></i>
                    {/each}
                </div>
            {/each}
        </div>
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
