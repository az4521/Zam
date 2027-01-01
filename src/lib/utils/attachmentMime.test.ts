import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import DOMPurify from "dompurify";
import {
    displayMsgtype,
    imageMimeHint,
    isAvif,
    isHeif,
    isJxl,
    isSvg,
    isSvgMimeType,
    isTextOrJsonMime,
    safeAttachmentMimeType,
    safeMediaBlob,
    sanitizedSvgBlob,
    shouldSkipServerThumbnail,
} from "./attachmentMime";

const FALLBACK = "application/octet-stream";

describe("isSvg", () => {
    it("recognises the SVG mimetype, case-insensitively, with parameters", () => {
        expect(isSvg("image/svg+xml", null)).toBe(true);
        expect(isSvg("Image/SVG+XML; charset=utf-8", "")).toBe(true);
    });

    it("recognises an SVG by its filename when the mimetype is generic", () => {
        expect(isSvg(undefined, "logo.svg")).toBe(true);
        expect(isSvg("image/png", "logo.SVG")).toBe(true);
        expect(isSvg("application/octet-stream", " art.svgz ")).toBe(true);
    });

    it("does not match a name that only contains svg", () => {
        expect(isSvg(undefined, "svg-notes.png")).toBe(false);
        expect(isSvg(undefined, "logo.svg.png")).toBe(false);
        expect(isSvg("image/png", "photo.jpg")).toBe(false);
        expect(isSvg(undefined, undefined)).toBe(false);
    });
});

describe("safeAttachmentMimeType", () => {
    it("passes inert image/video/audio types through unchanged", () => {
        for (const mime of [
            "image/png",
            "image/jpeg",
            "image/gif",
            "image/webp",
            "video/mp4",
            "video/webm",
            "audio/mpeg",
            "audio/ogg",
        ])
            expect(safeAttachmentMimeType(mime)).toBe(mime);
    });

    it("keeps a codecs parameter on an allowed type verbatim", () => {
        expect(safeAttachmentMimeType('video/mp4; codecs="avc1.42E01E"')).toBe(
            'video/mp4; codecs="avc1.42E01E"',
        );
    });

    it("downgrades SVG (scriptable) to octet-stream", () => {
        expect(safeAttachmentMimeType("image/svg+xml")).toBe(FALLBACK);
        expect(safeAttachmentMimeType("IMAGE/SVG+XML")).toBe(FALLBACK);
        expect(safeAttachmentMimeType("image/svg+xml; charset=utf-8")).toBe(
            FALLBACK,
        );
    });

    it("downgrades scriptable / navigable document types to octet-stream", () => {
        for (const mime of [
            "text/html",
            "application/xhtml+xml",
            "application/pdf",
            "application/javascript",
            "text/xml",
        ])
            expect(safeAttachmentMimeType(mime)).toBe(FALLBACK);
    });

    it("falls back for a missing, empty, or non-media type", () => {
        expect(safeAttachmentMimeType(undefined)).toBe(FALLBACK);
        expect(safeAttachmentMimeType(null)).toBe(FALLBACK);
        expect(safeAttachmentMimeType("")).toBe(FALLBACK);
        expect(safeAttachmentMimeType("   ")).toBe(FALLBACK);
        expect(safeAttachmentMimeType("application/octet-stream")).toBe(
            FALLBACK,
        );
    });

    it("validates case-insensitively, preserves case, trims outer whitespace", () => {
        expect(safeAttachmentMimeType("  Image/PNG  ")).toBe("Image/PNG");
        expect(safeAttachmentMimeType("VIDEO/MP4")).toBe("VIDEO/MP4");
    });

    it("does not treat a lookalike prefix as media (imagex/evil)", () => {
        expect(safeAttachmentMimeType("imagex/evil")).toBe(FALLBACK);
        expect(safeAttachmentMimeType("notimage/png")).toBe(FALLBACK);
    });
});

