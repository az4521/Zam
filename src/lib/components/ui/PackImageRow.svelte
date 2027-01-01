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

<div class="setting-row">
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
            {busy}
            onSave={onRename}
            onCancel={onCancelRename}
        />
    {:else}
        <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-zam-textPrimary truncate">
                :{image.shortcode}:
            </p>
            <p class="text-xs text-zam-textMuted truncate">{image.mxcUrl}</p>
        </div>
    {/if}
    {@render children()}
</div>
