<script lang="ts">
    import type { Snippet } from "svelte";
    import { ArrowLeft } from "lucide-svelte";
    import { fade, fly } from "svelte/transition";
    import { cubicIn, cubicOut } from "svelte/easing";
    import { t } from "$lib/i18n";
    import { focusTrap } from "$lib/actions/focusTrap";
    import { aboveKeyboard } from "$lib/actions/aboveKeyboard";
    import { sheetDrag } from "$lib/actions/sheetDrag";
    import { motionOK } from "$lib/utils/motionPreference";

    interface Props {
        /** Dismiss the sheet (backdrop tap, Escape, or a swipe down). */
        onClose: () => void;
        /** Shown as the heading, and names the sheet as a dialog. */
        title?: string;
        /** Adds a back arrow to the title, for a second step in the same sheet. */
        onBack?: () => void;
        /** The content starts with a banner that runs up under the grab handle. */
        banner?: boolean;
        onKeydown?: (event: KeyboardEvent) => void;
        children: Snippet;
    }
    let {
        onClose,
        title,
        onBack,
        banner = false,
        onKeydown,
        children,
    }: Props = $props();

    const titleId = $props.id();

    let backdropEl: HTMLElement | undefined = $state();
    let sheetEl: HTMLElement | undefined = $state();

    // A swipe has already carried the sheet off-screen and faded the
    // backdrop, so the outros would only hold the DOM for nothing.
    let swiped = false;
    const duration = (ms: number) => (swiped || !motionOK() ? 0 : ms);

    function fadeBackdrop(progress: number) {
        if (backdropEl)
            backdropEl.style.opacity = progress ? String(1 - progress) : "";
    }

    function dismissBySwipe() {
        swiped = true;
        onClose();
    }
</script>

<!--
  The canonical mobile bottom sheet: a dimmed backdrop (tap to dismiss) and a
  full-bleed panel pinned to the bottom edge, with rounded top corners, a grab
  handle, and a focus trap whose Escape dismisses it. Callers own the Portal.

  The transitions are |global because every host opens the sheet from inside
  nested blocks ({#if open}{#if touch}…), where a local transition never plays;
  the outros keep the sheet and backdrop around until they finish, whichever
  way the host closes it.

  Swiping down anywhere (the backdrop, or the sheet's handle, header, or body at
  scrollTop 0) drags the sheet and dismisses past ~30% of its height or on a
  fast flick; see sheetDrag.
-->
<button
    bind:this={backdropEl}
    use:sheetDrag={{
        onDismiss: dismissBySwipe,
        onProgress: fadeBackdrop,
        animate: motionOK,
        sheet: () => sheetEl,
    }}
    type="button"
    aria-label={t("common.close")}
    class="fixed inset-0 z-50 bg-black/40"
    in:fade|global={{ duration: duration(200) }}
    out:fade|global={{ duration: duration(200) }}
    onclick={onClose}
></button>
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
    bind:this={sheetEl}
    data-bottom-sheet
    role={title ? "dialog" : undefined}
    aria-modal={title ? "true" : undefined}
    aria-labelledby={title ? titleId : undefined}
    tabindex="-1"
    onkeydown={onKeydown}
    use:focusTrap={{ onEscape: onClose }}
    use:aboveKeyboard
    use:sheetDrag={{
        onDismiss: dismissBySwipe,
        onProgress: fadeBackdrop,
        animate: motionOK,
    }}
    in:fly|global={{ y: "100%", duration: duration(260), easing: cubicOut }}
    out:fly|global={{ y: "100%", duration: duration(200), easing: cubicIn }}
    class="fixed bottom-0 start-0 end-0 z-50 bg-zam-backgroundTertiary border-t border-zam-divider rounded-t-2xl shadow-2xl pb-safe pt-2 max-h-[min(70vh,calc(100dvh_-_var(--keyboard-inset,0px)_-_2rem))] overflow-y-auto overscroll-contain"
>
    <div
        class="relative z-10 w-10 h-1 rounded-full mx-auto mb-2 {banner
            ? 'bg-black/35'
            : 'bg-zam-divider'}"
    ></div>
    {#if title}
        <div class="flex items-center {onBack ? 'ps-1 pe-4' : 'px-4'}">
            {#if onBack}
                <button
                    type="button"
                    onclick={onBack}
                    aria-label={t("common.back")}
                    class="w-11 h-9 flex-shrink-0 grid place-items-center text-zam-textMuted"
                >
                    <ArrowLeft size={20} class="mirror:-scale-x-100" />
                </button>
            {/if}
            <h2
                id={titleId}
                class="min-w-0 pt-0.5 pb-1.5 text-base font-semibold text-zam-textPrimary break-words"
            >
                {title}
            </h2>
        </div>
    {/if}
    {@render children()}
</div>
