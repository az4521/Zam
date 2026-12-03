<script lang="ts">
    import { t } from "$lib/i18n";
    import { TriangleAlert } from "lucide-svelte";

    // Shown in place of a widget that has not been loaded from its origin yet.
    // Inline in the widget's own area, so the rest of the app stays usable.
    // Nothing is requested from the widget host until onLoad runs.
    interface Props {
        widgetName: string;
        /** scheme + host + port the widget will load from. */
        origin: string;
        /** The templated URL carries the user's Matrix ID. */
        sendsUserId: boolean;
        onLoad: () => void;
        onCancel: () => void;
    }

    let { widgetName, origin, sendsUserId, onLoad, onCancel }: Props = $props();
</script>

<div class="flex-1 grid place-items-center p-6">
    <div class="max-w-md flex flex-col gap-3">
        <div class="flex items-center gap-2 text-zam-warning">
            <TriangleAlert size={20} aria-hidden="true" />
            <h3 class="text-lg font-bold text-zam-textPrimary break-words">
                {t("widgets.origin.title", { widget: widgetName })}
            </h3>
        </div>
        <p class="text-sm text-zam-textMuted">
            {t("widgets.origin.from")}
        </p>
        <p
            class="rounded bg-zam-backgroundTertiary px-3 py-2 font-mono text-base font-semibold text-zam-textPrimary break-all"
        >
            {origin}
        </p>
        <p class="text-sm text-zam-textSecondary">
            {t("widgets.origin.warning", { host: origin })}
        </p>
        {#if sendsUserId}
            <p class="text-sm text-zam-danger" role="note">
                {t("widgets.origin.sendsUserId", { host: origin })}
            </p>
        {/if}
        <div class="flex flex-wrap gap-2 pt-1">
            <button
                type="button"
                onclick={onLoad}
                class="rounded bg-zam-accent px-4 py-2 text-sm font-medium text-white hover:bg-zam-accentHover"
            >
                {t("widgets.origin.load")}
            </button>
            <button
                type="button"
                onclick={onCancel}
                class="rounded bg-zam-backgroundTertiary px-4 py-2 text-sm font-medium text-zam-textPrimary hover:opacity-90"
            >
                {t("widgets.origin.cancel")}
            </button>
        </div>
    </div>
</div>
