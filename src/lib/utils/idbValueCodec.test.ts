import { describe, expect, it } from "vitest";
import { decodeIdbValue, encodeIdbValue } from "./idbValueCodec";

const roundTrip = (value: unknown): unknown =>
    decodeIdbValue(encodeIdbValue(value));

describe("idbValueCodec", () => {
    it("round-trips primitives", () => {
        expect(roundTrip(null)).toBe(null);
        expect(roundTrip(true)).toBe(true);
        expect(roundTrip(false)).toBe(false);
        expect(roundTrip("")).toBe("");
        expect(roundTrip("héllo \u{1F600} \uD800")).toBe(
            "héllo \u{1F600} \uD800",
        );
        expect(roundTrip(0)).toBe(0);
        expect(roundTrip(-1.5e300)).toBe(-1.5e300);
        expect(roundTrip(undefined)).toBe(undefined);
    });

    it("keeps non-finite numbers and -0", () => {
        expect(Number.isNaN(roundTrip(NaN))).toBe(true);
        expect(roundTrip(Infinity)).toBe(Infinity);
        expect(roundTrip(-Infinity)).toBe(-Infinity);
        expect(Object.is(roundTrip(-0), -0)).toBe(true);
        expect(Object.is(roundTrip(0), 0)).toBe(true);
    });

    it("round-trips bigint and Date", () => {
        expect(roundTrip(123456789012345678901234567890n)).toBe(
            123456789012345678901234567890n,
        );
        expect(roundTrip(-5n)).toBe(-5n);
        const d = new Date(1_700_000_000_123);
        const back = roundTrip(d) as Date;
        expect(back).toBeInstanceOf(Date);
        expect(back.getTime()).toBe(1_700_000_000_123);
        expect(Number.isNaN((roundTrip(new Date(NaN)) as Date).getTime())).toBe(
            true,
        );
    });

    it("round-trips ArrayBuffer, DataView and every typed array", () => {
        const buf = new Uint8Array([1, 2, 3, 250]).buffer;
        expect(new Uint8Array(roundTrip(buf) as ArrayBuffer)).toEqual(
            new Uint8Array([1, 2, 3, 250]),
        );

        // A view into a larger buffer must copy only its window.
        const big = new Uint8Array(16);
        for (let i = 0; i < 16; i++) big[i] = i;
        const dv = new DataView(big.buffer, 4, 6);
        const dvBack = roundTrip(dv) as DataView;
        expect(dvBack.byteLength).toBe(6);
        expect(Array.from(new Uint8Array(dvBack.buffer))).toEqual([
            4, 5, 6, 7, 8, 9,
        ]);

        const samples: ArrayBufferView[] = [
            new Uint8Array([0, 255, 7]),
            new Int8Array([-1, 127, -128]),
            new Uint8ClampedArray([0, 300, 9]),
            new Int16Array([-300, 300]),
            new Uint16Array([65535, 1]),
            new Int32Array([-2147483648, 5]),
            new Uint32Array([4294967295, 2]),
            new Float32Array([1.5, -0, NaN]),
            new Float64Array([Math.PI, -Infinity]),
            new BigInt64Array([-9n, 9n]),
            new BigUint64Array([18446744073709551615n, 1n]),
        ];
        for (const view of samples) {
            const back = roundTrip(view) as ArrayBufferView;
            expect(back.constructor).toBe(view.constructor);
            expect(back.byteLength).toBe(view.byteLength);
            expect(
                new Uint8Array(back.buffer, back.byteOffset, back.byteLength),
            ).toEqual(
                new Uint8Array(view.buffer, view.byteOffset, view.byteLength),
            );
        }
    });

    it("round-trips a view that starts mid-buffer", () => {
        const backing = new Uint16Array([10, 20, 30, 40]);
        const view = new Uint16Array(backing.buffer, 2, 2);
        const back = roundTrip(view) as Uint16Array;
        expect(Array.from(back)).toEqual([20, 30]);
        expect(back.byteOffset).toBe(0);
    });

    it("round-trips Map and Set, including non-string keys", () => {
        const map = new Map<unknown, unknown>([
            ["a", 1],
            [2, "two"],
            [new Date(5), new Uint8Array([9])],
        ]);
        const back = roundTrip(map) as Map<unknown, unknown>;
        expect(back).toBeInstanceOf(Map);
        expect(back.get("a")).toBe(1);
        expect(back.get(2)).toBe("two");
        const dateKey = [...back.keys()].find((k) => k instanceof Date) as Date;
        expect(dateKey.getTime()).toBe(5);
        expect(Array.from(back.get(dateKey) as Uint8Array)).toEqual([9]);

        const set = roundTrip(new Set([1, "x", undefined])) as Set<unknown>;
        expect(set).toBeInstanceOf(Set);
        expect(set.has(1)).toBe(true);
        expect(set.has("x")).toBe(true);
        expect(set.has(undefined)).toBe(true);
    });

    it("round-trips nested arrays and objects", () => {
        const value = {
            list: [1, "b", null, [true, [false]], { deep: { x: NaN } }],
            when: new Date(0),
            blob: new Uint8Array([1, 2]),
            nothing: undefined,
            map: new Map([["k", new Set([1])]]),
        };
        const back = roundTrip(value) as typeof value;
        expect(back.list[0]).toBe(1);
        expect(back.list[3]).toEqual([true, [false]]);
        expect(
            Number.isNaN((back.list[4] as { deep: { x: number } }).deep.x),
        ).toBe(true);
        expect(back.when.getTime()).toBe(0);
        expect(Array.from(back.blob)).toEqual([1, 2]);
        expect("nothing" in back).toBe(true);
        expect(back.nothing).toBe(undefined);
        expect(back.map.get("k")).toEqual(new Set([1]));
    });

    it("keeps array holes and explicit undefined members as undefined", () => {
        const sparse = [1, , 3];
        const back = roundTrip(sparse) as unknown[];
        expect(back).toHaveLength(3);
        expect(back[0]).toBe(1);
        expect(back[1]).toBe(undefined);
        expect(back[2]).toBe(3);
        expect(roundTrip([undefined])).toStrictEqual([undefined]);
    });

    it("escapes plain objects that have a $zt key", () => {
        const tricky = { $zt: "Date", t: 0 };
        expect(roundTrip(tricky)).toStrictEqual({ $zt: "Date", t: 0 });

        const nested = { inner: { $zt: "undefined" }, plain: 1 };
        expect(roundTrip(nested)).toStrictEqual({
            inner: { $zt: "undefined" },
            plain: 1,
        });

        // The escape must not confuse a real tagged value next to it.
        const mixed = { $zt: "Map", e: [], real: new Date(7) };
        const back = roundTrip(mixed) as { real: Date; $zt: string };
        expect(back.$zt).toBe("Map");
        expect(back.real.getTime()).toBe(7);
    });

    it("keeps a __proto__ own key as data", () => {
        const value = JSON.parse('{"__proto__": {"polluted": true}}') as object;
        const back = roundTrip(value) as Record<string, unknown>;
        expect(Object.prototype.hasOwnProperty.call(back, "__proto__")).toBe(
            true,
        );
        expect(({} as Record<string, unknown>).polluted).toBe(undefined);
    });

    it("round-trips a 1 MB Uint8Array exactly", () => {
        const size = 1024 * 1024;
        const src = new Uint8Array(size);
        for (let i = 0; i < size; i++) src[i] = (i * 31 + (i >> 8)) & 0xff;
        const back = roundTrip(src) as Uint8Array;
        expect(back).toBeInstanceOf(Uint8Array);
        expect(back.length).toBe(size);
        expect(back.every((b, i) => b === src[i])).toBe(true);
    });

    it("throws a clear error for unsupported types", () => {
        expect(() => encodeIdbValue(() => 1)).toThrow(
            /unsupported value type function/,
        );
        expect(() => encodeIdbValue(Symbol("s"))).toThrow(
            /unsupported value type symbol/,
        );
        class Thing {
            x = 1;
        }
        expect(() => encodeIdbValue(new Thing())).toThrow(
            /unsupported object type/,
        );
        expect(() => encodeIdbValue({ nested: [new Thing()] })).toThrow(
            /unsupported object type/,
        );
        expect(() => encodeIdbValue(new Blob(["x"]))).toThrow(
            /unsupported object type/,
        );
    });

    it("rejects an unknown tag on decode", () => {
        expect(() => decodeIdbValue('{"$zt":"martian"}')).toThrow(
            /unknown tag martian/,
        );
    });
});
