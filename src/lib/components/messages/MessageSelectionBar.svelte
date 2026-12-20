<script lang="ts">
    // Action bar for multi-select mode (MessageArea swaps it in for the
    // composer). Copy writes the picked messages as text; Delete asks first,
    // then removes only the ones the user may redact.
    import type { Room, MatrixEvent } from "matrix-js-sdk";
    import { X, Copy, Trash2 } from "lucide-svelte";
    import { t } from "$lib/i18n";
    import { auth } from "$lib/stores/auth.svelte";
    import { messageSelection } from "$lib/stores/messageSelection.svelte";
    import {
        deleteMessage,
        findEventById,
        getMemberName,
        getMyPowerLevel,
        getRoomPowerLevels,
    } from "$lib/matrix/client";
    import { editableBody } from "$lib/matrix/editMessage";
    import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";
    import {
        formatSelectedMessages,
        splitDeletable,
        type SelectionCopyEntry,
    } from "$lib/utils/messageSelection";

    interface Props {
        room: Room;
    }
    let { room }: Props = $props();

    /** The delete the user is confirming: the ids to remove and how many were skipped. */
    let pendingDelete = $state<{
        roomId: string;
        ids: string[];
        skipped: number;
    } | null>(null);
    let busy = $state(false);

    const count = $derived(messageSelection.count);

    /** The picked events that are still in the room, in pick order. */
    function pickedEvents(): { id: string; event: MatrixEvent | null }[] {
        return messageSelection
            .list()
            .map((id) => ({ id, event: findEventById(room, id) }));
    }

    /** Text for one picked event: the same body the copy action uses. */
    function bodyOf(event: MatrixEvent): string {
        const text = editableBody(event).trim();
        if (text) return text;
        const filename = event.getContent()?.filename;
        return typeof filename === "string" ? filename : "";
    }

    async function copySelected() {
        const entries: SelectionCopyEntry[] = [];
        for (const { event } of pickedEvents()) {
            if (!event) continue;
            entries.push({
                ts: event.getTs(),
                sender: getMemberName(room, event.getSender() ?? ""),
                body: bodyOf(event),
            });
        }
        if (entries.length === 0) return;
        try {
            await navigator.clipboard.writeText(
                formatSelectedMessages(entries),
            );
            showToast(t("messageSelection.copied", { count: entries.length }), {
                tone: "accent",
            });
        } catch {
            showErrorToast(t("messageSelection.copyFailed"));
        }
    }

    function askDelete() {
        const candidates: { eventId: string; isOwn: boolean }[] = [];
        let missing = 0;
        for (const { id, event } of pickedEvents()) {
            if (!event) {
                missing++;
                continue;
            }
            candidates.push({
                eventId: id,
                isOwn: event.getSender() === auth.userId,
            });
        }
        const { deletable, skipped } = splitDeletable(
            candidates,
            getMyPowerLevel(room),
            getRoomPowerLevels(room).redact,
        );
        if (deletable.length === 0) {
            showErrorToast(
                t("messageSelection.skipped", { count: skipped + missing }),
            );
            return;
        }
        pendingDelete = {
            roomId: room.roomId,
            ids: deletable,
            skipped: skipped + missing,
        };
    }

    async function confirmDelete() {
        const plan = pendingDelete;
        if (!plan || busy) return;
        busy = true;
        let failed = 0;
        // One at a time: a burst of redactions is what rate limits look like.
        for (const id of plan.ids) {
            try {
                await deleteMessage(plan.roomId, id);
            } catch (err) {
                failed++;
                console.error("[MessageSelection] delete failed", err);
            }
        }
        busy = false;
        pendingDelete = null;
        const done = plan.ids.length - failed;
        if (done > 0)
            showToast(t("messageSelection.deleted", { count: done }), {
                tone: "accent",
            });
        if (failed > 0)
            showErrorToast(
                t("messageSelection.deleteFailed", { count: failed }),
            );
        if (plan.skipped > 0)
            showToast(t("messageSelection.skipped", { count: plan.skipped }), {
                tone: "accent",
            });
        messageSelection.clear();
    }
</script>

<div
    role="toolbar"
    aria-label={t("messageSelection.toolbar")}
    class="flex items-center gap-2 px-3 py-2 border-t border-zam-divider bg-zam-backgroundSecondary min-w-0"
>
    {#if pendingDelete}
        <p class="flex-1 min-w-0 text-sm text-zam-textPrimary">
            {t("messageSelection.confirmDelete", {
                count: pendingDelete.ids.length,
            })}
            {#if pendingDelete.skipped > 0}
                <span class="block text-xs text-zam-textMuted">
                    {t("messageSelection.confirmSkipped", {
                        count: pendingDelete.skipped,
                    })}
                </span>
            {/if}
        </p>
        <button
            onclick={() => (pendingDelete = null)}
            disabled={busy}
            class="px-3 min-h-9 rounded text-sm font-semibold text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors disabled:opacity-50"
            >{t("common.cancel")}</button
        >
        <button
            onclick={confirmDelete}
            disabled={busy}
            class="px-3 min-h-9 rounded text-sm font-semibold text-white bg-zam-danger hover:bg-zam-dangerHover transition-colors disabled:opacity-50"
            >{t("common.delete")}</button
        >
    {:else}
        <button
            onclick={() => messageSelection.clear()}
            class="p-2 rounded-full text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
            aria-label={t("messageSelection.exit")}
            title={t("messageSelection.exit")}
        >
            <X size={18} />
        </button>
        <span
            class="flex-1 min-w-0 truncate text-sm font-semibold text-zam-textPrimary"
            >{t("messageSelection.count", { count })}</span
        >
        <button
            onclick={copySelected}
            disabled={count === 0}
            class="flex items-center gap-1.5 px-3 min-h-9 rounded text-sm font-semibold text-zam-textPrimary hover:bg-zam-messageHover transition-colors disabled:opacity-50"
        >
            <Copy size={16} class="text-zam-textMuted" />
            {t("common.copy")}
        </button>
        <button
            onclick={askDelete}
            disabled={count === 0}
            class="flex items-center gap-1.5 px-3 min-h-9 rounded text-sm font-semibold text-zam-danger hover:bg-zam-messageHover transition-colors disabled:opacity-50"
        >
            <Trash2 size={16} />
            {t("common.delete")}
        </button>
    {/if}
</div>
