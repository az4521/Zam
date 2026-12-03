import { beforeEach, describe, expect, it } from "vitest";
import {
    BUNDLE_STORAGE_MAX_CHARS,
    applyBundleStorageOp,
    parseBundleStorageOp,
    readBundleStorage,
} from "./widgetBundleStorage";

// Each test uses a fresh widget id so the in-memory cache does not leak.
let seq = 0;
function fresh(): { room: string; widget: string } {
    seq++;
    return { room: "!room:example.org", widget: `w${seq}` };
}

beforeEach(() => {
    localStorage.clear();
});

describe("parseBundleStorageOp", () => {
    it("accepts well-formed ops", () => {
        expect(
            parseBundleStorageOp({
                type: "zam-widget-storage",
                op: "set",
                key: "a",
                value: "b",
            }),
        ).toEqual({ op: "set", key: "a", value: "b" });
        expect(
            parseBundleStorageOp({
                type: "zam-widget-storage",
                op: "remove",
                key: "a",
            }),
        ).toEqual({ op: "remove", key: "a" });
        expect(
            parseBundleStorageOp({ type: "zam-widget-storage", op: "clear" }),
        ).toEqual({ op: "clear" });
    });

    it("rejects wrong types, bad shapes and unknown ops", () => {
        expect(parseBundleStorageOp(null)).toBeNull();
        expect(parseBundleStorageOp("x")).toBeNull();
        expect(parseBundleStorageOp({ type: "other", op: "clear" })).toBeNull();
        expect(
            parseBundleStorageOp({
                type: "zam-widget-storage",
                op: "set",
                key: "a",
                value: 3,
            }),
        ).toBeNull();
        expect(
            parseBundleStorageOp({
                type: "zam-widget-storage",
                op: "set",
                key: "a",
            }),
        ).toBeNull();
        expect(
            parseBundleStorageOp({
                type: "zam-widget-storage",
                op: "remove",
                key: 1,
            }),
        ).toBeNull();
        expect(
            parseBundleStorageOp({ type: "zam-widget-storage", op: "drop" }),
        ).toBeNull();
    });
});

describe("applyBundleStorageOp", () => {
    it("sets, removes and clears values, persisting across reads", () => {
        const { room, widget } = fresh();
        expect(
            applyBundleStorageOp("@me:x", room, widget, {
                op: "set",
                key: "a",
                value: "1",
            }),
        ).toBe(true);
        expect(
            applyBundleStorageOp("@me:x", room, widget, {
                op: "set",
                key: "b",
                value: "2",
            }),
        ).toBe(true);
        expect(readBundleStorage("@me:x", room, widget)).toEqual({
            a: "1",
            b: "2",
        });
        applyBundleStorageOp("@me:x", room, widget, { op: "remove", key: "a" });
        expect(readBundleStorage("@me:x", room, widget)).toEqual({ b: "2" });
        applyBundleStorageOp("@me:x", room, widget, { op: "clear" });
        expect(readBundleStorage("@me:x", room, widget)).toEqual({});
    });

    it("keeps widgets and accounts apart", () => {
        const { room, widget } = fresh();
        applyBundleStorageOp("@me:x", room, widget, {
            op: "set",
            key: "k",
            value: "v",
        });
        expect(readBundleStorage("@other:x", room, widget)).toEqual({});
        expect(readBundleStorage(null, room, widget)).toEqual({});
        expect(readBundleStorage("@me:x", room, widget + "-2")).toEqual({});
    });

    it("refuses a set that would exceed the total cap, applying nothing", () => {
        const { room, widget } = fresh();
        const big = "x".repeat(BUNDLE_STORAGE_MAX_CHARS - 10);
        expect(
            applyBundleStorageOp("@me:x", room, widget, {
                op: "set",
                key: "big",
                value: big,
            }),
        ).toBe(true);
        expect(
            applyBundleStorageOp("@me:x", room, widget, {
                op: "set",
                key: "more",
                value: "0123456789abc",
            }),
        ).toBe(false);
        expect(Object.keys(readBundleStorage("@me:x", room, widget))).toEqual([
            "big",
        ]);
    });

    it("counts key length as well as value length", () => {
        const { room, widget } = fresh();
        const value = "v".repeat(BUNDLE_STORAGE_MAX_CHARS - 1);
        expect(
            applyBundleStorageOp("@me:x", room, widget, {
                op: "set",
                key: "kk",
                value,
            }),
        ).toBe(false);
    });

    it("replacing a value counts only the new size", () => {
        const { room, widget } = fresh();
        const value = "v".repeat(BUNDLE_STORAGE_MAX_CHARS - 2);
        expect(
            applyBundleStorageOp("@me:x", room, widget, {
                op: "set",
                key: "k",
                value,
            }),
        ).toBe(true);
        expect(
            applyBundleStorageOp("@me:x", room, widget, {
                op: "set",
                key: "k",
                value: "small",
            }),
        ).toBe(true);
    });

    it("rejects malformed ops without touching storage", () => {
        const { room, widget } = fresh();
        expect(
            applyBundleStorageOp("@me:x", room, widget, {
                op: "set",
                key: "a",
                value: 1,
            } as never),
        ).toBe(false);
        expect(
            applyBundleStorageOp("@me:x", room, widget, {
                op: "nope",
            } as never),
        ).toBe(false);
        expect(readBundleStorage("@me:x", room, widget)).toEqual({});
    });

    it("tolerates corrupt stored JSON and drops non-string values", () => {
        const { room, widget } = fresh();
        localStorage.setItem(
            `zam_widget_storage:${room}|${widget}:@me:x`,
            JSON.stringify({ good: "1", bad: 2, nested: { a: "b" } }),
        );
        expect(readBundleStorage("@me:x", room, widget)).toEqual({
            good: "1",
        });
        const other = fresh();
        localStorage.setItem(
            `zam_widget_storage:${other.room}|${other.widget}:@me:x`,
            "{not json",
        );
        expect(readBundleStorage("@me:x", other.room, other.widget)).toEqual(
            {},
        );
    });
});
