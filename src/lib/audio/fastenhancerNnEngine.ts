/**
 * FastEnhancer's network on WebNN: the same computation as
 * fastenhancerGpuEngine.ts, from the compressed spectrum to the complex mask,
 * as one WebNN graph. The operating system's machine learning runtime runs
 * it, on an NPU where there is one. It has the same session interface as the
 * WebGPU engine, so the worker serves either.
 *
 * TypeScript's DOM types have no WebNN yet; the few parts used are declared
 * here.
 */
import { FE_NB, FE_SPEC, type FeDims } from "./fastenhancerGpuEngine";

export type NnDeviceType = "cpu" | "gpu" | "npu";

type Operand = object;
type Tensor = { destroy(): void };
type Graph = { destroy?(): void };
interface OperandDescriptor {
    dataType: "float32";
    shape: number[];
}
export interface NnContext {
    lost: Promise<{ message: string }>;
    createTensor(
        d: OperandDescriptor & { readable?: boolean; writable?: boolean },
    ): Promise<Tensor>;
    writeTensor(t: Tensor, data: BufferSource): void;
    readTensor(t: Tensor): Promise<ArrayBuffer>;
    dispatch(
        g: Graph,
        inputs: Record<string, Tensor>,
        outputs: Record<string, Tensor>,
    ): void;
    destroy(): void;
}
export interface NnBuilder {
    input(name: string, d: OperandDescriptor): Operand;
    constant(d: OperandDescriptor, data: BufferSource): Operand;
    add(a: Operand, b: Operand): Operand;
    sub(a: Operand, b: Operand): Operand;
    mul(a: Operand, b: Operand): Operand;
    matmul(a: Operand, b: Operand): Operand;
    sigmoid(a: Operand): Operand;
    tanh(a: Operand): Operand;
    softmax(a: Operand, axis: number): Operand;
    concat(a: Operand[], axis: number): Operand;
    split(a: Operand, splits: number, o: { axis: number }): Operand[];
    reshape(a: Operand, shape: number[]): Operand;
    transpose(a: Operand, o: { permutation: number[] }): Operand;
    conv2d(a: Operand, filter: Operand, o: object): Operand;
    convTranspose2d(a: Operand, filter: Operand, o: object): Operand;
    build(outputs: Record<string, Operand>): Promise<Graph>;
}
export interface NnApi {
    createContext(o: {
        deviceType: NnDeviceType;
        powerPreference?: "low-power" | "high-performance";
    }): Promise<NnContext>;
}

const f32 = (shape: number[]): OperandDescriptor => ({
    dataType: "float32",
    shape,
});

/** `rows` x `cols` as `cols` x `rows`. */
export function transposed(
    m: Float32Array,
    rows: number,
    cols: number,
): Float32Array<ArrayBuffer> {
    const out = new Float32Array(m.length);
    for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) out[c * rows + r] = m[r * cols + c];
    return out;
}

/** The encoder prenet's weights, [C][8][2] over the spectrum folded by its
 *  stride of 4, as a plain [C][2][8] stride-4 kernel. */
export function unfoldPrenet(
    w: Float32Array,
    c: number,
): Float32Array<ArrayBuffer> {
    const out = new Float32Array(w.length);
    for (let o = 0; o < c; o++)
        for (let s = 0; s < 4; s++)
            for (let ch = 0; ch < 2; ch++)
                for (let k = 0; k < 2; k++)
                    out[(o * 2 + ch) * 8 + k * 4 + s] =
                        w[(o * 8 + s * 2 + ch) * 2 + k];
    return out;
}

/** The graph's outputs: "out" (the mask) and "s0".. (the next GRU states),
 *  from inputs "in" and "h0"... Throws if the weights don't fit the sizes. */
