/**
 * Web Audio path for remote call audio that an <audio> element cannot play
 * on its own: per-user boost above 100% and incoming-voice normalization.
 *
 * Each routed element keeps its LiveKit-attached remote stream but is muted
 * (Chromium only feeds remote WebRTC audio to Web Audio while a media element
 * is playing it; LiveKit's own webAudioMix does the same). Its stream runs
 * source -> [noise suppression] -> normalization gain -> user gain -> shared
 * limiter, and the mix
 * plays straight out of the context, with output-device selection through
 * AudioContext.setSinkId. Where that is missing it plays through ONE output
 * <audio> element instead, selected with HTMLMediaElement.setSinkId.
 *
 * Screen-share sound can also get a "vocal cut" (utils/shareVocalCut): a dip
 * in the speech band between normalization and user gain, always or only
 * while a remote voice is talking (measured here, on the voice elements).
 * Soundboard clips (playBuffer, playElement) get the same cut, each on its own
 * filter chain, so a change of the setting reaches clips already playing.
 * With their own switch they are normalized too, towards the voices' target:
 * a decoded clip by its measured loudness, a clip still streaming by its
 * level as it plays.
 */
import {
    rmsDb,
    createNormalizer,
    normalizationGain,
    normalizerStep,
    clipNormalizationGain,
    clipNormalizerStep,
    type NormalizerState,
} from "./voiceNormalization";
import { measureLoudness } from "./soundLoudness";
import { rememberLevel, rememberedLevel } from "./normalizerMemory";
import { createSoftClipper } from "./softClip";
import { createVoiceDenoiser, type VoiceDenoiser } from "./voiceDenoiser";
import { contextNeedsResume, keepContextRunning } from "./keepContextRunning";
import { watchAudioClock, type AudioClockMonitor } from "./watchAudioClock";
import {
    VOCAL_CUT_BANDS,
    VOCAL_CUT_TICK_MS,
    bandGainDb,
    createSpeechHold,
    speechHoldStep,
    vocalCutDepth,
    vocalCutTimeConstant,
    type VocalCutMode,
} from "$lib/utils/shareVocalCut";

const NORMALIZE_TICK_MS = 100;

/** Normalization gain of each decoded clip, measured once: a cached clip is
 *  replayed many times. */
const clipGains = new WeakMap<AudioBuffer, number>();

function measuredClipGain(buffer: AudioBuffer): number {
    let gain = clipGains.get(buffer);
    if (gain === undefined) {
        try {
            const m = measureLoudness(buffer);
            gain = clipNormalizationGain(m.loudnessDb, m.peakDb);
        } catch {
            gain = 1;
        }
        clipGains.set(buffer, gain);
    }
    return gain;
}

/** A soundboard clip playing now, for normalization. A streamed clip has an
 *  analyser and is measured as it plays; a decoded one has its gain. */
interface PlayingClip {
    norm: GainNode;
    analyser: AnalyserNode | null;
    level: number | null;
    /** The measured gain of a decoded clip. */
    gain: number;
}

interface RoutedSource {
    source: MediaStreamAudioSourceNode;
    analyser: AnalyserNode;
    norm: GainNode;
    gain: GainNode;
    state: NormalizerState;
    /** Whose voice, for remembering its level between calls. */
    key: string | null;
    /** Vocal-cut peaking filters (screen-share sound only). */
    cut: BiquadFilterNode[] | null;
    /** Whether noise suppression is wanted, and the filter once loaded. */
    denoise: boolean;
    denoiser: VoiceDenoiser | null;
}

/** A remote voice the vocal cut listens to for speech. `source` is null
 *  when the element is routed and its own analyser is reused. */
interface VoiceTap {
    source: MediaStreamAudioSourceNode | null;
    analyser: AnalyserNode;
}

