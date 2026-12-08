/**
 * Re-encode an animated GIF as a looping, silent WebM video before sending
 * (the "Send GIFs as GIF videos" setting). The video carries the GIF-video
 * flags (gifVideo.ts), so it plays as a GIF; it is much smaller than the GIF
 * and keeps transparency.
 *
 * WebCodecs does the work: ImageDecoder yields each GIF frame composited at
 * full size, a canvas gives the colour pixels, and VideoEncoder compresses them
 * with VP9 (VP8 when VP9 is not offered). Transparency is a second VP9 stream
 * of the alpha plane, encoded in lockstep with the colour stream (see
 * webmMux.ts). The muxer then writes the WebM.
 *
 * Best effort: a missing decoder or encoder, an unsupported or over-large GIF,
 * any failure, or a WebM that is not smaller than the GIF all give back the
 * GIF itself. Never throws.
 */
import { muxWebm, type WebmFrame } from "./webmMux";

/** Past this many frames or total pixels the GIF is sent as it is. */
const MAX_FRAMES = 600;
const MAX_PIXELS = 64_000_000;

/** A keyframe at least this often (and on the first frame). */
const KEY_INTERVAL_MS = 2000;

/**
 * Target bits per pixel per second of video. Measured in Chromium: flat GIF
 * colours stay at the same error from 200 kbps to 1 Mbps, so this is a floor
 * and a cap on a size that scales with the picture, not a quality dial.
 */
const BITS_PER_PIXEL_SECOND = 0.25;
const MIN_BITRATE = 250_000;
const MAX_BITRATE = 20_000_000;

/** GIF frame delays below this show as 100 ms, as browsers show them. */
const MIN_DELAY_MS = 20;
const DEFAULT_DELAY_MS = 100;

/** A GIF frame delay in whole milliseconds, from ImageDecoder's microseconds. */
export function gifDelayMs(microseconds: number | null | undefined): number {
    const ms = (microseconds ?? 0) / 1000;
    return ms < MIN_DELAY_MS ? DEFAULT_DELAY_MS : Math.round(ms);
}

/** A video dimension rounded down to even (4:2:0 needs it), at least 2. */
export function evenSize(n: number): number {
    return Math.max(2, Math.floor(n) & ~1);
}

/** Whether any pixel of RGBA data is not fully opaque. */
export function hasTransparency(rgba: ArrayLike<number>): boolean {
    for (let i = 3; i < rgba.length; i += 4) {
        if (rgba[i] < 255) return true;
    }
    return false;
}

/**
 * The I420 picture whose luma is the alpha of each RGBA pixel (w and h even),
 * with neutral chroma. Encoded as the alpha stream of a WebM with alpha.
 */
export function alphaPlaneI420(
    rgba: ArrayLike<number>,
    w: number,
    h: number,
): Uint8Array {
    const ySize = w * h;
    const cSize = (w >> 1) * (h >> 1);
    if (rgba.length < ySize * 4) throw new Error("RGBA data too short");
    const out = new Uint8Array(ySize + 2 * cSize);
    for (let i = 0; i < ySize; i++) out[i] = rgba[i * 4 + 3];
    out.fill(128, ySize);
    return out;
}

interface EncodedFrame {
    ts: number;
    key: boolean;
    data: Uint8Array;
}

/**
 * VP9, then VP8, each in variable-bitrate mode at a rate scaled to the
 * picture and its frame rate. (Chromium ignores the per-frame quantizer of
 * "quantizer" mode, so it is not used.)
 */
function candidateConfigs(
    w: number,
    h: number,
    fps: number,
): VideoEncoderConfig[] {
    const bitrate = Math.min(
        MAX_BITRATE,
        Math.max(MIN_BITRATE, Math.round(w * h * fps * BITS_PER_PIXEL_SECOND)),
    );
    const base = {
        width: w,
        height: h,
        bitrate,
        bitrateMode: "variable",
        latencyMode: "quality",
    };
    return [
        { codec: "vp09.00.10.08", ...base } as VideoEncoderConfig,
        { codec: "vp8", ...base } as VideoEncoderConfig,
    ];
}

