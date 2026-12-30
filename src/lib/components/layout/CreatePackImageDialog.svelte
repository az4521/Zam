<script lang="ts">
    import { onDestroy, onMount } from "svelte";
    import { t } from "$lib/i18n";
    import {
        addRoomEmote,
        addUserEmoji,
        addUserSticker,
        getAvailableRoomEmotePacks,
        getRoom,
        getUserEmotePack,
        uploadContent,
    } from "$lib/matrix/client";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";
    import FullPage from "$lib/components/ui/FullPage.svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import Select from "$lib/components/ui/Select.svelte";
    import ImageCropper from "$lib/components/ui/ImageCropper.svelte";
    import ImageEditTools from "$lib/components/ui/ImageEditTools.svelte";
    import { readImageInfo } from "$lib/utils/emotePacks";
    import { packImageFile } from "$lib/utils/videoImage";
    import { packDestinations } from "$lib/utils/packDestinations";
    import { normalizeImageShortcodeName } from "$lib/utils/packRename";
    import {
        nameFromFileName,
        packNameProblem,
        shouldAutofill,
        type PackNameProblem,
    } from "$lib/utils/packUploadName";
    import { previewBlobOf } from "$lib/utils/attachmentMime";
    import {
        centredCrop,
        initialEdit,
        isIdentityEdit,
        type CropAspect,
        type ImageEdit,
    } from "$lib/utils/imageEdit";
    import {
        canEditImage,
        decodeForEdit,
        renderEditedFile,
    } from "$lib/utils/imageEditRender";

    interface Props {
        kind: "emoji" | "sticker";
        /** The room whose packs are offered; null when only the personal pack is. */
        roomId: string | null;
        /** Runs after an image is added. Not called when the dialog was closed. */
        onDone?: () => void;
        onClose: () => void;
    }

    let { kind, roomId, onDone, onClose }: Props = $props();

    // Emoji are small and stickers larger, so each is rendered at its own size.
    const MAX_SIDE = $derived(kind === "emoji" ? 256 : 512);
    const ASPECTS: { value: CropAspect; label: string }[] = [
        { value: 1, label: t("imageEditor.square") },
        { value: null, label: t("imageEditor.free") },
    ];

    let fileInput: HTMLInputElement | undefined = $state();
    /** The picked file, as an image pack may hold it (videos made into images). */
    let file = $state<File | null>(null);
    /** Decoded picture for the cropper; null for a plain preview. */
    let bitmap = $state.raw<ImageBitmap | null>(null);
    let edit = $state<ImageEdit>(initialEdit());
    let aspect = $state<CropAspect>(1);
    let previewUrl = $state("");
    let animated = $state(false);
    let name = $state("");
    // The name the last pick filled in; replaced by the next pick only while
    // the field still holds it.
    let autoName = "";
    let fileError = $state("");
    let destKey = $state("");
    let busy = $state(false);
    let pickToken = 0;
    let alive = true;

    const room = $derived.by(() => {
        void roomsState.roomsTick;
        return roomId ? getRoom(roomId) : null;
    });
    const destinations = $derived.by(() => {
        void roomsState.roomsTick;
        return room
            ? packDestinations(getAvailableRoomEmotePacks(room, true))
            : [];
    });
    const personalTaken = $derived.by(() => {
        void roomsState.roomsTick;
        return getUserEmotePack().map((image) => image.shortcode);
    });
    const chosen = $derived(
        destinations.find((dest) => dest.key === destKey) ?? null,
    );
    const takenNames = $derived(chosen ? chosen.takenNames : personalTaken);
    const personalLabel = $derived(
        kind === "emoji"
            ? t("packImageCreator.myEmojis")
            : t("packImageCreator.myStickers"),
    );

    const nameProblem = $derived<PackNameProblem | null>(
        packNameProblem("image", name, takenNames),
    );
    function nameProblemText(problem: PackNameProblem): string {
        if (problem === "taken") return t("common.nameTaken");
        return problem === "empty"
            ? t("client.enterAShortcode")
            : t("client.useOnlyLettersNumbersDotsUnderscores");
    }
    const problemText = $derived(
        fileError ||
            (name !== "" && nameProblem ? nameProblemText(nameProblem) : ""),
    );
    const canCreate = $derived(!!file && !busy && !fileError && !nameProblem);

    /** Frees the decoded picture and the preview URL. */
    function releasePicture() {
        bitmap?.close();
        bitmap = null;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = "";
    }

    /** The crop a fresh picture starts with: centred for the chosen aspect. */
    function startEdit(width: number, height: number) {
        edit =
            aspect === null
                ? initialEdit()
                : {
                      turns: 0,
                      flip: false,
                      crop: centredCrop(width, height, aspect),
                  };
    }

    function resetEdit() {
        aspect = 1;
        if (bitmap) startEdit(bitmap.width, bitmap.height);
    }

    function chooseFile() {
        fileInput?.click();
    }

    async function onPick(event: Event) {
        const input = event.currentTarget as HTMLInputElement;
        const picked = input.files?.[0];
        input.value = "";
        if (!picked) return;
        const token = ++pickToken;
        fileError = "";
        const usable = await packImageFile(picked);
        if (token !== pickToken || !alive) return;
        if (!usable) {
            releasePicture();
            file = null;
            fileError = t("packUpload.notAnImage");
            return;
        }
        const editable = await canEditImage(usable);
        if (token !== pickToken || !alive) return;
        releasePicture();
        file = null;
        if (editable) {
            let decoded: ImageBitmap;
            try {
                decoded = await decodeForEdit(usable);
            } catch {
                showErrorToast(t("imageEditor.openFailed"));
                return;
            }
            if (token !== pickToken || !alive) {
                decoded.close();
                return;
            }
            bitmap = decoded;
            startEdit(decoded.width, decoded.height);
            animated = false;
        } else {
            try {
                const blob = await previewBlobOf(usable);
                if (token !== pickToken || !alive) return;
                previewUrl = URL.createObjectURL(blob);
            } catch {
                showErrorToast(t("imageEditor.openFailed"));
                return;
            }
            // Animated pictures are kept as they are; SVG is only previewed.
            animated = !usable.type.includes("svg");
        }
        const suggested = nameFromFileName("image", picked.name);
        if (shouldAutofill(name, autoName)) name = suggested;
        autoName = suggested;
        file = usable;
    }

    async function create() {
        const source = file;
        if (!source || !canCreate) return;
        // One normalised name for the upload, the add and the toast.
        const typed = normalizeImageShortcodeName(name);
        busy = true;
        try {
            // An untouched picture that already fits goes up as it is.
            const fits =
                !!bitmap && Math.max(bitmap.width, bitmap.height) <= MAX_SIDE;
            let upload = source;
            if (bitmap && !(isIdentityEdit(edit) && fits)) {
                upload = await renderEditedFile(source, bitmap, edit, typed, {
                    type: "image/webp",
                    maxSide: MAX_SIDE,
                });
            }
            const [mxcUrl, info] = await Promise.all([
                uploadContent(upload),
                readImageInfo(upload),
            ]);
            const target = chosen;
            if (target) {
                await addRoomEmote(
                    target.roomId,
                    target.stateKey,
                    typed,
                    mxcUrl,
                    target.name,
                    [kind === "emoji" ? "emoticon" : "sticker"],
                    { info },
                );
            } else {
                if (kind === "emoji") {
                    await addUserEmoji(typed, mxcUrl, { info });
                } else {
                    await addUserSticker(typed, mxcUrl, { info });
                }
            }
            roomsState.roomsTick++;
            showToast(t("packImageCreator.created", { name: typed }), {
                tone: "accent",
            });
        } catch (err) {
            showErrorToast((err as Error)?.message ?? t("packUpload.failed"));
            return;
        } finally {
            busy = false;
        }
        // Closed during the upload: the add still finished, but the dialog may
        // no longer own the modal slot, so it must not close anything.
        if (!alive) return;
        // Read onDone before closing: it is a live prop backed by the modal
        // slot that onClose() clears, so reading it afterwards throws.
        const done = onDone;
        onClose();
        done?.();
    }

    function onNameKeydown(event: KeyboardEvent) {
        if (event.key !== "Enter" || event.isComposing) return;
        event.preventDefault();
        void create();
    }

    onMount(() => {
        // The tap that opened the dialog usually still counts as a gesture.
        // Where the browser blocks it, the Choose button does the same.
        fileInput?.click();
    });

    onDestroy(() => {
        alive = false;
        pickToken++;
        releasePicture();
    });