export interface CallAudioGraph {
    /** Route an element's stream through the graph. False when it cannot
     *  (no MediaStream yet, or the graph throws); the caller keeps the
     *  element on its direct path. `key` names the voice (a user id) so
     *  normalization resumes the level it had last time. `vocalCut` puts
     *  the vocal-cut filters in its path (screen-share sound). */
    route(
        el: HTMLAudioElement,
        key?: string,
        opts?: { vocalCut?: boolean },
    ): boolean;
    has(el: HTMLAudioElement): boolean;
    remove(el: HTMLAudioElement): void;
    /** Linear user gain (master x per-user level, 0..5) for a routed element. */
    setGain(el: HTMLAudioElement, gain: number): void;
    /** Turn noise suppression on a routed voice on or off. It loads in the
     *  background; the voice plays unfiltered until then, or for good where
     *  no model can run. */
    setDenoise(el: HTMLAudioElement, on: boolean): void;
    /** Whether a filter runs on any routed voice right now. */
    readonly denoising: boolean;
    /** Decode a clip for playBuffer. Null when it is not decodable audio. */
    decode(bytes: ArrayBuffer): Promise<AudioBuffer | null>;
    /** Play a decoded clip once into the mix (soundboard). Returns a stop
     *  function, or null when the graph is closed. `onEnd` runs when the
     *  clip finishes or is stopped. */
    playBuffer(
        buffer: AudioBuffer,
        gain: number,
        onEnd?: () => void,
    ): (() => void) | null;
    /** Route a media element (a streamed soundboard clip) into the mix at
     *  `gain`. The element's own output is replaced by the graph's, for good.
     *  Returns a function that disconnects it, or null when it cannot. */
    playElement(el: HTMLMediaElement, gain: number): (() => void) | null;
    setNormalize(on: boolean): void;
    /** Normalize soundboard clips (separate from voices). */
    setNormalizeSounds(on: boolean): void;
    /** How the vocal cut on screen-share sound behaves. */
    setVocalCutMode(mode: VocalCutMode): void;
    /** Whether any routed element or playing soundboard clip carries the
     *  vocal-cut filters. */
    readonly hasVocalCut: boolean;
    /** Listen to a remote voice element for speech (speaking mode). Its
     *  playback is untouched. False when it cannot. */
    watchVoice(el: HTMLAudioElement): boolean;
    /** Stop listening to every voice. */
    unwatchVoices(): void;
    setSink(deviceId: string | null): void;
    setMuted(muted: boolean): void;
    /** Whether the context is held suspended by autoplay policy. */
    readonly suspended: boolean;
    resume(): Promise<void>;
    close(): void;
}

type AudioContextWithSink = AudioContext & {
    setSinkId?: (id: string) => Promise<void>;
};

/** The vocal-cut filters, in series, at `depth`. Shared by share sound and
 *  soundboard clips so both are cut with identical parameters. */
function makeVocalCutChain(
    ctx: BaseAudioContext,
    depth: number,
): BiquadFilterNode[] {
    return VOCAL_CUT_BANDS.map((band) => {
        const f = ctx.createBiquadFilter();
        f.type = "peaking";
        f.frequency.value = band.frequency;
        f.Q.value = band.q;
        f.gain.value = bandGainDb(band, depth);
        return f;
    });
}

/** Wire `from` through `chain` into `to`; an empty chain links them directly. */
function connectThrough(
    from: AudioNode,
    chain: readonly AudioNode[],
    to: AudioNode,
): void {
    let prev = from;
    for (const node of chain) {
        prev.connect(node);
        prev = node;
    }
    prev.connect(to);
}

/** Ramp every band of a chain to `depth` (set directly when suspended so
 *  automation events don't accumulate while audio time is frozen). */
function setChainDepth(
    chain: readonly BiquadFilterNode[],
    depth: number,
    at: number,
    timeConstant: number,
    running: boolean,
): void {
    for (let i = 0; i < chain.length; i++) {
        const target = bandGainDb(VOCAL_CUT_BANDS[i], depth);
        if (running) {
            chain[i].gain.setTargetAtTime(target, at, timeConstant);
        } else {
            chain[i].gain.value = target;
        }
    }
}

