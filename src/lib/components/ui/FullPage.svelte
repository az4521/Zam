<script lang="ts">
    import type { Snippet } from "svelte";
    import { focusTrap } from "$lib/actions/focusTrap";
    import PageHeader from "$lib/components/ui/PageHeader.svelte";
    import { pageSlide } from "$lib/utils/pageTransition";

    interface Props {
        title: string;
        onClose: () => void;
        backIcon?: "back" | "close";
        /** Buttons at the end of the header. */
        actions?: Snippet;
        children: Snippet;
    }

    let { title, onClose, backIcon, actions, children }: Props = $props();

    const titleId = $props.id();
</script>

<!-- A dialog that fills the screen on phones. Callers own the Portal and the
     modal slot; the back arrow and Escape both call `onClose`. -->
<div
    role="dialog"
    aria-modal="true"
    aria-labelledby={titleId}
    use:focusTrap={{ onEscape: onClose }}
    transition:pageSlide|global
    class="fixed inset-0 z-50 flex flex-col bg-zam-backgroundSecondary text-zam-textPrimary pt-safe pb-safe page-above"
>
    <PageHeader {title} {titleId} onBack={onClose} {backIcon} {actions} />
    <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3">
        {@render children()}
    </div>
</div>
