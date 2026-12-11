import { createRequire } from "node:module";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { widgetUploadBodyToFile } from "./widgetUpload";

// jsdom has no type declarations in this repo; require it untyped and name the
// one shape we use. A new jsdom window is a separate realm.
const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
    JSDOM: new (html: string) => { window: Window & typeof globalThis };
};

async function bytesOf(file: File): Promise<number[]> {
    return Array.from(new Uint8Array(await file.arrayBuffer()));
}

describe("widgetUploadBodyToFile", () => {
    it("passes a File through unchanged", async () => {
        const file = new File(["x"], "a.png", { type: "image/png" });
        expect(await widgetUploadBodyToFile(file)).toBe(file);
    });

    it("wraps a plain Blob and keeps its type", async () => {
        const out = await widgetUploadBodyToFile(
            new Blob([new Uint8Array([1, 2, 3])], { type: "image/webp" }),
        );
        expect(out).toBeInstanceOf(File);
        expect(out.type).toBe("image/webp");
        expect(await bytesOf(out)).toEqual([1, 2, 3]);
    });

    it("wraps an ArrayBuffer", async () => {
        const out = await widgetUploadBodyToFile(new Uint8Array([4, 5]).buffer);
        expect(out.type).toBe("application/octet-stream");
        expect(await bytesOf(out)).toEqual([4, 5]);
    });

    it("wraps only the viewed bytes of a typed array", async () => {
        const view = new Uint8Array([9, 1, 2, 9]).subarray(1, 3);
        expect(await bytesOf(await widgetUploadBodyToFile(view))).toEqual([
            1, 2,
        ]);
    });

    it("wraps a string as UTF-8 text", async () => {
        const out = await widgetUploadBodyToFile("hé");
        expect(out.type).toBe("text/plain;charset=utf-8");
        expect(await out.text()).toBe("hé");
    });

    it("wraps URLSearchParams as a form body", async () => {
        const out = await widgetUploadBodyToFile(
            new URLSearchParams({ a: "1", b: "x y" }),
        );
        expect(out.type).toBe(
            "application/x-www-form-urlencoded;charset=utf-8",
        );
        expect(await out.text()).toBe("a=1&b=x+y");
    });

    it("rejects values that are not a body", async () => {
        await expect(widgetUploadBodyToFile({})).rejects.toThrow();
        await expect(widgetUploadBodyToFile(null)).rejects.toThrow();
    });

    describe("values from another JS realm", () => {
        // A popped-out widget window builds its body in its own realm, so
        // instanceof against this realm's constructors is false.
        const other = new JSDOM("").window as unknown as Window &
            typeof globalThis;

        it("wraps a foreign-realm ArrayBuffer", async () => {
            const buf = vm.runInNewContext("new ArrayBuffer(4)") as ArrayBuffer;
            expect(buf instanceof ArrayBuffer).toBe(false);
            const out = await widgetUploadBodyToFile(buf);
            expect(out).toBeInstanceOf(File);
            expect(out.type).toBe("application/octet-stream");
            expect(out.size).toBe(4);
        });

        it("wraps a foreign-realm Blob and keeps its type", async () => {
            const blob = new other.Blob([new Uint8Array([1, 2, 3])], {
                type: "image/webp",
            }) as unknown as Blob;
            expect(blob instanceof Blob).toBe(false);
            const out = await widgetUploadBodyToFile(blob);
            expect(out).toBeInstanceOf(File);
            expect(out.type).toBe("image/webp");
            expect(await bytesOf(out)).toEqual([1, 2, 3]);
        });

        it("re-wraps a foreign-realm File keeping its name and type", async () => {
            const foreign = new other.File(["abc"], "pic.png", {
                type: "image/png",
            }) as unknown as File;
            expect(foreign instanceof File).toBe(false);
            const out = await widgetUploadBodyToFile(foreign);
            expect(out).toBeInstanceOf(File);
            expect(out).not.toBe(foreign);
            expect(out.name).toBe("pic.png");
            expect(out.type).toBe("image/png");
            expect(await out.text()).toBe("abc");
        });

        it("wraps a foreign-realm URLSearchParams", async () => {
            const params = new other.URLSearchParams({
                a: "1",
            }) as unknown as URLSearchParams;
            expect(params instanceof URLSearchParams).toBe(false);
            const out = await widgetUploadBodyToFile(params);
            expect(out.type).toBe(
                "application/x-www-form-urlencoded;charset=utf-8",
            );
            expect(await out.text()).toBe("a=1");
        });
    });
});
