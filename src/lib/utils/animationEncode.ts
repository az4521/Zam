// Encodes frames painted on a canvas, or sampled from a short video, as an
// animated image: WebP, or APNG where the browser cannot encode WebP (Safari).

import { encodeApng, type ApngFrame } from "$lib/utils/apng";
import { muxAnimatedWebp, type AwebpFrame } from "$lib/utils/awebp";
import { decodeMp4Frames } from "$lib/utils/mp4Frames";
import { MIN_FRAME_DELAY_MS, planVideoFrames } from "$lib/utils/videoFrames";

/** Metadata once, then one seek per sampled frame. */
const VIDEO_METADATA_TIMEOUT_MS = 10_000;
const VIDEO_SEEK_TIMEOUT_MS = 5_000;

export interface ConvertedAnimation {
    bytes: Uint8Array;
    /** "image/webp" normally; "image/png" (APNG) when WebP encoding is missing. */
    mimetype: "image/webp" | "image/png";
    width: number;
    height: number;
}

const WEBP_QUALITY = 0.7;

function canvasToBlob(
    canvas: HTMLCanvasElement,
    type: string,
    quality?: number,
): Promise<Blob | null> {
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** One frame to encode: how long it shows, and how to paint it on the canvas. */
export interface CanvasFrame {
    delayMs: number;
    /** Paints the frame. The canvas is already cleared to transparent. */
    draw(): void | Promise<void>;
}

/**
 * Shared encoder for every animated source. Each frame is cleared, painted
 * with `draw`, and read back from the canvas. The result is an animated WebP
 * when the browser can encode WebP. Otherwise it is an APNG. Because a frame
 * may need to be painted twice (once per encoder), `draw` must be repeatable.
 */
export async function encodeCanvasFrames(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    frames: CanvasFrame[],
    signal?: AbortSignal,
): Promise<ConvertedAnimation> {
    const { width, height } = canvas;
    const webpFrames = await renderWebpFrames(canvas, ctx, frames, signal);
    if (webpFrames) {
        try {
            return {
                bytes: muxAnimatedWebp(webpFrames, width, height),
                mimetype: "image/webp",
                width,
                height,
            };
        } catch {
            // A WebP the muxer cannot read is treated like no WebP support.
        }
    }

    const apngFrames: ApngFrame[] = [];
    for (const frame of frames) {
        if (signal?.aborted) throw new DOMException("aborted", "AbortError");
        ctx.clearRect(0, 0, width, height);
        await frame.draw();
        apngFrames.push({
            width,
            height,
            delayMs: frame.delayMs,
            rgba: ctx.getImageData(0, 0, width, height).data,
        });
    }
    return {
        bytes: await encodeApng(apngFrames),
        mimetype: "image/png",
        width,
        height,
    };
}

/**
 * Renders the frames as still WebP files. Returns null as soon as the browser
 * hands back anything other than WebP (Safari falls back to PNG), so the
 * caller can take the APNG path instead.
 */
async function renderWebpFrames(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    frames: CanvasFrame[],
    signal?: AbortSignal,
): Promise<AwebpFrame[] | null> {
    const out: AwebpFrame[] = [];
    for (const frame of frames) {
        if (signal?.aborted) throw new DOMException("aborted", "AbortError");
        // Clear first so transparent pixels stay transparent in every frame.
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        await frame.draw();
        const blob = await canvasToBlob(canvas, "image/webp", WEBP_QUALITY);
        if (!blob || blob.type !== "image/webp") return null;
        out.push({
            webp: new Uint8Array(await blob.arrayBuffer()),
            delayMs: frame.delayMs,
        });
    }
    return out;
}

/**
 * Resolves on the first `event` from the element. Rejects on a media error,
 * on timeout, or on abort. Every listener and the timer are removed on each
 * exit path.
 */
function waitForVideoEvent(
    video: HTMLVideoElement,
    event: "loadedmetadata" | "seeked",
    timeoutMs: number,
    what: string,
    signal?: AbortSignal,
): Promise<void> {
    return new Promise<void>((resolve, reject) => {
        if (signal?.aborted) {
            reject(new DOMException("aborted", "AbortError"));
            return;
        }
        const cleanup = () => {
            clearTimeout(timer);
            signal?.removeEventListener("abort", onAbort);
            video.removeEventListener(event, onOk);
            video.removeEventListener("error", onError);
        };
        const onOk = () => {
            cleanup();
            resolve();
        };
        const onError = () => {
            cleanup();
            reject(new Error("video could not be decoded"));
        };
        const onAbort = () => {
            cleanup();
            reject(new DOMException("aborted", "AbortError"));
        };
        const timer = setTimeout(() => {
            cleanup();
            reject(new Error(`${what} timed out`));
        }, timeoutMs);
        signal?.addEventListener("abort", onAbort, { once: true });
        video.addEventListener(event, onOk);
        video.addEventListener("error", onError);
    });
}

/** Seeks the video to `time` and waits until that frame can be drawn. */
function seekVideo(
    video: HTMLVideoElement,
    time: number,
    signal?: AbortSignal,
): Promise<void> {
    // Already at this instant with a frame ready: no seeked event will come.
    if (
        video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        Math.abs(video.currentTime - time) < 1e-3
    ) {
        return Promise.resolve();
    }
    const seeked = waitForVideoEvent(
        video,
        "seeked",
        VIDEO_SEEK_TIMEOUT_MS,
        "video seek",
        signal,
    );
    video.currentTime = time;
    return seeked;
}

export interface ConvertVideoOptions {
    /** Largest side of the output, in pixels. */
    maxSide: number;
    /** Most frames the output holds. */
    maxFrames: number;
    /** Refuse a clip longer than this many seconds. */
    maxDuration?: number;
    signal?: AbortSignal;
}

/**
 * Converts a short, clip (WebM, MP4) into an animated WebP,
 * or into an APNG when the browser cannot encode WebP. An MP4 is decoded
 * directly where it can be (see mp4Frames); anything else is played by a
 * detached <video> element (never attached to the DOM) and sampled at fixed
 * times. A clip the browser cannot decode throws.
 */
export async function convertVideo(
    clip: Blob,
    options: ConvertVideoOptions,
): Promise<ConvertedAnimation> {
    if (clip.type.startsWith("video/mp4")) {
        const decoded = await decodeMp4Frames(clip, options).catch(() => null);
        if (decoded) {
            const { frames, width, height } = decoded;
            try {
                const { canvas, ctx } = frameCanvas(width, height);
                return await encodeCanvasFrames(
                    canvas,
                    ctx,
                    frames.map((f) => ({
                        delayMs: Math.max(
                            MIN_FRAME_DELAY_MS,
                            Math.round(f.delayMs),
                        ),
                        draw: () => ctx.drawImage(f.bitmap, 0, 0),
                    })),
                    options.signal,
                );
            } finally {
                for (const f of frames) f.bitmap.close();
            }
        }
    }
    return sampleVideo(clip, options);
}

function frameCanvas(
    width: number,
    height: number,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("2D canvas is unavailable");
    return { canvas, ctx };
}

async function sampleVideo(
    clip: Blob,
    { maxSide, maxFrames, maxDuration, signal }: ConvertVideoOptions,
): Promise<ConvertedAnimation> {
    const url = URL.createObjectURL(clip);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    try {
        const loaded = waitForVideoEvent(
            video,
            "loadedmetadata",
            VIDEO_METADATA_TIMEOUT_MS,
            "video metadata",
            signal,
        );
        video.src = url;
        await loaded;
        if (video.error || video.videoWidth === 0 || video.videoHeight === 0) {
            throw new Error("video could not be decoded");
        }
        if (maxDuration !== undefined && video.duration > maxDuration) {
            throw new Error("video is too long for an image");
        }
        const plan = planVideoFrames({
            srcWidth: video.videoWidth,
            srcHeight: video.videoHeight,
            duration: video.duration,
            maxSide,
            maxFrames,
        });
        const { canvas, ctx } = frameCanvas(plan.width, plan.height);
        // The middle of each frame: rounding at its very start often lands on
        // the frame before, which then shows twice.
        const half = video.duration / plan.times.length / 2;

        const frames: CanvasFrame[] = plan.times.map((time) => ({
            delayMs: plan.delayMs,
            async draw() {
                await seekVideo(video, time + half, signal);
                ctx.drawImage(video, 0, 0, plan.width, plan.height);
            },
        }));
        return await encodeCanvasFrames(canvas, ctx, frames, signal);
    } finally {
        video.pause();
        video.removeAttribute("src");
        video.load();
        URL.revokeObjectURL(url);
    }
}
