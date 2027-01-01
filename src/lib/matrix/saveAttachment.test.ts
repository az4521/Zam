import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const native = vi.hoisted(() => ({
    platform: "android",
    writes: [] as { position: number; bytes: Uint8Array }[],
    open: vi.fn(async (_: unknown) => ({ id: "x".repeat(36) })),
    write: vi.fn(async (o: { position: number; data: string }) => {
        native.writes.push({
            position: o.position,
            bytes: Uint8Array.from(atob(o.data), (c) => c.charCodeAt(0)),
        });
    }),
    finish: vi.fn(async () => {}),
    abort: vi.fn(async () => {}),
    save: vi.fn(async () => ({ location: "Photos" })),
}));
vi.mock("@capacitor/core", () => ({
    Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => native.platform,
        isPluginAvailable: () => false,
    },
    registerPlugin: () => native,
}));
const client = {
    getHomeserverUrl: () => "https://hs.example",
    getAccessToken: () => "secret-token",
};
vi.mock("./runtime", () => ({
    matrixClient: {
        getHomeserverUrl: () => "https://hs.example",
        getAccessToken: () => "secret-token",
        mxcUrlToHttp: () => null,
    },
    getClient: () => client,
}));
vi.mock("./client", () => ({ threadRelationParams: () => ({}) }));
vi.mock("$lib/matrix/crypto", () => ({
    isRoomEncrypted: () => false,
    isRoomEncryptedForSend: async () => false,
}));

import { NotMediaError, saveAttachment } from "./media";
import { encryptAttachment } from "$lib/utils/encryptAttachment";
import { StorageFullError } from "$lib/utils/nativeFileSink";
import { saveBlob } from "$lib/utils/saveFile";

const URL_ = "https://hs.example/_matrix/client/v1/media/download/s/abc";
const MIB = 1024 * 1024;

function pattern(size: number): Uint8Array<ArrayBuffer> {
    const out = new Uint8Array(size);
    for (let i = 0; i < size; i++) out[i] = (i * 31 + (i >> 12)) & 255;
    return out;
}

function serve(bytes: Uint8Array, type: string, chunk = 300_001) {
    let at = 0;
    const cancel = vi.fn();
    const body = new ReadableStream<Uint8Array>({
        pull(c) {
            if (at >= bytes.length) return c.close();
            c.enqueue(bytes.slice(at, at + chunk));
            at += chunk;
        },
        cancel,
    });
    vi.stubGlobal(
        "fetch",
        vi.fn(
            async () =>
                new Response(body, {
                    headers: {
                        "content-type": type,
                        "content-length": String(bytes.length),
                    },
                }),
        ),
    );
}

function written(): Uint8Array {
    const end = native.writes.at(-1)!;
    const out = new Uint8Array(end.position + end.bytes.length);
    for (const w of native.writes) out.set(w.bytes, w.position);
    return out;
}

/** Buffer.compare: toEqual on megabytes of typed array is very slow. */
const same = (a: Uint8Array, b: Uint8Array) => Buffer.compare(a, b) === 0;

beforeEach(() => {
    native.platform = "android";
    native.writes = [];
});
afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

describe("saveAttachment in the Android app", () => {
    it("writes a download in blocks, never whole", async () => {
        const bytes = pattern(3 * MIB + 77);
        serve(bytes, "application/zip");
        await saveAttachment(URL_, "a.zip");
        expect(native.open).toHaveBeenCalledWith({
            filename: "a.zip",
            mimeType: "application/zip",
            size: bytes.length,
        });
        expect(native.writes.map((w) => w.bytes.length)).toEqual([
            MIB,
            MIB,
            MIB,
            77,
        ]);
        expect(same(written(), bytes)).toBe(true);
        expect(native.finish).toHaveBeenCalledOnce();
        expect(native.save).not.toHaveBeenCalled();
    });

    it("decrypts an encrypted file on the way", async () => {
        const bytes = pattern(MIB + 5);
        const { data, info } = await encryptAttachment(bytes.buffer);
        serve(new Uint8Array(data), "application/octet-stream");
        await saveAttachment({ ...info, url: "mxc://s/abc" }, "clip", {
            mime: "video/mp4",
        });
        expect(native.open).toHaveBeenCalledWith(
            expect.objectContaining({
                filename: "clip.mp4",
                mimeType: "video/mp4",
            }),
        );
        expect(same(written(), bytes)).toBe(true);
        expect(native.finish).toHaveBeenCalledOnce();
    });

    it("discards an encrypted file that fails its hash", async () => {
        const { data, info } = await encryptAttachment(pattern(5000).buffer);
        const bad = new Uint8Array(data);
        bad[10] ^= 1;
        serve(bad, "application/octet-stream");
        await expect(
            saveAttachment({ ...info, url: "mxc://s/abc" }, "a.bin"),
        ).rejects.toThrow(/integrity/);
        expect(native.finish).not.toHaveBeenCalled();
        expect(native.abort).toHaveBeenCalledOnce();
    });

    it("reports a disk that fills up part way", async () => {
        serve(pattern(2 * MIB), "application/zip");
        native.write.mockRejectedValueOnce(
            Object.assign(new Error("ENOSPC"), { code: "STORAGE_FULL" }),
        );
        await expect(saveAttachment(URL_, "a.zip")).rejects.toBeInstanceOf(
            StorageFullError,
        );
        expect(native.abort).toHaveBeenCalledOnce();
    });

    it("refuses an error body without creating a file", async () => {
        serve(pattern(10), "application/json");
        await expect(
            saveAttachment(URL_, "a.png", { refuseText: true }),
        ).rejects.toBeInstanceOf(NotMediaError);
        expect(native.open).not.toHaveBeenCalled();
    });
});

describe("saveBlob in the mobile apps", () => {
    it("writes a held blob in blocks on Android", async () => {
        const bytes = pattern(MIB + 9);
        await saveBlob(new Blob([bytes]), "a.mp4", { mime: "video/mp4" });
        expect(native.writes.map((w) => w.bytes.length)).toEqual([MIB, 9]);
        expect(same(written(), bytes)).toBe(true);
        expect(native.save).not.toHaveBeenCalled();
    });

    it("still sends pictures to the photo library on iOS", async () => {
        native.platform = "ios";
        await saveBlob(new Blob([pattern(9)]), "a.png", { mime: "image/png" });
        expect(native.save).toHaveBeenCalledOnce();
        expect(native.open).not.toHaveBeenCalled();
    });
});
