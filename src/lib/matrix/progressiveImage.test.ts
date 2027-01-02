import { describe, it, expect, afterEach, vi } from "vitest";

// The download is a queue of chunks the test pushes by hand.
const chunks: {
    push: (c: Uint8Array) => void;
    end: () => void;
    read: () => Promise<{ done: boolean; value?: Uint8Array }>;
} = (() => {
    const queue: (Uint8Array | null)[] = [];
    let waiting: ((v: Uint8Array | null) => void) | null = null;
    const give = (v: Uint8Array | null) => {
        if (waiting) {
            const w = waiting;
            waiting = null;
            w(v);
        } else queue.push(v);
    };
    return {
        push: (c) => give(c),
        end: () => give(null),
        read: async () => {
            const v =
                queue.length > 0
                    ? queue.shift()!
                    : await new Promise<Uint8Array | null>(
                          (r) => (waiting = r),
                      );
            return v ? { done: false, value: v } : { done: true };
        },
    };
})();

vi.mock("./mediaStream", () => ({
    openAuthedReader: async () => ({ read: () => chunks.read() }),
}));

import {
    canPreviewImage,
    frameDelayMs,
    loadImageProgressively,
    PROGRESSIVE_IMAGE_MIN_BYTES,
} from "./progressiveImage";
import { jpegToProgressive } from "$lib/utils/jpegProgressive";
import { FIXTURES } from "$lib/utils/jpegProgressive.fixtures";
import { progressiveScanEnds } from "$lib/utils/jpegScans";

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("canPreviewImage", () => {
    it("is false where the browser has no ImageDecoder", async () => {
        vi.stubGlobal("ImageDecoder", undefined);
        expect(await canPreviewImage("image/jpeg")).toBe(false);
    });

    it("asks the decoder whether it handles the type", async () => {
        vi.stubGlobal("ImageDecoder", {
            isTypeSupported: async (t: string) => t === "image/jpeg",
        });
        expect(await canPreviewImage("image/jpeg")).toBe(true);
        expect(await canPreviewImage("image/jxl")).toBe(false);
    });

    it("is false for a missing MIME type", async () => {
        vi.stubGlobal("ImageDecoder", { isTypeSupported: async () => true });
        expect(await canPreviewImage(null)).toBe(false);
        expect(await canPreviewImage(undefined)).toBe(false);
        expect(await canPreviewImage("")).toBe(false);
    });

    it("treats a throwing decoder as unsupported", async () => {
        vi.stubGlobal("ImageDecoder", {
            isTypeSupported: async () => {
                throw new Error("nope");
            },
        });
        expect(await canPreviewImage("image/png")).toBe(false);
    });
});

describe("PROGRESSIVE_IMAGE_MIN_BYTES", () => {
    it("keeps small images on the verify-before-show path", () => {
        expect(PROGRESSIVE_IMAGE_MIN_BYTES).toBeGreaterThan(64 * 1024);
    });
});

describe("frameDelayMs", () => {
    it("uses the frame's own delay", () => {
        expect(frameDelayMs({ duration: 40_000 })).toBe(40);
    });

    it("shows 0-10 ms frames for 100 ms, like browsers do", () => {
        expect(frameDelayMs({ duration: 0 })).toBe(100);
        expect(frameDelayMs({ duration: 10_000 })).toBe(100);
        expect(frameDelayMs({ duration: null })).toBe(100);
    });
});

/**
 * A fake ImageDecoder for a 3-frame animation where chunk N completes frame N:
 * frame 0 decodes partially before its chunk lands, later frames wait for
 * theirs (as a real decoder does with completeFramesOnly).
 */
class FakeAnimatedDecoder {
    received = 0;
    closed = false;
    waiters: (() => void)[] = [];
    firstRead: Promise<void>;
    constructor(init: { data: ReadableStream<Uint8Array> }) {
        let readOnce!: () => void;
        this.firstRead = new Promise((r) => (readOnce = r));
        void (async () => {
            const reader = init.data.getReader();
            for (;;) {
                const { done } = await reader.read();
                if (done) return;
                this.received++;
                readOnce();
                this.waiters.splice(0).forEach((w) => w());
            }
        })();
    }
    async decode(o: { frameIndex: number; completeFramesOnly?: boolean }) {
        const frame = (i: number) => ({
            image: { id: i, duration: 20_000, close: () => {} },
            complete: this.received > i,
        });
        if (o.frameIndex === 0 && o.completeFramesOnly === false) {
            await this.firstRead;
            return frame(0);
        }
        while (this.received <= o.frameIndex) {
            if (this.closed) throw new DOMException("closed", "AbortError");
            await new Promise<void>((r) => this.waiters.push(r));
        }
        return frame(o.frameIndex);
    }
    close() {
        this.closed = true;
        this.waiters.splice(0).forEach((w) => w());
    }
}