describe("sanitizedSvgBlob", () => {
    const enc = (s: string) => new TextEncoder().encode(s);

    it("keeps an SVG's drawing and type", async () => {
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="red"/></svg>',
            ),
        );
        expect(blob?.type).toBe("image/svg+xml");
        const out = await blob!.text();
        expect(out).toContain("<circle");
        expect(out).toContain('fill="red"');
    });

    it("strips scripts, handlers, javascript: links and foreignObject", async () => {
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" onload="alert(1)">' +
                    "<script>alert(2)</script>" +
                    '<a xlink:href="javascript:alert(3)"><rect width="1" height="1" onclick="alert(4)"/></a>' +
                    '<foreignObject><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject>' +
                    "</svg>",
            ),
        );
        const out = (await blob!.text()).toLowerCase();
        expect(out).not.toContain("script");
        expect(out).not.toContain("alert");
        expect(out).not.toContain("foreignobject");
        expect(out).toContain("<rect");
    });

    it("returns null for bytes that aren't an SVG", () => {
        expect(
            sanitizedSvgBlob(enc("<html><body>hi</body></html>")),
        ).toBeNull();
        expect(sanitizedSvgBlob(enc("not xml at all <"))).toBeNull();
    });

    it("recognises the SVG type with case and parameters", () => {
        expect(isSvgMimeType("IMAGE/SVG+XML; charset=utf-8")).toBe(true);
        expect(isSvgMimeType("image/png")).toBe(false);
        expect(isSvgMimeType(undefined)).toBe(false);
    });
});

describe("safeMediaBlob", () => {
    const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(2)</script><rect width="1" height="1"/></svg>';

    it("sanitizes an SVG typed by the blob itself", async () => {
        const out = await safeMediaBlob(
            new Blob([svg], { type: "image/svg+xml" }),
        );
        expect(out.type).toBe("image/svg+xml");
        const text = (await out.text()).toLowerCase();
        expect(text).not.toContain("alert");
        expect(text).toContain("<rect");
    });

    it("falls back to octet-stream for unparseable SVG and active types", async () => {
        const bad = await safeMediaBlob(new Blob(["<"]), "image/svg+xml");
        expect(bad.type).toBe(FALLBACK);
        const html = await safeMediaBlob(
            new Blob(["<script>alert(1)</script>"], { type: "text/html" }),
        );
        expect(html.type).toBe(FALLBACK);
    });

    it("passes inert media through untouched", async () => {
        const png = new Blob([new Uint8Array([1, 2, 3])], {
            type: "image/png",
        });
        expect(await safeMediaBlob(png)).toBe(png);
    });
});

describe("safeMediaBlob with hostile uploads in an image field", () => {
    const bytes = (s: string) => new TextEncoder().encode(s);

    it("never keeps an executable-looking or document type as a renderable type", async () => {
        for (const type of [
            "application/x-msdownload",
            "application/x-dosexec",
            "application/vnd.microsoft.portable-executable",
            "text/html",
            "application/xhtml+xml",
            "",
        ]) {
            const out = await safeMediaBlob(
                new Blob([bytes("MZ\x90\x00")], { type }),
            );
            expect(out.type).toBe(FALLBACK);
        }
    });

    it("leaves video and audio typed as such (an <img> just fails to decode them)", async () => {
        for (const type of ["video/mp4", "audio/mpeg"]) {
            const out = await safeMediaBlob(new Blob([bytes("x")], { type }));
            expect(out.type).toBe(type);
        }
    });

    it("does not rescue an SVG labelled as a raster type", async () => {
        const out = await safeMediaBlob(
            new Blob([bytes('<svg xmlns="http://www.w3.org/2000/svg"/>')], {
                type: "image/png",
            }),
        );
        expect(out.type).toBe("image/png");
    });

    it("drops script-bearing elements from an SVG served with an unrelated header", async () => {
        const out = await safeMediaBlob(
            new Blob([
                bytes(
                    '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
                ),
            ]),
            "image/svg+xml; charset=utf-8",
        );
        expect((await out.text()).toLowerCase()).not.toContain("script");
    });

    it("strips external fetches from an SVG (tracking / IP leak when opened in a tab)", async () => {
        const out = await safeMediaBlob(
            new Blob([
                bytes(
                    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">' +
                        '<image href="https://evil.example/t.png" width="1" height="1"/>' +
                        "<style>@import url(https://evil.example/x.css); rect{fill:url(https://evil.example/f)}</style>" +
                        '<use xlink:href="https://evil.example/s.svg#a"/>' +
                        '<rect width="1" height="1"/>' +
                        "</svg>",
                ),
            ]),
            "image/svg+xml",
        );
        const text = await out.text();
        expect(text).not.toContain("evil.example");
        expect(text).toContain("<rect");
    });
});

