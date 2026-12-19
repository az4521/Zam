<script lang="ts">
    // A WebM with sound and controls, for browsers whose <video> cannot play
    // WebM (see utils/webmMediaPlayer.ts). Fetches the whole file itself.
    import { onMount } from "svelte";
    import { t } from "$lib/i18n";
    import {
        createWebmMediaPlayer,
        soundButtonAction,
        type WebmMediaPlayer,
        type WebmMediaState,
    } from "$lib/utils/webmMediaPlayer";
    import { formatMediaDuration } from "$lib/utils/roomMedia";
    import { shouldPauseVideo } from "$lib/actions/pauseOffscreen";
    import {
        inFullscreen,
        KEEP_MARGIN,
        scrollParent,
    } from "$lib/actions/unloadOffscreen";

    interface Props {
        fetchBytes: () => Promise<Uint8Array>;
        aspect: string;
        poster: string | null;
        label: string;
        onFail: (err: unknown) => void;
        onSize?: (width: number, height: number) => void;
        /** Pause when scrolled out of view (the video setting). */
        pauseOffscreenEnabled?: boolean;
        /** Paused or ended and scrolled well away: unmount from the position. */
        onPark?: (resumeAt: number) => void;
        /** Position to reopen at (from an earlier park). */
        resumeAt?: number;
        onResume?: () => void;
    }
    let {
        fetchBytes,
        aspect,
        poster,
        label,
        onFail,
        onSize,
        pauseOffscreenEnabled = false,
        onPark,
        resumeAt = 0,
        onResume,
    }: Props = $props();

    let canvas: HTMLCanvasElement | undefined = $state();
    let player: WebmMediaPlayer | null = null;
    let shown = $state(false);
    let st = $state<WebmMediaState>({
        position: 0,
        duration: 0,
        paused: true,
        ended: false,
        muted: false,
        hasAudio: false,
        audioBlocked: false,
    });
    let scrubbing = $state(false);
    let scrubValue = $state(0);

    onMount(() => {
        let gone = false;
        const node = canvas;
        if (!node) return;
        let pauseObserver: IntersectionObserver | null = null;
        let parkObserver: IntersectionObserver | null = null;
        let checkPark: (() => void) | null = null;
        fetchBytes()
            .then((bytes) => {
                if (gone) return undefined;
                return createWebmMediaPlayer(node, bytes, {
                    onUpdate: (s) => {
                        if (!scrubbing) st = s;
                        else st = { ...s, position: st.position };
                        if (s.paused || s.ended) {
                            queueMicrotask(() => checkPark?.());
                        }
                    },
                    onError: (err) => {
                        if (!gone) onFail(err);
                    },
                });
            })
            .then((p) => {
                if (!p) return;
                if (gone) {
                    p.destroy();
                    return;
                }
                player = p;
                st = p.state;
                if (resumeAt > 0) {
                    p.seek(resumeAt);
                    st = p.state;
                    onResume?.();
                }
                shown = true;
                onSize?.(p.width, p.height);
                let away = false;
                let parked = false;
                checkPark = () => {
                    if (gone || parked || !away || !onPark) return;
                    const s = p.state;
                    if (!s.paused && !s.ended) return;
                    if (inFullscreen(node)) return;
                    parked = true;
                    onPark(s.ended ? 0 : s.position);
                };
                if (typeof IntersectionObserver === "function") {
                    const scroll = scrollParent(node);
                    pauseObserver = new IntersectionObserver(
                        ([entry]) => {
                            if (!pauseOffscreenEnabled || entry.isIntersecting)
                                return;
                            const s = p.state;
                            if (
                                shouldPauseVideo({
                                    isIntersecting: false,
                                    paused: s.paused,
                                    ended: s.ended,
                                })
                            ) {
                                p.pause();
                                checkPark?.();
                            }
                        },
                        { root: scroll, threshold: 0 },
                    );
                    pauseObserver.observe(node);
                    parkObserver = new IntersectionObserver(
                        ([entry]) => {
                            away = !entry.isIntersecting;
                            checkPark?.();
                        },
                        {
                            root: scroll,
                            rootMargin: KEEP_MARGIN,
                            threshold: 0,
                        },
                    );
                    parkObserver.observe(node);
                }
            })
            .catch((err) => {
                if (!gone) onFail(err);
            });
        return () => {
            gone = true;
            checkPark = null;
            pauseObserver?.disconnect();
            pauseObserver = null;
            parkObserver?.disconnect();
            parkObserver = null;
            player?.destroy();
            player = null;
        };
    });

    function toggle(e?: Event) {
        e?.stopPropagation();
        if (!player) return;
        if (st.paused) player.play();
        else player.pause();
    }
    function toggleMute(e: Event) {
        e.stopPropagation();
        if (!player) return;
        if (soundButtonAction(st) === "unlock") {
            player.unlock();
            return;
        }
        player.unlock();
        player.setMuted(!st.muted);
    }
    function onScrubInput(e: Event) {
        scrubbing = true;
        scrubValue = Number((e.currentTarget as HTMLInputElement).value);
    }
    function onScrubCommit(e: Event) {
        const v = Number((e.currentTarget as HTMLInputElement).value);
        scrubbing = false;
        player?.unlock();
        player?.seek(v);
        if (player) st = player.state;
    }

    const shownPosition = $derived(scrubbing ? scrubValue : st.position);
    const soundOff = $derived(st.muted || st.audioBlocked);
