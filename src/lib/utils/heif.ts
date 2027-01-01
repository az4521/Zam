/**
 * HEIF/HEIC fallback for engines without native `image/heic`/`image/heif`
 * decoding.
 *
 * Safari decodes HEIF/HEIC in `<img>` natively; Chromium (Electron, Chrome,
 * Android WebView) and Firefox do not. Like utils/jxl.ts, the image error
 * and authed-fetch paths hand bytes to `maybeDecodeHeif`, which sniffs the
 * ISO-BMFF `ftyp` brands (excluding AVIF) and, only then, lazy-loads the
 * libheif WASM decoder in a worker to transcode to WebP (or PNG fallback).
 * H.264 pictures (.avci) go to WebCodecs instead (heifAvc.ts), and image
 * sequences play as video in the timeline (heifSequence.ts).
 */

import type {
    HeifDecodeRequest,
    HeifDecodeResponse,
} from "$lib/workers/heifDecode.worker";

const HEIF_BRANDS = new Set([
    "heic",
    "heix",
    "hevc",
    "hevx",
    "heim",
    "heis",
    "hevm",
    "hevs",
    "avci",
    "avcs",
]);

const AVIF_BRANDS = new Set(["avif", "avis"]);

const IDLE_TERMINATE_MS = 30_000;

function ascii4(bytes: Uint8Array, at: number): string {
    return String.fromCharCode(
        bytes[at],
        bytes[at + 1],
        bytes[at + 2],
        bytes[at + 3],
    );
}

/**
 * True when `bytes` begin with an ISO-BMFF `ftyp` box whose brands identify
 * HEIF/HEIC (and NOT AVIF).
 */
export function isHeifBytes(bytes: Uint8Array): boolean {
    if (bytes.length < 16 || ascii4(bytes, 4) !== "ftyp") return false;
    const rawSize =
        ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>>
        0;
    const boxSize = rawSize === 0 ? bytes.length : rawSize;
    if (boxSize < 16) return false;
    const limit = Math.min(boxSize, bytes.length);

    const major = ascii4(bytes, 8);
    if (AVIF_BRANDS.has(major)) return false;

    let hasHeifBrand = HEIF_BRANDS.has(major);
    for (let at = 16; at + 4 <= limit; at += 4) {
        const brand = ascii4(bytes, at);
        if (AVIF_BRANDS.has(brand)) return false;
        if (HEIF_BRANDS.has(brand)) hasHeifBrand = true;
    }

    return hasHeifBrand || major === "mif1" || major === "msf1";
}

let nativeHeif: boolean | null = null;

async function canDecodeNatively(blob: Blob): Promise<boolean> {
    if (nativeHeif === true) return true;
    if (typeof createImageBitmap !== "function") return false;
    try {
        const typed = blob.type.startsWith("image/")
            ? blob
            : blob.slice(0, blob.size, "image/heic");
        const bmp = await createImageBitmap(typed);
        bmp.close();
        nativeHeif = true;
        return true;
    } catch {
        return false;
    }
}

type WorkerResult =
    | { kind: "blob"; blob: Blob }
    | { kind: "rgba"; width: number; height: number; rgba: ArrayBuffer };

let worker: Worker | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let nextId = 0;
const waiting = new Map<
    number,
    { resolve: (res: WorkerResult) => void; reject: (err: Error) => void }
>();

function clearIdleTimer(): void {
    if (idleTimer !== null) {
        clearTimeout(idleTimer);
        idleTimer = null;
    }
}

function scheduleIdleTerminate(): void {
    clearIdleTimer();
    if (waiting.size > 0 || !worker) return;
    idleTimer = setTimeout(() => {
        idleTimer = null;
        if (waiting.size === 0 && worker) {
            worker.terminate();
            worker = null;
        }
    }, IDLE_TERMINATE_MS);
}

function getWorker(): Worker {
    clearIdleTimer();
    if (worker) return worker;
    worker = new Worker(
        new URL("../workers/heifDecode.worker.ts", import.meta.url),
        { type: "module" },
    );
    worker.onmessage = (e: MessageEvent<HeifDecodeResponse>) => {
        const job = waiting.get(e.data.id);
        if (!job) return;
        waiting.delete(e.data.id);
        scheduleIdleTerminate();
        if ("image" in e.data) {
            job.resolve({
                kind: "blob",
                blob: new Blob([e.data.image], { type: e.data.mime }),
            });
        } else if ("rgba" in e.data) {
            job.resolve({
                kind: "rgba",
                width: e.data.width,
                height: e.data.height,
                rgba: e.data.rgba,
            });
        } else {
            job.reject(new Error(e.data.error));
        }
    };
    worker.onerror = () => {
        clearIdleTimer();
        for (const job of waiting.values()) {
            job.reject(new Error("HEIF decode worker failed"));
        }
        waiting.clear();
        worker?.terminate();
        worker = null;
    };
    return worker;
}

function rgbaToBlob(
    rgba: ArrayBuffer,
    width: number,
    height: number,
): Promise<Blob | null> {
    if (typeof document === "undefined") return Promise.resolve(null);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return Promise.resolve(null);
    ctx.putImageData(
        new ImageData(new Uint8ClampedArray(rgba), width, height),
        0,
        0,
    );
    return new Promise((resolve) =>
        canvas.toBlob(
            (blob) => {
                canvas.width = canvas.height = 0;
                resolve(blob);
            },
            "image/webp",
            0.92,
        ),
    );
}

function decodeInWorker(heif: ArrayBuffer): Promise<WorkerResult> {
    return new Promise((resolve, reject) => {
        const id = nextId++;
        waiting.set(id, { resolve, reject });
        getWorker().postMessage({ id, heif } satisfies HeifDecodeRequest, [
            heif,
        ]);
    });
}

/**
 * If `blob` holds a HEIF/HEIC image and the engine can't render it, return a
 * WebP/PNG transcode; otherwise null (caller keeps the original). Never throws.
 */
export async function maybeDecodeHeif(
    blob: Blob,
    opts?: { skipNativeCheck?: boolean },
): Promise<Blob | null> {
    try {
        const head = new Uint8Array(await blob.slice(0, 64).arrayBuffer());
        if (!isHeifBytes(head)) return null;
        if (!opts?.skipNativeCheck && (await canDecodeNatively(blob))) {
            return null;
        }
        const { decodeHeifAvc } = await import("./heifAvc");
        const avc = await decodeHeifAvc(
            new Uint8Array(await blob.arrayBuffer()),
        );
        if (avc) return avc;
        const res = await decodeInWorker(await blob.arrayBuffer());
        if (res.kind === "blob") return res.blob;
        return await rgbaToBlob(res.rgba, res.width, res.height);
    } catch (err) {
        console.warn("HEIF decode failed", err);
        return null;
    }
}

/**
 * Re-fetch an image `<img>` failed to show (a `blob:`/`data:` URL, or any
 * plain URL) and, if it's HEIF/HEIC, return an object URL of its transcoded
 * copy. The caller owns the returned URL.
 */
export async function heifFallbackUrl(
    src: string,
    init?: RequestInit,
): Promise<string | null> {
    try {
        const res = await fetch(src, init);
        if (!res.ok) return null;
        const decoded = await maybeDecodeHeif(await res.blob(), {
            skipNativeCheck: true,
        });
        return decoded ? URL.createObjectURL(decoded) : null;
    } catch {
        return null;
    }
}
