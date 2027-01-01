<script lang="ts" generics="T">
    import { Check } from "lucide-svelte";
    import { nextActiveIndex, type NavKey } from "$lib/utils/listboxNavigation";

    interface Choice {
        value: T;
        label: string;
        hint?: string;
        disabled?: boolean;
    }

    interface Props {
        /** Names the group for screen readers. */
        label: string;
        value: T;
        choices: readonly Choice[];
        onChange: (value: T) => void;
        disabled?: boolean;
    }

    let { label, value, choices, onChange, disabled = false }: Props = $props();

    const NAVIGATION_KEYS: Record<string, NavKey> = {
        ArrowDown: "ArrowDown",
        ArrowRight: "ArrowDown",
        ArrowUp: "ArrowUp",
        ArrowLeft: "ArrowUp",
        Home: "Home",
        End: "End",
    };

    let list = $state<HTMLElement>();

    // Arrow keys only move the focus. Enter or Space picks, because a choice can
    // be saved to the server right away.
    function onkeydown(event: KeyboardEvent) {
        const key = NAVIGATION_KEYS[event.key];
        if (!key) return;

        const radios = [
            ...list!.querySelectorAll<HTMLButtonElement>(
                "button:not(:disabled)",
            ),
        ];
        const current = radios.findIndex((x) => x === document.activeElement);
        const next = nextActiveIndex(current, radios.length, key);
        if (next < 0) return;
        event.preventDefault();
        radios[next].focus();
    }

    // The checked choice is the only tab stop, or the first one if none is.
    const tabStop = $derived(
        Math.max(
            0,
            choices.findIndex((choice) => choice.value === value),
        ),
    );
</script>

<!-- Pick one: the choices as setting rows, with a check mark on the current one. -->
<div bind:this={list} role="radiogroup" aria-label={label}>
    {#each choices as choice, index (choice.value)}
        <button
            type="button"
            role="radio"
            aria-checked={choice.value === value}
            tabindex={index === tabStop ? 0 : -1}
            disabled={disabled || choice.disabled}
            onclick={() => onChange(choice.value)}
            {onkeydown}
            class="setting-row w-full text-start hover:bg-hover disabled:opacity-60"
        >
            <span class="flex-1 min-w-0">
                <span class="block text-sm text-zam-textPrimary"
                    >{choice.label}</span
                >
                {#if choice.hint}
                    <span class="block text-xs text-zam-textMuted"
                        >{choice.hint}</span
                    >
                {/if}
            </span>
            {#if choice.value === value}
                <Check size={18} class="flex-shrink-0 text-zam-accent" />
            {/if}
        </button>
    {/each}
</div>