async function pickConfig(
    w: number,
    h: number,
    fps: number,
): Promise<VideoEncoderConfig | null> {
    for (const config of candidateConfigs(w, h, fps)) {
        try {
            const support = await VideoEncoder.isConfigSupported(config);
            if (support.supported && support.config) return support.config;
        } catch {
            // Try the next candidate.
        }
    }
    return null;
}

/** Encoder output into `out`, in the order the encoder emits it. */
function startEncoder(
    config: VideoEncoderConfig,
    out: EncodedFrame[],
): VideoEncoder {
    const encoder = new VideoEncoder({
        output: (chunk) => {
            const data = new Uint8Array(chunk.byteLength);
            chunk.copyTo(data);
            out.push({
                ts: chunk.timestamp,
                key: chunk.type === "key",
                data,
            });
        },
        error: (err) => {
            console.warn("GIF video encoder failed", err);
        },
    });
    encoder.configure(config);
    return encoder;
}

/** Logs why a GIF is sent as itself, and returns null for encodeGif. */
function skip(reason: string): null {
    console.info(`GIF sent as GIF: ${reason}`);
    return null;
}

/** The WebM bytes of the GIF, or null when it should be sent as a GIF. */
async function encodeGif(file: File): Promise<Uint8Array | null> {
    const decoder = new ImageDecoder({
        type: "image/gif",
        data: file.stream(),
    });
    try {
        await decoder.tracks.ready;
        await decoder.completed;
        const count = decoder.tracks.selectedTrack?.frameCount ?? 0;
        // A single frame stays a GIF (the still-image path).
        if (count < 2 || count > MAX_FRAMES) return skip(`${count} frames`);

        const first = await decoder.decode({ frameIndex: 0 });
        const srcW = first.image.displayWidth;
        const srcH = first.image.displayHeight;
        first.image.close();
        if (!srcW || !srcH || srcW * srcH * count > MAX_PIXELS)
            return skip(`${srcW}x${srcH}, ${count} frames`);

        const w = evenSize(srcW);
        const h = evenSize(srcH);
        const canvas = new OffscreenCanvas(w, h);
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return skip("no 2D context");
        /** Draws GIF frame `frameIndex` onto the canvas at w x h. */
        const draw = async (frameIndex: number) => {
            const { image } = await decoder.decode({ frameIndex });
            try {
                ctx.clearRect(0, 0, w, h);
                ctx.drawImage(image, 0, 0, w, h);
            } finally {
                image.close();
            }
        };

        // Pass 1: each frame's delay, and whether any pixel is see-through.
        const delays: number[] = [];
        let alpha = false;
        for (let i = 0; i < count; i++) {
            const { image } = await decoder.decode({ frameIndex: i });
            try {
                delays.push(gifDelayMs(image.duration));
                if (!alpha) {
                    ctx.clearRect(0, 0, w, h);
                    ctx.drawImage(image, 0, 0, w, h);
                    alpha = hasTransparency(ctx.getImageData(0, 0, w, h).data);
                }
            } finally {
                image.close();
            }
        }
        const totalMs = delays.reduce((a, b) => a + b, 0);
        const fps = (count * 1000) / totalMs;

        const config = await pickConfig(w, h, fps);
        if (!config) return skip("no VP9/VP8 encoder");
        const optionsFor = (key: boolean): VideoEncoderEncodeOptions => ({
            keyFrame: key,
        });

        // Timestamps, durations and requested keyframes, shared by both passes.
        const times: { timestamp: number; duration: number; key: boolean }[] =
            [];
        let t = 0;
        let lastKey = -Infinity;
        for (let i = 0; i < count; i++) {
            const key = i === 0 || t - lastKey >= KEY_INTERVAL_MS;
            if (key) lastKey = t;
            times.push({
                timestamp: t * 1000,
                duration: delays[i] * 1000,
                key,
            });
            t += delays[i];
        }

        /** Waits for an encoder's queue to drain to a few frames. */
        const drain = async (enc: VideoEncoder) => {
            while (enc.encodeQueueSize > 8) {
                await new Promise((r) => setTimeout(r, 1));
            }
        };

        // Pass 2: colour. The encoder adds keyframes of its own (a scene cut,
        // such as a flash), so where they landed is only known afterwards.
        const colourOut: EncodedFrame[] = [];
        const colour = startEncoder(config, colourOut);
        for (let i = 0; i < count; i++) {
            await draw(i);
            const { timestamp, duration, key } = times[i];
            const frame = new VideoFrame(canvas, { timestamp, duration });
            colour.encode(frame, optionsFor(key));
            frame.close();
            await drain(colour);
        }
        await colour.flush();
        colour.close();
        if (colourOut.length !== count)
            return skip(`colour encoder gave ${colourOut.length}/${count}`);

        // Pass 3: alpha, keyed wherever the colour stream is. A block's alpha
        // is decoded from the block's keyframes on, so an alpha delta under a
        // colour keyframe breaks seeking and looping. Encoding both at once
        // with the same requests did not pair them: the colour encoder's own
        // keyframes sent transparent GIFs back as GIFs.
        // A GIF's alpha is flat 0/255 regions, far cheaper than its colour, so
        // the alpha stream gets a quarter of the rate; at the full rate it
        // doubled the file and transparent GIFs fell back to GIF.
        const alphaOut: EncodedFrame[] = [];
        if (alpha) {
            const alphaEnc = startEncoder(
                {
                    ...config,
                    bitrate: Math.max(
                        MIN_BITRATE / 2,
                        Math.round((config.bitrate ?? MIN_BITRATE) / 4),
                    ),
                },
                alphaOut,
            );
            for (let i = 0; i < count; i++) {
                await draw(i);
                const { timestamp, duration } = times[i];
                const pixels = ctx.getImageData(0, 0, w, h).data;
                const frame = new VideoFrame(alphaPlaneI420(pixels, w, h), {
                    format: "I420",
                    codedWidth: w,
                    codedHeight: h,
                    timestamp,
                    duration,
                });
                alphaEnc.encode(frame, optionsFor(colourOut[i].key));
                frame.close();
                await drain(alphaEnc);
            }
            await alphaEnc.flush();
            alphaEnc.close();
            if (alphaOut.length !== count)
                return skip(`alpha encoder gave ${alphaOut.length}/${count}`);
        }

        const frames: WebmFrame[] = [];
        for (let i = 0; i < count; i++) {
            const c = colourOut[i];
            const a = alpha ? alphaOut[i] : undefined;
            // An extra alpha keyframe under a colour delta is harmless (a
            // keyframe decodes anywhere); a missing one is not.
            if (a && (a.ts !== c.ts || (c.key && !a.key)))
                return skip(`alpha frame ${i} does not pair with colour`);
            frames.push({
                timeMs: Math.round(c.ts / 1000),
                key: c.key,
                data: c.data,
                ...(a ? { alpha: a.data } : {}),
            });
        }

        return muxWebm({
            width: w,
            height: h,
            codec: config.codec.startsWith("vp09") ? "V_VP9" : "V_VP8",
            alpha,
            durationMs: totalMs,
            frames,
        });
    } finally {
        decoder.close();
    }
}

/**
 * A WebM copy of `file` if it is an animated GIF and the copy is smaller;
 * otherwise `file` itself. Never throws.
 */
export async function gifToGifv(file: File): Promise<File> {
    try {
        if (file.type !== "image/gif") return file;
        if (
            typeof ImageDecoder === "undefined" ||
            typeof VideoEncoder === "undefined" ||
            typeof VideoFrame === "undefined" ||
            typeof OffscreenCanvas === "undefined" ||
            !(await ImageDecoder.isTypeSupported("image/gif"))
        ) {
            return file;
        }
        const out = await encodeGif(file);
        if (!out) return file;
        if (out.length >= file.size) {
            skip(`video ${out.length} B is not smaller than ${file.size} B`);
            return file;
        }
        return new File(
            [out as BlobPart],
            file.name.replace(/\.gif$/i, "") + ".webm",
            { type: "video/webm", lastModified: file.lastModified },
        );
    } catch (err) {
        console.warn("GIF to GIF video conversion failed", err);
        return file;
    }
}
