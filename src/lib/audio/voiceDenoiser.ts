/**
 * Noise suppression for one incoming voice ($lib/audio/callAudioGraph):
 * FastEnhancer's Tiny model on the CPU, or RNNoise where there is no WASM
 * SIMD. Tiny because every filtered person costs a model of their own.
 */
import { createFastEnhancerNode, fastEnhancerSupported } from "./fastenhancer";
import { createRnnoiseNode, rnnoiseSupported } from "./rnnoise";
import { acquireVoiceFilters } from "./voiceFilterLifetime";

export interface VoiceDenoiser {
    node: AudioNode;
    close(): void;
}

export function voiceDenoiseSupported(): boolean {
    return fastEnhancerSupported() || rnnoiseSupported();
}

/** Rejects where no model can run (also in a context not at 48 kHz). */
export async function createVoiceDenoiser(
    ctx: BaseAudioContext,
): Promise<VoiceDenoiser> {
    const release = acquireVoiceFilters();
    try {
        const node = await (fastEnhancerSupported()
            ? createFastEnhancerNode(ctx, "tiny").catch((err) => {
                  console.warn("FastEnhancer unavailable, using RNNoise:", err);
                  return createRnnoiseNode(ctx);
              })
            : createRnnoiseNode(ctx));
        return {
            node,
            close() {
                node.disconnect();
                // The context lives on, and with it the processor until told.
                node.port.postMessage({ type: "stop" });
                release();
            },
        };
    } catch (err) {
        release();
        throw err;
    }
}
