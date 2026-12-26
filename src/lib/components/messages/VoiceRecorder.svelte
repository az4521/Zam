<script lang="ts">
    import { matrixErrorMessage } from "$lib/utils/knock";
    import { t } from "$lib/i18n";
    import { onDestroy } from "svelte";
    import { sendVoiceMessage } from "$lib/matrix/client";
    import type { MediaRelation } from "$lib/matrix/client";
    import {
        computeWaveform,
        pickAudioMimeType,
    } from "$lib/utils/voiceMessage";
    import {
        micErrorAction,
        micErrorMessage,
    } from "$lib/utils/micErrorMessage";
    import { formatCallDuration } from "$lib/utils/callDuration";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import { holdPageAlive } from "$lib/stores/pageKeepAlive";
    import {
        newCaptureLifecycle,
        beginCapture,
        disposeCaptures,
        isCaptureCurrent,
        adoptCapture,
        stopTracks,
    } from "$lib/utils/captureLifecycle";

    interface Props {
        roomId: string;
        /** Lazily creates the room when recording starts in a draft DM. */
        ensureRoom?: () => Promise<string | null>;
        /** Thread to post into and/or message being replied to, read at send. */
        getRelation?: () => MediaRelation | undefined;
        /** Called once the voice message is sent (before onClose). */
        onSent?: (
            relation: MediaRelation | undefined,
            targetRoomId?: string,
        ) => void;
        onClose: () => void;
    }
    let { roomId, ensureRoom, getRelation, onSent, onClose }: Props = $props();

    const MAX_MS = 5 * 60 * 1000; // safety cap
    const WAVE_BARS = 48;
    const DECODE_TIMEOUT_MS = 3000;

    type Phase = "recording" | "preview" | "sending";
    let phase = $state<Phase>("recording");
    let level = $state(0); // 0..1 live meter
    let elapsedMs = $state(0);
    let waveform = $state<number[]>([]);
    let previewUrl = $state<string | null>(null);
    let previewDurationMs = $state(0);

    let stream: MediaStream | null = null;
    let recorder: MediaRecorder | null = null;
    let chunks: Blob[] = [];
    let recordedBlob: Blob | null = null;
    let mimeType = "";
    // The container type the recorder reports itself, used when no mimeType was picked.
    let recordedType = "";
    let ctx: AudioContext | null = null;
    let raf = 0;
    let startTs = 0;
    let elapsedTimer: ReturnType<typeof setInterval> | null = null;
    let autoStop: ReturnType<typeof setTimeout> | null = null;
    // The recording mic is one capture channel; `cleanup()` closes it for good.
    const capture = newCaptureLifecycle();

    // Tries the picked mimeType first, then no options. `fellBack` is true when
    // the no-options constructor was the one that succeeded.
    function createRecorder(
        s: MediaStream,
        type: string,
    ): { recorder: MediaRecorder; fellBack: boolean } {
        if (type) {
            try {
                return {
                    recorder: new MediaRecorder(s, { mimeType: type }),
                    fellBack: false,
                };
            } catch {
                /* fall through to default options */
            }
        }
        return { recorder: new MediaRecorder(s), fellBack: true };
    }

    async function start() {
        const ticket = beginCapture(capture);
        mimeType = pickAudioMimeType();
        let granted: MediaStream;
        try {
            granted = await navigator.mediaDevices.getUserMedia({
                audio: true,
            });
        } catch (err) {
            // A denial that arrives after teardown has no UI left to tell.
            if (!isCaptureCurrent(capture, ticket)) return;
            console.error("[voice] couldn't open the microphone", err);
            showErrorToast(
                micErrorMessage(err) ??
                    t("voiceRecorder.microphoneAccessWasDenied"),
                micErrorAction(err),
            );
            onClose();
            return;
        }
        // The prompt can be answered long after the recorder closed; the
        // cleanup that already ran had no stream to stop, so a late grant
        // would leave the mic live with nothing able to release it.
        const adopted = adoptCapture(capture, ticket, granted, stopTracks);
        if (!adopted) return;
        stream = adopted;
        try {
            const built = createRecorder(stream, mimeType);
            recorder = built.recorder;
            if (built.fellBack) mimeType = "";
            recordedType = recorder.mimeType;
            chunks = [];
            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunks.push(e.data);
            };
            recorder.onstop = onStopped;
            recorder.onerror = (e) => {
                console.error("[voice] recorder failed", e);
                const name =
                    (e as ErrorEvent & { error?: DOMException }).error?.name ??
                    "unknown";
                showErrorToast(
                    `${t("voiceRecorder.recordingFailed")} (${name})`,
                );
                cleanup();
                onClose();
            };
            // Timeslice so Android WebView delivers chunks while recording,
            // not only once at stop. Retry without it if the timeslice throws.
            try {
                recorder.start(1000);
            } catch {
                recorder.start();
            }
            startTs = performance.now();
            elapsedTimer = setInterval(() => {
                elapsedMs = performance.now() - startTs;
            }, 200);
            autoStop = setTimeout(() => stop(), MAX_MS);
            phase = "recording";
            // Live meter (own analyser on the recording stream). Best-effort:
            // a failure here (e.g. the AudioContext cap) must not stop recording.
            try {
                const meterCtx = new AudioContext();
                ctx = meterCtx;
                const source = meterCtx.createMediaStreamSource(stream);
                const analyser = meterCtx.createAnalyser();
                analyser.fftSize = 1024;
                source.connect(analyser);
                const buf = new Uint8Array(analyser.fftSize);
                const tick = () => {
                    analyser.getByteTimeDomainData(buf);
                    let sum = 0;
                    for (const v of buf) {
                        const c = (v - 128) / 128;
                        sum += c * c;
                    }
                    level = Math.min(1, Math.sqrt(sum / buf.length) * 4);
                    raf = requestAnimationFrame(tick);
                };
                raf = requestAnimationFrame(tick);
            } catch {
                void ctx?.close().catch(() => {});
                ctx = null;
                level = 0;
            }
        } catch (err) {
            console.error("[voice] recorder failed", err);
            // A start failure after the teardown already ran has no UI left.
            if (!isCaptureCurrent(capture, ticket)) {
                cleanup();
                return;
            }
            const name = err instanceof Error ? err.name : "unknown";
            showErrorToast(`${t("voiceRecorder.recordingFailed")} (${name})`);
            cleanup();
            onClose();
        }
    }

    function stop() {
        // `phase` starts as "recording", so Stop is on screen while the mic
        // prompt is still open and `recorder` is null. Without this branch the
        // click was a no-op that left the ticket current, and answering Allow
        // afterwards started a recording the user had already stopped.
        if (!recorder) {
            discard();
            return;
        }
        if (recorder.state !== "inactive") recorder.stop();
    }

    function teardownCapture() {
        cancelAnimationFrame(raf);
        if (elapsedTimer) clearInterval(elapsedTimer);
        if (autoStop) clearTimeout(autoStop);
        elapsedTimer = null;
        autoStop = null;
        stopTracks(stream);
        stream = null;
        void ctx?.close().catch(() => {});
        ctx = null;
    }

    async function onStopped() {
        if (capture.disposed) return;
        previewDurationMs = performance.now() - startTs;
        teardownCapture();
        recordedBlob = new Blob(chunks, {
            type: mimeType || recordedType || chunks[0]?.type || "audio/webm",
        });
        previewUrl = URL.createObjectURL(recordedBlob);
        // Decode for the waveform (best-effort; empty waveform is acceptable).
        let decodeCtx: AudioContext | null = null;
        let decodeTimer: ReturnType<typeof setTimeout> | null = null;
        try {
            decodeCtx = new AudioContext();
            // A hanging decode must not block the preview; fall back to no waveform.
            const audioBuf = await Promise.race([
                decodeCtx.decodeAudioData(await recordedBlob.arrayBuffer()),
                new Promise<never>((_, reject) => {
                    decodeTimer = setTimeout(
                        () => reject(new Error("decode timed out")),
                        DECODE_TIMEOUT_MS,
                    );
                }),
            ]);
            waveform = computeWaveform(audioBuf.getChannelData(0), WAVE_BARS);
        } catch {
            waveform = [];
        } finally {
            if (decodeTimer) clearTimeout(decodeTimer);
            // A failed decode used to leak its context, and browsers cap how
            // many a document may hold — one exhausted cap breaks the mic
            // meter and every call sound.
            void decodeCtx?.close().catch(() => {});
        }
        // Closing the composer mid-decode already revoked the preview URL.
        if (capture.disposed) return;
        phase = "preview";
    }

    async function send() {
        if (!recordedBlob || phase === "sending") return;
        if (recordedBlob.size === 0) {
            showErrorToast(t("voiceRecorder.nothingWasRecorded"));
            discard();
            return;
        }
        phase = "sending";
        const relation = getRelation?.();
        try {
            const targetRoomId = roomId || (await ensureRoom?.()) || "";
            if (!targetRoomId) {
                phase = "preview";
                return;
            }
            await sendVoiceMessage(
                targetRoomId,
                recordedBlob,
                previewDurationMs,
                waveform,
                relation,
            );
            onSent?.(relation, targetRoomId);
            cleanup();
            onClose();
        } catch (err) {
            showErrorToast(
                matrixErrorMessage(
                    err,
                    t("voiceRecorder.failedToSendVoiceMessage"),
                ),
            );
            phase = "preview";
        }
    }

    function discard() {
        cleanup();
        onClose();
    }

    function cleanup() {
        disposeCaptures(capture);
        // Stop + unwire the recorder before releasing the stream, so a discard
        // or unmount mid-recording doesn't fire a late onstop that rebuilds a
        // blob + object URL nothing would revoke.
        if (recorder) {
            recorder.onstop = null;
            recorder.onerror = null;
            if (recorder.state !== "inactive") {
                try {
                    recorder.stop();
                } catch {
                    /* already inactive */
                }
            }
            recorder = null;
        }
        teardownCapture();
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = null;
        recordedBlob = null;
        chunks = [];
    }

    // An open recorder (recording, previewing or sending) must not be cut
    // off by a background release's reload (backgroundRelease.ts).
    onDestroy(holdPageAlive());
    onDestroy(cleanup);
    start();
