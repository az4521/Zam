<script lang="ts">
    import { t } from "$lib/i18n";
    import { Clock, Loader2 } from "lucide-svelte";
    import {
        attachmentSendsFor,
        cancelAttachmentSend,
    } from "$lib/stores/attachmentSends.svelte";

    interface Props {
        /** The conversation: the room id, or the thread key for a thread. */
        composerKey: string;
    }

    const { composerKey }: Props = $props();
</script>

{#each attachmentSendsFor(composerKey) as send (send.id)}
    <div
        class="flex items-center gap-2 mb-2 text-xs text-zam-textMuted floating:mb-1 floating:px-2 floating:py-1 floating:rounded-lg floating:bg-zam-backgroundSecondary"
    >
        {#if send.status === "waiting"}
            <Clock class="w-3.5 h-3.5" />
        {:else}
            <Loader2 class="w-3.5 h-3.5 animate-spin" />
        {/if}
        <span
            >{t("messageInput.sendingAttachments", {
                count: send.count,
            })}</span
        >
        {#if send.status === "sending" && send.percent !== null}
            <span class="tabular-nums">{send.percent}%</span>
        {/if}
        <button
            type="button"
            class="font-semibold underline hover:no-underline hover:text-zam-textPrimary"
            aria-label={t("messageInput.cancelSendingAttachments")}
            title={t("messageInput.cancelSendingAttachments")}
            onclick={() => cancelAttachmentSend(send.id)}
        >
            {t("common.cancel")}
        </button>
    </div>
{/each}
