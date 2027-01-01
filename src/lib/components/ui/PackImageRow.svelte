<script lang="ts">
    import type { Snippet } from "svelte";
    import RenameInline from "$lib/components/ui/RenameInline.svelte";
    import { t } from "$lib/i18n";

    interface Props {
        image: { shortcode: string; mxcUrl: string; url: string };
        /** The shortcode is being edited. */
        renaming: boolean;
        /** A save is running. */
        busy: boolean;
        onRename: (name: string) => void;
        onCancelRename: () => void;
        /** The image's actions, at the end of the row. */
        children: Snippet;
    }
    let { image, renaming, busy, onRename, onCancelRename, children }: Props =
        $props();
</script>

<!-- The actions take a line of their own when the name would get too narrow
     beside them (phones), and make way for the field while renaming. -->
<div class="setting-row flex-wrap gap-y-1">
    <div
        class="w-12 h-12 rounded bg-zam-backgroundSecondary flex-shrink-0 overflow-hidden flex items-center justify-center"
    >
        <img
            src={image.url}
            alt=""
            class="max-w-full max-h-full object-contain"
        />
    </div>
    {#if renaming}
        <RenameInline
            value={image.shortcode}
            label={t("common.rename")}
            code
            {busy}
            onSave={onRename}
            onCancel={onCancelRename}
        />
    {:else}
        <div class="flex-[1_1_12rem] min-w-0">
            <p
                class="text-sm font-medium text-zam-textPrimary [overflow-wrap:anywhere]"
            >
                :{image.shortcode}:
            </p>
            <p class="hidden md:block text-xs text-zam-textMuted truncate">
                {image.mxcUrl}
            </p>
        </div>
        <div
            class="flex flex-wrap items-center gap-x-3 min-w-0 whitespace-nowrap touch:[&_button]:min-h-9 touch:[&_label]:min-h-9"
        >
            {@render children()}
        </div>
    {/if}
</div>
