<script lang="ts">
    // Asks about an item the way the pack editors do: the question is open
    // while `target` is set, and closing it clears `target`.
    import ConfirmDialog from "./ConfirmDialog.svelte";

    interface Props {
        onDelete: (name: string) => void;
    }
    let { onDelete }: Props = $props();

    let target = $state<{ name: string } | null>({ name: "party" });
</script>

{#if target}
    {@const { name } = target}
    <ConfirmDialog
        title="Delete {name}?"
        message=""
        confirmLabel="Delete"
        onConfirm={() => onDelete(name)}
        onClose={() => (target = null)}
    />
{/if}
