/// <reference lib="webworker" />
/**
 * Transcodes HEIF/HEIC images to WebP (or RGBA when OffscreenCanvas is
 * unavailable) using libheif-js in a worker, keeping WASM decoding off the UI
 * thread. Driven by $lib/utils/heif.ts.
 */
import libheifFactory from "libheif-js/libheif-wasm/libheif-bundle.mjs";

export interface HeifDecodeRequest {
    id: number;
    heif: ArrayBuffer;
}

export type HeifDecodeResponse =
    | { id: number; image: ArrayBuffer; mime: string }
    | { id: number; width: number; height: number; rgba: ArrayBuffer }
    | { id: number; error: string };

const MAX_DECODE_PIXELS = 64_000_000;

let ready: Promise<Awaited<ReturnType<typeof libheifFactory>>> | null = null;

function getLibheif() {
    ready ??= Promise.resolve(libheifFactory()).catch((err) => {
        ready = null;
        throw err;
    });
    return ready;
}

self.onmessage = async (e: MessageEvent<HeifDecodeRequest>) => {
    const { id } = e.data;
    try {
        const libheif = await getLibheif();
        const decoder = new libheif.HeifDecoder();
        const images = decoder.decode(new Uint8Array(e.data.heif));
        try {
            if (!images || images.length === 0) {
                throw new Error("No images in HEIF file");
            }
            const image = images[0];
            const width = image.get_width();
            const height = image.get_height();
            if (
                !Number.isFinite(width) ||
                !Number.isFinite(height) ||
                width <= 0 ||
                height <= 0 ||
                width * height > MAX_DECODE_PIXELS
            ) {
                throw new Error("HEIF image dimensions exceed limit");
            }
            const rgba = new Uint8ClampedArray(width * height * 4);
            await new Promise<void>((resolve, reject) => {
                image.display({ data: rgba, width, height }, (displayData) => {
                    if (!displayData) {
                        reject(new Error("HEIF display failed"));
                    } else {
                        resolve();
                    }
                });
            });

            if (typeof OffscreenCanvas !== "undefined") {
                const canvas = new OffscreenCanvas(width, height);
                const ctx = canvas.getContext("2d");
                if (ctx) {
                    ctx.putImageData(new ImageData(rgba, width, height), 0, 0);
                    const blob = await canvas.convertToBlob({
                        type: "image/webp",
                        quality: 0.92,
                    });
                    const buf = await blob.arrayBuffer();
                    (self as DedicatedWorkerGlobalScope).postMessage(
                        {
                            id,
                            image: buf,
                            mime: blob.type || "image/webp",
                        } satisfies HeifDecodeResponse,
                        [buf],
                    );
                    return;
                }
            }

            const buf = rgba.buffer as ArrayBuffer;
            (self as DedicatedWorkerGlobalScope).postMessage(
                {
                    id,
                    width,
                    height,
                    rgba: buf,
                } satisfies HeifDecodeResponse,
                [buf],
            );
        } finally {
            for (const img of images ?? []) img.free?.();
            decoder.free?.();
        }
    } catch (err) {
        (self as DedicatedWorkerGlobalScope).postMessage({
            id,
            error: err instanceof Error ? err.message : String(err),
        } satisfies HeifDecodeResponse);
    }
};
