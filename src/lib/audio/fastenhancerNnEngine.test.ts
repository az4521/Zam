import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { FE_BASE, FE_TINY } from "./fastenhancer.worklet.js";
import { FE_SPEC, type FeDims } from "./fastenhancerGpuEngine";
import {
    FeNnModel,
    feNnOutputs,
    transposed,
    unfoldPrenet,
    type NnBuilder,
    type NnContext,
} from "./fastenhancerNnEngine";

/** A builder whose operations return placeholders. */
const builder = () =>
    new Proxy({} as NnBuilder, {
        get: (_t, op) => (op === "split" ? () => [{}, {}, {}] : () => ({})),
    });
const weights = (f: string) =>
    new Float32Array(new Uint8Array(readFileSync(`src/lib/audio/${f}`)).buffer);

describe("FastEnhancer on WebNN", () => {
    it("lays weights out for WebNN", () => {
        expect([
            ...transposed(new Float32Array([1, 2, 3, 4, 5, 6]), 2, 3),
        ]).toEqual([1, 4, 2, 5, 3, 6]);
        // Folded [8][2]: channel s*2+ch, tap k. Unfolded [2][8]: ch, k*4+s.
        const w = Float32Array.from({ length: 16 }, (_, i) => i);
        expect([...unfoldPrenet(w, 1)]).toEqual([
            0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14, 3, 7, 11, 15,
        ]);
    });

    it.each([
        ["fastenhancer_b.bin", FE_BASE as FeDims],
        ["fastenhancer_t.bin", FE_TINY as FeDims],
    ])("uses every weight of %s", (file, dims) => {
        const w = weights(file);
        const out = feNnOutputs(builder(), dims, w);
        expect(Object.keys(out)).toHaveLength(dims.blocks + 1);
        expect(() => feNnOutputs(builder(), dims, w.subarray(1))).toThrow();
        const longer = new Float32Array(w.length + 1);
        expect(() => feNnOutputs(builder(), dims, longer)).toThrow(
            /sizes need/,
        );
    });

    it("feeds each hop the state the last one wrote", async () => {
        const dispatch = vi.fn();
        const context = {
            createTensor: vi.fn(async () => ({ destroy: vi.fn() })),
            writeTensor: vi.fn(),
            readTensor: vi.fn(async () => new ArrayBuffer(FE_SPEC * 4)),
            dispatch,
        } as unknown as NnContext;
        const b = new Proxy(builder(), {
            get: (t, op) =>
                op === "build" ? async () => ({}) : t[op as keyof NnBuilder],
        });
        const dims = FE_TINY as FeDims;
        const model = await FeNnModel.create(
            context,
            b,
            dims,
            weights("fastenhancer_t.bin"),
        );
        const s = await model.session();
        const spec = new Float32Array(FE_SPEC);
        const both = [s.process(spec), s.process(spec)];
        expect(s.inflightCount).toBe(2);
        await Promise.all(both);
        expect(s.inflightCount).toBe(0);
        const [first, second] = dispatch.mock.calls;
        for (let k = 0; k < dims.blocks; k++) {
            expect(second[1][`h${k}`]).toBe(first[2][`s${k}`]);
            expect(first[1][`h${k}`]).not.toBe(first[2][`s${k}`]);
        }
        s.destroy();
        await expect(s.process(spec)).rejects.toThrow("destroyed");
    });
});
