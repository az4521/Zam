<script lang="ts">
    import type { Snippet } from "svelte";

    interface Props {
        name: string;
        avatarUrl?: string;
        /** Where the pack comes from. */
        subtitle?: string;
        /** Further lines under the subtitle. */
        details?: Snippet;
        /** The pack's actions, at the end of the row. */
        children: Snippet;
    }
    let { name, avatarUrl, subtitle, details, children }: Props = $props();
</script>

<div class="setting-row flex-wrap gap-2">
    {#if avatarUrl}
        <img
            src={avatarUrl}
            alt=""
            class="w-5 h-5 rounded object-cover flex-shrink-0"
        />
    {/if}
    <div class="min-w-0 flex-1">
        <p class="text-sm font-semibold text-zam-textPrimary truncate">
            {name}
        </p>
        {#if subtitle !== undefined}
            <p class="text-xs text-zam-textMuted truncate">{subtitle}</p>
        {/if}
        {@render details?.()}
    </div>
    {@render children()}
</div>
