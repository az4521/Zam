import { describe, expect, it } from "vitest";
import {
    attachedStickerImages,
    emoticonEventImages,
    emoticonsFromHtml,
    reactionEventImages,
    stickerEventImage,
} from "./eventImages";
import type { StickerAttachment } from "./stickerAttachment";

const MXC_A = "mxc://example.org/abc";
const MXC_B = "mxc://example.org/def";

describe("emoticonsFromHtml", () => {
    it("reads the shortcode from title", () => {
        const html = `<p>hi <img data-mx-emoticon src="${MXC_A}" title=":wave:" alt=":wave:"> there</p>`;
        expect(emoticonsFromHtml(html)).toEqual([
            { mxc: MXC_A, shortcode: "wave" },
        ]);
    });

    it("falls back to alt when there is no title", () => {
        const html = `<img data-mx-emoticon src="${MXC_A}" alt=":party:">`;
        expect(emoticonsFromHtml(html)).toEqual([
            { mxc: MXC_A, shortcode: "party" },
        ]);
    });

    it("strips the surrounding colons and whitespace", () => {
        const html = `<img data-mx-emoticon src="${MXC_A}" title=" :cat: ">`;
        expect(emoticonsFromHtml(html)[0].shortcode).toBe("cat");
    });

    it("accepts an mxc img without the data-mx-emoticon attribute", () => {
        const html = `<img src="${MXC_A}" title="plain">`;
        expect(emoticonsFromHtml(html)).toEqual([
            { mxc: MXC_A, shortcode: "plain" },
        ]);
    });

    it("ignores images whose src is not mxc", () => {
        const html = `<img data-mx-emoticon src="https://example.org/x.png" title=":x:"><img src="data:image/png;base64,AAAA">`;
        expect(emoticonsFromHtml(html)).toEqual([]);
    });

    it("merges duplicates by mxc, keeping a shortcode from any copy", () => {
        const html = `<img src="${MXC_A}"><img src="${MXC_A}" title=":late:"><img src="${MXC_B}" title=":b:">`;
        expect(emoticonsFromHtml(html)).toEqual([
            { mxc: MXC_A, shortcode: "late" },
            { mxc: MXC_B, shortcode: "b" },
        ]);
    });

    it("returns an empty list for empty or non-HTML input", () => {
        expect(emoticonsFromHtml("")).toEqual([]);
        expect(emoticonsFromHtml("just text")).toEqual([]);
    });
});

describe("emoticonEventImages", () => {
    it("maps emoticons to emoticon images sourced from the message", () => {
        const html = `<img data-mx-emoticon src="${MXC_A}" title=":wave:">`;
        expect(emoticonEventImages("$msg", html)).toEqual([
            {
                kind: "emoticon",
                mxc: MXC_A,
                shortcode: "wave",
                body: null,
                info: null,
                sourceEventId: "$msg",
            },
        ]);
    });

    it("returns nothing when formatted_body is absent", () => {
        expect(emoticonEventImages("$msg", undefined)).toEqual([]);
    });
});

describe("stickerEventImage", () => {
    it("reads an m.sticker url, body and info", () => {
        const info = { mimetype: "image/png", w: 64, h: 64 };
        expect(
            stickerEventImage("$s", "m.sticker", {
                url: MXC_A,
                body: "Smile",
                info,
            }),
        ).toEqual({
            kind: "sticker",
            mxc: MXC_A,
            shortcode: null,
            body: "Smile",
            info,
            sourceEventId: "$s",
        });
    });

    it("reports mxc null for an encrypted sticker (content.file only)", () => {
        const image = stickerEventImage("$s", "m.sticker", {
            file: { url: MXC_A, key: {}, iv: "", hashes: {}, v: "v2" },
            body: "Secret",
        });
        expect(image?.mxc).toBeNull();
        expect(image?.body).toBe("Secret");
        expect(image?.info).toBeNull();
    });

    it("returns null for other event types", () => {
        expect(
            stickerEventImage("$m", "m.room.message", { url: MXC_A }),
        ).toBeNull();
    });
});

describe("reactionEventImages", () => {
    it("keeps only mxc keys, dedupes by mxc, and carries the shortcode", () => {
        const out = reactionEventImages([
            { key: "👍", shortcode: null, myEventId: null },
            { key: MXC_A, shortcode: "blob", myEventId: "$r1" },
            { key: MXC_A, shortcode: null, myEventId: null },
            { key: MXC_B, shortcode: null, myEventId: null },
        ]);
        expect(out).toEqual([
            {
                kind: "reaction",
                mxc: MXC_A,
                shortcode: "blob",
                body: null,
                info: null,
                sourceEventId: "$r1",
            },
            {
                kind: "reaction",
                mxc: MXC_B,
                shortcode: null,
                body: null,
                info: null,
                sourceEventId: null,
            },
        ]);
    });
});

describe("attachedStickerImages", () => {
    const base = {
        sender: "@a:example.org",
        ts: 0,
        body: "Wave",
        placement: {
            x: 0,
            y: 0,
            ox: 0,
            oy: 0,
            scale: 1,
            rotation: 0,
            align: "start",
        },
    } as const;

    it("skips pending attachments and maps the rest", () => {
        const attachments: StickerAttachment[] = [
            {
                ...base,
                eventId: "$pending",
                url: MXC_A,
                isPending: true,
            },
            {
                ...base,
                eventId: "$att",
                url: MXC_B,
                info: { mimetype: "image/webp" },
                isPending: false,
            },
        ];
        expect(attachedStickerImages(attachments)).toEqual([
            {
                kind: "attachedSticker",
                mxc: MXC_B,
                shortcode: null,
                body: "Wave",
                info: { mimetype: "image/webp" },
                sourceEventId: "$att",
            },
        ]);
    });

    it("reports mxc null when the attachment url is not mxc", () => {
        const attachments: StickerAttachment[] = [
            {
                ...base,
                eventId: "$att",
                url: "https://example.org/x.png",
                isPending: false,
            },
        ];
        expect(attachedStickerImages(attachments)[0].mxc).toBeNull();
    });
});
