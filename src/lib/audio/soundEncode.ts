/**
 * Encodes a soundboard clip for upload: WebCodecs Opus in Ogg when available,
 * otherwise 16-bit PCM WAV at the highest rate that fits the size limit.
 */

import { MAX_SOUND_BYTES } from "../utils/soundboard";
import type { AudioBufferLike } from "./soundLoudness";
import { applyGain } from "./soundLoudness";
import { muxOggOpus } from "./oggOpus";

const OPUS_RATE = 48000;
const OPUS_FRAME_SAMPLES = 960; // 20 ms at 48 kHz
const OPUS_BITRATE = 96000;
const OPUS_LOW_BITRATE = 48000;
const DEFAULT_PRE_SKIP = 312;
const WAV_RATES = [48000, 32000, 24000, 16000];
const WAV_HEADER_BYTES = 44;

export interface EncodeSoundOptions {
    maxBytes?: number;
}

export interface EncodedSound {
    blob: Blob;
    mimetype: string;
}

interface WebCodecsGlobals {
    AudioEncoder?: typeof AudioEncoder;
    AudioData?: typeof AudioData;
    OfflineAudioContext?: typeof OfflineAudioContext;
    webkitOfflineAudioContext?: typeof OfflineAudioContext;
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
}

function globals(): WebCodecsGlobals {
    return globalThis as unknown as WebCodecsGlobals;
}

/** Average of all channels into one Float32Array. */
function downmixMono(channels: Float32Array[]): Float32Array {
    if (channels.length === 1) return channels[0];
    const length = channels[0].length;
    const out = new Float32Array(length);
    for (const ch of channels) {
        for (let i = 0; i < length; i++) out[i] += ch[i];
    }
    const scale = 1 / channels.length;
    for (let i = 0; i < length; i++) out[i] *= scale;
    return out;
}

function resampleLinear(
    src: Float32Array,
    from: number,
    to: number,
): Float32Array {
    if (from === to) return src;
    const outLength = Math.max(1, Math.round((src.length * to) / from));
    const out = new Float32Array(outLength);
    const ratio = from / to;
    const last = src.length - 1;
    for (let i = 0; i < outLength; i++) {
        const pos = i * ratio;
        const i0 = Math.min(Math.floor(pos), last);
        const i1 = Math.min(i0 + 1, last);
        const frac = pos - i0;
        out[i] = src[i0] + (src[i1] - src[i0]) * frac;
    }
    return out;
}

async function resampleTo48k(
    channels: Float32Array[],
    from: number,
): Promise<Float32Array[]> {
    if (from === OPUS_RATE) return channels;
    const OfflineCtor =
        globals().OfflineAudioContext ?? globals().webkitOfflineAudioContext;
    if (!OfflineCtor)
        return channels.map((c) => resampleLinear(c, from, OPUS_RATE));
    const length = channels[0].length;
    const outLength = Math.max(1, Math.ceil((length * OPUS_RATE) / from));
    const ctx = new OfflineCtor(channels.length, outLength, OPUS_RATE);
    const buffer = ctx.createBuffer(channels.length, length, from);
    channels.forEach((c, i) => buffer.copyToChannel(c.slice(), i));
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start();
    const rendered = await ctx.startRendering();
    const out: Float32Array[] = [];
    for (let i = 0; i < channels.length; i++)
        out.push(rendered.getChannelData(i).slice());
    return out;
}

function readPreSkip(description: BufferSource | undefined): number {
    if (!description) return DEFAULT_PRE_SKIP;
    const bytes =
        description instanceof ArrayBuffer
            ? new Uint8Array(description)
            : new Uint8Array(
                  description.buffer,
                  description.byteOffset,
                  description.byteLength,
              );
    if (bytes.length < 12) return DEFAULT_PRE_SKIP;
    return bytes[10] | (bytes[11] << 8);
}

/** Opus via WebCodecs; returns null when the encoder is unavailable or unsupported. */
async function encodeOpus(
    channels: Float32Array[],
    sampleRate: number,
    bitrate: number,
): Promise<Uint8Array | null> {
    const Encoder = globals().AudioEncoder;
    const DataCtor = globals().AudioData;
    if (typeof Encoder === "undefined" || typeof DataCtor === "undefined")
        return null;
    const numberOfChannels = channels.length;
    const config = {
        codec: "opus",
        sampleRate: OPUS_RATE,
        numberOfChannels,
        bitrate: OPUS_BITRATE,
    };
    const support = await Encoder.isConfigSupported(config);
    if (!support.supported) return null;

    const pcm = await resampleTo48k(channels, sampleRate);
    const length = pcm[0].length;
    const frameCount = Math.max(1, Math.ceil(length / OPUS_FRAME_SAMPLES));

    const packets: Uint8Array[] = [];
    const samplesPerPacket: number[] = [];
    let preSkip = DEFAULT_PRE_SKIP;
    let encodeError: unknown = null;

    const encoder = new Encoder({
        output: (chunk, metadata) => {
            const description = metadata?.decoderConfig?.description as
                BufferSource | undefined;
            if (description) preSkip = readPreSkip(description);
            const bytes = new Uint8Array(chunk.byteLength);
            chunk.copyTo(bytes);
            packets.push(bytes);
            const durationUs =
                chunk.duration ?? (OPUS_FRAME_SAMPLES * 1e6) / OPUS_RATE;
            samplesPerPacket.push(Math.round((durationUs * OPUS_RATE) / 1e6));
        },
        error: (e) => {
            encodeError = e;
        },
    });

    try {
        encoder.configure({ ...config, bitrate });
        for (let f = 0; f < frameCount; f++) {
            const offset = f * OPUS_FRAME_SAMPLES;
            const planar = new Float32Array(
                numberOfChannels * OPUS_FRAME_SAMPLES,
            );
            for (let c = 0; c < numberOfChannels; c++) {
                const take = Math.max(
                    0,
                    Math.min(OPUS_FRAME_SAMPLES, length - offset),
                );
                if (take > 0)
                    planar.set(
                        pcm[c].subarray(offset, offset + take),
                        c * OPUS_FRAME_SAMPLES,
                    );
            }
            const data = new DataCtor({
                format: "f32-planar",
                sampleRate: OPUS_RATE,
                numberOfFrames: OPUS_FRAME_SAMPLES,
                numberOfChannels,
                timestamp: f * ((OPUS_FRAME_SAMPLES * 1e6) / OPUS_RATE),
                data: planar,
            });
            encoder.encode(data);
            data.close();
        }
        await encoder.flush();
    } finally {
        if (encoder.state !== "closed") encoder.close();
    }
    if (encodeError) throw encodeError;
    if (packets.length === 0) return null;

    return muxOggOpus(packets, {
        channels: numberOfChannels,
        preSkip,
        inputSampleRate: sampleRate,
        samplesPerPacket,
    });
}

