<script lang="ts">
    import { t } from "$lib/i18n";
    import { onDestroy, tick } from "svelte";
    import {
        fetchAttachmentBlob,
        fetchDecryptedAttachmentBlob,
        mxcToHttp,
    } from "$lib/matrix/client";
    import { formatCallDuration } from "$lib/utils/callDuration";
    import { fitWaveform } from "$lib/utils/voiceMessage";
    import {
        nextPlaybackSpeed,
        setPlaybackSpeed,
        voicePlayback,
    } from "$lib/utils/playbackSpeed.svelte";

    type EncryptedFile = {
        url: string;
        key: {
            k: string;
            alg?: string;
            kty?: string;
            ext?: boolean;
            key_ops?: string[];
        };
        iv: string;
        hashes: { sha256: string };
        v?: string;
    };

    interface Props {
        /** mxc:// url of the audio (unencrypted only). */
        mxcUrl?: string;
        /** Encrypted file metadata (encrypted only). */
        encryptedFile?: EncryptedFile;
        /** Plaintext mimetype (for encrypted files). */
        mimetype?: string;
        /** Stored amplitude bars (0..1024). */
        waveform: number[];
        /** Stored clip length in ms (fallback when media metadata is unusable). */
        durationMs: number;
    }
    let { mxcUrl, encryptedFile, mimetype, waveform, durationMs }: Props =
        $props();

    let audioEl = $state<HTMLAudioElement>();
    let blobUrl = $state<string | null>(null);
    let loading = $state(false);
    let playing = $state(false);
    let currentMs = $state(0);
    let mediaDurationMs = $state(0);
    let raf = 0;
    let waveWidth = $state(0);

    $effect(() => {
        if (audioEl) audioEl.playbackRate = voicePlayback.speed;
    });

    // Each bar needs 2px of width plus a 2px gap; a long stored waveform would
    // otherwise overrun the slot, so shrink it to what fits.
    const bars = $derived(
        fitWaveform(waveform, Math.floor((waveWidth + 2) / 4)),
    );

    // Prefer the media's real duration once known — but MediaRecorder webm blobs
    // often report Infinity/NaN until fully buffered, so fall back to the
    // sender's stored value.
    const totalMs = $derived(
        mediaDurationMs > 0 ? mediaDurationMs : durationMs,
    );
    const progress = $derived(
        totalMs > 0 ? Math.min(1, currentMs / totalMs) : 0,
    );
    // Count up while active, show the full length at rest.
    const timeLabel = $derived(
        formatCallDuration(playing || currentMs > 0 ? currentMs : totalMs),
    );

    async function ensureLoaded(): Promise<boolean> {
        if (blobUrl) return true;
        loading = true;
        try {
            if (encryptedFile) {
                blobUrl = await fetchDecryptedAttachmentBlob(
                    encryptedFile,
                    mimetype,
                );
            } else {
                const http = mxcToHttp(mxcUrl);
                if (!http) return false;
                blobUrl = await fetchAttachmentBlob(http);
            }
            await tick(); // let the <audio> mount + bind before we play/seek
            return true;
        } catch {
            return false;
        } finally {
            loading = false;
        }
    }

    async function toggle() {
        if (playing) {
            audioEl?.pause();
            return;
        }
        if (!(await ensureLoaded())) return;
        if (audioEl && currentMs > 0) audioEl.currentTime = currentMs / 1000; // resume from a pre-seek
        await audioEl?.play().catch(() => {});
    }

    function seekFromEvent(e: MouseEvent, el: HTMLElement) {
        if (totalMs <= 0) return;
        const rect = el.getBoundingClientRect();
        const frac = Math.min(
            1,
            Math.max(0, (e.clientX - rect.left) / rect.width),
        );
        currentMs = frac * totalMs;
        if (audioEl && blobUrl) audioEl.currentTime = currentMs / 1000;
    }

    // Drive progress at animation-frame rate while playing — the audio
    // element's `timeupdate` only fires ~4×/s, which makes the fill jump.
    function startProgressLoop() {
        cancelAnimationFrame(raf);
        const step = () => {
            if (audioEl && !audioEl.paused) {
                currentMs = audioEl.currentTime * 1000;
                raf = requestAnimationFrame(step);
            }
        };
        raf = requestAnimationFrame(step);
    }

    onDestroy(() => {
        cancelAnimationFrame(raf);
        if (blobUrl) URL.revokeObjectURL(blobUrl);
    });
