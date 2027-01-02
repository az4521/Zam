<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { onDestroy } from "svelte";
    import { t } from "$lib/i18n";
    import type { MatrixEvent } from "matrix-js-sdk";
    import { X } from "lucide-svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import ChatPicker from "$lib/components/ui/ChatPicker.svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import {
        forwardMessage,
        getRoom,
        getRoomAvatar,
        getRoomDisplayName,
        sendTextMessage,
    } from "$lib/matrix/client";
    import { closeModal, interfaceState } from "$lib/stores/interface.svelte";
    import { navigateToRoom } from "$lib/stores/rooms.svelte";
    import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";

    interface Props {
        /** The message to forward, or `text` to send as a new one. */
        event?: MatrixEvent;
        text?: string;
    }

    let { event, text }: Props = $props();
    let selected = $state<string[]>([]);
    let note = $state("");
    let isSending = $state(false);

    // Chats that have the message but not the note yet, because sending the
    // note failed: trying again must not forward the message twice.
    const forwarded = new Set<string>();

    let open = true;
    onDestroy(() => (open = false));

    const nameOf = (roomId: string) => {
        const room = getRoom(roomId);
        return room ? getRoomDisplayName(room) : roomId;
    };

    async function sendTo(roomId: string, comment: string) {
        if (!forwarded.has(roomId)) {
            if (event) await forwardMessage(roomId, event);
            else await sendTextMessage(roomId, text!);
            forwarded.add(roomId);
        }
        if (comment) await sendTextMessage(roomId, comment);
        forwarded.delete(roomId);
    }

    async function submit() {
        if (!selected.length || isSending) return;
        isSending = true;
        const ids = [...selected];
        const comment = note.trim();
        const results = await Promise.allSettled(
            ids.map((id) => sendTo(id, comment)),
        );
        isSending = false;
        const failures = results.filter((r) => r.status === "rejected");
        if (failures.length) {
            // The rest went out: only what failed stays picked.
            selected = ids.filter((_, i) => results[i].status === "rejected");
            const reason = failures[0].reason;
            showErrorToast(
                reason instanceof Error
                    ? reason.message
                    : t("forwardMessageDialog.failedToForwardMessage"),
            );
            return;
        }
        // Dismissed while sending: the slot may be another modal's by now.
        if (open) closeModal();
        const [only] = ids;
        if (ids.length === 1)
            showToast(
                t("forwardMessageDialog.forwardedTo", { name: nameOf(only) }),
                {
                    tone: "accent",
                    action: {
                        label: t("joins.open"),
                        run: () => navigateToRoom(only),
                    },
                },
            );
        else
            showToast(
                t("forwardMessageDialog.forwardedToChats", {
                    count: ids.length,
                }),
                { tone: "accent" },
            );
    }

    function onNoteKeydown(e: KeyboardEvent) {
        if (e.key !== "Enter" || e.isComposing) return;
        e.preventDefault();
        void submit();
    }
</script>

{#snippet picker()}
    <ChatPicker
        bind:selected
        multiple
        searchPlaceholder={t("forwardMessageDialog.searchRooms")}
        emptyText={t("forwardMessageDialog.noJoinedRoomsFound")}
        onSubmit={submit}
    />
{/snippet}

<!-- Below the list, so that picking a chat doesn't move the rows. -->
{#snippet footer()}
    <div class="flex-shrink-0 border-t border-zam-divider px-4 py-3">
        {#if selected.length}
            <ul class="mb-3 flex gap-2 overflow-x-auto">
                {#each selected as id (id)}
                    {@const room = getRoom(id)}
                    <li class="flex-shrink-0">
                        <button
                            type="button"
                            onclick={() =>
                                (selected = selected.filter((s) => s !== id))}
                            disabled={isSending}
                            aria-label={t("mentionGroups.removeMember", {
                                name: nameOf(id),
                            })}
                            class="button-secondary flex h-8 max-w-48 items-center gap-2 rounded border border-zam-divider pe-2 ps-1.5 text-sm text-zam-textPrimary hover:bg-hover"
                        >
                            <Avatar
                                src={room ? getRoomAvatar(room) : null}
                                name={nameOf(id)}
                                {id}
                                size={20}
                            />
                            <span class="streamer-hide truncate"
                                >{@html renderPlainTextWithTwemoji(
                                    nameOf(id),
                                )}</span
                            >
                            <X
                                size={14}
                                class="flex-shrink-0 text-zam-textMuted"
                            />
                        </button>
                    </li>
                {/each}
            </ul>
        {/if}
        <div class="flex items-center gap-2">
            <input
                type="text"
                enterkeyhint="send"
                bind:value={note}
                onkeydown={onNoteKeydown}
                placeholder={t("shareTargetSheet.addAMessage")}
                aria-label={t("shareTargetSheet.addAMessage")}
                class="field min-w-0 flex-1"
            />
            <button
                type="button"
                onclick={submit}
                disabled={!selected.length || isSending}
                class="button button-primary flex-shrink-0"
                >{isSending
                    ? t("forwardMessageDialog.forwarding")
                    : t("forwardMessageDialog.forward")}{selected.length > 1
                    ? ` (${selected.length})`
                    : ""}</button
            >
        </div>
    </div>
{/snippet}

<Portal>
    {#if interfaceState.isMobile}
        <BottomSheet onClose={closeModal}>
            <!-- The list scrolls on its own, so Forward stays in view. The
                 height leaves out the sheet's handle and its bottom inset. -->
            <div
                class="flex flex-col h-[calc(min(85vh,100dvh_-_var(--keyboard-inset,0px)_-_2rem)_-_1.5rem_-_var(--safe-bottom))]"
            >
                <h2
                    id="forward-title"
                    class="px-4 pt-0.5 pb-2 text-base font-semibold text-zam-textPrimary"
                >
                    {t("forwardMessageDialog.forwardMessage")}
                </h2>
                {@render picker()}
                {@render footer()}
            </div>
        </BottomSheet>
    {:else}
        <ModalDialog
            onClose={closeModal}
            labelledBy="forward-title"
            layerClass="z-[90] flex items-center justify-center p-3"
            panelClass="relative flex h-[min(680px,90dvh)] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-zam-divider bg-zam-backgroundSecondary shadow-2xl"
        >
            <div
                class="flex items-center justify-between border-b border-zam-divider px-4 py-3"
            >
                <h2
                    id="forward-title"
                    class="text-base font-semibold text-zam-textPrimary"
                >
                    {t("forwardMessageDialog.forwardMessage")}
                </h2>
                <button
                    type="button"
                    onclick={closeModal}
                    class="icon-button p-1.5"
                    aria-label={t("common.close")}
                    title={t("common.close")}><X size={20} /></button
                >
            </div>
            {@render picker()}
            {@render footer()}
        </ModalDialog>
    {/if}
</Portal>