</script>

{#snippet picture()}
    {#if file && bitmap}
        <div
            class="relative w-full h-[45vh] max-h-[360px] min-h-[200px] overflow-hidden rounded-lg bg-zam-backgroundTertiary"
        >
            <ImageCropper {bitmap} bind:edit {aspect} />
        </div>
        <ImageEditTools
            bind:edit
            bind:aspect
            aspects={ASPECTS}
            onReset={resetEdit}
            disabled={busy}
        />
    {:else if file && previewUrl}
        <div
            class="flex h-[45vh] max-h-[360px] items-center justify-center overflow-hidden rounded-lg bg-zam-backgroundTertiary p-2"
        >
            <img
                src={previewUrl}
                alt={t("customPackSettings.stagedPreview")}
                class="max-w-full max-h-full object-contain"
            />
        </div>
        {#if animated}
            <p class="text-xs text-zam-textMuted">
                {t("packImageCreator.animatedHint")}
            </p>
        {/if}
    {:else}
        <button
            type="button"
            onclick={chooseFile}
            disabled={busy}
            class="button button-secondary w-full py-10"
        >
            {t("packUpload.chooseImage")}
        </button>
    {/if}

    {#if file}
        <div class="flex justify-start">
            <button
                type="button"
                onclick={chooseFile}
                disabled={busy}
                class="button button-small button-secondary"
            >
                {t("packImageCreator.changeImage")}
            </button>
        </div>
    {/if}
{/snippet}

{#snippet fields()}
    {@render picture()}

    <label class="grid gap-1">
        <span
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
        >
            {t("packImageCreator.name")}
        </span>
        <input
            enterkeyhint="done"
            bind:value={name}
            disabled={busy}
            onkeydown={onNameKeydown}
            data-autofocus={interfaceState.isTouchscreen ? undefined : ""}
            class="field min-w-0"
        />
    </label>

    {#if destinations.length > 0}
        <Select
            label={t("packImageCreator.addTo")}
            variant="field"
            bind:value={destKey}
        >
            <option value="">{personalLabel}</option>
            {#each destinations as dest (dest.key)}
                <option value={dest.key}>{dest.label}</option>
            {/each}
        </Select>
    {/if}

    {#if problemText}<p class="text-xs text-zam-danger">{problemText}</p>{/if}
{/snippet}

<input
    bind:this={fileInput}
    type="file"
    accept="image/*,video/mp4,video/webm"
    class="hidden"
    onchange={onPick}
/>

{#if interfaceState.isMobile}
    <FullPage
        title={kind === "emoji"
            ? t("packImageCreator.createEmoji")
            : t("packImageCreator.createSticker")}
        backIcon="close"
        {onClose}
    >
        {#snippet actions()}
            <button
                type="button"
                onclick={create}
                disabled={!canCreate}
                class="button button-small button-primary me-2"
                >{busy
                    ? t("common.uploading")
                    : t("packImageCreator.create")}</button
            >
        {/snippet}
        <div class="flex flex-col gap-3.5">
            {@render fields()}
        </div>
    </FullPage>
{:else}
    <ModalDialog
        {onClose}
        labelledBy="create-pack-image-title"
        layerClass="z-50 flex items-center justify-center p-4"
        panelClass="relative bg-zam-backgroundSecondary rounded-lg shadow-xl w-full max-w-[480px] max-h-[85vh] overflow-y-auto flex flex-col gap-4 p-6"
    >
        <h2
            id="create-pack-image-title"
            class="text-lg font-bold text-zam-textPrimary"
        >
            {kind === "emoji"
                ? t("packImageCreator.createEmoji")
                : t("packImageCreator.createSticker")}
        </h2>
        {@render fields()}
        <div class="flex items-center justify-end gap-3 pt-1">
            <button
                type="button"
                onclick={onClose}
                class="button button-secondary">{t("common.cancel")}</button
            >
            <button
                type="button"
                onclick={create}
                disabled={!canCreate}
                class="button button-primary"
                >{busy
                    ? t("common.uploading")
                    : t("packImageCreator.create")}</button
            >
        </div>
    </ModalDialog>
{/if}
