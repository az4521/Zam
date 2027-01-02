import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    fetchVideoHead:
        vi.fn<(url: string, signal: AbortSignal) => Promise<Blob | null>>(),
}));
vi.mock("$lib/matrix/videoHead", () => ({
    fetchVideoHead: mocks.fetchVideoHead,
}));
vi.mock("$lib/stores/accounts.svelte", () => ({
    accountsState: { registry: { accounts: [], activeUserId: null } },
    getActiveAccount: () => ({
        accessToken: "tok",
        homeserverUrl: "https://hs.example",
    }),
}));

import { runSessionTeardown } from "$lib/utils/sessionCleanup";
import { videoFrameUrl } from "./mediaAuth.svelte";

const SRC = "https://hs.example/_matrix/client/v1/media/download/hs.example/v";

/** What the next <video> does with its source. */
let outcome: "loadeddata" | "error" | "nothing";
let player: HTMLMediaElement;
let live: Set<string>;

describe("videoFrameUrl", () => {
    beforeEach(() => {
        outcome = "loadeddata";
        live = new Set();
        let n = 0;
        vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
            const url = `blob:${(blob as Blob).type}-${++n}`;
            live.add(url);
            return url;
        });
        vi.spyOn(URL, "revokeObjectURL").mockImplementation((url) => {
            live.delete(url);
        });
        const proto = HTMLMediaElement.prototype;
        vi.spyOn(proto, "load").mockImplementation(() => {});
        vi.spyOn(proto, "src", "set").mockImplementation(function (
            this: HTMLMediaElement,
        ) {
            player = this;
            if (outcome === "nothing") return;
            queueMicrotask(() => this.dispatchEvent(new Event(outcome)));
        });
        const video = HTMLVideoElement.prototype;
        vi.spyOn(video, "videoWidth", "get").mockReturnValue(1920);
        vi.spyOn(video, "videoHeight", "get").mockReturnValue(1080);
        const canvas = HTMLCanvasElement.prototype;
        vi.spyOn(canvas, "getContext").mockReturnValue({
            drawImage: () => {},
        } as unknown as CanvasRenderingContext2D & GPUCanvasContext);
        vi.spyOn(canvas, "toBlob").mockImplementation((cb) =>
            cb(new Blob(["x"], { type: "image/webp" })),
        );
        mocks.fetchVideoHead
            .mockReset()
            .mockResolvedValue(new Blob(["x"], { type: "video/mp4" }));
    });
    afterEach(() => {
        runSessionTeardown();
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it("makes one picture per video and lets go of the downloaded start", async () => {
        const [a, b] = await Promise.all([
            videoFrameUrl(SRC, 1024, 768),
            videoFrameUrl(SRC, 1024, 768),
        ]);
        expect(a).toMatch(/^blob:image\/webp/);
        expect(b).toBe(a);
        expect(mocks.fetchVideoHead).toHaveBeenCalledTimes(1);
        expect([...live]).toEqual([a]);
    });

    it("asks for nothing that is not our own media", async () => {
        expect(
            await videoFrameUrl("https://other.example/v.mp4", 1024, 768),
        ).toBeNull();
        expect(mocks.fetchVideoHead).not.toHaveBeenCalled();
    });

    it("remembers a file that can give no picture", async () => {
        mocks.fetchVideoHead.mockResolvedValue(null);
        expect(await videoFrameUrl(SRC, 1024, 768)).toBeNull();
        expect(await videoFrameUrl(SRC, 1024, 768)).toBeNull();
        expect(mocks.fetchVideoHead).toHaveBeenCalledTimes(1);
    });

    it("tries again after a failed download", async () => {
        mocks.fetchVideoHead.mockRejectedValueOnce(new Error("offline"));
        expect(await videoFrameUrl(SRC, 1024, 768)).toBeNull();
        expect(await videoFrameUrl(SRC, 1024, 768)).toMatch(/^blob:/);
    });

    it("gives up on a start that does not decode", async () => {
        outcome = "error";
        expect(await videoFrameUrl(SRC, 1024, 768)).toBeNull();
        expect(live.size).toBe(0);
    });

    it("keeps the picture when the cut-off file fails after its first frame", async () => {
        vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
            (cb) => {
                player.dispatchEvent(new Event("error"));
                cb(new Blob(["x"], { type: "image/webp" }));
            },
        );
        const url = await videoFrameUrl(SRC, 1024, 768);
        expect(url).toMatch(/^blob:image\/webp/);
        expect([...live]).toEqual([url]);
    });

    it("gives up after 15 seconds, in the download and in the decoder", async () => {
        vi.useFakeTimers();
        mocks.fetchVideoHead.mockImplementationOnce(
            (_url, signal) =>
                new Promise((_, reject) =>
                    signal.addEventListener("abort", () =>
                        reject(signal.reason),
                    ),
                ),
        );
        const download = videoFrameUrl(SRC, 1024, 768);
        await vi.advanceTimersByTimeAsync(15_000);
        expect(await download).toBeNull();

        outcome = "nothing";
        const decode = videoFrameUrl(SRC, 1024, 768);
        await vi.advanceTimersByTimeAsync(15_000);
        expect(await decode).toBeNull();
        expect(live.size).toBe(0);
    });
});