describe("sanitizedSvgBlob embedded data", () => {
    const clean = async (body: string) =>
        (await sanitizedSvgBlob(
            new TextEncoder().encode(
                `<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`,
            ),
        )!.text()) as string;

    it("keeps fonts embedded in a stylesheet", async () => {
        for (const type of [
            "font/woff2",
            "application/font-woff",
            "application/x-font-ttf",
            "application/vnd.ms-opentype",
        ]) {
            for (const q of ["", "'", '"']) {
                const src = `url(${q}data:${type};base64,d09GMgAB${q})`;
                const out = await clean(
                    `<style>@font-face{font-family:a;src:${src} format("woff2")}</style><text font-family="a">x</text>`,
                );
                expect(out).toContain(`url("data:${type};base64,d09GMgAB")`);
            }
        }
    });

    it("still strips external fonts, also beside an embedded one", async () => {
        const out = await clean(
            '<style>@font-face{font-family:a;src:url(data:font/woff2;base64,AAAA), url( "https://evil.example/f.woff2")}</style>',
        );
        expect(out).toContain("data:font/woff2;base64,AAAA");
        expect(out).not.toContain("evil.example");
    });

    it("keeps embedded JPEG XL and AVIF pictures, not SVG or HTML ones", async () => {
        const out = await clean(
            '<image href="data:image/jxl;base64,/woI"/>' +
                '<image href="data:image/avif;base64,AAAA"/>' +
                '<image href="data:image/svg+xml;base64,BBBB"/>' +
                '<image href="data:text/html;base64,CCCC"/>',
        );
        expect(out).toContain("data:image/jxl;base64,/woI");
        expect(out).toContain("data:image/avif;base64,AAAA");
        expect(out).not.toContain("BBBB");
        expect(out).not.toContain("CCCC");
    });
});

