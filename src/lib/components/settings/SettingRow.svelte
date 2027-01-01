<script lang="ts">
    import type { Snippet } from "svelte";

    interface Props {
        title: string;
        /** One short line below the title. */
        hint?: string;
        /** Extra lines below the hint, such as a warning. */
        details?: Snippet;
        /** `data-setting-anchor`, which settings search scrolls to. */
        anchor?: string;
        /** Id of the control, when the title should be its `<label>`. */
        controlId?: string;
        /** Put the control below the text on phones, for wide controls. */
        stacked?: boolean;
        /** Give the control the room the title leaves, for sliders. */
        wideControl?: boolean;
        /** A setting that belongs to the one above it. */
        nested?: boolean;
        /** The control at the end of the row. */
        children?: Snippet;
    }

    let {
        title,
        hint,
        details,
        anchor,
        controlId,
        stacked = false,
        wideControl = false,
        nested = false,
        children,
    }: Props = $props();
</script>

<!-- Neighbouring rows form a group by themselves; see .setting-row in app.css. -->
<div
    data-setting-anchor={anchor}
    class="setting-row {stacked ? 'setting-row-stacked' : ''} {nested
        ? 'ps-6 md:ps-7'
        : ''}"
>
    <div class={wideControl ? "flex-shrink-0 max-w-[50%]" : "flex-1 min-w-0"}>
        {#if controlId}
            <label for={controlId} class="block text-sm text-zam-textPrimary"
                >{title}</label
            >
        {:else}
            <p class="text-sm text-zam-textPrimary">{title}</p>
        {/if}
        {#if hint}
            <p class="text-xs text-zam-textMuted">{hint}</p>
        {/if}
        {@render details?.()}
    </div>
    {@render children?.()}
</div>