describe("loadImageProgressively", () => {
    it("plays an animation's frames as they arrive, before the download ends", async () => {
        vi.stubGlobal("ImageDecoder", FakeAnimatedDecoder);
        const shown: number[] = [];
        const done = loadImageProgressively("https://hs/x", {
            mimetype: "image/gif",
            onPreview: (f) => shown.push((f as unknown as { id: number }).id),
        });
        chunks.push(new Uint8Array([1]));
        await vi.waitFor(() => expect(shown).toContain(0));
        chunks.push(new Uint8Array([2]));
        await vi.waitFor(() => expect(shown).toContain(1));
        chunks.push(new Uint8Array([3]));
        await vi.waitFor(() => expect(shown).toContain(2));
        // Still downloading: nothing has ended yet, the frames played anyway.
        chunks.end();
        const blob = await done;
        expect(blob.size).toBe(3);
        expect(shown.filter((i) => i > 0)).toEqual([1, 2]);
    });

    it("holds on the last whole frame while the download catches up", async () => {
        vi.stubGlobal("ImageDecoder", FakeAnimatedDecoder);
        const shown: number[] = [];
        const done = loadImageProgressively("https://hs/x", {
            mimetype: "image/gif",
            onPreview: (f) => shown.push((f as unknown as { id: number }).id),
        });
        chunks.push(new Uint8Array([1]));
        await vi.waitFor(() => expect(shown).toContain(0));
        await new Promise((r) => setTimeout(r, 100));
        expect(shown.every((i) => i === 0)).toBe(true);
        chunks.end();
        await done;
    });

    it("redraws a single-pass image from the bytes so far", async () => {
        // Like Chromium on a baseline JPEG: a decoder answers one partial
        // decode with what it has read, then holds every later one until the
        // file is complete, which never happens on an open stream.
        class FakeSinglePassDecoder {
            bytes = 0;
            answered = false;
            firstRead: Promise<void>;
            constructor(init: { data: ReadableStream<Uint8Array> }) {
                const reader = init.data.getReader();
                this.firstRead = reader.read().then(({ value }) => {
                    this.bytes += value?.length ?? 0;
                });
            }
            async decode() {
                await this.firstRead;
                if (this.answered) return new Promise(() => {});
                this.answered = true;
                return {
                    image: { id: this.bytes, duration: null, close: () => {} },
                    complete: false,
                };
            }
            close() {}
        }
        vi.stubGlobal("ImageDecoder", FakeSinglePassDecoder);
        const shown: number[] = [];
        const done = loadImageProgressively("https://hs/x", {
            mimetype: "image/jpeg",
            onPreview: (f) => shown.push((f as unknown as { id: number }).id),
        });
        chunks.push(new Uint8Array(10));
        await vi.waitFor(() => expect(shown).toContain(10));
        chunks.push(new Uint8Array(10));
        await vi.waitFor(() => expect(shown).toContain(20));
        chunks.push(new Uint8Array(10));
        await vi.waitFor(() => expect(shown).toContain(30));
        chunks.end();
        expect((await done).size).toBe(30);
    });
});

