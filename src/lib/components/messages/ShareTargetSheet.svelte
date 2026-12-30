<script lang="ts">
    import ChatPicker from "$lib/components/ui/ChatPicker.svelte";
    import { t } from "$lib/i18n";
    import { X, ArrowLeft, Image as ImageIcon, FileText } from "lucide-svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import { previewBlobOf } from "$lib/utils/attachmentMime";
    import { shareFileRows } from "$lib/utils/shareFileRows";
    import {
        SHARE_MAX_FILES,
        SHARE_MAX_FILE_BYTES,
        SHARE_MAX_TOTAL_BYTES,
    } from "$lib/utils/shareTargetGuard";
    import {
        shareInboxState,
        deliverShareToRoom,
        clearShare,
    } from "$lib/stores/shareInbox.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import { focusTrap } from "$lib/actions/focusTrap";

    // Send button calls deliverShareToRoom with send:true, which sends via
    // sendShare (bypassing the composer) when online, or stages into the
    // composer with a toast when offline. Never leaks the user's draft/files.
    const ONE_STEP_SEND = true;

    const payload = $derived(shareInboxState.payload);

    let caption = $state("");
    let selected = $state<string[]>([]);
    const selectedRoomId = $derived(selected[0] ?? null);

    // Initialise the caption from the incoming payload text, once per payload.
    let lastPayloadRef: unknown = null;
    $effect(() => {
        const p = payload;
        if (p && p !== lastPayloadRef) {
            lastPayloadRef = p;
            caption = p.text;
            selected = [];
        }
    });

    // Preview rows + object-URL thumbnails for image files. Created once per
    // payload; revoked on payload change / unmount so nothing leaks.
    type PreviewRow = {
        name: string;
        sizeLabel: string;
        isImage: boolean;
        url: string | null;
    };
    let previews = $state<PreviewRow[]>([]);
    $effect(() => {
        const p = payload;
        const files =
            p && p.kind === "files" ? (p.files as File[]) : ([] as File[]);
        const rows = shareFileRows(files);
        previews = rows.map((r) => ({ ...r, url: null }));
        const urls: string[] = [];
        let gone = false;
        rows.forEach((r, i) => {
            const file = files[i];
            if (!r.isImage || !(file instanceof File)) return;
            void previewBlobOf(file)
                .then((blob) => {
                    if (gone) return;
                    const url = URL.createObjectURL(blob);
                    urls.push(url);
                    previews[i].url = url;
                })
                .catch((err) => console.warn("Share preview failed:", err));
        });
        return () => {
            gone = true;
            for (const url of urls) URL.revokeObjectURL(url);
        };
    });

    // Nothing to send: a text share whose caption was cleared. Send would
    // close the sheet with no message, so it stays disabled instead.
    const empty = $derived(!caption.trim() && previews.length === 0);

    function submit() {
        if (!selectedRoomId || empty) return;
        void deliverShareToRoom(selectedRoomId, {
            caption: caption.trim() ? caption : "",
            send: ONE_STEP_SEND,
        }).catch((err) => console.error("Share delivery failed:", err));
    }
</script>

