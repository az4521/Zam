<script lang="ts">
    import { onMount } from "svelte";
    import FormDialog from "$lib/components/ui/FormDialog.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import { t } from "$lib/i18n";
    import { clearSheetIfOwner, openSheet } from "$lib/stores/interface.svelte";

    interface Props {
        title: string;
        message: string;
        /** Names the action, such as "Delete pack". */
        confirmLabel: string;
        danger?: boolean;
        onConfirm: () => void;
        onClose: () => void;
    }

    let {
        title,
        message,
        confirmLabel,
        danger = false,
        onConfirm,
        onClose,
    }: Props = $props();

    // Escape and the back button close this question before the dialog under it.
    onMount(() => {
        const close = () => onClose();
        openSheet(close);
        return () => clearSheetIfOwner(close);
    });

    function confirm() {
        // Before closing: callers clear what they asked about when the question
        // closes, and the action still has to read it.
        onConfirm();
        onClose();
    }
</script>

<!-- Asks before an action that can't be undone. Can open on top of any dialog. -->
<Portal>
    <FormDialog {title} {onClose}>
        <p class="text-sm text-zam-textSecondary">{message}</p>
        {#snippet footer()}
            <button
                type="button"
                onclick={onClose}
                class="button button-secondary">{t("common.cancel")}</button
            >
            <button
                type="button"
                onclick={confirm}
                class="button {danger ? 'button-danger' : 'button-primary'}"
                >{confirmLabel}</button
            >
        {/snippet}
    </FormDialog>
</Portal>
