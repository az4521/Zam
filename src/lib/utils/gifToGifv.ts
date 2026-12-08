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
 * Target bits per pixel per second of video, best first. Each is tried in
 * turn until the video is smaller than the GIF. Measured in Chromium against
 * the GIF's frames (PSNR): 0.25 gave 23 dB, 1 gave 26, 3 gave 28.5; the
 * ceiling is about 32, set by 4:2:0 colour on sharp edges (VP9 4:4:4 can't
 * be encoded). 0.25 alone looked blocky next to the GIF.
 */
export const BITS_PER_PIXEL_LADDER: readonly number[] = [4, 1.5, 0.25];
const MIN_BITRATE = 250_000;
const MAX_BITRATE = 20_000_000;

/** GIF frame delays up to this show as 100 ms, as Chromium, Firefox and
 *  WebKit show them; 20 ms (2 cs) and up play at their own rate there. */
const MAX_FLASH_DELAY_MS = 10;
const DEFAULT_DELAY_MS = 100;

/** A GIF frame delay in whole milliseconds, from ImageDecoder's microseconds. */
export function gifDelayMs(microseconds: number | null | undefined): number {
    const ms = (microseconds ?? 0) / 1000;
    return ms <= MAX_FLASH_DELAY_MS ? DEFAULT_DELAY_MS : Math.round(ms);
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
 * picture and its frame rate. ("quantizer" mode is not used: in Chromium
 * every quantizer from 20 to 63 gave about the same file, so it can't be
 * stepped down to fit under the GIF's size.)
 */
function candidateConfigs(
    w: number,
    h: number,
    fps: number,
    bitsPerPixel: number,
): VideoEncoderConfig[] {
    const bitrate = Math.min(
        MAX_BITRATE,
        Math.max(MIN_BITRATE, Math.round(w * h * fps * bitsPerPixel)),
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
    bitsPerPixel: number,
): Promise<VideoEncoderConfig | null> {
    for (const config of candidateConfigs(w, h, fps, bitsPerPixel)) {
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

/** Most video frames a GIF's holds may be split into (see videoFrameTimes). */
const MAX_VIDEO_FRAMES = 3000;

/** One video frame: which GIF frame it shows, from when, for how long (ms). */
export interface VideoFrameTime {
    src: number;
    startMs: number;
    durationMs: number;
}

/**
 * The video frames for a GIF's frame delays. A GIF often holds one frame for
 * seconds between runs of short ones; as a single long video frame, Chromium's
 * <video> stalled for a fraction of a second each time the short frames
 * resumed. So a hold longer than two of the GIF's usual frames is split into
 * repeats of the usual length (the last takes any remainder), which keeps the
 * video at a steady rate; a repeat of an unchanged picture costs almost
 * nothing. Left unsplit when that would make more than MAX_VIDEO_FRAMES.
 */
export function videoFrameTimes(delays: readonly number[]): VideoFrameTime[] {
    const counts = new Map<number, number>();
    for (const d of delays) counts.set(d, (counts.get(d) ?? 0) + 1);
    let usual = delays[0] ?? DEFAULT_DELAY_MS;
    for (const [d, n] of counts) {
        if (
            n > (counts.get(usual) ?? 0) ||
            (n === counts.get(usual) && d < usual)
        )
            usual = d;
    }
    const piecesOf = (d: number) => (d > 2 * usual ? Math.floor(d / usual) : 1);
    const total = delays.reduce((a, d) => a + piecesOf(d), 0);
    const split = total <= MAX_VIDEO_FRAMES;
    const out: VideoFrameTime[] = [];
    let t = 0;
    delays.forEach((d, src) => {
        const pieces = split ? piecesOf(d) : 1;
        for (let p = 0; p < pieces; p++) {
            const durationMs =
                p < pieces - 1 ? usual : d - usual * (pieces - 1);
            out.push({ src, startMs: t, durationMs });
            t += durationMs;
        }
    });
    return out;
}

/** Logs why a GIF is sent as itself, and returns null for encodeGif. */
function skip(reason: string): null {
    console.info(`GIF sent as GIF: ${reason}`);
    return null;
}

/** The WebM bytes of the GIF, or null when it should be sent as a GIF. */
async function encodeGif(
    file: File,
    bitsPerPixel: number,
): Promise<Uint8Array | null> {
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

        const config = await pickConfig(w, h, fps, bitsPerPixel);
        if (!config) return skip("no VP9/VP8 encoder");
        const optionsFor = (key: boolean): VideoEncoderEncodeOptions => ({
            keyFrame: key,
        });

        // The video's frames (GIF holds split, see videoFrameTimes), with
        // their timestamps and requested keyframes, shared by both passes.
        const times = videoFrameTimes(delays);
        const n = times.length;
        const requests: {
            timestamp: number;
            duration: number;
            key: boolean;
        }[] = [];
        let lastKey = -Infinity;
        for (const { startMs, durationMs } of times) {
            const key = startMs === 0 || startMs - lastKey >= KEY_INTERVAL_MS;
            if (key) lastKey = startMs;
            requests.push({
                timestamp: startMs * 1000,
                duration: durationMs * 1000,
                key,
            });
        }
        // A repeat shows the GIF frame already on the canvas: no redraw.
        let drawn = -1;
        const drawFor = async (i: number) => {
            if (times[i].src === drawn) return;
            drawn = times[i].src;
            await draw(drawn);
        };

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
        for (let i = 0; i < n; i++) {
            await drawFor(i);
            const { timestamp, duration, key } = requests[i];
            const frame = new VideoFrame(canvas, { timestamp, duration });
            colour.encode(frame, optionsFor(key));
            frame.close();
            await drain(colour);
        }
        await colour.flush();
        colour.close();
        if (colourOut.length !== n)
            return skip(`colour encoder gave ${colourOut.length}/${n}`);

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
            drawn = -1;
            for (let i = 0; i < n; i++) {
                await drawFor(i);
                const { timestamp, duration } = requests[i];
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
            if (alphaOut.length !== n)
                return skip(`alpha encoder gave ${alphaOut.length}/${n}`);
        }

        const frames: WebmFrame[] = [];
        for (let i = 0; i < n; i++) {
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
 * A WebM copy of `file` if it is an animated GIF and the copy is smaller,
 * at the best quality on the ladder that is; otherwise `file` itself.
 * Never throws.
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
        let out: Uint8Array | null = null;
        for (const bitsPerPixel of BITS_PER_PIXEL_LADDER) {
            const video = await encodeGif(file, bitsPerPixel);
            // A GIF that can't be encoded at all won't be at a lower rate.
            if (!video) return file;
            if (video.length < file.size) {
                out = video;
                break;
            }
            console.info(
                `GIF video at ${bitsPerPixel} bits/pixel is ${video.length} B, not smaller than the GIF's ${file.size} B`,
            );
        }
        if (!out) {
            skip("no rate makes the video smaller than the GIF");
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
