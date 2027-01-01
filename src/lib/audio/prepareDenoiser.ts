/**
 * Get the mic's noise model ready ahead of a call, so the mic is filtered
 * from its first sample: a plugin's filter where it runs, else FastEnhancer
 * (RNNoise or DeepFilterNet3 where they were asked for).
 */
import { prepareDeepFilter } from "./deepFilter";
import { prepareRnnoise } from "./rnnoise";
import { prepareFastEnhancer } from "./fastenhancer";
import { prepareFastEnhancerGpu } from "./fastenhancerGpu";
import { micFilterUsable, waitForMicFilter } from "./micFilters";
import type { DenoiseEngine } from "./micChain";
import { acquireVoiceFilters } from "./voiceFilterLifetime";

/** How long a join waits for the filter's plugin to finish loading. */
const PLUGIN_LOAD_WAIT_MS = 3000;

const feModel = (engine: DenoiseEngine) =>
    engine === "fastenhancer-tiny" ? "tiny" : "base";

/** Resolves true once the engine the chain will use is ready, false after
 *  `timeoutMs` or when nothing can be. Holds the voice filters while it
 *  works, so a prepare with no call after it is released after the grace. */
export async function prepareDenoiser(
    engine: DenoiseEngine,
    timeoutMs: number,
    gpu = false,
    npu = false,
): Promise<boolean> {
    const release = acquireVoiceFilters();
    try {
        return await prepareDenoiserNow(engine, timeoutMs, gpu, npu);
    } finally {
        release();
    }
}

async function prepareDenoiserNow(
    engine: DenoiseEngine,
    timeoutMs: number,
    gpu: boolean,
    npu: boolean,
): Promise<boolean> {
    if (engine === "fastenhancer" || engine === "fastenhancer-tiny") {
        if (npu && (await prepareFastEnhancerGpu(feModel(engine), "webnn")))
            return true;
        // The GPU first where asked for; the chain falls back to the CPU
        // worklet without it, so get that ready instead.
        if (gpu && (await prepareFastEnhancerGpu(feModel(engine)))) return true;
        return (await prepareFastEnhancer(feModel(engine))) || prepareRnnoise();
    }
    if (engine === "rnnoise") return prepareRnnoise();
    if (engine !== "deepfilter") {
        const filter = await waitForMicFilter(engine, PLUGIN_LOAD_WAIT_MS);
        if (filter && micFilterUsable(filter)) {
            if (!filter.prepare) return true;
            const r = await filter
                .prepare(timeoutMs)
                .catch((): "failed" => "failed");
            // Still getting ready: the chain tries it again and falls back
            // to FastEnhancer itself if it must.
            if (r !== "failed") return r === "ready";
        }
        return (await prepareFastEnhancer()) || prepareRnnoise();
    }
    return prepareDeepFilter(timeoutMs);
}

/** Background download of whatever the chosen mode will need. Holds the
 *  voice filters while it runs; with no call after it they are released
 *  after the grace (the disk copy stays). */
export async function prefetchDenoiser(engine: DenoiseEngine): Promise<void> {
    const release = acquireVoiceFilters();
    try {
        await prefetchDenoiserNow(engine);
    } finally {
        release();
    }
}

async function prefetchDenoiserNow(engine: DenoiseEngine): Promise<void> {
    if (engine === "fastenhancer" || engine === "fastenhancer-tiny") {
        await prepareFastEnhancer(feModel(engine));
        return;
    }
    if (engine === "rnnoise") {
        await prepareRnnoise();
        return;
    }
    const { prefetchDeepFilter } = await import("./deepFilter");
    if (engine !== "deepfilter") {
        // Plugins load at startup; give them a while.
        const filter = await waitForMicFilter(engine, 30_000);
        if (filter && micFilterUsable(filter)) {
            await filter
                .prefetch?.()
                .catch((err) =>
                    console.warn(`Noise filter ${engine} prefetch:`, err),
                );
            return;
        }
        await prepareFastEnhancer();
        return;
    }
    await prefetchDeepFilter();
}