</script>

<div
    role="group"
    aria-label={t("voiceMessagePlayer.voiceMessage")}
    class="flex items-center gap-3 p-3 bg-zam-backgroundTertiary rounded-lg mt-1 w-80 max-w-full"
>
    <!-- svelte-ignore a11y_consider_explicit_label -->
    <button
        onclick={toggle}
        disabled={loading}
        class="w-8 h-8 rounded-full bg-zam-accent flex-shrink-0 flex items-center justify-center disabled:opacity-50"
    >
        {#if loading}
            <div
                class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
            ></div>
        {:else if playing}
            <svg
                class="w-4 h-4 text-white"
                fill="currentColor"
                viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg
            >
        {:else}
            <svg
                class="w-4 h-4 text-white ms-0.5"
                fill="currentColor"
                viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg
            >
        {/if}
    </button>

    <div class="flex-1 min-w-0">
        <div
            data-tap-target
            role="slider"
            tabindex="0"
            aria-label={t("voiceMessagePlayer.seek")}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={Math.round(progress * 100)}
            class="relative h-6 w-full overflow-hidden cursor-pointer"
            bind:clientWidth={waveWidth}
            onclick={(e) => seekFromEvent(e, e.currentTarget)}
            onkeydown={(e) => {
                if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                    e.preventDefault();
                    const delta =
                        (e.key === "ArrowRight" ? 0.05 : -0.05) * totalMs;
                    currentMs = Math.min(
                        totalMs,
                        Math.max(0, currentMs + delta),
                    );
                    if (audioEl && blobUrl)
                        audioEl.currentTime = currentMs / 1000;
                }
            }}
        >
            {#if waveform.length > 0}
                <!-- Base (unplayed) bars -->
                <div
                    class="absolute inset-0 flex items-center gap-[2px] pointer-events-none"
                >
                    {#each bars as bar}
                        <div
                            class="flex-1 min-w-[2px] rounded-full bg-zam-divider"
                            style="height: {Math.max(8, (bar / 1024) * 100)}%"
                        ></div>
                    {/each}
                </div>
                <!-- Played bars, revealed by a continuous left-to-right clip so
                     the fill edge moves smoothly (sub-bar), not bar-by-bar. -->
                <div
                    class="absolute inset-0 flex items-center gap-[2px] pointer-events-none"
                    style="clip-path: inset(0 {(1 - progress) * 100}% 0 0)"
                >
                    {#each bars as bar}
                        <div
                            class="flex-1 min-w-[2px] rounded-full bg-zam-accent"
                            style="height: {Math.max(8, (bar / 1024) * 100)}%"
                        ></div>
                    {/each}
                </div>
            {:else}
                <!-- The sender stored no waveform: a plain line. -->
                <div
                    class="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-zam-divider overflow-hidden pointer-events-none"
                >
                    <div
                        class="h-full bg-zam-accent"
                        style="width: {progress * 100}%"
                    ></div>
                </div>
            {/if}
        </div>
    </div>

    <span
        class="text-zam-textMuted text-xs tabular-nums flex-shrink-0 w-9 text-end"
    >
        {timeLabel}
    </span>

    <button
        type="button"
        onclick={() => setPlaybackSpeed(nextPlaybackSpeed(voicePlayback.speed))}
        title={t("voiceMessagePlayer.speed")}
        aria-label="{t('voiceMessagePlayer.speed')}: {voicePlayback.speed}x"
        class="flex-shrink-0 w-10 py-0.5 rounded-full bg-zam-backgroundSecondary text-xs font-semibold tabular-nums text-zam-textSecondary hover:text-zam-textPrimary transition-colors"
        >{voicePlayback.speed}x</button
    >

    {#if blobUrl}
        <!-- svelte-ignore a11y_media_has_caption -->
        <audio
            bind:this={audioEl}
            src={blobUrl}
            class="hidden"
            onplay={() => {
                playing = true;
                startProgressLoop();
            }}
            onpause={() => {
                playing = false;
                cancelAnimationFrame(raf);
                if (audioEl) currentMs = audioEl.currentTime * 1000;
            }}
            onended={() => {
                playing = false;
                cancelAnimationFrame(raf);
                currentMs = 0;
            }}
            onloadedmetadata={() => {
                if (audioEl && Number.isFinite(audioEl.duration))
                    mediaDurationMs = audioEl.duration * 1000;
            }}
        ></audio>
    {/if}
</div>