function encodeWav16(samples: Float32Array, sampleRate: number): Blob {
    const dataBytes = samples.length * 2;
    const buffer = new ArrayBuffer(WAV_HEADER_BYTES + dataBytes);
    const view = new DataView(buffer);
    const writeAscii = (offset: number, text: string) => {
        for (let i = 0; i < text.length; i++)
            view.setUint8(offset + i, text.charCodeAt(i));
    };
    writeAscii(0, "RIFF");
    view.setUint32(4, 36 + dataBytes, true);
    writeAscii(8, "WAVE");
    writeAscii(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true); // block align
    view.setUint16(34, 16, true); // bits per sample
    writeAscii(36, "data");
    view.setUint32(40, dataBytes, true);
    let offset = WAV_HEADER_BYTES;
    for (let i = 0; i < samples.length; i++) {
        const v = Math.max(-1, Math.min(1, samples[i]));
        view.setInt16(
            offset,
            Math.round(v < 0 ? v * 0x8000 : v * 0x7fff),
            true,
        );
        offset += 2;
    }
    return new Blob([buffer], { type: "audio/wav" });
}

/** 16-bit mono WAV at the highest rate whose file fits maxBytes. Throws if none fits. */
export function encodeWavFallback(
    channels: Float32Array[],
    sampleRate: number,
    maxBytes: number = MAX_SOUND_BYTES,
): Blob {
    if (channels.length === 0) throw new RangeError("no audio channels");
    const mono = downmixMono(channels);
    const seconds = mono.length / sampleRate;
    for (const rate of WAV_RATES) {
        const bytes = WAV_HEADER_BYTES + 2 * Math.ceil(seconds * rate);
        if (bytes <= maxBytes) {
            return encodeWav16(resampleLinear(mono, sampleRate, rate), rate);
        }
    }
    throw new RangeError("sound is too long to fit the size limit");
}

/** Encode channels for upload. Opus/Ogg when WebCodecs supports it, else WAV. */
export async function encodeSound(
    channels: Float32Array[],
    sampleRate: number,
    opts?: EncodeSoundOptions,
): Promise<EncodedSound> {
    if (channels.length === 0) throw new RangeError("no audio channels");
    const maxBytes = opts?.maxBytes ?? MAX_SOUND_BYTES;
    const prepared = channels.length > 2 ? [downmixMono(channels)] : channels;
    try {
        let bytes = await encodeOpus(prepared, sampleRate, OPUS_BITRATE);
        if (bytes && bytes.length > maxBytes) {
            bytes = await encodeOpus(prepared, sampleRate, OPUS_LOW_BITRATE);
        }
        if (bytes && bytes.length <= maxBytes) {
            return {
                blob: new Blob([bytes as BlobPart], { type: "audio/ogg" }),
                mimetype: "audio/ogg",
            };
        }
    } catch {
        // Encoder unavailable or failed: fall through to WAV.
    }
    return {
        blob: encodeWavFallback(channels, sampleRate, maxBytes),
        mimetype: "audio/wav",
    };
}

/** Decode a sound file to an AudioBuffer; the temporary context is closed. */
export async function decodeSoundFile(file: Blob): Promise<AudioBuffer> {
    const Ctor = globals().AudioContext ?? globals().webkitAudioContext;
    if (!Ctor) throw new Error("AudioContext is not available");
    const ctx = new Ctor();
    try {
        const data = await file.arrayBuffer();
        return await new Promise<AudioBuffer>((resolve, reject) => {
            ctx.decodeAudioData(data, resolve, reject);
        });
    } finally {
        ctx.close().catch(() => {});
    }
}

/** Decode, apply a linear gain, and encode for upload. */
export async function processSoundFile(
    file: Blob,
    gain: number,
    opts?: EncodeSoundOptions,
): Promise<EncodedSound & { durationMs: number }> {
    const buffer = await decodeSoundFile(file);
    const gained = applyGain(buffer as AudioBufferLike, gain);
    const encoded = await encodeSound(gained, buffer.sampleRate, opts);
    return {
        ...encoded,
        durationMs: Math.round((buffer.length / buffer.sampleRate) * 1000),
    };
}
