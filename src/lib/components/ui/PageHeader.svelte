<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import type { Snippet } from "svelte";
    import { ArrowLeft, X } from "lucide-svelte";
    import { t } from "$lib/i18n";

    interface Props {
        title: string;
        /** Id for the heading, so a dialog can be labelled by it. */
        titleId?: string;
        /** Read out before the title, such as the room a page belongs to. */
        context?: string;
        onBack: () => void;
        /** `close` for a form that is dropped, `back` for a page. */
        backIcon?: "back" | "close";
        /** A search field that covers the title while the user searches. */
        search?: Snippet;
        /** Buttons at the end of the header. */
        actions?: Snippet;
    }

    let {
        title,
        titleId,
        context,
        onBack,
        backIcon = "back",
        search,
        actions,
    }: Props = $props();
</script>

<!-- The 48px header of a full page on phones, the same height as the chat's. -->
<div
    class="h-12 flex-shrink-0 flex items-center px-1 border-b border-zam-divider"
>
    <button
        type="button"
        onclick={onBack}
        aria-label={backIcon === "close" ? t("common.close") : t("common.back")}
        class="icon-button w-11 h-11 flex-shrink-0 grid place-items-center"
    >
        {#if backIcon === "close"}
            <X size={20} />
        {:else}
            <ArrowLeft size={20} class="mirror:-scale-x-100" />
        {/if}
    </button>
    <h2
        id={titleId}
        class={search
            ? "sr-only"
            : "flex-1 min-w-0 truncate text-base leading-5 font-semibold text-zam-textPrimary"}
    >
        {#if context}<span class="sr-only"
                >{context} -
            </span>{/if}{@html renderPlainTextWithTwemoji(title)}
    </h2>
    {@render search?.()}
    {@render actions?.()}
</div>
