/**
 * Loudness measurement and gain helpers for soundboard clips.
 *
 * Loudness is an approximation of BS.1770 integrated loudness: a first-order
 * high-pass (about 100 Hz) on the mono downmix, mean-square over 50 ms windows,
 * an absolute gate at -50 dBFS and a relative gate 15 dB below the ungated mean.
 * There is no K-weighting, so the value is a dBFS RMS figure, not LUFS.
 */

/** Structural subset of AudioBuffer, so tests can pass plain objects. */
export interface AudioBufferLike {
    numberOfChannels: number;
    sampleRate: number;
    length: number;
    getChannelData(channel: number): Float32Array;
}

export interface LoudnessMeasure {
    /** Gated RMS in dBFS; -Infinity for a silent clip. */
    loudnessDb: number;
    /** Max absolute sample over all channels in dBFS; -Infinity for silence. */
    peakDb: number;
}

export const TARGET_LOUDNESS_DB = -20;
export const PEAK_CEILING_DB = -1;

const WINDOW_SECONDS = 0.05;
const ABSOLUTE_GATE_DB = -50;
const RELATIVE_GATE_DB = -15;
const HIGH_PASS_HZ = 100;
const MIN_GAIN = 0.05;
const MAX_GAIN = 8;

function toDb(linear: number): number {
    return linear > 0 ? 10 * Math.log10(linear) : -Infinity;
}

function toAmplitudeDb(linear: number): number {
    return linear > 0 ? 20 * Math.log10(linear) : -Infinity;
}

/** Mono downmix of all channels, high-passed with a first-order filter. */
function filteredMono(buf: AudioBufferLike): Float32Array {
    const n = buf.length;
    const mono = new Float32Array(n);
    const channels = buf.numberOfChannels;
    if (channels > 0) {
        for (let c = 0; c < channels; c++) {
            const data = buf.getChannelData(c);
            for (let i = 0; i < n; i++) mono[i] += data[i];
        }
        const scale = 1 / channels;
        for (let i = 0; i < n; i++) mono[i] *= scale;
    }
    const rc = 1 / (2 * Math.PI * HIGH_PASS_HZ);
    const dt = 1 / buf.sampleRate;
    const a = rc / (rc + dt);
    let prevIn = 0;
    let prevOut = 0;
    for (let i = 0; i < n; i++) {
        const x = mono[i];
        const y = a * (prevOut + x - prevIn);
        prevIn = x;
        prevOut = y;
        mono[i] = y;
    }
    return mono;
}

/** Measure gated loudness (dBFS RMS) and sample peak (dBFS) of a clip. */
export function measureLoudness(buf: AudioBufferLike): LoudnessMeasure {
    let peak = 0;
    for (let c = 0; c < buf.numberOfChannels; c++) {
        const data = buf.getChannelData(c);
        for (let i = 0; i < data.length; i++) {
            const v = Math.abs(data[i]);
            if (v > peak) peak = v;
        }
    }
    const peakDb = toAmplitudeDb(peak);

    const mono = filteredMono(buf);
    const windowLen = Math.max(1, Math.round(buf.sampleRate * WINDOW_SECONDS));
    const meanSquares: number[] = [];
    for (let start = 0; start < mono.length; start += windowLen) {
        const end = Math.min(mono.length, start + windowLen);
        let sum = 0;
        for (let i = start; i < end; i++) sum += mono[i] * mono[i];
        meanSquares.push(sum / (end - start));
    }

    const absoluteKept = meanSquares.filter(
        (ms) => toDb(ms) > ABSOLUTE_GATE_DB,
    );
    if (absoluteKept.length === 0) return { loudnessDb: -Infinity, peakDb };

    const ungatedMean =
        absoluteKept.reduce((a, b) => a + b, 0) / absoluteKept.length;
    const relativeThreshold = toDb(ungatedMean) + RELATIVE_GATE_DB;
    const kept = absoluteKept.filter((ms) => toDb(ms) > relativeThreshold);
    if (kept.length === 0) return { loudnessDb: -Infinity, peakDb };

    const gatedMean = kept.reduce((a, b) => a + b, 0) / kept.length;
    return { loudnessDb: toAmplitudeDb(Math.sqrt(gatedMean)), peakDb };
}

/**
 * Linear gain that brings the clip to `target` dBFS, capped so the peak stays
 * at or below PEAK_CEILING_DB, and clamped to [0.05, 8]. Silent clips get 1.
 */
export function normalizeGain(
    m: LoudnessMeasure,
    target: number = TARGET_LOUDNESS_DB,
): number {
    if (!Number.isFinite(m.loudnessDb)) return 1;
    let gain = Math.pow(10, (target - m.loudnessDb) / 20);
    if (Number.isFinite(m.peakDb)) {
        const peakCap = Math.pow(10, (PEAK_CEILING_DB - m.peakDb) / 20);
        gain = Math.min(gain, peakCap);
    }
    return Math.min(MAX_GAIN, Math.max(MIN_GAIN, gain));
}

/** Per-channel copies scaled by `gain` and hard-clipped to [-1, 1]. */
export function applyGain(buf: AudioBufferLike, gain: number): Float32Array[] {
    const out: Float32Array[] = [];
    for (let c = 0; c < buf.numberOfChannels; c++) {
        const src = buf.getChannelData(c);
        const dst = new Float32Array(buf.length);
        for (let i = 0; i < buf.length; i++) {
            const v = src[i] * gain;
            dst[i] = v > 1 ? 1 : v < -1 ? -1 : v;
        }
        out.push(dst);
    }
    return out;
}
