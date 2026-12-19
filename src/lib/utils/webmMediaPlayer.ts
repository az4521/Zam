import {
    demuxWebmVideo,
    type WebmAudioTrack,
    type WebmFrame,
    type WebmVideoFile,
} from "./webmDemux";
import { muxOggVorbis, splitXiphHeaders } from "./oggVorbis";
import { muxWebmAudio } from "./webmAudioMux";
import {
    canvasNeedsScratchDraw,
    deviceLacksWebm,
    isIpadDesktopUA,
} from "./webmPlayback";
import { isIosDevice } from "./installPrompt";

/**
 * A full WebM player (picture, sound, seeking) for browsers whose <video>
 * cannot play WebM, such as iOS before it learned WebM. The picture comes from
 * a WebCodecs VideoDecoder drawn on a canvas; the sound from a WebAssembly Opus
 * decoder played through Web Audio. It is the controllable sibling of
 * webmCanvasPlayer.ts, which only loops silently.
 *
 * One clock (the wall clock while playing) drives both: the picture shows the
 * newest decoded frame at or before the clock, and the audio is scheduled to
 * start at the same moment. A seek restarts both from the nearest keyframe /
 * packet. Alpha is ignored (this is for ordinary videos). Clips with audio
 * other than mono/stereo Opus play silent.
 */

export interface WebmMediaState {
    /** Seconds. */
    position: number;
    /** Seconds. */
    duration: number;
    paused: boolean;
    ended: boolean;
    muted: boolean;
    hasAudio: boolean;
    /** Audio exists but the browser has not let it start (needs a tap). */
    audioBlocked: boolean;
}

export interface WebmMediaPlayerOptions {
    onUpdate?: (state: WebmMediaState) => void;
    /** Playback failed after it started. The player is destroyed when this runs. */
    onError?: (err: unknown) => void;
}

export interface WebmMediaPlayer {
    play(): void;
    pause(): void;
    /** Jump to `seconds`. */
    seek(seconds: number): void;
    setMuted(muted: boolean): void;
    setVolume(volume: number): void;
    /** Resume the audio engine; call from a tap so audio can start. */
    unlock(): void;
    readonly state: WebmMediaState;
    readonly width: number;
    readonly height: number;
    destroy(): void;
}

/** Decoded frames held ahead of the one on screen. */
const MAX_READY = 6;
/** Frames queued to the decoder beyond the one due now. */
const AHEAD = 5;
const FIRST_FRAME_TIMEOUT_MS = 8000;
/** Seconds of audio kept scheduled ahead of the clock. */
const AUDIO_AHEAD_S = 1.5;
/** Packets decoded before the seek point to warm the Opus decoder up. */
const AUDIO_PREROLL = 4;
const UPDATE_EVERY_MS = 200;
/** How long the browser gets to open the audio-only WebM before we decode it ourselves. */
const NATIVE_AUDIO_TIMEOUT_MS = 3000;
/** How long native audio gets to start before the decoded fallback takes over. */
const NATIVE_AUDIO_START_TIMEOUT_MS = 4000;

const CODEC_STRINGS: Record<WebmVideoFile["codec"], string> = {
    vp8: "vp8",
    vp9: "vp09.00.10.08",
};

/** Index of the last item with timestampUs <= us (0 when `us` precedes all). */
export function lastAtOrBefore(
    items: readonly { timestampUs: number }[],
    us: number,
): number {
    let lo = 0;
    let hi = items.length - 1;
    let found = 0;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (items[mid].timestampUs <= us) {
            found = mid;
            lo = mid + 1;
        } else hi = mid - 1;
    }
    return found;
}

/** Index of the keyframe at or before frame `index`. */
export function keyframeAtOrBefore(
    frames: readonly Pick<WebmFrame, "key">[],
    index: number,
): number {
    for (let i = Math.min(index, frames.length - 1); i > 0; i--) {
        if (frames[i].key) return i;
    }
    return 0;
}

