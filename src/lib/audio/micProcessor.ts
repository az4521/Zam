/**
 * The call's mic processing as a LiveKit audio processor: the user's mic
 * track runs through Zam's mic chain ($lib/audio/micChain: DeepFilterNet3
 * and/or AGC2) and LiveKit sends the chain's output instead.
 *
 * Runs in its own 48 kHz AudioContext rather than LiveKit's (whose rate
 * follows the output device): DeepFilterNet3 only works at 48 kHz. A device
 * switch only swaps the source node; the context, and a DeepFilterNet3
 * that has already loaded, carry over.
 *
 * A settings change mid-call goes through reconfigure(), which rebuilds the
 * chain inside this processor and keeps sending on the same track. Swapping
 * processors with LiveKit's setProcessor/stopProcessor instead re-applies the
 * mic's saved constraints first (applyConstraints), which can throw
 * OverconstrainedError right after a restart, and by then it has already
 * torn the old processor down, leaving the call sending a dead track.
 */
import type {
    AudioProcessorOptions,
    Track,
    TrackProcessor,
} from "livekit-client";
import {
    createMicChain,
    type DenoiseEngine,
    type MicChain,
    type MicChainOptions,
} from "./micChain";
import { DEEP_FILTER_SAMPLE_RATE } from "./deepFilter";
import { contextNeedsResume, keepContextRunning } from "./keepContextRunning";
import { watchAudioClock, type AudioClockMonitor } from "./watchAudioClock";
import type { DenoiseBackend } from "$lib/utils/noiseSuppressionMode";

/** How long to wait for a suspended context before sending the raw mic. */
const RESUME_WAIT_MS = 300;
/** How long init waits for DeepFilterNet3 to splice in. The join compiles
 *  the model beforehand, so this only covers the worklet's own start-up. */
const DENOISE_WAIT_MS = 2000;

export type MicProcessor = TrackProcessor<
    Track.Kind.Audio,
    AudioProcessorOptions
> & {
    readonly config: MicChainOptions;
    /** Whether a noise model is running on what is being sent right now. */
    readonly denoising: boolean;
    /** What runs on what is being sent, and how fast the audio clock goes (1 =
     *  real time; less means the chain is too slow and audio is lost). */
    debug(): {
        engine: DenoiseEngine | null;
        backend: DenoiseBackend | null;
        ratio: number | null;
    };
    /** Judge afresh whether the chain keeps up: something else that took the
     *  CPU is gone. */
    resetClock(): void;
    /** Switch to another chain without LiveKit swapping the processor. */
    reconfigure(config: MicChainOptions): Promise<void>;
};

/** Neither stage: the raw mic, still sent through this processor. */
export const PASSTHROUGH_CHAIN: MicChainOptions = {
    denoise: null,
    level: null,
    pauseGate: false,
    attenuationDb: 25,
};

/** `onBehind` runs when the chain has been too slow for real time for some
 *  seconds, once per chain. */