describe("sanitizedSvgBlob animation and shared hooks", () => {
    const enc = (s: string) => new TextEncoder().encode(s);

    it("keeps animate elements with opacity, keyTimes, calcMode, dur, and repeatCount", async () => {
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg">' +
                    '<g opacity="0"><animate attributeName="opacity" values="1;0;0;0" keyTimes="0;0.25;0.5;0.75" calcMode="discrete" dur="6s" repeatCount="indefinite"/><rect width="1" height="1"/></g>' +
                    "</svg>",
            ),
        );
        const out = await blob!.text();
        expect(out).toContain("<animate");
        expect(out).toContain('attributeName="opacity"');
        expect(out).toContain('values="1;0;0;0"');
        expect(out).toContain('keyTimes="0;0.25;0.5;0.75"');
        expect(out).toContain('calcMode="discrete"');
        expect(out).toContain('dur="6s"');
        expect(out).toContain('repeatCount="indefinite"');
    });

    it("keeps set elements with harmless targets", async () => {
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg">' +
                    '<rect width="1" height="1" visibility="hidden"><set attributeName="visibility" to="visible" begin="1s"/></rect>' +
                    "</svg>",
            ),
        );
        const out = await blob!.text();
        expect(out).toContain("<set");
        expect(out).toContain('attributeName="visibility"');
        expect(out).toContain('to="visible"');
        expect(out).toContain('begin="1s"');
    });

    it("keeps animation values unless the animation targets an unsafe attribute regardless of attribute order", async () => {
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">' +
                    '<path d="M0 0h1"><animateTransform attributeName="transform" type="rotate" from="0 5 5" to="360 5 5" dur="5s"/></path>' +
                    '<a xlink:href="#x"><animate attributeName="xlink:href" to="javascript:alert(1)"/><text>x</text></a>' +
                    '<a href="#y"><animate to="https://evil.example/t.png" attributeName="href"/></a>' +
                    '<rect width="1" height="1"><set attributeName="onload" to="alert(1)"/></rect>' +
                    '<rect width="1" height="1"><animate to="alert(1)" attributeName="onload"/></rect>' +
                    '<rect width="1" height="1"><animate attributeName="style" values="fill:url(https://evil.example/x)"/></rect>' +
                    '<rect width="1" height="1"><set to="https://evil.example/" attributeName="xml:base"/></rect>' +
                    "</svg>",
            ),
        );
        const out = await blob!.text();
        expect(out).toContain('from="0 5 5"');
        expect(out).toContain('to="360 5 5"');
        expect(out).not.toContain("javascript");
        expect(out).not.toContain("evil.example");
        expect(out).not.toContain("alert");
        expect(out).not.toContain("onload");
        expect(out).not.toContain("<animate ");
        expect(out).not.toContain("<set");
    });

    it("strips SMIL event handler attributes while keeping harmless animate elements", async () => {
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg">' +
                    '<rect width="1" height="1"><animate attributeName="opacity" from="0" to="1" dur="2s" onbegin="alert(1)" onend="alert(2)"/></rect>' +
                    "</svg>",
            ),
        );
        const out = await blob!.text();
        expect(out).toContain("<animate");
        expect(out).toContain('attributeName="opacity"');
        expect(out).toContain('from="0"');
        expect(out).toContain('to="1"');
        expect(out).not.toContain("onbegin");
        expect(out).not.toContain("onend");
        expect(out).not.toContain("alert");
    });

    it("strips external url() from animation values while keeping same-document fragment references", async () => {
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg">' +
                    '<defs><radialGradient id="skin"><stop offset="0" stop-color="red"/></radialGradient></defs>' +
                    '<rect width="1" height="1"><animate attributeName="fill" values="red;url(https://evil.example/x)"/></rect>' +
                    '<circle cx="5" cy="5" r="4"><animate attributeName="fill" values="url(#skin);red" dur="2s"/></circle>' +
                    "</svg>",
            ),
        );
        const out = await blob!.text();
        expect(out).not.toContain("evil.example");
        expect(out).toContain('values="url(#skin);red"');
    });

    it("keeps values attribute on feColorMatrix", async () => {
        const matrix = "1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0";
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg">' +
                    `<filter id="f"><feColorMatrix type="matrix" values="${matrix}"/></filter>` +
                    "</svg>",
            ),
        );
        const out = await blob!.text();
        expect(out).toContain("<feColorMatrix");
        expect(out).toContain(`values="${matrix}"`);
    });

    it("keeps animate and calcMode on the HTML fallback path", async () => {
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg">' +
                    "<text>a&nbsp;b</text>" +
                    '<rect width="1" height="1"><animate attributeName="opacity" values="1;0" keyTimes="0;0.5" calcMode="discrete" dur="2s" repeatCount="indefinite"/></rect>' +
                    "</svg>",
            ),
        );
        const out = await blob!.text();
        expect(out).toContain("<animate");
        expect(out).toContain('calcMode="discrete"');
        expect(out).toContain('keyTimes="0;0.5"');
        expect(out).toContain('repeatCount="indefinite"');
    });

    it("ignores hooks other code put on the shared DOMPurify", async () => {
        DOMPurify.addHook("uponSanitizeAttribute", (_node, data) => {
            data.keepAttr = false;
        });
        try {
            const blob = sanitizedSvgBlob(
                readFileSync("static/favicon_foreground.svg"),
            );
            const out = await blob!.text();
            expect(out).toMatch(/<path[^>]+d="/);
        } finally {
            DOMPurify.removeAllHooks();
        }
    });
});

describe("sanitizedSvgBlob fallbacks", () => {
    const enc = (s: string) => new TextEncoder().encode(s);

    it("accepts an entity XML rejects (&nbsp;) through the HTML path", async () => {
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg"><text x="1" y="5">a&nbsp;b</text><rect width="2" height="2"/></svg>',
            ),
        );
        expect(blob?.type).toBe("image/svg+xml");
        const out = await blob!.text();
        expect(out).toContain("<rect");
        expect(out).toContain('xmlns="http://www.w3.org/2000/svg"');
    });

    it("accepts a bare ampersand XML rejects", async () => {
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg"><text>Tom & Jerry</text><rect width="2" height="2"/></svg>',
            ),
        );
        const out = await blob!.text();
        expect(out).toContain("<rect");
        expect(out).toContain("Tom");
    });

    it("gives a renderable root to an <svg> that never declared xmlns", async () => {
        const blob = sanitizedSvgBlob(
            enc('<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>'),
        );
        const out = await blob!.text();
        expect(out).toContain("<circle");
        expect(out).toMatch(
            /^<svg[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/,
        );
    });

    it("keeps xlink references working on the HTML path", async () => {
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg"><text>a&nbsp;b</text><a xlink:href="#r"><text>link</text></a><rect id="r" width="1" height="1"/></svg>',
            ),
        );
        const out = await blob!.text();
        // The prefix is whatever the serializer picks; the namespace must be bound.
        expect(out).toMatch(/:href="#r"/);
        expect(out).toContain("http://www.w3.org/1999/xlink");
    });

    it("still strips scripts, handlers and external links on the HTML path", async () => {
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><text>a&nbsp;b</text>' +
                    "<script>alert(2)</script>" +
                    '<a href="https://evil.example/x"><rect width="1" height="1" onclick="alert(3)"/></a>' +
                    '<image href="https://tracker.example/p.png" width="1" height="1"/>' +
                    "</svg>",
            ),
        );
        const out = (await blob!.text()).toLowerCase();
        expect(out).not.toContain("script");
        expect(out).not.toContain("alert");
        expect(out).not.toContain("evil.example");
        expect(out).not.toContain("tracker.example");
        expect(out).toContain("<rect");
    });

    it("returns null when the HTML fallback finds no <svg>", () => {
        expect(sanitizedSvgBlob(enc("Tom & Jerry &nbsp; notes"))).toBeNull();
    });
});