/** What the sound control should do: unlock blocked audio, otherwise toggle mute. */
export function soundButtonAction(
    state: Pick<WebmMediaState, "audioBlocked" | "muted">,
): "unlock" | "toggle" {
    return state.audioBlocked && !state.muted ? "unlock" : "toggle";
}

interface OpusLike {
    ready: Promise<void>;
    reset(): Promise<void>;
    free(): void;
    decodeFrame(data: Uint8Array): {
        channelData: Float32Array[];
        samplesDecoded: number;
        sampleRate: number;
    };
}

/** Longest audio decoded up front into memory (Vorbis), in seconds. */
const MAX_PCM_SECONDS = 600;

/** Decode a whole Vorbis track to an AudioBuffer (re-wrapped as Ogg first). */
async function decodeVorbis(
    ctx: AudioContext,
    track: WebmAudioTrack,
): Promise<AudioBuffer> {
    const headers = track.codecPrivate
        ? splitXiphHeaders(track.codecPrivate)
        : null;
    if (!headers) throw new Error("Bad Vorbis headers");
    const last = track.packets[track.packets.length - 1];
    if ((last.timestampUs + last.durationUs) / 1e6 > MAX_PCM_SECONDS)
        throw new Error("Audio too long to decode");
    const ogg = muxOggVorbis(
        headers,
        track.packets.map((p) => ({
            data: p.data,
            samples: Math.round((p.durationUs * track.sampleRate) / 1e6),
        })),
    );
    const { OggVorbisDecoder } =
        await import("@wasm-audio-decoders/ogg-vorbis");
    const dec = new OggVorbisDecoder();
    await dec.ready;
    let out;
    try {
        out = await dec.decodeFile(ogg);
    } finally {
        dec.free();
    }
    if (out.samplesDecoded <= 0) throw new Error("Vorbis decoded nothing");
    const buf = ctx.createBuffer(
        out.channelData.length,
        out.samplesDecoded,
        out.sampleRate,
    );
    for (let c = 0; c < out.channelData.length; c++)
        buf.copyToChannel(out.channelData[c] as Float32Array<ArrayBuffer>, c);
    return buf;
}

