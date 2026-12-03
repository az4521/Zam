import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
    FE_SPEC,
    FeGpuSession,
    type FeGpuModel,
} from "./fastenhancerGpuEngine";

interface FakeBuffer {
    size: number;
    usage: number;
    destroyed: boolean;
    unmapped: boolean;
    resolveMap: () => void;
    rejectMap: (err: unknown) => void;
    mapAsync: ReturnType<typeof vi.fn>;
    getMappedRange: ReturnType<typeof vi.fn>;
    unmap: ReturnType<typeof vi.fn>;
    destroy: ReturnType<typeof vi.fn>;
}

function makeFakeModel() {
    const createdBuffers: FakeBuffer[] = [];
    const submit = vi.fn();
    const writeBuffer = vi.fn();

    const makeBuffer = (desc: { size: number; usage: number }): FakeBuffer => {
        let resolveMap = () => {};
        let rejectMap: (err: unknown) => void = () => {};
        const backing = new Float32Array(FE_SPEC);
        const buf: FakeBuffer = {
            size: desc.size,
            usage: desc.usage,
            destroyed: false,
            unmapped: false,
            resolveMap: () => resolveMap(),
            rejectMap: (err) => rejectMap(err),
            mapAsync: vi.fn(
                () =>
                    new Promise<void>((res, rej) => {
                        resolveMap = res;
                        rejectMap = rej;
                    }),
            ),
            getMappedRange: vi.fn(() => backing.buffer),
            unmap: vi.fn(() => {
                buf.unmapped = true;
            }),
            destroy: vi.fn(() => {
                buf.destroyed = true;
            }),
        };
        createdBuffers.push(buf);
        return buf;
    };

    const device = {
        createBuffer: vi.fn((desc: { size: number; usage: number }) =>
            makeBuffer(desc),
        ),
        createBindGroup: vi.fn(() => ({})),
        createCommandEncoder: vi.fn(() => ({
            beginComputePass: () => ({
                setBindGroup: vi.fn(),
                setPipeline: vi.fn(),
                dispatchWorkgroups: vi.fn(),
                end: vi.fn(),
            }),
            copyBufferToBuffer: vi.fn(),
            finish: vi.fn(() => ({})),
        })),
        queue: {
            writeBuffer,
            submit,
        },
    };

    const model = {
        device,
        plan: {
            kernels: [{ name: "k0", code: "", groups: 1 }],
            memSize: FE_SPEC * 4,
            io: { input: 0, output: FE_SPEC },
        },
        pipelines: [{}],
        layout: {},
        weights: {},
    } as unknown as FeGpuModel;

    return { model, device, createdBuffers, submit, writeBuffer };
}

describe("FeGpuSession", () => {
    beforeEach(() => {
        vi.stubGlobal("GPUBufferUsage", {
            MAP_READ: 0x0001,
            COPY_SRC: 0x0004,
            COPY_DST: 0x0008,
            STORAGE: 0x0080,
        });
        vi.stubGlobal("GPUMapMode", { READ: 0x0001 });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("pools and reuses at least 10 (16) staging buffers without churn", async () => {
        const { model, createdBuffers } = makeFakeModel();
        const sess = new FeGpuSession(model);
        // Constructor creates 1 mem buffer.
        expect(createdBuffers).toHaveLength(1);

        const spec = new Float32Array(FE_SPEC);
        // Submit 12 concurrent hops (> worklet maxInflight of 10, <= STAGING of 16).
        const batch1 = Array.from({ length: 12 }, () => sess.process(spec));
        expect(sess.inflightCount).toBe(12);
        expect(createdBuffers).toHaveLength(1 + 12);

        const staging1 = createdBuffers.slice(1);
        for (const b of staging1) b.resolveMap();
        await Promise.all(batch1);

        expect(sess.inflightCount).toBe(0);
        // All 12 buffers should be pooled, none destroyed.
        expect(staging1.every((b) => !b.destroyed)).toBe(true);

        // Second batch of 12 concurrent hops reuses the pool with 0 new buffers.
        const batch2 = Array.from({ length: 12 }, () => sess.process(spec));
        expect(createdBuffers).toHaveLength(1 + 12);
        expect(sess.inflightCount).toBe(12);

        for (const b of staging1) b.resolveMap();
        await Promise.all(batch2);
        expect(sess.inflightCount).toBe(0);

        // Burst of 17 concurrent hops allocates 5 more (17 total); the 17th is destroyed on return.
        const batch3 = Array.from({ length: 17 }, () => sess.process(spec));
        expect(createdBuffers).toHaveLength(1 + 17);
        const allStaging = createdBuffers.slice(1);
        for (const b of allStaging) b.resolveMap();
        await Promise.all(batch3);

        const destroyedCount = allStaging.filter((b) => b.destroyed).length;
        expect(destroyedCount).toBe(1);

        sess.destroy();
    });

    it("destroys in-flight buffers when they settle after destroy() instead of re-pooling", async () => {
        const { model, createdBuffers } = makeFakeModel();
        const sess = new FeGpuSession(model);
        const memBuf = createdBuffers[0];
        const spec = new Float32Array(FE_SPEC);

        // Warm one pooled buffer, then leave two in-flight (one will resolve, one will reject).
        const pWarm = sess.process(spec);
        const pooledBuf = createdBuffers[1];
        pooledBuf.resolveMap();
        await pWarm;

        const pResolve = sess.process(spec); // reuses pooledBuf
        const pReject = sess.process(spec); // allocates createdBuffers[2]
        const inflightBuf1 = pooledBuf;
        const inflightBuf2 = createdBuffers[2];
        expect(sess.inflightCount).toBe(2);

        // Destroy while two buffers are still in-flight.
        sess.destroy();
        expect(memBuf.destroyed).toBe(true);
        // In-flight buffers are not destroyed before mapAsync settles.
        expect(inflightBuf1.destroyed).toBe(false);
        expect(inflightBuf2.destroyed).toBe(false);

        // Calling destroy() again is a safe no-op.
        sess.destroy();
        expect(memBuf.destroy).toHaveBeenCalledTimes(1);

        // First in-flight resolves: unmapped and destroyed (not pushed back to free).
        inflightBuf1.resolveMap();
        await pResolve;
        expect(inflightBuf1.unmap).toHaveBeenCalled();
        expect(inflightBuf1.destroyed).toBe(true);
        expect(sess.inflightCount).toBe(1);

        // Second in-flight rejects: destroyed and rethrown.
        inflightBuf2.rejectMap(new Error("device lost"));
        await expect(pReject).rejects.toThrow("device lost");
        expect(inflightBuf2.destroyed).toBe(true);
        expect(sess.inflightCount).toBe(0);
    });

    it("rejects process() immediately after destroy() without creating buffers or submitting", async () => {
        const { model, createdBuffers, submit, writeBuffer } = makeFakeModel();
        const sess = new FeGpuSession(model);
        sess.destroy();

        const beforeBuffers = createdBuffers.length;
        const spec = new Float32Array(FE_SPEC);
        await expect(sess.process(spec)).rejects.toThrow("session destroyed");
        expect(createdBuffers).toHaveLength(beforeBuffers);
        expect(writeBuffer).not.toHaveBeenCalled();
        expect(submit).not.toHaveBeenCalled();
        expect(sess.inflightCount).toBe(0);
    });
});