export function feNnOutputs(
    b: NnBuilder,
    d: FeDims,
    weights: Float32Array,
): Record<string, Operand> {
    const { c: C, f: F, r: R, rf: RF, blocks: B, heads: HEADS } = d;
    if (F * 4 !== FE_NB || R % HEADS !== 0)
        throw new Error("FastEnhancer: unsupported sizes");
    const HD = R / HEADS;

    // In the order pack.py writes them, as in fePlan.
    let pos = 0;
    const take = (n: number) => {
        // slice: a constant takes the whole buffer behind a view otherwise.
        const w = weights.slice(pos, pos + n);
        pos += n;
        if (w.length !== n)
            throw new Error("FastEnhancer: weights are too short");
        return w;
    };
    const constant = (shape: number[], data: Float32Array<ArrayBuffer>) =>
        b.constant(f32(shape), data);
    /** An [out][in] matrix, for `matmul(rows of in, it)`. */
    const linear = (out: number, inp: number) =>
        constant([inp, out], transposed(take(out * inp), out, inp));
    const silu = (x: Operand) => b.mul(x, b.sigmoid(x));
    const conv = (x: Operand, cin: number, k: number, act: boolean) => {
        const filter = constant([C, cin, 1, k], take(C * cin * k));
        const p = (k - 1) / 2;
        const y = b.conv2d(x, filter, {
            bias: constant([C], take(C)),
            padding: [0, 0, p, p],
        });
        return act ? silu(y) : y;
    };

    // ---- encoder ----
    const spec = b.input("in", f32([1, 2, 1, FE_NB]));
    const preW = constant([C, 2, 1, 8], unfoldPrenet(take(C * 16), C));
    const a0 = silu(
        b.conv2d(spec, preW, {
            bias: constant([C], take(C)),
            padding: [0, 0, 2, 2],
            strides: [1, 4],
        }),
    );
    const a1 = conv(a0, C, 3, true);
    const a2 = conv(a1, C, 3, true);

    // ---- RNNFormer ----
    const m1 = b.matmul(b.reshape(a2, [C, F]), constant([F, RF], take(F * RF)));
    let x = b.add(
        b.matmul(b.transpose(m1, { permutation: [1, 0] }), linear(R, C)),
        constant([1, R], take(R)),
    );
    const out: Record<string, Operand> = {};
    const one = constant([1, 1], new Float32Array([1]));
    const scale = constant([1, 1, 1], new Float32Array([1 / Math.sqrt(HD)]));
    for (let k = 0; k < B; k++) {
        const h = b.input(`h${k}`, f32([RF, R]));
        const wi = linear(3 * R, R);
        const wh = linear(3 * R, R);
        const gi = b.split(
            b.add(b.matmul(x, wi), constant([1, 3 * R], take(3 * R))),
            3,
            { axis: 1 },
        );
        const gh = b.split(
            b.add(b.matmul(h, wh), constant([1, 3 * R], take(3 * R))),
            3,
            { axis: 1 },
        );
        const z = b.sigmoid(b.add(gi[0], gh[0]));
        const r = b.sigmoid(b.add(gi[1], gh[1]));
        const n = b.tanh(b.add(gi[2], b.mul(r, gh[2])));
        const hn = b.add(b.mul(b.sub(one, z), n), b.mul(z, h));
        out[`s${k}`] = hn;

        let x2 = b.add(
            b.add(b.matmul(hn, linear(R, R)), constant([1, R], take(R))),
            x,
        );
        if (k === 0) x2 = b.add(x2, constant([RF, R], take(RF * R)));

        // Attention across frequency: [q, k, v][head][row][dim].
        const qkv = b.transpose(
            b.reshape(b.matmul(x2, constant([R, 3 * R], take(R * 3 * R))), [
                RF,
                HEADS,
                3,
                HD,
            ]),
            { permutation: [2, 1, 0, 3] },
        );
        const [q, key, v] = b
            .split(qkv, 3, { axis: 0 })
            .map((o) => b.reshape(o, [HEADS, RF, HD]));
        const score = b.softmax(
            b.mul(
                b.matmul(q, b.transpose(key, { permutation: [0, 2, 1] })),
                scale,
            ),
            2,
        );
        const att = b.reshape(
            b.transpose(b.matmul(score, v), { permutation: [1, 0, 2] }),
            [RF, R],
        );
        x = b.add(
            b.add(b.matmul(att, linear(R, R)), constant([1, R], take(R))),
            x2,
        );
    }

    // ---- decoder ----
    const m2 = b.reshape(
        b.matmul(
            b.transpose(x, { permutation: [1, 0] }),
            constant([RF, F], take(RF * F)),
        ),
        [1, R, 1, F],
    );
    let y = conv(m2, R, 1, false);
    for (const skip of [a2, a1]) {
        y = conv(b.concat([y, skip], 1), 2 * C, 1, true);
        y = conv(y, C, 3, true);
    }
    y = conv(b.concat([y, a0], 1), 2 * C, 1, true);
    const upW = constant([C, 2, 1, 8], take(C * 16));
    out.out = b.convTranspose2d(y, upW, {
        bias: constant([2], take(2)),
        filterLayout: "iohw",
        padding: [0, 0, 2, 2],
        strides: [1, 4],
    });
    if (pos !== weights.length)
        throw new Error(
            `FastEnhancer: weights have ${weights.length} floats, sizes need ${pos}`,
        );
    return out;
}

