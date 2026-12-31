import { afterEach, describe, expect, it, vi } from "vitest";
import { maybeDecodeJxl } from "./jxl";

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe("JXL worker", () => {
    it("is terminated once idle, and started again when needed", async () => {
        vi.useFakeTimers();
        const workers: { terminate: ReturnType<typeof vi.fn> }[] = [];
        class FakeWorker {
            onmessage: ((e: unknown) => void) | null = null;
            terminate = vi.fn();
            constructor() {
                workers.push(this);
            }
            postMessage({ id }: { id: number }) {
                setTimeout(
                    () =>
                        this.onmessage?.({
                            data: { id, png: new ArrayBuffer(1) },
                        }),
                    1000,
                );
            }
        }
        class NoJxlImage {
            onerror: (() => void) | null = null;
            set src(_: string) {
                queueMicrotask(() => this.onerror?.());
            }
        }
        vi.stubGlobal("Worker", FakeWorker);
        vi.stubGlobal("Image", NoJxlImage);
        const bytes = new Uint8Array([0xff, 0x0a, 0x08]).buffer;
        const jxl = {
            slice: () => ({ arrayBuffer: async () => bytes }),
            arrayBuffer: async () => bytes,
        } as unknown as Blob;
        const decode = async () => {
            const out = maybeDecodeJxl(jxl);
            await vi.advanceTimersByTimeAsync(1000);
            return out;
        };

        expect(await decode()).not.toBeNull();
        await vi.advanceTimersByTimeAsync(29_000);
        // Used again before the time is up: it stays, and the wait restarts.
        expect(await decode()).not.toBeNull();
        await vi.advanceTimersByTimeAsync(29_000);
        expect(workers).toHaveLength(1);
        expect(workers[0].terminate).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(1_000);
        expect(workers[0].terminate).toHaveBeenCalledOnce();

        expect(await decode()).not.toBeNull();
        expect(workers).toHaveLength(2);
    });
});
