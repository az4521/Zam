<script lang="ts">
    import { t } from "$lib/i18n";
    import { untrack } from "svelte";

    interface Props {
        /** The name being changed; the field starts with it. */
        value: string;
        /** Names the field for assistive tech, e.g. the item's name. */
        label: string;
        busy?: boolean;
        onSave: (name: string) => void;
        onCancel: () => void;
    }
    let { value, label, busy = false, onSave, onCancel }: Props = $props();

    let draft = $state(untrack(() => value));

    function focusOnMount(node: HTMLInputElement) {
        node.focus();
    }

    function onKeydown(event: KeyboardEvent) {
        if (event.key === "Enter") {
            event.preventDefault();
            onSave(draft);
        } else if (event.key === "Escape") {
            event.preventDefault();
            onCancel();
        }
    }
</script>

<div class="flex items-center gap-2 min-w-0 flex-1">
    <input
        bind:value={draft}
        onkeydown={onKeydown}
        disabled={busy}
        use:focusOnMount
        aria-label={label}
        class="min-w-0 flex-1 bg-zam-backgroundSecondary text-zam-textPrimary text-sm rounded px-2 py-1 outline-none border border-transparent focus:border-zam-accent/50 disabled:opacity-50"
    />
    <button
        type="button"
        onclick={() => onSave(draft)}
        disabled={busy}
        class="px-2 py-1 rounded bg-zam-accent hover:bg-zam-accentHover text-white text-xs font-semibold disabled:opacity-50"
    >
        {t("common.save")}
    </button>
    <button
        type="button"
        onclick={onCancel}
        disabled={busy}
        class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-50"
    >
        {t("common.cancel")}
    </button>
</div>
