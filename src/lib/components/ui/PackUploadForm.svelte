<script lang="ts">
    import type { Snippet } from "svelte";
    import { t } from "$lib/i18n";
    import { Play, Square } from "lucide-svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import {
        nameFromFileName,
        packNameProblem,
        shouldAutofill,
        type PackNameProblem,
        type PackUploadKind,
    } from "$lib/utils/packUploadName";

    interface Props {
        /** Emoji and sticker images, or sounds. */
        kind: PackUploadKind;
        /** Names already in the target pack; a typed name matching one is refused. */
        takenNames: readonly string[];
        nameLabel: string;
        namePlaceholder: string;
        disabled?: boolean;
        uploading?: boolean;
        /** Checks a picked file. Returns the message to show, or null when the
         *  file can be used. Runs before the file is accepted. */
        checkFile?: (file: File) => Promise<string | null>;
        /** A problem with the surrounding fields (e.g. no usage picked). Blocks Add. */
        extraError?: string;
        /** Uploads the file and saves it under the typed name. Throws to keep the
         *  input and show the error in a toast. */
        onAdd: (file: File, typedName: string) => Promise<void>;
        /** Fields shown above the file picker (e.g. a pack selector). */
        leading?: Snippet;
        /** Fields shown below the name (e.g. usage or emoji). */
        extra?: Snippet;
    }
    let {
        kind,
        takenNames,
        nameLabel,
        namePlaceholder,
        disabled = false,
        uploading = $bindable(false),
        checkFile,
        extraError = "",
        onAdd,
        leading,
        extra,
    }: Props = $props();

    let fileInput: HTMLInputElement | undefined = $state();
    let file = $state<File | null>(null);
    let previewUrl = $state("");
    let name = $state("");
    // The name the last pick filled in; replaced by the next pick only while
    // the field still holds it.
    let autoName = "";
    let fileError = $state("");
    let pickToken = 0;
    let playing = $state(false);
    let audio: HTMLAudioElement | null = null;

    const chooseLabel = $derived(
        kind === "image"
            ? t("packUpload.chooseImage")
            : t("packUpload.chooseSound"),
    );

    const nameProblem = $derived<PackNameProblem | null>(
        packNameProblem(kind, name, takenNames),
    );

    function nameProblemText(problem: PackNameProblem): string {
        if (problem === "taken") return t("common.nameTaken");
        if (kind === "image") {
            return problem === "empty"
                ? t("client.enterAShortcode")
                : t("client.useOnlyLettersNumbersDotsUnderscores");
        }
        return t("soundboard.badName");
    }

    // Shown under the fields: the first problem that applies.
    const problemText = $derived(
        fileError ||
            extraError ||
            (nameProblem && (file || name !== "")
                ? nameProblemText(nameProblem)
                : ""),
    );

    const canAdd = $derived(
        !!file &&
            !disabled &&
            !uploading &&
            !fileError &&
            !extraError &&
            !nameProblem,
    );

    // Frees the object URL (and stops playback) whenever the preview changes
    // or the form goes away.
    $effect(() => {
        const url = previewUrl;
        if (!url) return;
        return () => {
            audio?.pause();
            audio = null;
            playing = false;
            URL.revokeObjectURL(url);
        };
    });

    // Picking a file only fills the name and shows the file; nothing uploads
    // until Add.
    async function onPick(event: Event) {
        const input = event.currentTarget as HTMLInputElement;
        const picked = input.files?.[0];
        input.value = "";
        if (!picked) return;
        const token = ++pickToken;
        fileError = "";
        const problem = (await checkFile?.(picked)) ?? null;
        if (token !== pickToken) return;
        if (problem) {
            fileError = problem;
            return;
        }
        const suggested = nameFromFileName(kind, picked.name);
        if (shouldAutofill(name, autoName)) name = suggested;
        autoName = suggested;
        file = picked;
        previewUrl = URL.createObjectURL(picked);
    }

    function reset() {
        file = null;
        previewUrl = "";
        name = "";
        autoName = "";
        fileError = "";
    }

    async function add() {
        const picked = file;
        if (!picked || !canAdd) return;
        uploading = true;
        try {
            await onAdd(picked, name);
            reset();
        } catch (err) {
            showErrorToast((err as Error)?.message ?? t("packUpload.failed"));
        } finally {
            uploading = false;
        }
    }

    function togglePlay() {
        if (!previewUrl) return;
        if (playing) {
            audio?.pause();
            playing = false;
            return;
        }
        audio ??= new Audio(previewUrl);
        audio.onended = () => {
            playing = false;
        };
        audio.play().then(
            () => {
                playing = true;
            },
            () => {
                playing = false;
                showErrorToast(t("soundboard.previewFailed"));
            },
        );
    }
</script>

<div class="space-y-2">
    {#if leading}{@render leading()}{/if}

    <div class="flex items-center gap-2 min-w-0">
        <button
            type="button"
            onclick={() => fileInput?.click()}
            disabled={disabled || uploading}
            class="shrink-0 px-3 py-2 rounded bg-zam-backgroundTertiary hover:bg-zam-messageHover text-sm font-semibold text-zam-textPrimary disabled:opacity-50"
        >
            {chooseLabel}
        </button>
        <input
            bind:this={fileInput}
            type="file"
            accept={kind === "image" ? "image/*" : "audio/*"}
            class="hidden"
            onchange={onPick}
            disabled={disabled || uploading}
        />
        {#if file}
            <span class="min-w-0 flex-1 truncate text-xs text-zam-textMuted">
                {file.name}
            </span>
        {/if}
    </div>

    {#if file && previewUrl}
        {#if kind === "image"}
            <div
                class="w-12 h-12 rounded bg-zam-backgroundSecondary overflow-hidden flex items-center justify-center"
            >
                <img
                    src={previewUrl}
                    alt={t("customPackSettings.stagedPreview")}
                    class="max-w-full max-h-full object-contain"
                />
            </div>
        {:else}
            <button
                type="button"
                onclick={togglePlay}
                aria-label={playing
                    ? t("packUpload.stop")
                    : t("soundboard.preview")}
                class="p-2 rounded-full text-zam-textPrimary bg-zam-backgroundSecondary hover:bg-zam-messageHover"
            >
                {#if playing}
                    <Square size={14} aria-hidden="true" />
                {:else}
                    <Play size={14} aria-hidden="true" />
                {/if}
            </button>
        {/if}
    {/if}

    <label class="grid gap-1">
        <span
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
        >
            {nameLabel}
        </span>
        <input
            bind:value={name}
            disabled={disabled || uploading}
            placeholder={namePlaceholder}
            class="min-w-0 bg-zam-backgroundTertiary text-zam-textPrimary placeholder-zam-textMuted text-sm rounded px-3 py-2 outline-none border border-transparent focus:border-zam-accent/50 disabled:opacity-50"
        />
    </label>

    {#if extra}{@render extra()}{/if}

    {#if problemText}<p class="text-xs text-zam-danger">{problemText}</p>{/if}

    <div class="flex justify-end">
        <button
            type="button"
            onclick={add}
            disabled={!canAdd}
            class="px-3 py-1.5 rounded bg-zam-accent hover:bg-zam-accentHover text-white text-sm font-semibold disabled:opacity-50"
        >
            {uploading ? t("common.uploading") : t("common.add")}
        </button>
    </div>
</div>
