import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MatrixClient } from "matrix-js-sdk";
import type { ChunkReader, OpenReaderOptions } from "./mediaStream";

const reader = vi.hoisted(() => ({
    open: vi.fn<
        (url: string, opts?: OpenReaderOptions) => Promise<ChunkReader>
    >(),
}));
vi.mock("./mediaStream", () => ({ openAuthedReader: reader.open }));

import { installClient, releaseClient } from "./runtime";
import { runMediaRequest } from "./mediaLane";
import { fetchVideoHead } from "./videoHead";

const URL_ = "https://hs.example/_matrix/client/v1/media/download/hs.example/v";
const CHUNK = 64 * 1024;

const client = () =>
    ({ getHomeserverUrl: () => "https://hs.example" }) as MatrixClient;

function box(type: string, size: number): Uint8Array {
    const out = new Uint8Array(size);
    new DataView(out.buffer).setUint32(0, size);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    return out;
}

function join(...parts: Uint8Array[]): Uint8Array {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
        out.set(p, at);
        at += p.length;
    }
    return out;
}

/** Serve `bytes` in chunks; returns how many were read and the signal. */
function serve(bytes: Uint8Array) {
    const seen = { reads: 0, signal: undefined as AbortSignal | undefined };
    reader.open.mockImplementation(async (_url, opts) => {
        seen.signal = opts?.signal;
        let at = 0;
        return {
            async read() {
                if (at >= bytes.length) return { done: true, value: undefined };
                seen.reads++;
                const value = bytes.slice(at, at + CHUNK);
                at += CHUNK;
                return { done: false, value };
            },
        };
    });
    return seen;
}

describe("fetchVideoHead", () => {
    beforeEach(() => installClient(client()));
    afterEach(() => {
        releaseClient();
        reader.open.mockReset();
    });

    it("stops the download once it holds enough for a picture", async () => {
        const seen = serve(
            join(
                box("ftyp", 32),
                box("moov", 1000),
                box("mdat", 10 * 1024 * 1024),
            ),
        );
        const head = await fetchVideoHead(URL_, new AbortController().signal);
        // 1032 + 512 KB, rounded up to the chunk.
        expect(head?.size).toBe(9 * CHUNK);
        expect(head?.type).toBe("video/mp4");
        expect(seen.signal?.aborted).toBe(true);
    });

    it("stops after the first chunk when the index is at the end", async () => {
        const seen = serve(
            join(
                box("ftyp", 32),
                box("mdat", 10 * 1024 * 1024),
                box("moov", 1000),
            ),
        );
        expect(
            await fetchVideoHead(URL_, new AbortController().signal),
        ).toBeNull();
        expect(seen.reads).toBe(1);
        expect(seen.signal?.aborted).toBe(true);
    });

    it("returns a file shorter than it asked for whole", async () => {
        serve(join(box("ftyp", 32), box("moov", 1000), box("mdat", 70_000)));
        const head = await fetchVideoHead(URL_, new AbortController().signal);
        expect(head?.size).toBe(71_032);
    });

    it("passes a failed read on and still ends the request", async () => {
        let signal: AbortSignal | undefined;
        reader.open.mockImplementation(async (_url, opts) => {
            signal = opts?.signal;
            return { read: () => Promise.reject(new Error("offline")) };
        });
        await expect(
            fetchVideoHead(URL_, new AbortController().signal),
        ).rejects.toThrow("offline");
        expect(signal?.aborted).toBe(true);
    });

    it("ends the request when the caller gives up", async () => {
        const caller = new AbortController();
        reader.open.mockImplementation(async (_url, opts) => ({
            read: () =>
                new Promise((_, reject) =>
                    opts!.signal!.addEventListener("abort", () =>
                        reject(opts!.signal!.reason),
                    ),
                ),
        }));
        const head = fetchVideoHead(URL_, caller.signal);
        await vi.waitFor(() => expect(reader.open).toHaveBeenCalled());
        caller.abort(new Error("too slow"));
        await expect(head).rejects.toThrow("too slow");
    });

    it("asks for nothing when another account took over while it queued", async () => {
        serve(join(box("ftyp", 32), box("moov", 1000)));
        // Fill the lane, so the request below has to wait.
        let free = () => {};
        const busy = new Promise<void>((r) => (free = r));
        const running = Array.from({ length: 6 }, () =>
            runMediaRequest("https://hs.example/other", () => busy),
        );
        const head = fetchVideoHead(URL_, new AbortController().signal);
        const settled = expect(head).rejects.toThrow();
        installClient(client());
        free();
        await Promise.all(running);
        await settled;
        expect(reader.open).not.toHaveBeenCalled();
    });
});
