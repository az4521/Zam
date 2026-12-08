/// <reference lib="webworker" />
/**
 * Transcodes JPEG XL to PNG with the jxl-rs wasm decoder. Runs in a worker
 * because the decode + PNG encode is synchronous wasm: a few-MB photo is
 * seconds of CPU that would otherwise freeze the UI. Driven by
 * $lib/utils/jxl.ts.
 */
import init, { decode_jxl_to_png, get_jxl_info } from "jxl-rs-polyfill/wasm";
// Bundle the wasm ourselves; the package's wrapper would otherwise fall back
// to fetching it from jsDelivr.
import wasmUrl from "jxl-rs-polyfill/jxl_wasm_bg.wasm?url";

export interface JxlDecodeRequest {
    id: number;
    jxl: ArrayBuffer;
}

export type JxlDecodeResponse =
    { id: number; png: ArrayBuffer } | { id: number; error: string };

let ready: Promise<unknown> | null = null;

// The wasm decoder takes ~35 s for an 80 MP photo and hands back a ~150 MB
// PNG the page must then decode again; past ~500 MP it cannot allocate at
// all. Anything bigger than this is refused up front (reading the header
// costs milliseconds) instead of tying up the only decode worker.
const MAX_WASM_JXL_PIXELS = 50_000_000;

self.onmessage = async (e: MessageEvent<JxlDecodeRequest>) => {
    const { id } = e.data;
    try {
        ready ??= init({ module_or_path: wasmUrl }).catch((err) => {
            ready = null;
            throw err;
        });
        await ready;
        const bytes = new Uint8Array(e.data.jxl);
        const info = get_jxl_info(bytes);
        const pixels = info.width * info.height;
        info.free();
        if (pixels > MAX_WASM_JXL_PIXELS) {
            throw new Error(`JXL too large to decode here (${pixels} px)`);
        }
        const png = decode_jxl_to_png(bytes);
        const buf = png.buffer as ArrayBuffer;
        (self as DedicatedWorkerGlobalScope).postMessage(
            { id, png: buf } satisfies JxlDecodeResponse,
            [buf],
        );
    } catch (err) {
        (self as DedicatedWorkerGlobalScope).postMessage({
            id,
            error: err instanceof Error ? err.message : String(err),
        } satisfies JxlDecodeResponse);
    }
};
