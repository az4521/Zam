<script lang="ts" generics="T extends string">
    import Select from "$lib/components/ui/Select.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";

    interface SelectorOption {
        value: T;
        label: string;
        title?: string;
        disabled?: boolean;
    }

    interface Props {
        value: T;
        options: readonly SelectorOption[];
        onChange: (value: T) => void;
        ariaLabel: string;
        /** On phones, show only the value and pick from a sheet. */
        collapse?: boolean;
    }

    let {
        value,
        options,
        onChange,
        ariaLabel,
        collapse = false,
    }: Props = $props();
</script>

{#if collapse && interfaceState.isMobile}
    <Select
        label={ariaLabel}
        variant="row"
        {value}
        onchange={(e) => onChange(e.currentTarget.value as T)}
    >
        {#each options as option (option.value)}
            <option value={option.value} disabled={option.disabled}
                >{option.label}</option
            >
        {/each}
    </Select>
{:else}
    <div
        class="flex gap-1 {interfaceState.isMobile ? '' : 'flex-shrink-0'}"
        role="group"
        aria-label={ariaLabel}
    >
        {#each options as option (option.value)}
            <button
                type="button"
                onclick={() => onChange(option.value)}
                aria-pressed={value === option.value}
                title={option.title}
                disabled={option.disabled}
                class="rounded font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed {interfaceState.isMobile
                    ? 'flex-1 min-w-0 h-8 px-1 text-[13px]'
                    : 'px-2.5 py-1 text-xs'}"
                class:bg-zam-accent={value === option.value}
                class:text-white={value === option.value}
                class:bg-zam-backgroundSecondary={value !== option.value}
                class:text-zam-textMuted={value !== option.value}
                class:hover:bg-zam-messageHover={value !== option.value &&
                    !option.disabled}
            >
                {option.label}
            </button>
        {/each}
    </div>
{/if}
