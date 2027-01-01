<script lang="ts">
    import { onDestroy, onMount, untrack } from "svelte";
    import { t } from "$lib/i18n";
    import Portal from "$lib/components/ui/Portal.svelte";
    import FullPage from "$lib/components/ui/FullPage.svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import ImageCropper from "$lib/components/ui/ImageCropper.svelte";
    import ImageEditTools from "$lib/components/ui/ImageEditTools.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import {
        decodeForEdit,
        renderEditedFile,
    } from "$lib/utils/imageEditRender";
    import {
        initialEdit,
        isIdentityEdit,
        turnedSize,
        type CropAspect,
        type ImageEdit,
    } from "$lib/utils/imageEdit";

    interface Props {
        /** The untouched original photo. */
        file: File;
        /** The name the edited file keeps (the user's rename, SPOILER_ prefix). */
        name: string;
        /** The edit to start from, when the photo was edited before. */
        initial?: ImageEdit;
        onSave: (file: File, state: ImageEdit) => void;
        /** Save with no change: the caller gives back the original file. */
        onRevert: () => void;
        onClose: () => void;
    }

    let {
        file,
        name,
        initial = undefined,
        onSave,
        onRevert,
        onClose,
    }: Props = $props();

    let bitmap = $state<ImageBitmap | null>(null);
    // Seeded once: the dialog is remounted for each edit.
    let edit = $state<ImageEdit>(
        untrack(() => (initial ? $state.snapshot(initial) : initialEdit())),
    );
    let aspect = $state<CropAspect>(null);
    let busy = $state(false);

    // Not reactive: the decode can finish after the dialog has gone, and then
    // the bitmap must be closed here rather than kept.
    let alive = true;
    let decoded: ImageBitmap | null = null;

    onMount(() => {
        decodeForEdit(file).then(
            (b) => {
                if (!alive) {
                    b.close();
                    return;
                }
                decoded = b;
                bitmap = b;
            },
            () => {
                if (!alive) return;
                showErrorToast(t("imageEditor.openFailed"));
                onClose();
            },
        );
    });

    onDestroy(() => {
        alive = false;
        decoded?.close();
        decoded = null;
    });

    const originalRatio = $derived.by(() => {
        if (!bitmap) return null;
        const size = turnedSize(bitmap.width, bitmap.height, edit.turns);
        return size.width / size.height;
    });

    // A square picture's "Original" would duplicate "Square", so it is left out.
    const showOriginal = $derived(
        originalRatio !== null && Math.abs(originalRatio - 1) >= 1e-3,
    );

    // Rotating a picture changes its original ratio. When "Original" was the
    // chosen shape, follow it, so the crop keeps the new shape.
    let prevOriginal: number | null = null;
    $effect(() => {
        const next = originalRatio;
        untrack(() => {
            if (
                next !== null &&
                prevOriginal !== null &&
                aspect !== null &&
                Math.abs(aspect - prevOriginal) < 1e-9
            ) {
                aspect = next;
            }
            prevOriginal = next;
        });
    });

    const aspects = $derived<{ value: CropAspect; label: string }[]>([
        { value: null, label: t("imageEditor.free") },
        ...(showOriginal && originalRatio
            ? [{ value: originalRatio, label: t("imageEditor.original") }]
            : []),
        { value: 1, label: t("imageEditor.square") },
        { value: 4 / 3, label: "4:3" },
        { value: 16 / 9, label: "16:9" },
    ]);

    function reset() {
        edit = initialEdit();
        aspect = null;
    }

    async function save() {
        if (!bitmap || busy) return;
        if (isIdentityEdit(edit)) {
            onRevert();
            return;
        }
        busy = true;
        try {
            const state = $state.snapshot(edit);
            const out = await renderEditedFile(file, bitmap, state, name);
            // Closed while rendering: drop the result.
            if (!alive) return;
            onSave(out, state);
        } catch {
            if (alive) showErrorToast(t("imageEditor.saveFailed"));
        } finally {
            busy = false;
        }
    }
</script>

{#snippet body()}
    <div class="flex flex-col gap-3">
        <div
            class="relative h-[60dvh] min-h-48 overflow-hidden rounded bg-zam-background"
        >
            {#if bitmap}
                <ImageCropper {bitmap} bind:edit {aspect} />
            {:else}
                <div
                    class="absolute inset-0 flex items-center justify-center"
                    role="status"
                    aria-label={t("common.loading")}
                >
                    <span
                        class="h-8 w-8 animate-spin rounded-full border-2 border-zam-textMuted border-t-transparent"
                    ></span>
                </div>
            {/if}
        </div>
        {#if bitmap}
            <ImageEditTools
                bind:edit
                bind:aspect
                {aspects}
                onReset={reset}
                disabled={busy}
            />
        {/if}
    </div>
{/snippet}

<Portal>
    {#if interfaceState.isMobile}
        <FullPage title={t("imageEditor.title")} backIcon="close" {onClose}>
            {#snippet actions()}
                <button
                    type="button"
                    onclick={save}
                    disabled={!bitmap || busy}
                    class="button button-small button-primary me-2"
                    >{t("common.save")}</button
                >
            {/snippet}
            {@render body()}
        </FullPage>
    {:else}
        <ModalDialog
            {onClose}
            labelledBy="edit-image-title"
            layerClass="z-50 flex items-center justify-center p-4"
            panelClass="relative bg-zam-backgroundSecondary rounded-lg shadow-xl w-[min(90vw,720px)] max-h-[90vh] overflow-y-auto flex flex-col gap-4 p-6"
        >
            <h2
                id="edit-image-title"
                class="text-lg font-bold text-zam-textPrimary"
            >
                {t("imageEditor.title")}
            </h2>
            {@render body()}
            <div class="flex items-center justify-end gap-3 pt-1">
                <button
                    type="button"
                    onclick={onClose}
                    class="button button-secondary">{t("common.cancel")}</button
                >
                <button
                    type="button"
                    onclick={save}
                    disabled={!bitmap || busy}
                    class="button button-primary">{t("common.save")}</button
                >
            </div>
        </ModalDialog>
    {/if}
</Portal>