describe("isAvif / isJxl / shouldSkipServerThumbnail / imageMimeHint", () => {
    it("recognises AVIF by mimetype (case-insensitive, with parameters) or .avif filename", () => {
        expect(isAvif("image/avif")).toBe(true);
        expect(isAvif("Image/AVIF; codecs=av01")).toBe(true);
        expect(isAvif(undefined, "photo.avif")).toBe(true);
        expect(isAvif("application/octet-stream", " PHOTO.AVIF ")).toBe(true);
        expect(isAvif(undefined, "avif.png")).toBe(false);
        expect(isAvif("image/png", "photo.avif.png")).toBe(false);
        expect(isAvif("image/png", "photo.png")).toBe(false);
    });

    it("recognises JPEG XL by mimetype (case-insensitive, with parameters) or .jxl filename", () => {
        expect(isJxl("image/jxl")).toBe(true);
        expect(isJxl("Image/JXL; charset=utf-8")).toBe(true);
        expect(isJxl(undefined, "photo.jxl")).toBe(true);
        expect(isJxl("application/octet-stream", " art.JXL ")).toBe(true);
        expect(isJxl(undefined, "jxl.png")).toBe(false);
        expect(isJxl("image/webp", "photo.jxl.webp")).toBe(false);
    });

    it("skips server thumbnails for AVIF, JXL, and SVG only", () => {
        expect(shouldSkipServerThumbnail("image/avif", null)).toBe(true);
        expect(shouldSkipServerThumbnail(undefined, "pic.avif")).toBe(true);
        expect(shouldSkipServerThumbnail("image/jxl", null)).toBe(true);
        expect(shouldSkipServerThumbnail(undefined, "pic.jxl")).toBe(true);
        expect(shouldSkipServerThumbnail("image/heic", null)).toBe(true);
        expect(shouldSkipServerThumbnail(undefined, "pic.heic")).toBe(true);
        expect(shouldSkipServerThumbnail("image/heif", null)).toBe(true);
        expect(shouldSkipServerThumbnail(undefined, "pic.heif")).toBe(true);
        expect(shouldSkipServerThumbnail("image/svg+xml", null)).toBe(true);
        expect(shouldSkipServerThumbnail(undefined, "logo.svgz")).toBe(true);
        expect(shouldSkipServerThumbnail("image/png", "photo.png")).toBe(false);
        expect(shouldSkipServerThumbnail("image/webp", "photo.webp")).toBe(
            false,
        );
    });

    it("recognises HEIF/HEIC by mimetype or .heic/.heif/.hif filename", () => {
        expect(isHeif("image/heic")).toBe(true);
        expect(isHeif("Image/HEIF; charset=utf-8")).toBe(true);
        expect(isHeif("image/heic-sequence")).toBe(true);
        expect(isHeif("image/heif-sequence")).toBe(true);
        expect(isHeif(undefined, "photo.heic")).toBe(true);
        expect(isHeif(undefined, "photo.HEIF")).toBe(true);
        expect(isHeif("application/octet-stream", " shot.hif ")).toBe(true);
        expect(isHeif(undefined, "heic.png")).toBe(false);
        expect(isHeif("image/png", "photo.heic.png")).toBe(false);
    });

    it("computes imageMimeHint with SVG precedence and extension fallbacks", () => {
        expect(imageMimeHint("image/png", "logo.svg")).toBe("image/svg+xml");
        expect(imageMimeHint("  Image/PNG  ", "pic.png")).toBe("Image/PNG");
        expect(imageMimeHint("image/avif", "pic")).toBe("image/avif");
        expect(imageMimeHint(undefined, "pic.avif")).toBe("image/avif");
        expect(imageMimeHint("application/octet-stream", "pic.AVIF")).toBe(
            "image/avif",
        );
        expect(imageMimeHint("", "pic.jxl")).toBe("image/jxl");
        expect(imageMimeHint("", "pic.heic")).toBe("image/heic");
        expect(imageMimeHint("", "pic.heif")).toBe("image/heif");
        expect(imageMimeHint("application/octet-stream", "pic.hif")).toBe(
            "image/heif",
        );
        expect(
            imageMimeHint("application/octet-stream", "doc.pdf"),
        ).toBeUndefined();
        expect(imageMimeHint(undefined, "avif.png")).toBeUndefined();
    });
});

