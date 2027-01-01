<script lang="ts">
    import type { Snippet } from "svelte";
    import { t } from "$lib/i18n";
    import { Play, Square } from "lucide-svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import { decodeSoundFile } from "$lib/audio/soundEncode";
    import {
        measureLoudness,
        normalizeGain,
        type LoudnessMeasure,
    } from "$lib/audio/soundLoudness";
    import {
        VOLUME_DEFAULT_PERCENT,
        VOLUME_MAX_PERCENT,
        VOLUME_MIN_PERCENT,
        clipsAt,
        gainToPercent,
        percentToGain,
    } from "$lib/utils/soundVolume";
    import { previewBlobOf } from "$lib/utils/attachmentMime";
    import { packImageFile } from "$lib/utils/videoImage";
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
        /** Uploads the file and saves it under the typed name. Sound packs also
         *  get the chosen gain (1 when unchanged or undecodable). Throws to keep
         *  the input and show the error in a toast. */
        onAdd: (file: File, typedName: string, gain?: number) => Promise<void>;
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

    // A picked sound is decoded once: its loudness feeds Normalize, and the
    // buffer plays through a gain node for the preview. Both stay null when
    // the file cannot be decoded, which hides the volume controls.
    let decoded = $state.raw<AudioBuffer | null>(null);
    let loudness = $state.raw<LoudnessMeasure | null>(null);
    let volumePercent = $state(VOLUME_DEFAULT_PERCENT);
    const soundGain = $derived(percentToGain(volumePercent));
    const clipping = $derived(
        loudness !== null && clipsAt(loudness.peakDb, soundGain),
    );
    let playContext: AudioContext | null = null;
    let playingSource: AudioBufferSourceNode | null = null;
    let playingGain: GainNode | null = null;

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

    /** Stops whichever playback is running (gain preview or plain audio). */
    function stopPlayback() {
        audio?.pause();
        audio = null;
        const source = playingSource;
        const gain = playingGain;
        playingSource = null;
        playingGain = null;
        if (source) {
            source.onended = null;
            try {
                source.stop();
            } catch {
                // Already stopped.
            }
            source.disconnect();
        }
        gain?.disconnect();
        playing = false;
    }

    /** Plays the decoded clip through a gain node at the chosen volume. */
    function playWithGain(buffer: AudioBuffer) {
        playContext ??= new AudioContext();
        const context = playContext;
        void context.resume();
        const gain = context.createGain();
        gain.gain.value = soundGain;
        gain.connect(context.destination);
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(gain);
        source.onended = () => {
            if (playingSource !== source) return;
            playingSource = null;
            playingGain = null;
            playing = false;
            source.disconnect();
            gain.disconnect();
        };
        playingSource = source;
        playingGain = gain;
        source.start();
        playing = true;
    }

    // Frees the object URL (and stops playback) whenever the preview changes
    // or the form goes away.
    $effect(() => {
        const url = previewUrl;
        if (!url) return;
        return () => {
            stopPlayback();
            URL.revokeObjectURL(url);
        };
    });

    // Closes the play context when the form goes away.
    $effect(() => {
        return () => {
            stopPlayback();
            void playContext?.close();
            playContext = null;
        };
    });

    // Moving the slider during a preview changes the sound at once.
    $effect(() => {
        const gain = soundGain;
        if (playingGain) playingGain.gain.value = gain;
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
        stopPlayback();
        decoded = null;
        loudness = null;
        volumePercent = VOLUME_DEFAULT_PERCENT;
        // Packs hold images only (spec): a short video becomes an animated one.
        const usable = kind === "image" ? await packImageFile(picked) : picked;
        if (token !== pickToken) return;
        if (!usable) {
            fileError = t("packUpload.notAnImage");
            return;
        }
        const problem = (await checkFile?.(usable)) ?? null;
        const preview = await previewBlobOf(usable);
        if (token !== pickToken) return;
        if (problem) {
            fileError = problem;
            return;
        }
        const suggested = nameFromFileName(kind, picked.name);
        if (shouldAutofill(name, autoName)) name = suggested;
        autoName = suggested;
        file = usable;
        previewUrl = URL.createObjectURL(preview);
        if (kind === "sound") void measurePick(picked, token);
    }

    /** Decodes a picked sound for its loudness and the gain preview. A file
     *  that cannot be decoded keeps only the plain preview and upload. */
    async function measurePick(picked: File, token: number) {
        try {
            const buffer = await decodeSoundFile(picked);
            if (token !== pickToken) return;
            decoded = buffer;
            loudness = measureLoudness(buffer);
        } catch {
            if (token !== pickToken) return;
            decoded = null;
            loudness = null;
        }
    }

    /** Sets the slider to the gain that brings the clip to the target loudness. */
    function normalizeVolume() {
        if (loudness) volumePercent = gainToPercent(normalizeGain(loudness));
    }

    function reset() {
        stopPlayback();
        file = null;
        previewUrl = "";
        name = "";
        autoName = "";
        fileError = "";
        decoded = null;
        loudness = null;
        volumePercent = VOLUME_DEFAULT_PERCENT;
    }

    async function add() {
        const picked = file;
        if (!picked || !canAdd) return;
        uploading = true;
        try {
            const gain = decoded ? soundGain : 1;
            await onAdd(picked, name, kind === "sound" ? gain : undefined);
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
            stopPlayback();
            return;
        }
        const buffer = decoded;
        if (buffer) {
            try {
                playWithGain(buffer);
            } catch {
                stopPlayback();
                showErrorToast(t("soundboard.previewFailed"));
            }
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
            class="button button-secondary shrink-0"
        >
            {chooseLabel}
        </button>
        <input
            bind:this={fileInput}
            type="file"
            accept={kind === "image"
                ? "image/*,video/mp4,video/webm"
                : "audio/*"}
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

    {#if kind === "image"}
        <p class="text-xs text-zam-textMuted">{t("packUpload.imageHint")}</p>
    {/if}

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
                class="p-2 rounded-full text-zam-textPrimary bg-zam-backgroundSecondary hover:bg-hover"
            >
                {#if playing}
                    <Square size={14} aria-hidden="true" />
                {:else}
                    <Play size={14} aria-hidden="true" />
                {/if}
            </button>
        {/if}
    {/if}

    {#if kind === "sound" && decoded}
        <div class="space-y-1">
            <div class="flex items-center gap-2">
                <span
                    class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                >
                    {t("packUpload.volume")}
                </span>
                <span class="text-xs text-zam-textPrimary tabular-nums">
                    {volumePercent}%
                </span>
                <button
                    type="button"
                    onclick={normalizeVolume}
                    disabled={disabled || uploading || !loudness}
                    class="button button-small button-secondary ms-auto"
                >
                    {t("packUpload.normalize")}
                </button>
            </div>
            <input
                type="range"
                min={VOLUME_MIN_PERCENT}
                max={VOLUME_MAX_PERCENT}
                step="1"
                bind:value={volumePercent}
                disabled={disabled || uploading}
                aria-label={t("packUpload.volume")}
                class="w-full accent-zam-accent disabled:opacity-50"
            />
            {#if clipping}
                <p class="text-xs text-zam-textMuted">
                    {t("packUpload.clipping")}
                </p>
            {/if}
        </div>
    {/if}

    <label class="grid gap-1">
        <span
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
        >
            {nameLabel}
        </span>
        <input
            enterkeyhint="done"
            bind:value={name}
            disabled={disabled || uploading}
            placeholder={namePlaceholder}
            autocapitalize={kind === "image" ? "off" : undefined}
            autocorrect={kind === "image" ? "off" : undefined}
            spellcheck={kind === "image" ? false : undefined}
            class="field min-w-0"
        />
    </label>

    {#if extra}{@render extra()}{/if}

    {#if problemText}<p class="text-xs text-zam-danger">{problemText}</p>{/if}

    <div class="flex justify-end">
        <button
            type="button"
            onclick={add}
            disabled={!canAdd}
            class="button button-primary"
        >
            {uploading ? t("common.uploading") : t("common.add")}
        </button>
    </div>
</div>