/** The compiled graph, shared by its sessions. */
export class FeNnModel {
    private constructor(
        readonly context: NnContext,
        readonly dims: FeDims,
        readonly graph: Graph,
    ) {}

    static async create(
        context: NnContext,
        builder: NnBuilder,
        dims: FeDims,
        weights: Float32Array,
    ): Promise<FeNnModel> {
        const graph = await builder.build(feNnOutputs(builder, dims, weights));
        return new FeNnModel(context, dims, graph);
    }

    async session(): Promise<FeNnSession> {
        const state = f32([this.dims.rf, this.dims.r]);
        const zeros = new Float32Array(this.dims.rf * this.dims.r);
        const io = f32([1, 2, 1, FE_NB]);
        const states = () =>
            Promise.all(
                Array.from({ length: this.dims.blocks }, async () => {
                    const t = await this.context.createTensor({
                        ...state,
                        writable: true,
                    });
                    this.context.writeTensor(t, zeros);
                    return t;
                }),
            );
        const [input, output, a, b] = await Promise.all([
            this.context.createTensor({ ...io, writable: true }),
            this.context.createTensor({ ...io, readable: true }),
            states(),
            states(),
        ]);
        return new FeNnSession(this, input, output, [a, b]);
    }

    destroy(): void {
        this.graph.destroy?.();
    }
}

/** One model state: `process` takes a compressed spectrum (FE_SPEC floats)
 *  and resolves with the mask for it. The context runs writes, dispatches and
 *  reads in the order they are made, so calls may overlap. */
export class FeNnSession {
    inflightCount = 0;
    private destroyed = false;
    private hop = 0;

    constructor(
        private readonly model: FeNnModel,
        private readonly input: Tensor,
        private readonly output: Tensor,
        private readonly states: [Tensor[], Tensor[]],
    ) {}

    async process(spec: Float32Array<ArrayBuffer>): Promise<Float32Array> {
        if (this.destroyed) throw new Error("session destroyed");
        if (spec.length !== FE_SPEC) throw new Error("wrong spectrum size");
        const { context, graph } = this.model;
        const from = this.states[this.hop % 2];
        const to = this.states[(this.hop + 1) % 2];
        this.hop++;
        const inputs: Record<string, Tensor> = { in: this.input };
        const outputs: Record<string, Tensor> = { out: this.output };
        from.forEach((t, k) => (inputs[`h${k}`] = t));
        to.forEach((t, k) => (outputs[`s${k}`] = t));
        context.writeTensor(this.input, spec);
        context.dispatch(graph, inputs, outputs);
        this.inflightCount++;
        try {
            return new Float32Array(await context.readTensor(this.output));
        } finally {
            this.inflightCount--;
        }
    }

    destroy(): void {
        if (this.destroyed) return;
        this.destroyed = true;
        for (const t of [this.input, this.output, ...this.states.flat()])
            t.destroy();
    }
}
