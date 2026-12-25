<script lang="ts">
    import type { Snippet } from "svelte";
    import { ChevronRight } from "lucide-svelte";
    import type { IconComponent } from "$lib/utils/settingsIcons";

    interface Props {
        title: string;
        icon?: IconComponent;
        /** The current value, before the chevron. */
        value?: string | number;
        valueClass?: string;
        onclick: () => void;
        element?: HTMLButtonElement | null;
        /** Replaces the icon and the title. */
        children?: Snippet;
    }

    let {
        title,
        icon: Icon,
        value,
        valueClass = "text-zam-textMuted",
        onclick,
        element = $bindable(),
        children,
    }: Props = $props();
</script>

<!-- A row that opens a page. Goes into a .row-group. -->
<button
    bind:this={element}
    type="button"
    {onclick}
    class="w-full min-h-11 flex items-center gap-3 px-3 py-1.5 text-start text-sm text-zam-textPrimary active:brightness-125"
>
    {#if children}
        {@render children()}
    {:else}
        {#if Icon}
            <Icon size={20} class="flex-shrink-0 text-zam-textMuted" />
        {/if}
        <span class="flex-1 min-w-0 truncate">{title}</span>
    {/if}
    {#if value !== undefined}
        <span class="flex-shrink-0 max-w-[50%] truncate text-xs {valueClass}"
            >{value}</span
        >
    {/if}
    <ChevronRight
        size={16}
        aria-hidden="true"
        class="mirror:-scale-x-100 flex-shrink-0 text-zam-textMuted"
    />
</button>
