import { describe, expect, it } from "vitest";
import { widgetUploadBodyToFile } from "./widgetUpload";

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
});