export function createMicProcessor(
    initial: MicChainOptions,
    onBehind?: () => void,
): MicProcessor {
    let config = initial;
    let ctx: AudioContext | null = null;
    // The newest chain, and the one being sent: the older one until a
    // reconfigure has the new one's model loaded.
    let chain: MicChain | null = null;
    let live: MicChain | null = null;
    let clock: AudioClockMonitor | null = null;
    let dest: MediaStreamAudioDestinationNode | null = null;
    let source: MediaStreamAudioSourceNode | null = null;
    // iOS stops the context when the app is backgrounded; a stopped chain
    // sends silence, so it is resumed on return (see keepContextRunning).
    let stopKeepAlive: (() => void) | null = null;

    const teardown = () => {
        stopKeepAlive?.();
        stopKeepAlive = null;
        clock?.stop();
        clock = null;
        source?.disconnect();
        source = null;
        chain?.destroy();
        if (live !== chain) live?.destroy();
        chain = live = null;
        dest?.stream.getTracks().forEach((t) => t.stop());
        dest = null;
        if (ctx) void ctx.close().catch(() => {});
        ctx = null;
        processor.processedTrack = undefined;
    };

    const init = async ({ track }: AudioProcessorOptions): Promise<void> => {
        teardown();
        try {
            ctx = new AudioContext({ sampleRate: DEEP_FILTER_SAMPLE_RATE });
            if (ctx.state !== "running")
                await Promise.race([
                    ctx.resume().catch(() => {}),
                    new Promise((r) => setTimeout(r, RESUME_WAIT_MS)),
                ]);
            // A context that won't run would send silence; with no
            // processedTrack LiveKit sends the raw mic instead.
            if (ctx.state !== "running") throw new Error("context suspended");
            stopKeepAlive = keepContextRunning(ctx);
            chain = createMicChain(ctx, config);
            dest = ctx.createMediaStreamDestination();
            chain.output.connect(dest);
            live = chain;
            // Throws where a 48 kHz context can't take a mic at another rate
            // (older Firefox): fall back to the raw mic.
            source = ctx.createMediaStreamSource(new MediaStream([track]));
            source.connect(chain.input);
            const ready = chain.denoiseReady;
            await Promise.race([
                ready,
                new Promise((r) => setTimeout(r, DENOISE_WAIT_MS)),
            ]);
            processor.processedTrack = dest.stream.getAudioTracks()[0];
            clock = watchAudioClock(ctx, onBehind);
        } catch (err) {
            console.warn("Mic processing unavailable, sending raw mic:", err);
            teardown();
        }
    };

    const restart = async (opts: AudioProcessorOptions): Promise<void> => {
        if (!ctx || !chain || ctx.state === "closed") return init(opts);
        // A restart after an interruption (iOS audio session taken by another
        // app) can leave the context suspended or interrupted, and a
        // suspended context sends silence. Bounded like init's resume.
        if (contextNeedsResume(ctx.state))
            await Promise.race([
                ctx.resume().catch(() => {}),
                new Promise((r) => setTimeout(r, RESUME_WAIT_MS)),
            ]);
        source?.disconnect();
        try {
            source = ctx.createMediaStreamSource(new MediaStream([opts.track]));
            source.connect(chain.input);
            clock?.reset();
        } catch {
            await init(opts);
        }
    };

    const reconfigure = async (next: MicChainOptions): Promise<void> => {
        if (
            next.denoise === config.denoise &&
            next.level === config.level &&
            next.pauseGate === config.pauseGate &&
            next.attenuationDb === config.attenuationDb &&
            Boolean(next.feGpu) === Boolean(config.feGpu) &&
            Boolean(next.feNpu) === Boolean(config.feNpu)
        )
            return;
        config = next;
        // Not running (init failed or not yet called): the next init uses it.
        if (!ctx || !chain || !dest || !source || ctx.state === "closed")
            return;
        const fresh = createMicChain(ctx, config);
        chain = fresh;
        source.connect(fresh.input);
        // Two chains run until the switch.
        clock?.reset();
        // Keep sending the old chain until DeepFilterNet3 is in the new one.
        await Promise.race([
            fresh.denoiseReady,
            new Promise((r) => setTimeout(r, DENOISE_WAIT_MS)),
        ]);
        if (chain !== fresh || !dest) {
            fresh.destroy();
            return;
        }
        fresh.output.connect(dest);
        // Not simply the chain before this one: a reconfigure that this one
        // overtook never got to send, and left the chain it was to replace.
        live?.destroy();
        live = fresh;
        clock?.reset();
    };

    const processor: MicProcessor = {
        name: "zam-mic-processor",
        get config() {
            return config;
        },
        get denoising() {
            return !!processor.processedTrack && !!live?.engine;
        },
        debug: () => ({
            engine: live?.engine ?? null,
            backend: live?.backend ?? null,
            ratio: clock?.ratio ?? null,
        }),
        resetClock: () => clock?.reset(),
        reconfigure,
        processedTrack: undefined,
        init,
        restart,
        async destroy() {
            teardown();
        },
    };
    return processor;
}
