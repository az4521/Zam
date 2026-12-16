import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { summarizeMemoryTrace } = require("../../../electron/memoryReport.cjs");

const MB = 1048576;

// Minimal protobuf encoder for the Perfetto messages the report reads.
function varint(n: number): number[] {
    const out: number[] = [];
    while (n >= 128) {
        out.push((n % 128) | 0x80);
        n = Math.floor(n / 128);
    }
    out.push(n);
    return out;
}
const num = (field: number, n: number) => [...varint(field * 8), ...varint(n)];
function msg(field: number, body: number[] | string): number[] {
    const bytes =
        typeof body === "string" ? [...new TextEncoder().encode(body)] : body;
    return [...varint(field * 8 + 2), ...varint(bytes.length), ...bytes];
}
const packet = (body: number[]) => msg(1, body);
const processName = (pid: number, name: string) =>
    packet(msg(60, msg(3, [...num(1, pid), ...msg(6, name)])));
const node = (name: string, bytes: number) =>
    msg(2, [...msg(2, name), ...num(4, bytes)]);
const snapshot = (pid: number, nodes: number[][]) =>
    packet(msg(73, msg(3, [...num(1, pid), ...nodes.flat()])));

describe("summarizeMemoryTrace", () => {
    it("uses each process's last snapshot, two levels deep", () => {
        const trace = new Uint8Array([
            ...processName(1, "GPU Process"),
            ...snapshot(1, [node("gpu", 999 * MB)]),
            ...snapshot(1, [
                node("gpu", 40 * MB),
                node("gpu/shared_images", 30 * MB),
                node("gpu/shared_images/client_0", 30 * MB),
                node("global/abc", 50 * MB),
                node("skia", 100 * 1024),
                node("malloc", 60 * MB),
            ]),
            ...snapshot(2, [node("v8", 8 * MB)]),
        ]);
        expect(summarizeMemoryTrace(trace)).toEqual([
            {
                pid: 1,
                name: "GPU Process",
                allocators: [
                    ["malloc", 60 * MB],
                    ["gpu", 40 * MB],
                    ["gpu/shared_images", 30 * MB],
                ],
            },
            { pid: 2, name: "pid 2", allocators: [["v8", 8 * MB]] },
        ]);
    });

    it("returns nothing without dumps", () => {
        expect(summarizeMemoryTrace(new Uint8Array())).toEqual([]);
    });
});