</script>

<div
    class="input-box relative flex items-center gap-3 bg-zam-backgroundSecondary rounded-lg px-3 py-2.5 border border-transparent"
>
    {#if phase === "recording"}
        <!-- Cancel -->
        <button
            type="button"
            onclick={discard}
            class="flex-shrink-0 p-1.5 rounded text-zam-textMuted hover:text-zam-textPrimary transition-colors"
            title={t("common.cancel")}
            aria-label={t("voiceRecorder.cancelRecording")}
        >
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path
                    d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                />
            </svg>
        </button>

        <!-- Red pulsing dot -->
        <span
            class="voice-rec-dot flex-shrink-0 bg-zam-danger"
            aria-hidden="true"
        ></span>

        <!-- Elapsed time -->
        <span
            class="flex-shrink-0 text-sm font-mono tabular-nums text-zam-textPrimary"
        >
            {formatCallDuration(elapsedMs)}
        </span>

        <!-- Live level meter -->
        <div
            class="flex-1 min-w-0 h-2 rounded-full bg-zam-backgroundTertiary overflow-hidden"
            role="presentation"
        >
            <div
                class="h-full rounded-full bg-zam-accent"
                style="width: {level * 100}%"
            ></div>
        </div>

        <!-- Stop -->
        <button
            type="button"
            onclick={stop}
            class="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded bg-zam-accent text-white text-sm font-medium hover:opacity-90 transition-opacity"
        >
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <rect x="6" y="6" width="12" height="12" rx="1.5" />
            </svg>
            {t("voiceRecorder.stop")}
        </button>
    {:else}
        <!-- Discard -->
        <button
            type="button"
            onclick={discard}
            disabled={phase === "sending"}
            class="flex-shrink-0 p-1.5 rounded text-zam-textMuted hover:text-zam-textPrimary transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title={t("voiceRecorder.discard")}
            aria-label={t("voiceRecorder.discardRecording")}
        >
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path
                    d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"
                />
            </svg>
        </button>

        <!-- Waveform preview -->
        <div
            class="flex-1 min-w-0 flex items-center gap-[2px] h-8 overflow-hidden"
            role="presentation"
        >
            {#if waveform.length > 0}
                {#each waveform as bar, i (i)}
                    <div
                        class="flex-1 min-w-[2px] rounded-full bg-zam-accent/80"
                        style="height: {Math.max(8, (bar / 1024) * 100)}%"
                    ></div>
                {/each}
            {:else}
                <span class="text-xs text-zam-textMuted"
                    >{t("voiceRecorder.voiceMessage")}</span
                >
            {/if}
        </div>

        <!-- Duration -->
        <span
            class="flex-shrink-0 text-sm font-mono tabular-nums text-zam-textMuted"
        >
            {formatCallDuration(previewDurationMs)}
        </span>

        <!-- Playback -->
        {#if previewUrl}
            <audio
                class="flex-shrink-0 h-8 max-w-[180px]"
                controls
                src={previewUrl}
            ></audio>
        {/if}

        <!-- Send -->
        <button
            type="button"
            onclick={send}
            disabled={phase === "sending"}
            class="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded bg-zam-accent text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
        >
            {#if phase === "sending"}
                <div
                    class="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
                ></div>
                {t("voiceRecorder.sending")}
            {:else}
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                </svg>
                {t("voiceRecorder.send")}
            {/if}
        </button>
    {/if}
</div>

<style>
    .voice-rec-dot {
        width: 0.75rem;
        height: 0.75rem;
        border-radius: 9999px;
        animation: voice-rec-pulse 1.2s ease-in-out infinite;
    }

    @keyframes voice-rec-pulse {
        0%,
        100% {
            opacity: 1;
        }
        50% {
            opacity: 0.3;
        }
    }
</style>
