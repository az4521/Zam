<script lang="ts">
    import { t } from "$lib/i18n";
    // Edit a queued attachment before it is sent (Discord-style: tap the
    // attachment in the composer drawer). The caller owns the modal slot.
    import { focusTrap } from "$lib/actions/focusTrap";
    import { releaseDecoder } from "$lib/actions/releaseDecoder";
    import { onMount, untrack } from "svelte";
    import { ChevronRight, Crop } from "lucide-svelte";
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";
    import {
        isSpoilerFilename,
        withSpoiler,
    } from "$lib/utils/spoilerAttachment";

    interface Props {
        name: string;
        previewUrl: string | null;
        video: boolean;
        direct: boolean;
        /** Current "Play as GIF" state of the queued file. */
        gif?: boolean;
        onSave: (name: string) => void;
        /** Omitted where a file can't be sent directly, hiding the toggle. */
        onDirectChange?: (direct: boolean) => void;
        /** Omitted where the GIF flag can't apply, hiding its toggle. */
        onGifChange?: (gif: boolean) => void;
        /** Shown for a photo: the caller opens the crop and rotate editor. The
         *  pending name and options are saved first, then this is called. */
        onEditImage?: () => void;
        onClose: () => void;
    }

    let {
        name,
        previewUrl,
        video,
        direct,
        gif = false,
        onSave,
        onDirectChange,
        onGifChange,
        onEditImage,
        onClose,
    }: Props = $props();

    // Seeded once from the file the dialog opened with: the dialog is modal,
    // so no other attachment can be picked while it is open.
    let value = $state(untrack(() => name));
    let sendDirectly = $state(untrack(() => direct));
    let gifOn = $state(untrack(() => gif));
    const gifToggle = $derived(video && !!onGifChange);
    let inputEl = $state<HTMLInputElement | null>(null);
    // No path separators or control characters in a filename.
    const cleaned = $derived(value.replace(/[\\/\p{Cc}]/gu, "_").trim());
    // A spoiler is just the filename prefix, so the toggle reads and writes
    // the name field and the two can never disagree.
    const spoiler = $derived(isSpoilerFilename(value.trimStart()));
    const canSpoiler = $derived(!!previewUrl && !video);

    onMount(() => {
        if (!inputEl) return;
        inputEl.focus();
        // Select the stem so typing replaces it but keeps the extension.
        const dot = name.lastIndexOf(".");
        inputEl.setSelectionRange(0, dot > 0 ? dot : name.length);
    });

    /** Apply the pending name and options. False when the name is empty. */
    function applyChanges(): boolean {
        if (!cleaned) return false;
        if (cleaned !== name) onSave(cleaned);
        if (sendDirectly !== direct) onDirectChange?.(sendDirectly);
        if (gifToggle && gifOn !== gif) onGifChange?.(gifOn);
        return true;
    }

    function save() {
        if (!applyChanges()) return;
        onClose();
    }

    function editImage() {
        if (applyChanges()) onEditImage?.();
    }
</script>

<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
    <button
        type="button"
        aria-label={t("common.closeDialog")}
        class="absolute inset-0 bg-black/60"
        onclick={onClose}
    ></button>
    <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rename-attachment-title"
        class="relative z-10 bg-zam-backgroundSecondary rounded-lg shadow-xl w-full max-w-xl max-h-full overflow-y-auto"
        use:focusTrap={{ onEscape: onClose }}
    >
        <form
            class="flex flex-col gap-4 p-6"
            onsubmit={(e) => {
                e.preventDefault();
                save();
            }}
        >
            {#if previewUrl && video}
                <!-- svelte-ignore a11y_media_has_caption -->
                <video
                    src={previewUrl}
                    use:releaseDecoder
                    controls
                    playsinline
                    preload="metadata"
                    class="max-h-[50vh] w-full rounded-lg bg-black"
                ></video>
            {:else if previewUrl}
                <img
                    src={previewUrl}
                    alt=""
                    class="max-h-[50vh] w-full object-contain rounded-lg bg-zam-backgroundTertiary"
                />
            {/if}
            <h2
                id="rename-attachment-title"
                class="text-lg font-bold text-zam-textPrimary"
            >
                {t("renameAttachmentDialog.editAttachment")}
            </h2>
            <label class="flex flex-col gap-1.5">
                <span class="text-xs font-bold uppercase text-zam-textSecondary"
                    >{t("renameAttachmentDialog.filename")}</span
                >
                <input
                    enterkeyhint="done"
                    bind:this={inputEl}
                    bind:value
                    type="text"
                    spellcheck="false"
                    autocomplete="off"
                    class="field"
                />
            </label>
            {#if onEditImage}
                <button
                    type="button"
                    onclick={editImage}
                    class="-mx-2 -my-1 flex items-center gap-3 rounded-md px-2 py-2 text-start text-sm text-zam-textPrimary transition-colors hover:bg-hover"
                >
                    <Crop size={18} class="flex-shrink-0 text-zam-textMuted" />
                    <span class="min-w-0 flex-1">{t("imageEditor.edit")}</span>
                    <ChevronRight
                        size={18}
                        class="flex-shrink-0 text-zam-textMuted mirror:-scale-x-100"
                    />
                </button>
            {/if}
            {#if canSpoiler}
                <div class="flex items-center justify-between gap-3">
                    <div class="flex-1 min-w-0">
                        <p class="text-sm text-zam-textPrimary">
                            {t("renameAttachmentDialog.markSpoiler")}
                        </p>
                        <p class="text-xs text-zam-textMuted">
                            {t("renameAttachmentDialog.markSpoilerHint")}
                        </p>
                    </div>
                    <ToggleSwitch
                        checked={spoiler}
                        onChange={(v) =>
                            (value = withSpoiler(value.trimStart(), v))}
                        label={t("renameAttachmentDialog.markSpoiler")}
                    />
                </div>
            {/if}
            {#if gifToggle}
                <div class="flex items-center justify-between gap-3">
                    <div class="flex-1 min-w-0">
                        <p class="text-sm text-zam-textPrimary">
                            {t("renameAttachmentDialog.playAsGif")}
                        </p>
                        <p class="text-xs text-zam-textMuted">
                            {t("renameAttachmentDialog.playAsGifHint")}
                        </p>
                    </div>
                    <ToggleSwitch
                        checked={gifOn}
                        onChange={(v) => (gifOn = v)}
                        label={t("renameAttachmentDialog.playAsGif")}
                    />
                </div>
            {/if}
            {#if onDirectChange}
                <div class="flex items-center justify-between gap-3">
                    <div class="flex-1 min-w-0">
                        <p class="text-sm text-zam-textPrimary">
                            {t("messageInput.sendDirectly")}
                        </p>
                        <p class="text-xs text-zam-textMuted">
                            {t("messageInput.directFileHint")}
                        </p>
                    </div>
                    <ToggleSwitch
                        checked={sendDirectly}
                        onChange={(v) => (sendDirectly = v)}
                        label={t("messageInput.sendDirectly")}
                    />
                </div>
            {/if}
            <div class="flex justify-end gap-2">
                <button
                    type="button"
                    onclick={onClose}
                    class="rounded px-4 py-2 text-sm font-medium text-zam-textPrimary hover:underline"
                >
                    {t("common.cancel")}
                </button>
                <button
                    type="submit"
                    disabled={!cleaned}
                    class="button button-primary"
                >
                    {t("common.save")}
                </button>
            </div>
        </form>
    </div>
</div>