describe("what a preview decodes", () => {
    /** SOI and a baseline frame header: all the size reader needs. */
    const header = (w: number, h: number) =>
        new Uint8Array([
            0xff,
            0xd8,
            0xff,
            0xc0,
            0x00,
            0x08,
            0x08,
            h >> 8,
            h & 0xff,
            w >> 8,
            w & 0xff,
            0x01,
        ]);

    type Init = { desiredWidth?: number; desiredHeight?: number };
    /** Every decoder made, the streamed one (always the first) included. */
    let inits: Init[] = [];
    /** Answers each decode at once with a partial frame. */
    class RecordingDecoder {
        constructor(init: Init) {
            inits.push(init);
        }
        async decode(o: { completeFramesOnly?: boolean }) {
            if (o.completeFramesOnly !== false) return new Promise(() => {});
            return { image: { duration: null, close() {} }, complete: false };
        }
        close() {}
    }
    const sizes = () =>
        inits.slice(1).map((i) => [i.desiredWidth, i.desiredHeight]);

    function start(
        opts: Partial<Parameters<typeof loadImageProgressively>[1]>,
    ) {
        inits = [];
        vi.stubGlobal("ImageDecoder", RecordingDecoder);
        vi.stubGlobal("screen", { width: 3840, height: 2160 });
        vi.stubGlobal("devicePixelRatio", 1);
        const onPreview = vi.fn();
        const done = loadImageProgressively("https://hs/x", {
            mimetype: "image/jpeg",
            onPreview,
            ...opts,
        });
        return { done, onPreview };
    }

    it("decodes a tile preview for the tile's box", async () => {
        const { done } = start({ previewBox: () => ({ w: 1024, h: 768 }) });
        chunks.push(header(4032, 3024));
        await vi.waitFor(() => expect(sizes()).toEqual([[1512, 1134]]));
        chunks.end();
        await done;
    });

    it("keeps the screen rule without a box", async () => {
        for (const opts of [{}, { previewBox: () => null }]) {
            const { done } = start(opts);
            chunks.push(header(4032, 3024));
            await vi.waitFor(() =>
                expect(sizes()).toEqual([[undefined, undefined]]),
            );
            chunks.end();
            await done;
        }
    });

    it("a box that changes takes effect with the next snapshot", async () => {
        let box: { w: number; h: number } | null = { w: 1024, h: 768 };
        const { done } = start({ previewBox: () => box });
        chunks.push(header(4032, 3024));
        await vi.waitFor(() => expect(sizes()).toHaveLength(1));
        box = null;
        chunks.push(new Uint8Array(10));
        await vi.waitFor(() =>
            expect(sizes()).toEqual([
                [1512, 1134],
                [undefined, undefined],
            ]),
        );
        chunks.end();
        await done;
    });

    it("holdCoarse draws nothing until the first pass is done, then draws", async () => {
        const jpeg = jpegToProgressive(
            Uint8Array.from(Buffer.from(FIXTURES.ycc420, "base64")),
        )!;
        const cut = progressiveScanEnds(jpeg)![4];
        const { done, onPreview } = start({ holdCoarse: true });
        chunks.push(jpeg.slice(0, cut));
        await new Promise((r) => setTimeout(r, 250));
        expect(inits).toHaveLength(1);
        expect(onPreview).not.toHaveBeenCalled();
        chunks.push(jpeg.slice(cut, cut + 2));
        await vi.waitFor(() => expect(onPreview).toHaveBeenCalledTimes(1));
        chunks.push(jpeg.slice(cut + 2));
        await vi.waitFor(() => expect(onPreview).toHaveBeenCalledTimes(2));
        chunks.end();
        expect((await done).size).toBe(jpeg.length);
    });

    it("holdCoarse still plays a GIF once frame 0 is whole", async () => {
        // Frame 0 is whole from the second chunk on.
        const held = { closed: 0 };
        class TwoStepDecoder extends FakeAnimatedDecoder {
            async decode(o: {
                frameIndex: number;
                completeFramesOnly?: boolean;
            }) {
                const r = await super.decode(o);
                if (o.completeFramesOnly !== false) return r;
                const complete = held.closed > 0;
                r.image.close = () => void held.closed++;
                return { image: { ...r.image, partial: !complete }, complete };
            }
        }
        vi.stubGlobal("ImageDecoder", TwoStepDecoder);
        const shown: { id: number; partial?: boolean }[] = [];
        const done = loadImageProgressively("https://hs/x", {
            mimetype: "image/gif",
            holdCoarse: true,
            onPreview: (f) =>
                shown.push(f as unknown as { id: number; partial?: boolean }),
        });
        chunks.push(new Uint8Array([1]));
        await vi.waitFor(() => expect(held.closed).toBe(1));
        expect(shown).toEqual([]);
        chunks.push(new Uint8Array([2]));
        await vi.waitFor(() => expect(shown.map((f) => f.id)).toEqual([0, 1]));
        expect(shown[0].partial).toBe(false);
        chunks.end();
        await done;
    });
});
