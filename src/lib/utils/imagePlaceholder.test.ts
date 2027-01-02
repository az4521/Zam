import { describe, expect, it } from "vitest";
import {
    hasSharpSenderThumb,
    placeholderStyle,
    withBlurhash,
} from "./imagePlaceholder";

describe("placeholderStyle", () => {
    it("layers the URLs best first", () => {
        expect(
            placeholderStyle([
                "https://hs/_matrix/client/v1/media/thumbnail/s/a?width=800",
                "blob:https://app/123",
            ]),
        ).toBe(
            'background-image: url("https://hs/_matrix/client/v1/media/thumbnail/s/a?width=800"), url("blob:https://app/123"); ' +
                "background-size: 100% 100%; background-repeat: no-repeat;",
        );
    });

    it("is empty when there is nothing to show", () => {
        expect(placeholderStyle([null, undefined, ""])).toBe("");
    });

    it("drops other schemes", () => {
        expect(placeholderStyle(["javascript:alert(1)", "data:x"])).toBe("");
    });

    it("cannot break out of the url string", () => {
        const style = placeholderStyle(['https://hs/a");color:red;x("']);
        expect(style).toContain('url("https://hs/a\\");color:red;x(\\"")');
    });

    it("escapes a raw quote or backslash in a blob URL", () => {
        const style = placeholderStyle(['blob:https://app/a"b\\c']);
        expect(style).toContain('url("blob:https://app/a\\"b\\\\c")');
    });

    it("accepts a kept preview data URI, but no other data URI", () => {
        const preview = "data:image/bmp;base64,Qk0=";
        expect(placeholderStyle([preview])).toContain(`url("${preview}")`);
        expect(
            placeholderStyle(['data:image/bmp;base64,AA");color:red;x("']),
        ).toBe("");
    });
});

describe("hasSharpSenderThumb", () => {
    const info = (w: unknown, h: unknown) => ({ thumbnail_info: { w, h } });

    it("is true from 600 px on either side", () => {
        expect(hasSharpSenderThumb(info(640, 480))).toBe(true);
        expect(hasSharpSenderThumb(info(300, 600))).toBe(true);
        expect(hasSharpSenderThumb(info(256, 192))).toBe(false);
    });

    it("trusts nothing but real numbers", () => {
        expect(hasSharpSenderThumb(info("640", "480"))).toBe(false);
        expect(hasSharpSenderThumb(info(NaN, Infinity))).toBe(false);
        expect(hasSharpSenderThumb({ thumbnail_info: null })).toBe(false);
        expect(hasSharpSenderThumb({})).toBe(false);
        expect(hasSharpSenderThumb(null)).toBe(false);
    });
});

describe("withBlurhash", () => {
    const FULL = "https://hs/full";
    const BLUR = "data:image/bmp;base64,AAAA";

    it("puts the blur under a viewer that has nothing else to show", () => {
        expect(withBlurhash([null, null], FULL, BLUR, undefined)).toContain(
            BLUR,
        );
        // The tile of a small photo is the original itself.
        expect(withBlurhash([FULL, null], FULL, BLUR, "image/webp")).toEqual([
            FULL,
            null,
            BLUR,
        ]);
    });

    it("leaves it out below a thumbnail, which can be transparent", () => {
        expect(
            withBlurhash([null, "https://hs/thumb"], FULL, BLUR, "image/png"),
        ).toEqual([null, "https://hs/thumb"]);
        expect(
            withBlurhash(["blob:tile", null], null, BLUR, undefined),
        ).not.toContain(BLUR);
    });

    it("keeps it below the thumbnail of a JPEG, which may still be loading", () => {
        expect(
            withBlurhash(["https://hs/thumb", null], FULL, BLUR, "image/jpeg"),
        ).toEqual(["https://hs/thumb", null, BLUR]);
    });
});
