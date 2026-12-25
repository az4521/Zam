<script lang="ts">
    import { tick, untrack, type Snippet } from "svelte";
    import PageHeader from "$lib/components/ui/PageHeader.svelte";
    import { pageSlide } from "$lib/utils/pageTransition";

    interface Props {
        /** Id for the visible title, which names the surrounding dialog. */
        titleId: string;
        title: string;
        /** Title of the page on top, or null while the first page shows. */
        detailTitle: string | null;
        /** Read out before the title of the page on top. */
        detailContext?: string;
        onClose: () => void;
        /** Go back from the page on top to the first one. */
        onBack: () => void;
        /** Buttons at the end of the first page's header. */
        actions?: Snippet;
        children: Snippet;
        detail: Snippet;
    }

    let {
        titleId,
        title,
        detailTitle,
        detailContext,
        onClose,
        onBack,
        actions,
        children,
        detail,
    }: Props = $props();

    const detailOpen = $derived(detailTitle !== null);

    let detailElement = $state<HTMLElement>();
    let openedFrom: Element | null = null;

    // The covered page is inert, so focus moves to the page on top, and back to
    // the row that opened it.
    function rememberFocus() {
        openedFrom = document.activeElement;
    }

    let wasOpen = false;
    $effect(() => {
        const open = detailOpen;
        if (open === wasOpen) return;
        wasOpen = open;
        untrack(() => {
            void tick().then(() => {
                if (open) detailElement?.querySelector("button")?.focus();
                else if (openedFrom instanceof HTMLElement) openedFrom.focus();
            });
        });
    });
</script>

<!-- Two full pages on phones: the second one slides in over the first. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
    inert={detailOpen}
    onclickcapture={rememberFocus}
    class="flex-1 min-h-0 flex flex-col page-below {detailOpen
        ? 'page-below-covered'
        : ''}"
>
    <PageHeader
        {title}
        titleId={detailOpen ? undefined : titleId}
        onBack={onClose}
        {actions}
    />
    {@render children()}
</div>
{#if detailTitle !== null}
    <div
        bind:this={detailElement}
        transition:pageSlide
        class="absolute inset-0 flex flex-col bg-zam-backgroundSecondary pt-safe pb-safe"
    >
        <PageHeader
            title={detailTitle}
            context={detailContext}
            {titleId}
            {onBack}
        />
        <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3">
            {@render detail()}
        </div>
    </div>
{/if}
