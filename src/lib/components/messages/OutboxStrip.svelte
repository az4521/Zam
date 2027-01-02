<script lang="ts">
    import { t } from "$lib/i18n";
    import { Clock, Loader2, AlertCircle } from "lucide-svelte";
    import {
        getOutboxItems,
        outboxTick,
        retryOutboxItem,
        removeOutboxItem,
    } from "$lib/stores/outbox.svelte";
    import { outboxThreadRoot } from "$lib/utils/outbox";

    interface Props {
        roomId: string;
        /** Show only this thread's texts. Without it, all of the room's. */
        threadRootId?: string | null;
    }

    const { roomId, threadRootId = null }: Props = $props();

    const roomItems = $derived((void outboxTick(), getOutboxItems(roomId)));
    const items = $derived(
        threadRootId === null
            ? roomItems
            : roomItems.filter(
                  (item) => outboxThreadRoot(item.content) === threadRootId,
              ),
    );
</script>

{#if items.length > 0}
    <div class="flex flex-col gap-1 mb-2">
        {#each items as item (item.id)}
            <div
                class="flex flex-wrap items-center gap-x-2 gap-y-1 px-2 py-1.5 rounded bg-zam-backgroundSecondary text-xs text-zam-textMuted"
            >
                <!-- Status icon/label -->
                {#if item.status === "queued"}
                    <Clock class="w-3.5 h-3.5 flex-shrink-0" />
                    <span class="flex-shrink-0">{t("outboxStrip.queued")}</span>
                {:else if item.status === "sending"}
                    <Loader2 class="w-3.5 h-3.5 flex-shrink-0 animate-spin" />
                    <span class="flex-shrink-0">{t("outboxStrip.sending")}</span
                    >
                {:else if item.status === "failed"}
                    <AlertCircle
                        class="w-3.5 h-3.5 flex-shrink-0 text-red-400"
                    />
                    <span class="min-w-0 break-words text-red-400"
                        >{item.error || t("outboxStrip.failed")}</span
                    >
                {/if}

                <!-- Body preview. Its minimum width moves the buttons to a line
                     of their own where they don't fit beside it (the thread
                     panel, in some languages). -->
                <span class="truncate flex-1 min-w-20 opacity-75"
                    >{String(item.content.body ?? "")}</span
                >

                <!-- Actions for queued and failed items -->
                {#if item.status === "queued" || item.status === "failed"}
                    <div class="flex gap-2 ms-auto">
                        <button
                            type="button"
                            onclick={() => retryOutboxItem(roomId, item.id)}
                            class="px-2 py-0.5 rounded bg-zam-backgroundTertiary hover:bg-hover text-zam-text text-xs font-medium transition-colors flex-shrink-0"
                        >
                            {item.after
                                ? t("outboxStrip.sendNow")
                                : t("common.retry")}
                        </button>
                        <button
                            type="button"
                            onclick={() => removeOutboxItem(roomId, item.id)}
                            class="px-2 py-0.5 rounded bg-zam-backgroundTertiary hover:bg-hover text-zam-textMuted text-xs font-medium transition-colors flex-shrink-0"
                        >
                            {t("common.cancel")}
                        </button>
                    </div>
                {/if}
            </div>
        {/each}
    </div>
{/if}
