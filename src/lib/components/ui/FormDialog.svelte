<script lang="ts">
    import type { Snippet } from "svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import { focusNextField } from "$lib/utils/enterKey";

    interface Props {
        title: string;
        onClose: () => void;
        /** Enter was pressed, and it did not move to the next field instead. */
        onEnter?: (event: KeyboardEvent) => void;
        children: Snippet;
        /** The buttons. They share the full width on phones. */
        footer?: Snippet;
    }

    let { title, onClose, onEnter, children, footer }: Props = $props();

    const titleId = $props.id();

    function onKeydown(event: KeyboardEvent) {
        if (event.key !== "Enter" || event.isComposing) return;
        if (interfaceState.isMobile && focusNextField(event)) return;
        onEnter?.(event);
    }
</script>

<!-- A short form or question: a bottom sheet on phones, a dialog on desktop.
     Callers own the Portal and the modal slot. -->
{#if interfaceState.isMobile}
    <BottomSheet {title} {onClose} {onKeydown}>
        <div class="px-4 pt-0.5 pb-2 flex flex-col gap-2.5">
            {@render children()}
            {#if footer}
                <div class="flex gap-2 pt-0.5 [&>*]:flex-1">
                    {@render footer()}
                </div>
            {/if}
        </div>
    </BottomSheet>
{:else}
    <ModalDialog
        {onClose}
        labelledBy={titleId}
        panelClass="relative bg-zam-background rounded-lg shadow-xl w-full max-w-md mx-4 p-6 flex flex-col gap-4"
        {onKeydown}
    >
        <h2 id={titleId} class="text-lg font-bold text-zam-textPrimary">
            {title}
        </h2>
        {@render children()}
        {#if footer}
            <div class="flex justify-end gap-2 mt-1">
                {@render footer()}
            </div>
        {/if}
    </ModalDialog>
{/if}
