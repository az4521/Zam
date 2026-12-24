import { describe, it, expect, vi } from "vitest";
import {
    applyTextTransforms,
    applyContentTransforms,
    applyFileTransforms,
    applyPreviewUrlTransforms,
} from "./outgoingTransforms";

const ctx = { roomId: "!r:server" };

describe("applyTextTransforms", () => {
    it("returns the input unchanged with no transforms", () => {
        expect(applyTextTransforms("hi", [], ctx)).toBe("hi");
    });
    it("applies transforms in order, each feeding the next", () => {
        const addA = (t: string) => t + "a"; // "x" -> "xa"
        const addB = (t: string) => t + "b"; // "xa" -> "xab"
        // Non-commutative: reversed order yields "xba" — proving order.
        expect(applyTextTransforms("x", [addA, addB], ctx)).toBe("xab");
    });
    it("passes the ctx to each transform", () => {
        const spy = vi.fn((t: string) => t);
        applyTextTransforms("hi", [spy], ctx);
        expect(spy).toHaveBeenCalledWith("hi", ctx);
    });
    it("skips a transform that throws and keeps the prior value", () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        const boom = () => {
            throw new Error("boom");
        };
        const bang = (t: string) => t + "!";
        expect(applyTextTransforms("hi", [boom, bang], ctx)).toBe("hi!");
    });
    it("skips a transform that returns a non-string", () => {
        const bad = () => 42 as unknown as string;
        const bang = (t: string) => t + "!";
        expect(applyTextTransforms("hi", [bad, bang], ctx)).toBe("hi!");
    });
});

describe("applyFileTransforms", () => {
    const file = new File(["raw"], "a.mp4", { type: "video/mp4" });
    const append = (suffix: string) => (f: File) =>
        new File([f], f.name + suffix, { type: f.type });
    const fileCtx = (signal = new AbortController().signal) => ({
        roomId: "!r:server",
        signal,
        onProgress: () => {},
    });

    it("returns the same file with no transforms", async () => {
        expect(await applyFileTransforms(file, [], fileCtx())).toBe(file);
    });
    it("awaits transforms in order, each feeding the next", async () => {
        const slow = async (f: File) => append("1")(f);
        const out = await applyFileTransforms(
            file,
            [slow, append("2")],
            fileCtx(),
        );
        expect(out.name).toBe("a.mp412");
    });
    it("keeps the prior file when a transform rejects or returns no File", async () => {
        const error = vi.spyOn(console, "error").mockImplementation(() => {});
        error.mockClear();
        const boom = async () => {
            throw new Error("boom");
        };
        const bad = () => undefined as unknown as File;
        expect(await applyFileTransforms(file, [boom, bad], fileCtx())).toBe(
            file,
        );
        expect(error).toHaveBeenCalledTimes(2);
    });
    it("runs no further transforms once cancelled", async () => {
        const abort = new AbortController();
        const cancel = (f: File) => {
            abort.abort();
            return f;
        };
        const after = vi.fn((f: File) => f);
        await applyFileTransforms(file, [cancel, after], fileCtx(abort.signal));
        expect(after).not.toHaveBeenCalled();
    });
});

describe("applyContentTransforms", () => {
    const base = { msgtype: "m.text", body: "hi" };
    it("returns the input unchanged with no transforms", () => {
        expect(applyContentTransforms(base, [], ctx)).toEqual(base);
    });
    it("applies transforms in order, each feeding the next", () => {
        const setA = (c: Record<string, unknown>) => ({ ...c, a: 5 });
        const doubleA = (c: Record<string, unknown>) => ({
            ...c,
            a: (c.a as number) * 2,
        });
        // Reversed order would double `undefined` (NaN) — proving order.
        expect(
            applyContentTransforms(base, [setA, doubleA], ctx),
        ).toMatchObject({ a: 10 });
    });
    it("skips a transform that throws", () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        const boom = () => {
            throw new Error("boom");
        };
        const addB = (c: Record<string, unknown>) => ({ ...c, b: 2 });
        expect(applyContentTransforms(base, [boom, addB], ctx)).toEqual({
            msgtype: "m.text",
            body: "hi",
            b: 2,
        });
    });
    it("skips a transform that returns null / undefined / non-object / array", () => {
        const bad1 = () => null as unknown as Record<string, unknown>;
        const bad2 = () => [] as unknown as Record<string, unknown>;
        const bad3 = () => undefined as unknown as Record<string, unknown>;
        const addB = (c: Record<string, unknown>) => ({ ...c, b: 2 });
        expect(
            applyContentTransforms(base, [bad1, bad2, bad3, addB], ctx),
        ).toEqual({
            msgtype: "m.text",
            body: "hi",
            b: 2,
        });
    });
});

describe("applyPreviewUrlTransforms", () => {
    it("is the identity with no transforms", () => {
        expect(applyPreviewUrlTransforms("https://a.example/x", [])).toBe(
            "https://a.example/x",
        );
    });

    it("folds transforms in order", () => {
        expect(
            applyPreviewUrlTransforms("https://oginstagram.com/p/1", [
                (u) => u.replace("oginstagram.com", "instagram.crafty.moe"),
                (u) => u + "?x=1",
            ]),
        ).toBe("https://instagram.crafty.moe/p/1?x=1");
    });

    it("skips throws and anything that is not an http(s) URL", () => {
        expect(
            applyPreviewUrlTransforms("https://a.example/", [
                () => {
                    throw new Error("boom");
                },
                () => "javascript:alert(1)",
                () => "",
                () => 5 as unknown as string,
            ]),
        ).toBe("https://a.example/");
    });
});
