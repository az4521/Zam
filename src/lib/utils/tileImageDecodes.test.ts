import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    setLowMemoryDecoding,
    settingsState,
} from "$lib/stores/settings.svelte";
import { createPanelTileImage, createTileImage } from "./tileImage";

const IPHONE =
    "Mozilla/5.0 (iPhone; CPU iPhone OS 16_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1";
const DESKTOP =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
const photo = () =>
    ({
        type: "image/jpeg",
        slice: () => ({ arrayBuffer: async () => JPEG.buffer }),
    }) as unknown as Blob;

let open = 0;
let peak = 0;
let started = 0;
/** Decodes wait here until released, when a test wants them to hang. */
let gate: Promise<void> | null = null;

beforeEach(() => {
    open = peak = started = 0;
    gate = null;
    vi.stubGlobal("createImageBitmap", async () => {
        started++;
        peak = Math.max(peak, ++open);
        await (gate ?? new Promise((r) => setTimeout(r, 1)));
        return { width: 4000, height: 3000, close: () => void open-- };
    });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
        drawImage() {},
    } as never);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) =>
        cb(new Blob(["tile"])),
    );
});
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe("the default", () => {
    it.each([
        ["an iPhone", IPHONE, true],
        ["a PC", DESKTOP, false],
    ])("on %s is %s", async (_name, ua, on) => {
        localStorage.removeItem("lowMemoryDecoding");
        vi.spyOn(navigator, "userAgent", "get").mockReturnValue(ua);
        vi.resetModules();
        const fresh = await import("$lib/stores/settings.svelte");
        expect(fresh.settingsState.lowMemoryDecoding).toBe(on);
        // A choice made on the device wins over its default.
        fresh.setLowMemoryDecoding(!on);
        vi.resetModules();
        const again = await import("$lib/stores/settings.svelte");
        expect(again.settingsState.lowMemoryDecoding).toBe(!on);
    });
});

describe("full-size decodes for tiles", () => {
    it("holds one photo at a time when the setting is on", async () => {
        setLowMemoryDecoding(true);
        const tiles = await Promise.all(
            Array.from({ length: 8 }, () => createTileImage(photo())),
        );
        expect(tiles.every((t) => t !== null)).toBe(true);
        expect(started).toBe(8);
        expect(peak).toBe(1);
        expect(open).toBe(0);
    });

    it("decodes in parallel when it is off", async () => {
        setLowMemoryDecoding(false);
        expect(settingsState.lowMemoryDecoding).toBe(false);
        await Promise.all(
            Array.from({ length: 8 }, () => createTileImage(photo())),
        );
        expect(peak).toBe(8);
    });

    it("decodes media panel tiles a few at a time", async () => {
        setLowMemoryDecoding(false);
        await Promise.all(
            Array.from({ length: 8 }, () => createPanelTileImage(photo())),
        );
        expect(started).toBe(8);
        expect(peak).toBe(4);
    });

    it("skips a queued photo whose tile is gone", async () => {
        setLowMemoryDecoding(true);
        const abort = new AbortController();
        const first = createTileImage(photo());
        const gone = createTileImage(photo(), abort.signal);
        abort.abort();
        expect(await gone).toBeNull();
        expect(await first).not.toBeNull();
        expect(started).toBe(1);
    });

    it("moves on from a stuck decode but keeps its late result", async () => {
        vi.useFakeTimers();
        setLowMemoryDecoding(true);
        let finish = () => {};
        gate = new Promise((r) => (finish = r));
        const slow = createTileImage(photo());
        await vi.advanceTimersByTimeAsync(0);
        gate = Promise.resolve();
        const next = createTileImage(photo());
        await vi.advanceTimersByTimeAsync(19_000);
        expect(started).toBe(1);
        await vi.advanceTimersByTimeAsync(1_000);
        expect(await next).not.toBeNull();
        finish();
        expect(await slow).not.toBeNull();
    });
});
