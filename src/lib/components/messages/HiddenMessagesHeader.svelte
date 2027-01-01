<script lang="ts">
    // Heads a block of messages from blocked or ignored people. It stays when
    // the block is open, to hide the messages again.
    import { Ban, EyeOff } from "lucide-svelte";
    import { t } from "$lib/i18n";

    interface Props {
        reason: "blocked" | "ignored";
        count: number;
        open: boolean;
        onToggle: () => void;
    }

    let { reason, count, open, onToggle }: Props = $props();
</script>

<div class="px-4 py-1.5 flex items-center gap-2 text-xs text-zam-textMuted">
    {#if reason === "blocked"}
        <Ban size={14} class="flex-shrink-0" />
    {:else}
        <EyeOff size={14} class="flex-shrink-0" />
    {/if}
    <span class="italic"
        >{reason === "blocked"
            ? t("ignoredUsers.blockedCount", { count })
            : t("ignoredUsers.ignoredCount", { count })}</span
    >
    <button
        onclick={onToggle}
        aria-expanded={open}
        class="text-zam-accent hover:underline font-medium"
        >{open ? t("ignoredUsers.hide") : t("ignoredUsers.show")}</button
    >
</div>
