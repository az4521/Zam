import { afterEach, describe, expect, it, vi } from "vitest";

const native = vi.hoisted(() => ({
    platform: "android",
    available: true,
    plugin: { open: vi.fn(), release: vi.fn(async () => ({ removed: true })) },
}));

vi.mock("@capacitor/core", () => ({
    Capacitor: {
        getPlatform: () => native.platform,
        isPluginAvailable: () => native.available,
        convertFileSrc: (uri: string) =>
            uri.replace("content:/", "http://localhost/_capacitor_content_"),
    },
    registerPlugin: () => native.plugin,
}));

import {
    appendGalleryPage,
    galleryAvailable,
    readGalleryFile,
    type GalleryItem,
} from "./nativeGallery";

const item = (id: number, size = 5): GalleryItem => ({
    uri: `content://media/external/images/media/${id}`,
    video: false,
    name: `${id}.png`,
    mimeType: "image/png",
    size,
});

function serve(body: string, ok = true) {
    const fetchMock = vi.fn(async (_url: string) => ({
        ok,
        status: ok ? 200 : 404,
        blob: async () => new Blob([body]),
    }));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
}

afterEach(() => {
    vi.unstubAllGlobals();
    native.platform = "android";
    native.available = true;
});

describe("galleryAvailable", () => {
    it("needs a phone app with the plugin in it", () => {
        expect(galleryAvailable()).toBe(true);
        native.available = false;
        expect(galleryAvailable()).toBe(false);
        native.available = true;
        native.platform = "ios";
        expect(galleryAvailable()).toBe(true);
        native.platform = "web";
        expect(galleryAvailable()).toBe(false);
    });
});

describe("appendGalleryPage", () => {
    it("drops items a shifted page repeats", () => {
        const merged = appendGalleryPage(
            [item(3), item(2)],
            [item(2), item(1)],
        );
        expect(merged.map((i) => i.name)).toEqual(["3.png", "2.png", "1.png"]);
    });
});

describe("readGalleryFile", () => {
    it("reads the original with its name and type", async () => {
        const fetchMock = serve("hello");
        const file = await readGalleryFile(item(7));
        expect(fetchMock.mock.calls[0][0]).toBe(
            "http://localhost/_capacitor_content_/media/external/images/media/7",
        );
        expect([file.name, file.type, file.size]).toEqual([
            "7.png",
            "image/png",
            5,
        ]);
    });

    it("refuses a missing or shortened file", async () => {
        serve("", false);
        await expect(readGalleryFile(item(7))).rejects.toThrow();
        serve("hel");
        await expect(readGalleryFile(item(7))).rejects.toThrow();
    });
    it("reads the staged copy in pieces on iOS, then releases it", async () => {
        native.platform = "ios";
        const size = 8 * 1024 * 1024 + 3;
        native.plugin.open.mockResolvedValue({
            path: "/tmp/a.bin",
            name: "a.mp4",
            mimeType: "video/mp4",
            size,
        });
        const ranges: string[] = [];
        vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
            const range = (init.headers as Record<string, string>).Range;
            ranges.push(range);
            const [from, to] = range.slice(6).split("-").map(Number);
            return {
                ok: true,
                blob: async () => new Blob([new Uint8Array(to - from + 1)]),
            };
        });
        const file = await readGalleryFile(item(7, 0));
        expect(ranges).toEqual(["bytes=0-8388607", "bytes=8388608-8388610"]);
        expect([file.name, file.type, file.size]).toEqual([
            "a.mp4",
            "video/mp4",
            size,
        ]);
        expect(native.plugin.release).toHaveBeenCalledWith({
            path: "/tmp/a.bin",
        });
    });
});
