<script lang="ts">
    import { onMount } from "svelte";
    import { t } from "$lib/i18n";
    import Portal from "$lib/components/ui/Portal.svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import { scale } from "svelte/transition";
    import { motionOK } from "$lib/utils/motionPreference";
    import { focusTrap } from "$lib/actions/focusTrap";
    import { placeMenu } from "$lib/actions/placeMenu";
    import { dismissOnOutsidePointer } from "$lib/actions/dismissOnOutsidePointer";
    import { Check } from "lucide-svelte";
    import { openModal, clearModalIfOwner } from "$lib/stores/interface.svelte";

    // One row per control that did not fit on the voice panel's row. `active`
    // mirrors the state the row button shows (muted, camera on, sharing...).
    interface OverflowEntry {
        id: string;
        label: string;
        icon: typeof Check;
        /** Toggle controls show a check when on; actions never do. */
        toggle: boolean;
        active: boolean;
        activeClass: string;
    }

    interface Props {
        x: number;
        y: number;
        touch?: boolean;
        entries: OverflowEntry[];
        onChoose: (id: string) => void;
        onClose: () => void;
        /** Accessible name for the menu. Defaults to the More menu's name. */
        label?: string;
    }
    let {
        x,
        y,
        touch = false,
        entries,
        onChoose,
        onClose,
        label = t("voiceCallPanel.moreControls"),
    }: Props = $props();

    onMount(() => {
        const token = openModal("voice-call-overflow", onClose);
        return () => {
            clearModalIfOwner(token);
        };
    });

    function choose(id: string) {
        // Close first, as the room header menu does, so the chosen action can
        // open its own popover without this one tearing it down.
        onClose();
        onChoose(id);
    }
</script>

{#snippet rows()}
    <div role="menu" aria-label={label} class="py-1">
        {#each entries as entry (entry.id)}
            {@const Icon = entry.icon}
            <button
                role={entry.toggle ? "menuitemcheckbox" : "menuitem"}
                aria-checked={entry.toggle ? entry.active : undefined}
                onclick={() => choose(entry.id)}
                class="w-full flex items-center gap-3 px-4 py-2.5 text-start text-sm transition-colors hover:bg-hover {entry.active
                    ? entry.activeClass
                    : 'text-zam-textPrimary'}"
            >
                <Icon size={20} class="flex-shrink-0" />
                <span class="flex-1 min-w-0 truncate">{entry.label}</span>
                {#if entry.toggle && entry.active}
                    <Check size={16} class="flex-shrink-0" aria-hidden="true" />
                {/if}
            </button>
        {/each}
    </div>
{/snippet}

<Portal>
    {#if touch}
        <BottomSheet {onClose}>
            {@render rows()}
        </BottomSheet>
    {:else}
        <div
            use:placeMenu={{ x, y }}
            use:focusTrap={{ onEscape: onClose }}
            use:dismissOnOutsidePointer={{ onDismiss: onClose }}
            in:scale|global={{
                start: 0.92,
                opacity: 0,
                duration: motionOK() ? 120 : 0,
            }}
            class="fixed z-50 w-56 rounded-lg bg-zam-backgroundTertiary border border-zam-divider shadow-xl overflow-y-auto"
            role="dialog"
            aria-label={label}
        >
            {@render rows()}
        </div>
    {/if}
</Portal>
