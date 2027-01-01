<script lang="ts" generics="T">
    import type { Snippet } from "svelte";
    import {
        Check,
        ChevronDown,
        ChevronRight,
        ChevronsUpDown,
    } from "lucide-svelte";
    import LayerSheet from "$lib/components/ui/LayerSheet.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import {
        chooseOption,
        readSelectOptions,
        selectedOptionLabel,
        type SheetOptionGroup,
    } from "$lib/utils/selectOptions";

    interface Props {
        /** Names the control, and titles the sheet on phones. */
        label: string;
        value: T;
        onchange?: (
            event: Event & { currentTarget: HTMLSelectElement },
        ) => void;
        id?: string;
        disabled?: boolean;
        /** `field` looks like a text field. `row` goes at the end of a SettingRow:
         *  the value and a chevron without a box, and on phones a tap anywhere on
         *  the row opens it. `inline` is the same without the row on phones, and a
         *  field on desktop. */
        variant?: "field" | "row" | "inline";
        /** Extra classes for the field. */
        class?: string;
        /** The `<option>` elements. */
        children: Snippet;
    }

    let {
        label,
        value = $bindable(),
        onchange,
        id,
        disabled = false,
        variant = "field",
        class: className = "",
        children,
    }: Props = $props();

    const desktopRow = $derived(variant === "row" && !interfaceState.isMobile);

    let select = $state<HTMLSelectElement>();
    let currentLabel = $state("");
    let groups = $state<SheetOptionGroup[] | null>(null);

    // Options come and go (devices, packs), so the shown label follows the DOM.
    $effect(() => {
        if (!select || !interfaceState.isMobile) return;
        void value;
        const element = select;
        const refresh = () => (currentLabel = selectedOptionLabel(element));
        refresh();
        const observer = new MutationObserver(refresh);
        observer.observe(element, {
            childList: true,
            subtree: true,
            characterData: true,
        });
        return () => observer.disconnect();
    });

    function open() {
        if (select) groups = readSelectOptions(select);
    }

    function choose(index: number) {
        groups = null;
        if (!select) return;
        chooseOption(select, index);
        currentLabel = selectedOptionLabel(select);
    }
</script>

<!-- The native select stays mounted on phones as the single source of options and
     of change events; the button and the sheet only draw it. -->
<span
    class={desktopRow
        ? "relative flex min-w-0 max-w-[50%] flex-shrink-0 items-center"
        : "contents"}
>
    <select
        bind:this={select}
        bind:value
        {onchange}
        {disabled}
        id={interfaceState.isMobile ? undefined : id}
        aria-label={label}
        hidden={interfaceState.isMobile}
        class={interfaceState.isMobile
            ? "!hidden"
            : desktopRow
              ? "row-control row-select"
              : `field ${className}`}
    >
        {@render children()}
    </select>
    {#if desktopRow}
        <ChevronsUpDown
            size={14}
            class="pointer-events-none absolute end-2 text-zam-textMuted"
        />
    {/if}
</span>

{#if interfaceState.isMobile}
    <button
        type="button"
        {id}
        {disabled}
        onclick={open}
        aria-haspopup="dialog"
        aria-label="{label}: {currentLabel}"
        class={variant === "row"
            ? "flex min-w-0 max-w-[60%] flex-shrink-0 items-center gap-1 text-sm text-zam-textMuted disabled:opacity-50 after:absolute after:inset-0"
            : variant === "inline"
              ? `flex min-h-9 items-center gap-1 text-sm text-zam-textMuted ${className}`
              : `field flex items-center gap-2 text-start disabled:opacity-50 ${className}`}
    >
        <span class="min-w-0 truncate {variant === 'field' ? 'flex-1' : ''}"
            >{currentLabel}</span
        >
        {#if variant === "row"}
            <ChevronRight size={16} class="flex-shrink-0 mirror:-scale-x-100" />
        {:else}
            <ChevronDown size={16} class="flex-shrink-0 text-zam-textMuted" />
        {/if}
    </button>
{/if}

{#if groups}
    <LayerSheet title={label} onClose={() => (groups = null)}>
        <div role="listbox" aria-label={label} class="pb-1">
            {#each groups as group, groupIndex}
                {@const start = groups
                    .slice(0, groupIndex)
                    .reduce((sum, g) => sum + g.options.length, 0)}
                {#if group.label}
                    <p
                        class="menu-heading text-xs font-semibold uppercase tracking-wide text-zam-textMuted"
                    >
                        {group.label}
                    </p>
                {/if}
                {#each group.options as option, optionIndex}
                    <button
                        type="button"
                        role="option"
                        aria-selected={option.selected}
                        disabled={option.disabled}
                        onclick={() => choose(start + optionIndex)}
                        class="menu-row w-full min-h-11 flex items-center gap-3 text-start text-zam-textPrimary hover:bg-hover disabled:opacity-40"
                    >
                        <span class="flex-1 min-w-0">{option.label}</span>
                        {#if option.selected}
                            <Check
                                size={20}
                                class="flex-shrink-0 text-zam-accent"
                            />
                        {/if}
                    </button>
                {/each}
            {/each}
        </div>
    </LayerSheet>
{/if}
