import { describe, expect, it } from "vitest";
import {
    originalBeatsServerThumb,
    senderStandInPays,
    serverThumbBox,
} from "./serverThumb";
import { JPEG_EOI, thumbnailPrefixFields } from "./thumbnailPrefix";

const photo = { mimetype: "image/jpeg", size: 200_000, w: 1600, h: 1200 };

describe("originalBeatsServerThumb", () => {
    it("a small JPEG or WebP beats the server's thumbnail", () => {
        expect(originalBeatsServerThumb(photo)).toBe(true);
        for (const mimetype of ["image/JPEG; q=1", "image/jpg", "image/webp"])
            expect(originalBeatsServerThumb({ ...photo, mimetype })).toBe(true);
    });

    it("limits", () => {
        const at = (over: object) =>
            originalBeatsServerThumb({ ...photo, ...over });
        expect(at({ size: 512_000 })).toBe(true);
        expect(at({ size: 512_001 })).toBe(false);
        expect(at({ w: 1750, h: 1200 })).toBe(true);
        expect(at({ w: 2000, h: 1200 })).toBe(false);
    });

    it("is false for other formats and for anything missing or malformed", () => {
        for (const mimetype of [
            "image/png",
            "image/gif",
            "image/avif",
            undefined,
            7,
        ])
            expect(originalBeatsServerThumb({ ...photo, mimetype })).toBe(
                false,
            );
        for (const key of ["size", "w", "h"])
            for (const value of [undefined, null, "200", 0, -1, NaN])
                expect(
                    originalBeatsServerThumb({ ...photo, [key]: value }),
                ).toBe(false);
        for (const info of [null, undefined, "image/jpeg"])
            expect(originalBeatsServerThumb(info)).toBe(false);
    });
});

describe("senderStandInPays", () => {
    it("no prefix stand-in behind a server copy", () => {
        const info = {
            mimetype: "image/jpeg",
            ...thumbnailPrefixFields(1000),
            thumbnail_info: {
                mimetype: "image/jpeg",
                size: 1000 + JPEG_EOI.length,
            },
        };
        expect(senderStandInPays(info, true)).toBe(false);
        expect(senderStandInPays(info, false)).toBe(true);
    });

    it("drops a big sender thumbnail, keeps a small one", () => {
        const pays = (size?: number) =>
            senderStandInPays({ ...photo, thumbnail_info: { size } }, true);
        expect(pays(90_000)).toBe(false);
        expect(pays(40 * 1024 + 1)).toBe(false);
        expect(pays(40 * 1024)).toBe(true);
        expect(pays(9_458)).toBe(true);
        expect(pays()).toBe(true);
        expect(senderStandInPays(undefined, true)).toBe(true);
    });
});

describe("serverThumbBox", () => {
    it("never asks for more than 800x600, and for that by its own size", () => {
        expect(serverThumbBox(96)).toEqual({ width: 96, height: 96 });
        expect(serverThumbBox(320)).toEqual({ width: 320, height: 320 });
        expect(serverThumbBox(640)).toEqual({ width: 800, height: 600 });
        expect(serverThumbBox(800)).toEqual({ width: 800, height: 600 });
        expect(serverThumbBox(2000)).toEqual({ width: 800, height: 600 });
    });
});