export function createCallAudioGraph(opts: {
    sinkId: string | null;
    muted: boolean;
    normalize: boolean;
    normalizeSounds: boolean;
    onSuspendedChange: () => void;
    /** The mix has been too slow for real time for some seconds while voices
     *  were filtered, so everyone is heard with gaps. Once, until another
     *  filter is added. */
    onDenoiseBehind?: () => void;
}): CallAudioGraph | null {
    if (typeof AudioContext === "undefined") return null;
    let ctx: AudioContext;
    // Null when the mix plays straight out of the context (see below).
    let out: HTMLAudioElement | null = null;
    let limiter: GainNode;
    let deafen: GainNode;
    try {
        // 48 kHz is what calls carry and the only rate the noise models run
        // at. Firefox can't take a stream into a context at another rate than
        // the output device's, so there it follows the device.
        ctx = navigator.userAgent.includes("Firefox/")
            ? new AudioContext()
            : new AudioContext({ sampleRate: 48000 });
        // Soft clipper on the mix: a 500% boost of someone already loud would
        // otherwise hard-clip.
        const clipper = createSoftClipper(ctx);
        limiter = clipper.input;
        deafen = ctx.createGain();
        deafen.gain.value = opts.muted ? 0 : 1;
        clipper.output.connect(deafen);
        // Where the context can pick its output device, play straight to it.
        // Going through a MediaStream into an <audio> element instead puts a
        // second clock in the path: Chromium time-stretches that stream to
        // absorb drift, so call audio and soundboard clips slowed down under
        // CPU or audio-device contention (OBS running) and sped up again to
        // catch up.
        if (typeof (ctx as AudioContextWithSink).setSinkId === "function") {
            deafen.connect(ctx.destination);
        } else {
            const dest = ctx.createMediaStreamDestination();
            deafen.connect(dest);
            out = document.createElement("audio");
            out.autoplay = true;
            out.srcObject = dest.stream;
            document.body.appendChild(out);
        }
    } catch {
        return null;
    }
    const sinkTarget = out as
        | (HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> })
        | null;
    const setSink = (id: string | null) => {
        const target = sinkTarget ?? (ctx as AudioContextWithSink);
        void target.setSinkId?.(id ?? "")?.catch(() => {});
    };
    setSink(opts.sinkId);

    const routed = new Map<HTMLAudioElement, RoutedSource>();
    let normalize = opts.normalize;
    let normalizeSounds = opts.normalizeSounds;
    let timer: ReturnType<typeof setInterval> | null = null;
    let closed = false;
    const buf = new Float32Array(2048);

    // Vocal cut: the mode, the depth the filters head for, and the speech
    // detector that drives it in speaking mode.
    let cutMode: VocalCutMode = "off";
    let cutDepth = 0;
    let cutCount = 0;
    const taps = new Map<HTMLAudioElement, VoiceTap>();
    const speech = createSpeechHold();
    let speechTimer: ReturnType<typeof setInterval> | null = null;

    const applyCut = (depth: number) => {
        if (depth === cutDepth) return;
        const tc = vocalCutTimeConstant(cutDepth, depth);
        cutDepth = depth;
        const running = ctx.state === "running";
        const now = ctx.currentTime;
        for (const r of routed.values())
            if (r.cut) setChainDepth(r.cut, depth, now, tc, running);
        for (const chain of soundCuts)
            setChainDepth(chain, depth, now, tc, running);
    };
    /** Vocal-cut chains of the soundboard clips playing now. */
    const soundCuts = new Set<BiquadFilterNode[]>();
    /** Stop callbacks for active playBuffer clips so close() tears them down. */
    const activeBuffers = new Set<() => void>();
    /** Soundboard clips playing now, so normalization follows the setting. */
    const clips = new Set<PlayingClip>();
    const streamingClips = () => {
        for (const c of clips) if (c.analyser) return true;
        return false;
    };
    const hasCuts = () => cutCount > 0 || soundCuts.size > 0;
    const speechTick = () => {
        if (ctx.state !== "running") return;
        let loudest = -Infinity;
        for (const tap of taps.values()) {
            tap.analyser.getFloatTimeDomainData(buf);
            const db = rmsDb(buf);
            if (db > loudest) loudest = db;
        }
        applyCut(
            vocalCutDepth(cutMode, speechHoldStep(speech, loudest, Date.now())),
        );
    };
    const syncSpeechTimer = () => {
        const want = cutMode === "speaking" && hasCuts() && !closed;
        if (want && speechTimer === null)
            speechTimer = setInterval(speechTick, VOCAL_CUT_TICK_MS);
        else if (!want && speechTimer !== null) {
            clearInterval(speechTimer);
            speechTimer = null;
        }
    };
    const dropTap = (el: HTMLAudioElement) => {
        const tap = taps.get(el);
        if (!tap) return;
        taps.delete(el);
        tap.source?.disconnect();
    };
    const unwatchAll = () => {
        for (const el of [...taps.keys()]) dropTap(el);
    };

    const tick = () => {
        if (ctx.state !== "running") return;
        const now = ctx.currentTime;
        if (normalize)
            for (const r of routed.values()) {
                r.analyser.getFloatTimeDomainData(buf);
                const step = normalizerStep(
                    r.state,
                    rmsDb(buf),
                    NORMALIZE_TICK_MS / 1000,
                    r.norm.gain.value,
                );
                if (step === null) continue;
                r.norm.gain.setTargetAtTime(step.gain, now, step.timeConstant);
                if (r.key) rememberLevel(r.key, r.state);
            }
        if (normalizeSounds)
            for (const c of clips) {
                if (!c.analyser) continue;
                c.analyser.getFloatTimeDomainData(buf);
                const step = clipNormalizerStep(
                    c,
                    rmsDb(buf),
                    c.norm.gain.value,
                );
                if (step === null) continue;
                c.norm.gain.setTargetAtTime(step.gain, now, step.timeConstant);
            }
    };
    const syncTimer = () => {
        const want =
            ((normalize && routed.size > 0) ||
                (normalizeSounds && streamingClips())) &&
            !closed;
        if (want && timer === null)
            timer = setInterval(tick, NORMALIZE_TICK_MS);
        else if (!want && timer !== null) {
            clearInterval(timer);
            timer = null;
        }
    };

    /** A soundboard clip starts: its own cut chain, at the current depth, so
     *  a mid-clip change of the setting reaches it. */
    const addSoundCut = (): BiquadFilterNode[] => {
        const chain = makeVocalCutChain(ctx, cutDepth);
        soundCuts.add(chain);
        syncSpeechTimer();
        return chain;
    };
    const dropSoundCut = (chain: BiquadFilterNode[]) => {
        if (!soundCuts.delete(chain)) return;
        for (const f of chain) f.disconnect();
        syncSpeechTimer();
    };
    /** A soundboard clip's normalization stage. `buffer` for a decoded clip
     *  (gain measured up front); without one the clip is measured live
     *  through an analyser fed from `src`. */
    const addClip = (src: AudioNode, buffer?: AudioBuffer): PlayingClip => {
        const norm = ctx.createGain();
        let analyser: AnalyserNode | null = null;
        let gain = 1;
        if (buffer) {
            gain = measuredClipGain(buffer);
        } else {
            analyser = ctx.createAnalyser();
            analyser.fftSize = buf.length;
            src.connect(analyser);
        }
        norm.gain.value = normalizeSounds ? gain : 1;
        const clip: PlayingClip = { norm, analyser, level: null, gain };
        clips.add(clip);
        syncTimer();
        return clip;
    };
    const dropClip = (clip: PlayingClip) => {
        if (!clips.delete(clip)) return;
        clip.norm.disconnect();
        clip.analyser?.disconnect();
        syncTimer();
    };

    /** Feed a voice's measuring and gain stages from its filter, or straight
     *  from its source. */
    const wireSource = (r: RoutedSource) => {
        r.source.disconnect();
        r.denoiser?.node.disconnect();
        const head = r.denoiser?.node ?? r.source;
        if (r.denoiser) r.source.connect(r.denoiser.node);
        head.connect(r.analyser);
        head.connect(r.norm);
    };
    const denoising = () => {
        for (const r of routed.values()) if (r.denoiser) return true;
        return false;
    };
    // Watches whether the mix keeps up, only while voices are filtered: each
    // filter is one more model on its audio thread.
    let clock: AudioClockMonitor | null = null;
    const syncClock = () => {
        if (denoising()) clock ??= watchAudioClock(ctx, opts.onDenoiseBehind);
        else {
            clock?.stop();
            clock = null;
        }
    };
    /** Take a voice's filter away (the caller rewires or drops the voice). */
    const dropDenoiser = (r: RoutedSource): boolean => {
        r.denoise = false;
        const d = r.denoiser;
        if (!d) return false;
        r.denoiser = null;
        d.close();
        syncClock();
        return true;
    };

    const start = async () => {
        try {
            if (contextNeedsResume(ctx.state)) await ctx.resume();
        } catch {
            /* stays suspended; surfaced via `suspended` */
        }
        void out?.play().catch(() => {});
    };
    ctx.onstatechange = () => opts.onSuspendedChange();
    // iOS interrupts the context in the background; resume it on return.
    const stopKeepAlive = keepContextRunning(ctx);
    void start();

    return {
        route(el, key, opts) {
            if (closed || routed.has(el)) return routed.has(el);
            const stream = el.srcObject;
            if (!(stream instanceof MediaStream)) return false;
            try {
                const source = ctx.createMediaStreamSource(stream);
                const analyser = ctx.createAnalyser();
                analyser.fftSize = buf.length;
                const norm = ctx.createGain();
                const gain = ctx.createGain();
                source.connect(analyser);
                source.connect(norm);
                const cut = opts?.vocalCut
                    ? makeVocalCutChain(ctx, cutDepth)
                    : null;
                connectThrough(norm, cut ?? [], gain);
                gain.connect(limiter);
                const seed = key ? rememberedLevel(key) : null;
                const state = createNormalizer(seed ?? undefined);
                // Start at the remembered gain rather than gliding up to it.
                const startGain = normalize
                    ? normalizationGain(state.level)
                    : null;
                if (startGain !== null) norm.gain.value = startGain;
                routed.set(el, {
                    source,
                    analyser,
                    norm,
                    gain,
                    state,
                    key: key ?? null,
                    cut,
                    denoise: false,
                    denoiser: null,
                });
                if (cut) cutCount++;
            } catch {
                return false;
            }
            syncTimer();
            syncSpeechTimer();
            void start();
            return true;
        },
        has: (el) => routed.has(el),
        remove(el) {
            dropTap(el);
            const r = routed.get(el);
            if (!r) return;
            routed.delete(el);
            if (r.cut) {
                cutCount--;
                for (const f of r.cut) f.disconnect();
            }
            if (r.key && normalize) rememberLevel(r.key, r.state, true);
            r.source.disconnect();
            dropDenoiser(r);
            r.analyser.disconnect();
            r.norm.disconnect();
            r.gain.disconnect();
            syncTimer();
            syncSpeechTimer();
        },
        setGain(el, gain) {
            const r = routed.get(el);
            if (!r) return;
            // A short ramp, not a jump: dragging the slider must not click.
            if (ctx.state === "running") {
                r.gain.gain.setTargetAtTime(gain, ctx.currentTime, 0.02);
            } else {
                r.gain.gain.value = gain;
            }
        },
        setDenoise(el, on) {
            const r = routed.get(el);
            if (!r || r.denoise === on) return;
            if (!on) {
                if (dropDenoiser(r)) wireSource(r);
                return;
            }
            r.denoise = true;
            createVoiceDenoiser(ctx).then(
                (d) => {
                    // Turned off, gone, or a later request got here first.
                    if (!r.denoise || r.denoiser || routed.get(el) !== r) {
                        d.close();
                        return;
                    }
                    r.denoiser = d;
                    wireSource(r);
                    syncClock();
                    clock?.reset();
                },
                (err) =>
                    console.warn("Can't filter an incoming voice here:", err),
            );
        },
        get denoising() {
            return denoising();
        },
        async decode(bytes) {
            if (closed) return null;
            try {
                return await ctx.decodeAudioData(bytes);
            } catch {
                return null;
            }
        },
        playBuffer(buffer, gain, onEnd) {
            if (closed) return null;
            try {
                const src = ctx.createBufferSource();
                const g = ctx.createGain();
                g.gain.value = gain;
                src.buffer = buffer;
                const clip = addClip(src, buffer);
                const chain = addSoundCut();
                connectThrough(src, [clip.norm, ...chain], g);
                g.connect(limiter);
                let ended = false;
                let stallTimer: ReturnType<typeof setTimeout> | null = null;
                const finish = () => {
                    if (ended) return;
                    ended = true;
                    activeBuffers.delete(stop);
                    if (stallTimer !== null) {
                        clearTimeout(stallTimer);
                        stallTimer = null;
                    }
                    src.onended = null;
                    src.disconnect();
                    g.disconnect();
                    dropSoundCut(chain);
                    dropClip(clip);
                    onEnd?.();
                };
                const stop = () => {
                    if (ended) return;
                    try {
                        src.stop();
                    } catch {
                        /* already stopped */
                    }
                    finish();
                };
                activeBuffers.add(stop);
                src.onended = finish;
                void start();
                src.start();
                // If the context stays suspended (e.g. autoplay blocked),
                // `onended` never fires; clean up so soundCuts/speechTimer
                // aren't stranded forever.
                if (ctx.state !== "running") {
                    const durationMs = Number.isFinite(buffer.duration)
                        ? Math.ceil(buffer.duration * 1000)
                        : 0;
                    stallTimer = setTimeout(() => {
                        stallTimer = null;
                        if (ctx.state !== "running") stop();
                    }, durationMs + 5000);
                }
                return stop;
            } catch {
                return null;
            }
        },
        playElement(el, gain) {
            if (closed) return null;
            try {
                const src = ctx.createMediaElementSource(el);
                const g = ctx.createGain();
                g.gain.value = gain;
                const clip = addClip(src);
                const chain = addSoundCut();
                connectThrough(src, [clip.norm, ...chain], g);
                g.connect(limiter);
                void start();
                return () => {
                    src.disconnect();
                    g.disconnect();
                    dropSoundCut(chain);
                    dropClip(clip);
                };
            } catch {
                return null;
            }
        },
        setNormalize(on) {
            normalize = on;
            const glide = (node: GainNode, value: number) => {
                if (ctx.state === "running") {
                    node.gain.setTargetAtTime(value, ctx.currentTime, 0.1);
                } else {
                    node.gain.value = value;
                }
            };
            if (!on)
                for (const r of routed.values()) {
                    r.state.level = null;
                    glide(r.norm, 1);
                }
            syncTimer();
        },
        setNormalizeSounds(on) {
            normalizeSounds = on;
            const glide = (node: GainNode, value: number) => {
                if (ctx.state === "running") {
                    node.gain.setTargetAtTime(value, ctx.currentTime, 0.1);
                } else {
                    node.gain.value = value;
                }
            };
            for (const c of clips) {
                if (c.analyser) {
                    // A streamed clip relearns from the next window.
                    c.level = null;
                    if (!on) glide(c.norm, 1);
                } else {
                    glide(c.norm, on ? c.gain : 1);
                }
            }
            syncTimer();
        },
        setVocalCutMode(mode) {
            cutMode = mode;
            if (mode !== "speaking") unwatchAll();
            // Speaking mode starts uncut and lets the detector decide.
            applyCut(vocalCutDepth(mode, false));
            syncSpeechTimer();
        },
        get hasVocalCut() {
            return hasCuts();
        },
        watchVoice(el) {
            if (closed) return false;
            if (taps.has(el)) return true;
            const r = routed.get(el);
            if (r) {
                taps.set(el, { source: null, analyser: r.analyser });
                return true;
            }
            const stream = el.srcObject;
            if (!(stream instanceof MediaStream)) return false;
            try {
                const source = ctx.createMediaStreamSource(stream);
                const analyser = ctx.createAnalyser();
                analyser.fftSize = buf.length;
                source.connect(analyser);
                taps.set(el, { source, analyser });
            } catch {
                return false;
            }
            void start();
            return true;
        },
        unwatchVoices: () => unwatchAll(),
        setSink,
        setMuted(muted) {
            deafen.gain.value = muted ? 0 : 1;
        },
        get suspended() {
            return !closed && contextNeedsResume(ctx.state);
        },
        resume: start,
        close() {
            if (closed) return;
            closed = true;
            for (const stop of [...activeBuffers]) stop();
            for (const chain of [...soundCuts]) dropSoundCut(chain);
            for (const clip of [...clips]) dropClip(clip);
            syncTimer();
            syncSpeechTimer();
            unwatchAll();
            if (normalize)
                for (const r of routed.values())
                    if (r.key) rememberLevel(r.key, r.state, true);
            for (const r of routed.values()) dropDenoiser(r);
            routed.clear();
            ctx.onstatechange = null;
            stopKeepAlive();
            if (out) {
                out.pause();
                out.srcObject = null;
                out.remove();
            }
            void ctx.close().catch(() => {});
        },
    };
}