{#snippet fileList()}
    {#if previews.length > 0}
        <div
            class="flex max-h-40 flex-col gap-2 overflow-y-auto border-b border-zam-divider px-4 py-3"
        >
            {#each previews as row, i (i)}
                <div class="flex items-center gap-3">
                    {#if row.isImage && row.url}
                        <img
                            src={row.url}
                            alt=""
                            class="h-10 w-10 flex-shrink-0 rounded object-cover"
                        />
                    {:else}
                        <div
                            class="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded bg-zam-backgroundTertiary text-zam-textMuted"
                        >
                            {#if row.isImage}<ImageIcon
                                    size={18}
                                />{:else}<FileText size={18} />{/if}
                        </div>
                    {/if}
                    <div class="min-w-0 flex-1">
                        <p
                            class="truncate text-sm text-zam-textPrimary"
                            title={row.name}
                        >
                            {row.name}
                        </p>
                        {#if row.sizeLabel}
                            <p class="text-xs text-zam-textMuted">
                                {row.sizeLabel}
                            </p>
                        {/if}
                    </div>
                </div>
            {/each}
        </div>
    {/if}
    {#if payload?.droppedFiles && payload.droppedFiles > 0}
        <div
            role="status"
            class="border-b border-zam-divider px-4 py-3 text-sm text-zam-textMuted"
        >
            {t("shareTargetSheet.fileSWerenTAddedShares", {
                droppedFiles: payload.droppedFiles,
                SHARE_MAX_FILES,
                value: SHARE_MAX_FILE_BYTES / 1024 / 1024,
                value2: SHARE_MAX_TOTAL_BYTES / 1024 / 1024,
            })}
        </div>
    {/if}
{/snippet}

{#snippet captionField()}
    <div class="border-b border-zam-divider px-4 py-3">
        <textarea
            bind:value={caption}
            rows="2"
            placeholder={t("shareTargetSheet.addAMessage")}
            class="field w-full resize-none h-auto py-2"
        ></textarea>
    </div>
{/snippet}

{#snippet picker()}
    <!-- A new share starts over, the search included. -->
    {#key payload}
        <ChatPicker
            bind:selected
            searchPlaceholder={t("shareTargetSheet.searchRooms")}
            emptyText={t("shareTargetSheet.noJoinedRoomsFound")}
            onSubmit={submit}
        />
    {/key}
{/snippet}

{#snippet footer()}
    <div class="flex justify-end gap-2 border-t border-zam-divider p-3">
        <button
            type="button"
            onclick={clearShare}
            class="button button-secondary">{t("common.cancel")}</button
        >
        <button
            type="button"
            onclick={submit}
            disabled={!selectedRoomId || empty}
            class="button button-primary">{t("shareTargetSheet.send")}</button
        >
    </div>
{/snippet}

{#if payload}
    {#if interfaceState.isTouchscreen}
        <Portal>
            <div
                class="fixed inset-0 z-[90] flex flex-col pt-safe pb-safe bg-zam-background"
                role="dialog"
                aria-modal="true"
                aria-labelledby="share-target-title"
                use:focusTrap={{ onEscape: clearShare }}
            >
                <div
                    class="flex items-center gap-2 border-b border-zam-divider px-2 py-3"
                >
                    <button
                        type="button"
                        onclick={clearShare}
                        class="icon-button p-1.5"
                        aria-label={t("common.close")}
                        title={t("common.close")}
                        ><ArrowLeft
                            class="mirror:-scale-x-100"
                            size={20}
                        /></button
                    >
                    <h2
                        id="share-target-title"
                        class="text-base font-semibold text-zam-textPrimary"
                    >
                        {t("shareTargetSheet.shareToARoom")}
                    </h2>
                </div>
                {@render fileList()}
                {@render captionField()}
                {@render picker()}
                {@render footer()}
            </div>
        </Portal>
    {:else}
        <Portal>
            <ModalDialog
                onClose={clearShare}
                labelledBy="share-target-title"
                layerClass="z-[90] flex items-center justify-center p-3"
                panelClass="relative flex h-[min(680px,90dvh)] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-zam-divider bg-zam-backgroundSecondary shadow-2xl"
            >
                <div
                    class="flex items-center justify-between border-b border-zam-divider px-4 py-3"
                >
                    <h2
                        id="share-target-title"
                        class="text-base font-semibold text-zam-textPrimary"
                    >
                        {t("shareTargetSheet.shareToARoom")}
                    </h2>
                    <button
                        type="button"
                        onclick={clearShare}
                        class="icon-button ms-2 p-1.5"
                        aria-label={t("common.close")}
                        title={t("common.close")}><X size={20} /></button
                    >
                </div>
                {@render fileList()}
                {@render captionField()}
                {@render picker()}
                {@render footer()}
            </ModalDialog>
        </Portal>
    {/if}
{/if}