export async function createWebmMediaPlayer(
    canvas: HTMLCanvasElement,
    bytes: Uint8Array,
    options: WebmMediaPlayerOptions = {},
): Promise<WebmMediaPlayer> {
    const file = demuxWebmVideo(bytes);
    const { frames, width, height } = file;
    const count = frames.length;
    const config: VideoDecoderConfig = {
        codec: CODEC_STRINGS[file.codec],
        codedWidth: width,
        codedHeight: height,
    };
    if (typeof VideoDecoder === "undefined")
        throw new Error("WebCodecs is not available");
    const support = await VideoDecoder.isConfigSupported(config);
    if (!support.supported) throw new Error("Video codec not supported");

    canvas.width = width;
    canvas.height = height;
    const ctx2d = canvas.getContext("2d");
    if (!ctx2d) throw new Error("No 2D canvas");

    // Safari 16.4-16.x does not repaint a canvas after drawing a VideoFrame
    // straight onto it (canvasNeedsScratchDraw). Draw through a detached
    // canvas so the visible canvas gets an ordinary canvas drawImage.
    const scratchCanvas =
        typeof navigator !== "undefined" &&
        canvasNeedsScratchDraw(
            navigator.userAgent,
            isIpadDesktopUA(
                navigator.userAgent,
                navigator.platform,
                navigator.maxTouchPoints,
            ),
        )
            ? document.createElement("canvas")
            : null;
    let scratchCtx: CanvasRenderingContext2D | null = null;
    if (scratchCanvas) {
        scratchCanvas.width = width;
        scratchCanvas.height = height;
        scratchCtx = scratchCanvas.getContext("2d");
    }

    const durationUs = Math.max(
        file.durationMs * 1000,
        frames[count - 1].timestampUs +
            (frames[count - 1].durationUs ?? 33_000),
    );
    const duration = durationUs / 1e6;

    // ---- playback clock ----
    let paused = true;
    let ended = false;
    let destroyed = false;
    let basePosUs = 0;
    let baseWall = 0;
    // Native audio (an <audio> element playing the audio-only WebM) is the
    // clock while it is actually playing; the picture follows it.
    let native: HTMLAudioElement | null = null;
    let nativeUrl: string | null = null;
    let nativeWatch: ReturnType<typeof setTimeout> | null = null;
    let audioLive = false;
    let audioDone = false;
    function posUs(): number {
        if (paused) return basePosUs;
        if (native && !audioDone) {
            // Frozen until the audio really runs (or while it rebuffers).
            if (!audioLive) return basePosUs;
            return Math.min(durationUs, native.currentTime * 1e6);
        }
        return Math.min(
            durationUs,
            basePosUs + (performance.now() - baseWall) * 1000,
        );
    }

    // ---- video ----
    const ready = new Map<number, VideoFrame>();
    let nextFeed = 0;
    let shownIdx = -1;
    let dirty = true;
    let firstShown: () => void = () => {};
    const firstReady = new Promise<void>((r) => (firstShown = r));
    let rafId: number | null = null;

    function failWith(err: unknown) {
        if (destroyed) return;
        teardown();
        options.onError?.(err);
    }

    const videoDec = new VideoDecoder({
        output: (f) => {
            const idx = f.timestamp;
            if (destroyed || idx < nextFeedFloor || ready.has(idx)) {
                f.close();
                return;
            }
            ready.set(idx, f);
        },
        error: (e) => failWith(e),
    });
    // Frames decoded for an index below this belong to a seek that was replaced.
    let nextFeedFloor = 0;

    function configureVideo() {
        videoDec.configure(config);
    }
    configureVideo();

    function dropReady() {
        for (const f of ready.values()) f.close();
        ready.clear();
    }

    function seekVideo(us: number) {
        const target = lastAtOrBefore(frames, us);
        const key = keyframeAtOrBefore(frames, target);
        dropReady();
        videoDec.reset();
        configureVideo();
        nextFeed = key;
        nextFeedFloor = key;
        shownIdx = -1;
        dirty = true;
    }

    function feed(target: number) {
        while (
            nextFeed < count &&
            nextFeed <= target + AHEAD &&
            videoDec.decodeQueueSize < 4 &&
            ready.size < MAX_READY
        ) {
            const f = frames[nextFeed];
            videoDec.decode(
                new EncodedVideoChunk({
                    type: f.key ? "key" : "delta",
                    timestamp: nextFeed,
                    data: f.data,
                }),
            );
            nextFeed++;
        }
    }

    function draw(target: number) {
        let best = -1;
        for (const idx of ready.keys()) {
            if (idx <= target && idx > best) best = idx;
        }
        if (best < 0 || best === shownIdx) return;
        for (const [idx, f] of ready) {
            if (idx < best) {
                f.close();
                ready.delete(idx);
            }
        }
        const frame = ready.get(best);
        if (!frame) return;
        if (scratchCanvas && scratchCtx) {
            scratchCtx.drawImage(frame, 0, 0, width, height);
            ctx2d!.drawImage(scratchCanvas, 0, 0, width, height);
        } else {
            ctx2d!.drawImage(frame, 0, 0, width, height);
        }
        frame.close();
        ready.delete(best);
        shownIdx = best;
        firstShown();
        if (best === target) dirty = false;
    }

    // ---- audio ----
    const audioTrack: WebmAudioTrack | undefined = file.audio;
    let audioCtx: AudioContext | null = null;
    let gain: GainNode | null = null;
    let opus: OpusLike | null = null;
    /** Fully decoded audio, for codecs decoded up front (Vorbis). */
    let pcm: AudioBuffer | null = null;
    let audioOk = false;
    let muted = false;
    let volume = 1;
    let audioIdx = 0;
    let audioGen = 0;
    /** ctx time at which the clock position `audioPosUs` is heard. */
    let audioT0 = 0;
    let audioPosUs = 0;
    let audioPumping = false;
    const sources = new Set<AudioBufferSourceNode>();
    let pumpTimer: ReturnType<typeof setInterval> | null = null;
    // On iOS raw Web Audio is ambient audio (muted by the side switch, and
    // sometimes silent in WKWebView). The decoded graph plays into a hidden
    // <audio> element through a MediaStream instead, which uses media audio.
    let mediaEl: HTMLAudioElement | null = null;

    function iosNeedsMediaElement(): boolean {
        return (
            typeof navigator !== "undefined" &&
            isIosDevice(navigator.userAgent, navigator.maxTouchPoints)
        );
    }

    function teardownMediaElement() {
        const el = mediaEl;
        mediaEl = null;
        if (!el) return;
        el.pause();
        const stream = el.srcObject as MediaStream | null;
        el.srcObject = null;
        stream?.getTracks().forEach((t) => t.stop());
        el.remove();
    }

    /** Start the hidden <audio> element; call synchronously from a tap. */
    function primeMediaElement() {
        const el = mediaEl;
        if (!el || !el.paused) return;
        void el.play().catch((err) => {
            console.warn("WebM audio output was refused", err);
        });
    }

    function clearNativeWatch() {
        if (nativeWatch !== null) {
            clearTimeout(nativeWatch);
            nativeWatch = null;
        }
    }

    /** The native element never started playing: give the decoded path a turn. */
    function armNativeWatch(el: HTMLAudioElement) {
        clearNativeWatch();
        nativeWatch = setTimeout(() => {
            nativeWatch = null;
            if (
                native === el &&
                !paused &&
                !audioLive &&
                !audioDone &&
                !destroyed
            )
                void abandonNativeAudio();
        }, NATIVE_AUDIO_START_TIMEOUT_MS);
    }

    /** Point the native audio element at `atUs` and make sure it starts. */
    function startNativeAudio(
        el: HTMLAudioElement,
        atUs: number,
        restart: boolean,
    ) {
        if (destroyed || native !== el) return;
        clearNativeWatch();
        if (restart) audioLive = false;
        el.currentTime = atUs / 1e6;
        if (restart || el.paused) {
            el.play().catch((err) => {
                if (native !== el) return;
                // Refused: decode the sound ourselves instead.
                console.warn("Native audio refused to play", err);
                void abandonNativeAudio();
            });
        }
        if (!audioDone) armNativeWatch(el);
    }

    /** Try the browser's own decoder on an audio-only WebM of the track. */
    async function tryNativeAudio(track: WebmAudioTrack): Promise<boolean> {
        if (typeof Audio === "undefined") return false;
        const mime = `audio/webm; codecs="${track.codec}"`;
        const el = new Audio();
        if (el.canPlayType(mime) === "") return false;
        let url: string | null = null;
        try {
            url = URL.createObjectURL(
                new Blob([muxWebmAudio(track) as BlobPart], {
                    type: "audio/webm",
                }),
            );
            el.preload = "auto";
            el.src = url;
            await new Promise<void>((resolve, reject) => {
                const timer = setTimeout(
                    () => reject(new Error("Native audio timed out")),
                    NATIVE_AUDIO_TIMEOUT_MS,
                );
                el.addEventListener(
                    "loadedmetadata",
                    () => {
                        clearTimeout(timer);
                        resolve();
                    },
                    { once: true },
                );
                el.addEventListener(
                    "error",
                    () => {
                        clearTimeout(timer);
                        reject(new Error("Native audio failed to load"));
                    },
                    { once: true },
                );
                el.load();
            });
        } catch (err) {
            console.warn("Native WebM audio unavailable", err);
            el.removeAttribute("src");
            el.load();
            if (url) URL.revokeObjectURL(url);
            return false;
        }
        native = el;
        nativeUrl = url;
        el.addEventListener("playing", () => {
            if (native !== el) return;
            clearNativeWatch();
            audioLive = true;
            baseWall = performance.now();
        });
        const freeze = () => {
            if (native !== el) return;
            if (audioLive) basePosUs = el.currentTime * 1e6;
            audioLive = false;
            if (!paused && !audioDone && !destroyed) armNativeWatch(el);
        };
        el.addEventListener("waiting", freeze);
        el.addEventListener("stalled", freeze);
        el.addEventListener("pause", () => {
            if (native !== el) return;
            // Paused from outside (call, headphones unplugged): follow it.
            if (!paused && !el.ended && !destroyed) {
                basePosUs = el.currentTime * 1e6;
                paused = true;
                audioLive = false;
                clearNativeWatch();
                emit(true);
            }
        });
        el.addEventListener("ended", () => {
            if (native !== el) return;
            // The sound is shorter than the picture: carry on by the wall clock.
            if (paused) return;
            basePosUs = Math.min(durationUs, el.currentTime * 1e6);
            baseWall = performance.now();
            audioDone = true;
            audioLive = false;
            clearNativeWatch();
        });
        return true;
    }

    if (audioTrack) {
        // Native WebM audio is broken on iOS before 17.4 (canPlayType may
        // claim support and then never start); decode it ourselves there.
        if (!deviceLacksWebm() && (await tryNativeAudio(audioTrack)))
            audioOk = true;
    }

    async function initDecodedAudio() {
        if (!audioTrack || destroyed) return;
        let ctx: AudioContext | null = null;
        let dec: OpusLike | null = null;
        try {
            const Ctor =
                globalThis.AudioContext ??
                (
                    globalThis as unknown as {
                        webkitAudioContext?: typeof AudioContext;
                    }
                ).webkitAudioContext;
            if (!Ctor) return;
            ctx = new Ctor();
            let decodedPcm: AudioBuffer | null = null;
            if (audioTrack.codec === "opus") {
                const { OpusDecoder } = await import("opus-decoder");
                dec = new OpusDecoder({
                    channels: audioTrack.channels,
                    sampleRate: 48000,
                }) as unknown as OpusLike;
                await dec.ready;
            } else {
                decodedPcm = await decodeVorbis(ctx, audioTrack);
            }
            if (destroyed) {
                dec?.free();
                void ctx.close().catch(() => {});
                return;
            }
            const g = ctx.createGain();
            g.gain.value = muted ? 0 : volume;
            let routedToElement = false;
            if (iosNeedsMediaElement()) {
                try {
                    const dest = ctx.createMediaStreamDestination();
                    const el = document.createElement("audio");
                    el.srcObject = dest.stream;
                    document.body.appendChild(el);
                    g.connect(dest);
                    mediaEl = el;
                    routedToElement = true;
                } catch (err) {
                    teardownMediaElement();
                    console.warn("WebM audio element output unavailable", err);
                }
            }
            if (!routedToElement) g.connect(ctx.destination);
            if (decodedPcm) pcm = decodedPcm;
            if (dec) opus = dec;
            audioCtx = ctx;
            gain = g;
            audioOk = true;
        } catch (err) {
            teardownMediaElement();
            dec?.free();
            if (ctx && ctx !== audioCtx) void ctx.close().catch(() => {});
            console.warn("WebM audio unavailable, playing silent", err);
            audioOk = false;
        }
    }
    if (audioTrack && !native) await initDecodedAudio();

    /** The <audio> element loaded but never started: decode the sound ourselves. */
    async function abandonNativeAudio() {
        if (!native || destroyed) return;
        const atUs = posUs();
        const el = native;
        native = null;
        clearNativeWatch();
        audioLive = false;
        audioDone = false;
        el.pause();
        el.removeAttribute("src");
        el.load();
        if (nativeUrl) URL.revokeObjectURL(nativeUrl);
        nativeUrl = null;
        basePosUs = atUs;
        baseWall = performance.now();
        audioOk = false;
        await initDecodedAudio();
        if (destroyed) return;
        if (!paused) void startAudio(posUs());
        emit(true);
    }

    function stopAudio() {
        audioGen++;
        if (pumpTimer !== null) clearInterval(pumpTimer);
        pumpTimer = null;
        for (const s of sources) {
            try {
                s.onended = null;
                s.stop();
            } catch {
                // Already stopped.
            }
        }
        sources.clear();
    }

    function audioRunning(): boolean {
        return audioOk && audioCtx !== null && audioCtx.state === "running";
    }

    async function startAudio(atUs: number) {
        stopAudio();
        if (!audioOk || !audioCtx || !audioTrack || paused) return;
        if (!pcm && !opus) return;
        const gen = audioGen;
        primeMediaElement();
        if (audioCtx.state !== "running") {
            try {
                await audioCtx.resume();
            } catch {
                // Needs a user gesture; unlock() retries from a tap.
            }
        }
        if (gen !== audioGen || !audioRunning()) {
            emit(true);
            return;
        }
        if (pcm) {
            // Decoded up front: one source, started at the matching offset.
            audioPosUs = posUs() + 60_000;
            audioT0 = audioCtx.currentTime + 0.06;
            const offset = audioPosUs / 1e6;
            if (offset < pcm.duration && gain) {
                const src = audioCtx.createBufferSource();
                src.buffer = pcm;
                src.connect(gain);
                src.onended = () => sources.delete(src);
                sources.add(src);
                src.start(audioT0, offset);
            }
            emit(true);
            return;
        }
        try {
            await opus!.reset();
        } catch {
            audioOk = false;
            return;
        }
        if (gen !== audioGen) return;
        const target = lastAtOrBefore(audioTrack.packets, atUs);
        audioIdx = Math.max(0, target - AUDIO_PREROLL);
        // The clock will read this much later when the first sound plays.
        audioPosUs = posUs() + 60_000;
        audioT0 = audioCtx.currentTime + 0.06;
        pumpTimer = setInterval(pumpAudio, 250);
        pumpAudio();
        emit(true);
    }

    function pumpAudio() {
        if (!audioCtx || !opus || !audioTrack || !gain || audioPumping) return;
        if (paused || destroyed) return;
        audioPumping = true;
        const gen = audioGen;
        try {
            const packets = audioTrack.packets;
            while (gen === audioGen && audioIdx < packets.length) {
                const p = packets[audioIdx];
                // When this packet is due on the audio clock.
                const when = audioT0 + (p.timestampUs - audioPosUs) / 1e6;
                if (when > audioCtx.currentTime + AUDIO_AHEAD_S) break;
                audioIdx++;
                const out = opus.decodeFrame(p.data);
                // Warm-up packets before the seek point, or ones already late.
                if (p.timestampUs + p.durationUs <= audioPosUs) continue;
                if (when + p.durationUs / 1e6 < audioCtx.currentTime) continue;
                if (out.samplesDecoded <= 0) continue;
                const buf = audioCtx.createBuffer(
                    out.channelData.length,
                    out.samplesDecoded,
                    out.sampleRate,
                );
                for (let c = 0; c < out.channelData.length; c++)
                    buf.copyToChannel(
                        out.channelData[c] as Float32Array<ArrayBuffer>,
                        c,
                    );
                const src = audioCtx.createBufferSource();
                src.buffer = buf;
                src.connect(gain);
                src.onended = () => sources.delete(src);
                sources.add(src);
                src.start(Math.max(when, audioCtx.currentTime));
            }
        } catch (err) {
            console.warn("WebM audio decode failed, playing silent", err);
            audioOk = false;
            stopAudio();
        } finally {
            audioPumping = false;
        }
    }

    function applyGain() {
        if (gain) gain.gain.value = muted ? 0 : volume;
        if (native) {
            native.muted = muted;
            native.volume = volume;
        }
    }

    // ---- loop and state ----
    let lastEmit = 0;
    function snapshot(): WebmMediaState {
        return {
            position: posUs() / 1e6,
            duration,
            paused,
            ended,
            muted,
            hasAudio: audioOk,
            audioBlocked:
                audioOk &&
                !native &&
                !paused &&
                !muted &&
                (!audioRunning() || (mediaEl !== null && mediaEl.paused)),
        };
    }
    function emit(force: boolean) {
        const now = performance.now();
        if (!force && now - lastEmit < UPDATE_EVERY_MS) return;
        lastEmit = now;
        options.onUpdate?.(snapshot());
    }

    function schedule() {
        if (rafId === null && !destroyed && (!paused || dirty))
            rafId = requestAnimationFrame(tick);
    }

    function tick() {
        rafId = null;
        if (destroyed) return;
        try {
            const us = posUs();
            const target = lastAtOrBefore(frames, us);
            feed(target);
            draw(target);
            // Nothing more to decode for a paused seek: stop spinning.
            if (
                dirty &&
                nextFeed > target &&
                ready.size === 0 &&
                videoDec.decodeQueueSize === 0 &&
                shownIdx >= 0
            )
                dirty = false;
            if (!paused && us >= durationUs) {
                paused = true;
                ended = true;
                basePosUs = durationUs;
                audioLive = false;
                clearNativeWatch();
                native?.pause();
                mediaEl?.pause();
                stopAudio();
                emit(true);
            } else emit(false);
        } catch (err) {
            failWith(err);
            return;
        }
        schedule();
    }

    function teardown() {
        if (destroyed) return;
        destroyed = true;
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = null;
        clearNativeWatch();
        teardownMediaElement();
        stopAudio();
        dropReady();
        try {
            videoDec.close();
        } catch {
            // Already closed.
        }
        try {
            opus?.free();
        } catch {
            // Already freed.
        }
        opus = null;
        void audioCtx?.close().catch(() => {});
        audioCtx = null;
        gain = null;
        pcm = null;
        if (native) {
            const el = native;
            native = null;
            el.pause();
            el.removeAttribute("src");
            el.load();
        }
        if (nativeUrl) URL.revokeObjectURL(nativeUrl);
        nativeUrl = null;
    }

    function seekTo(us: number, keepPlaying: boolean) {
        const clamped = Math.max(0, Math.min(durationUs, us));
        basePosUs = clamped;
        baseWall = performance.now();
        ended = false;
        audioDone = false;
        seekVideo(clamped);
        if (native) {
            if (!paused) startNativeAudio(native, clamped, false);
            else {
                audioLive = false;
                clearNativeWatch();
                native.currentTime = clamped / 1e6;
            }
        } else if (!paused && keepPlaying) void startAudio(clamped);
        else stopAudio();
        schedule();
        emit(true);
    }

    const player: WebmMediaPlayer = {
        play() {
            if (destroyed || !paused) return;
            if (ended || basePosUs >= durationUs) {
                basePosUs = 0;
                seekVideo(0);
            }
            ended = false;
            audioDone = false;
            paused = false;
            baseWall = performance.now();
            if (native) {
                startNativeAudio(native, basePosUs, true);
            } else void startAudio(basePosUs);
            schedule();
            emit(true);
        },
        pause() {
            if (destroyed || paused) return;
            basePosUs = posUs();
            paused = true;
            audioLive = false;
            clearNativeWatch();
            native?.pause();
            mediaEl?.pause();
            stopAudio();
            emit(true);
        },
        seek(seconds: number) {
            if (destroyed) return;
            seekTo(seconds * 1e6, true);
        },
        setMuted(m: boolean) {
            muted = m;
            applyGain();
            emit(true);
        },
        setVolume(v: number) {
            volume = Math.max(0, Math.min(1, v));
            applyGain();
        },
        unlock() {
            if (destroyed || !audioOk || !audioCtx) return;
            primeMediaElement();
            if (audioCtx.state === "running") {
                if (mediaEl?.paused && !paused) void startAudio(posUs());
                return;
            }
            // A tap: the one moment the engine may start. Re-sync audio to the clock.
            void audioCtx
                .resume()
                .then(() => {
                    if (!paused) void startAudio(posUs());
                })
                .catch(() => {});
        },
        get state() {
            return snapshot();
        },
        width,
        height,
        destroy: teardown,
    };

    // Show the first frame before returning, as webmCanvasPlayer does.
    try {
        feed(0);
        schedule();
        let timer: ReturnType<typeof setTimeout> | undefined;
        const timeout = new Promise<never>((_, reject) => {
            timer = setTimeout(
                () => reject(new Error("First WebM frame timed out")),
                FIRST_FRAME_TIMEOUT_MS,
            );
        });
        try {
            await Promise.race([firstReady, timeout]);
        } finally {
            clearTimeout(timer);
        }
    } catch (err) {
        teardown();
        throw err;
    }
    emit(true);
    return player;
}