</script>

<div
    class="relative w-full h-full rounded-lg overflow-hidden bg-black group/ctl"
    style={`aspect-ratio: ${aspect};`}
>
    {#if poster && !shown}
        <img
            src={poster}
            alt=""
            class="absolute inset-0 w-full h-full object-contain"
        />
    {/if}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <canvas
        bind:this={canvas}
        onclick={toggle}
        class="w-full h-full block object-contain {shown ? '' : 'hidden'}"
    ></canvas>
    {#if shown}
        <div
            class="absolute inset-x-0 bottom-0 flex items-center gap-2 px-2 py-1.5 bg-gradient-to-t from-black/70 to-transparent text-white"
        >
            <button
                type="button"
                class="p-1 rounded-full hover:bg-white/20"
                onclick={toggle}
                title={st.paused ? t("fileShare.play") : t("fileShare.pause")}
                aria-label={st.paused
                    ? t("fileShare.play")
                    : t("fileShare.pause")}
            >
                <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    {#if st.paused}
                        <path d="M8 5v14l11-7z" />
                    {:else}
                        <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
                    {/if}
                </svg>
            </button>
            <input
                type="range"
                min="0"
                max={st.duration || 0}
                step="0.05"
                value={shownPosition}
                oninput={onScrubInput}
                onchange={onScrubCommit}
                onclick={(e) => e.stopPropagation()}
                aria-label={label}
                class="flex-1 min-w-0 h-1 accent-white cursor-pointer"
            />
            <span class="text-[11px] tabular-nums shrink-0">
                {formatMediaDuration(shownPosition * 1000)} / {formatMediaDuration(
                    st.duration * 1000,
                )}
            </span>
            {#if st.hasAudio}
                <button
                    type="button"
                    class="p-1 rounded-full hover:bg-white/20"
                    onclick={toggleMute}
                    title={soundOff ? t("callView.unmute") : t("common.mute")}
                    aria-label={soundOff
                        ? t("callView.unmute")
                        : t("common.mute")}
                >
                    <svg
                        class="w-5 h-5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                    >
                        {#if soundOff}
                            <path
                                d="M16.5 12A4.5 4.5 0 0 0 14 8v2.18l2.45 2.45c.03-.2.05-.41.05-.63zM19 12c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z"
                            />
                        {:else}
                            <path
                                d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"
                            />
                        {/if}
                    </svg>
                </button>
            {/if}
        </div>
    {/if}
</div>