describe("displayMsgtype", () => {
    it("shows an SVG sent as m.file as an image, by mimetype or name", () => {
        expect(displayMsgtype("m.file", "image/svg+xml", "x.bin")).toBe(
            "m.image",
        );
        expect(
            displayMsgtype("m.file", "application/octet-stream", "shot.svg"),
        ).toBe("m.image");
    });

    it("leaves other files and msgtypes alone", () => {
        expect(displayMsgtype("m.file", "application/pdf", "a.pdf")).toBe(
            "m.file",
        );
        expect(displayMsgtype("m.file", "image/png", "a.png")).toBe("m.file");
        expect(displayMsgtype("m.text", "image/svg+xml", "a.svg")).toBe(
            "m.text",
        );
        expect(displayMsgtype(undefined, 5, null)).toBe("");
    });

    it("shows a HEIF file as an image and an AVC sequence as a video", () => {
        const generic = "application/octet-stream";
        expect(displayMsgtype("m.file", generic, "a.avci")).toBe("m.image");
        expect(displayMsgtype("m.file", generic, "a.HEIC")).toBe("m.image");
        expect(displayMsgtype("m.file", generic, "clip.avcs")).toBe("m.video");
        expect(displayMsgtype("m.image", "image/avcs", "x")).toBe("m.video");
        // jsdom plays no HEVC: the sequence stays a still image.
        expect(displayMsgtype("m.file", generic, "a.heics")).toBe("m.image");
        expect(displayMsgtype("m.audio", generic, "a.avcs")).toBe("m.audio");
    });
});

describe("sanitizedSvgBlob <use>", () => {
    const enc = (s: string) => new TextEncoder().encode(s);

    it("keeps same-document <use> references", async () => {
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">' +
                    '<defs><g id="b"><circle r="10"/></g></defs>' +
                    '<use xlink:href="#b" transform="translate(5 5)"/>' +
                    '<use href="#b" x="20"/>' +
                    "</svg>",
            ),
        );
        const out = await blob!.text();
        expect(out.match(/<use /g)).toHaveLength(2);
        expect(out).toContain('xlink:href="#b"');
        expect(out).toContain('href="#b"');
    });

    it("drops <use> hrefs that leave the document", async () => {
        const blob = sanitizedSvgBlob(
            enc(
                '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">' +
                    '<use href="https://evil.example/x.svg#a"/>' +
                    '<use xlink:href="data:image/png;base64,AAAA"/>' +
                    "</svg>",
            ),
        );
        const out = await blob!.text();
        expect(out).not.toContain("evil.example");
        expect(out).not.toContain("data:");
    });
});

describe("isTextOrJsonMime", () => {
    it("flags JSON, +json and text types", () => {
        expect(isTextOrJsonMime("application/json")).toBe(true);
        expect(
            isTextOrJsonMime("application/problem+json; charset=utf-8"),
        ).toBe(true);
        expect(isTextOrJsonMime("text/html")).toBe(true);
        expect(isTextOrJsonMime("TEXT/plain")).toBe(true);
    });

    it("does not flag media or empty types", () => {
        expect(isTextOrJsonMime("video/mp4")).toBe(false);
        expect(isTextOrJsonMime("image/jpeg")).toBe(false);
        expect(isTextOrJsonMime("application/octet-stream")).toBe(false);
        expect(isTextOrJsonMime("")).toBe(false);
        expect(isTextOrJsonMime(null)).toBe(false);
    });
});
