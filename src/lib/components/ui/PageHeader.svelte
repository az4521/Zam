<script lang="ts">
    import type { Snippet } from "svelte";
    import { ArrowLeft } from "lucide-svelte";
    import { t } from "$lib/i18n";

    interface Props {
        title: string;
        /** Id for the heading, so a dialog can be labelled by it. */
        titleId?: string;
        /** Read out before the title, such as the room a page belongs to. */
        context?: string;
        onBack: () => void;
        /** Buttons at the end of the header. */
        actions?: Snippet;
    }

    let { title, titleId, context, onBack, actions }: Props = $props();
</script>

<!-- The 48px header of a full page on phones, the same height as the chat's. -->
<div
    class="h-12 flex-shrink-0 flex items-center px-1 border-b border-zam-divider"
>
    <button
        type="button"
        onclick={onBack}
        aria-label={t("common.back")}
        class="w-11 h-11 flex-shrink-0 grid place-items-center rounded text-zam-textMuted hover:text-zam-textPrimary transition-colors"
    >
        <ArrowLeft size={20} class="mirror:-scale-x-100" />
    </button>
    <h2
        id={titleId}
        class="flex-1 min-w-0 truncate text-base leading-5 font-semibold text-zam-textPrimary"
    >
        {#if context}<span class="sr-only">{context} - </span>{/if}{title}
    </h2>
    {@render actions?.()}
</div>
