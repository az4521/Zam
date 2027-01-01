import { describe, expect, it } from "vitest";
import { mediaKey, mediaKeysOf } from "./urgentMedia";

describe("mediaKey", () => {
    it("is the same for an mxc URI and its download and thumbnail URLs", () => {
        const base = "https://hs.test/_matrix/client/v1/media";
        expect(mediaKey("mxc://a.test:8448/Abc_1")).toBe("a.test:8448/Abc_1");
        expect(mediaKey(`${base}/download/a.test:8448/Abc_1`)).toBe(
            "a.test:8448/Abc_1",
        );
        expect(
            mediaKey(
                `${base}/thumbnail/a.test%3A8448/Abc_1?width=80&height=80`,
            ),
        ).toBe("a.test:8448/Abc_1");
        expect(
            mediaKey(
                "https://hs.test/_matrix/media/v3/download/a.test/x/p.png",
            ),
        ).toBe("a.test/x");
    });

    it("is null for anything else", () => {
        expect(mediaKey("https://hs.test/_matrix/client/v3/sync")).toBeNull();
        expect(mediaKey("mxc://a.test")).toBeNull();
        expect(mediaKey("mxc://a.test/%E0%A4%A")).toBeNull();
    });
});

describe("mediaKeysOf", () => {
    it("finds the file and thumbnail, encrypted or not", () => {
        expect(
            mediaKeysOf({
                msgtype: "m.image",
                body: "mxc is not here",
                file: { url: "mxc://a/full" },
                info: {
                    thumbnail_file: { url: "mxc://a/thumb" },
                    thumbnail_url: "mxc://a/plain",
                },
            }),
        ).toEqual(["a/full", "a/thumb", "a/plain"]);
    });

    it("finds every gallery item", () => {
        expect(
            mediaKeysOf({
                itemtypes: [
                    { url: "mxc://a/1" },
                    { file: { url: "mxc://a/2" } },
                ],
            }),
        ).toEqual(["a/1", "a/2"]);
    });

    it("is empty for a text message or no content", () => {
        expect(mediaKeysOf({ msgtype: "m.text", body: "hi" })).toEqual([]);
        expect(mediaKeysOf(undefined)).toEqual([]);
    });
});
