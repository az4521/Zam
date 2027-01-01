/**
 * Captures a still of a picker tile that is already on screen, for the
 * favourite still cache. Nothing here fetches: it reads pixels the page has
 * already decoded, and only from sources a canvas can read without tainting.
 */
import { isCorsGifHost } from "$lib/utils/gifCorsHosts";
import {
    FAVOURITE_STILL_MAX_EDGE,
    FAVOURITE_STILL_QUALITY,
    isBlankPicture,
    mayStoreBlank,
    stillDimensions,
} from "$lib/utils/favouriteStillRules";

/**
 * Whether a source's pixels can be read: blob: and data: URLs, same-origin
 * http(s), and the GIF hosts that send CORS headers (their tiles load them
 * with crossorigin, so the request is the one the tile already made). Other
 * cross-origin media would taint the canvas and is left to the HTTP cache. A
 * load that went through without CORS taints too; the encode then fails and
 * nothing is stored.
 */
export function canCaptureSource(src: string): boolean {
    if (src.startsWith("blob:") || src.startsWith("data:")) return true;
    if (isCorsGifHost(src)) return true;
    try {
        return new URL(src, location.href).origin === location.origin;
    } catch {
        return false;
    }
}

export interface CapturedStill {
    mime: string;
    bytes: Uint8Array<ArrayBuffer>;
    width: number;
    height: number;
}

export interface CaptureOptions {
    /** Further sources worth trying: homeserver media, which the service
     *  worker answers with a CORS response. One that taints is not stored. */
    readable?: (src: string) => boolean;
    /** Pass over a blank picture (a fade-in) while the video may still show
     *  something better. */
    skipBlank?: boolean;
}

/**
 * Draw the first candidate that has pixels (a video's decoded frame, else its
 * still) to a small canvas and encode it. Null when none can be read or no
 * encoder gives the type asked for.
 */
export async function captureStill(
    candidates: readonly (HTMLImageElement | HTMLVideoElement)[],
    opts: CaptureOptions = {},
): Promise<CapturedStill | null> {
    for (const el of candidates) {
        const still = await captureOne(el, opts);
        if (still) return still;
    }
    return null;
}

async function captureOne(
    el: HTMLImageElement | HTMLVideoElement,
    opts: CaptureOptions,
): Promise<CapturedStill | null> {
    const src = el.currentSrc || el.src;
    if (!src || !(canCaptureSource(src) || opts.readable?.(src))) return null;
    const isVideo = el instanceof HTMLVideoElement;
    if (isVideo && el.readyState < 2) return null; // no frame decoded yet
    const dims = stillDimensions(
        isVideo ? el.videoWidth : el.naturalWidth,
        isVideo ? el.videoHeight : el.naturalHeight,
        FAVOURITE_STILL_MAX_EDGE,
    );
    if (!dims) return null;
    const canvas = document.createElement("canvas");
    canvas.width = dims.width;
    canvas.height = dims.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    try {
        ctx.drawImage(el, 0, 0, dims.width, dims.height);
        if (
            opts.skipBlank &&
            !(isVideo && mayStoreBlank(el.currentTime, el.duration)) &&
            isBlankPicture(ctx.getImageData(0, 0, dims.width, dims.height).data)
        )
            return null;
    } catch {
        return null;
    }
    for (const mime of ["image/webp", "image/jpeg"]) {
        const blob = await new Promise<Blob | null>((resolve) => {
            try {
                canvas.toBlob(resolve, mime, FAVOURITE_STILL_QUALITY);
            } catch {
                // A tainted canvas refuses to encode.
                resolve(null);
            }
        });
        if (blob && blob.type === mime) {
            return {
                mime,
                bytes: new Uint8Array(await blob.arrayBuffer()),
                width: dims.width,
                height: dims.height,
            };
        }
    }
    return null;
}

const idleQueue: Array<() => Promise<void>> = [];
let idleRunning = false;

function whenIdle(fn: () => void): void {
    if (typeof requestIdleCallback === "function") {
        requestIdleCallback(fn, { timeout: 2000 });
    } else {
        setTimeout(fn, 200);
    }
}

function pumpIdle(): void {
    if (idleRunning || idleQueue.length === 0) return;
    idleRunning = true;
    whenIdle(() => {
        const task = idleQueue.shift();
        const done = () => {
            idleRunning = false;
            pumpIdle();
        };
        if (!task) return done();
        task().then(done, done);
    });
}

/** Run one task at a time, each in an idle period, so encoding never competes
 *  with a frame being drawn. */
export function runWhenIdle(task: () => Promise<void>): void {
    idleQueue.push(task);
    pumpIdle();
}
