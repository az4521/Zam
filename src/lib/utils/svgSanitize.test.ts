import { afterEach, describe, expect, it, vi } from "vitest";
import * as heif from "./heif";
import * as jxl from "./jxl";
import { safeSvgBlob, sanitizedSvgBlob } from "./svgSanitize";

const NS =
    'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"';
const EVIL = "https://evil.example/x";
const bytesOf = (body: string) =>
    new TextEncoder().encode(`<svg ${NS}>${body}</svg>`);
const clean = (body: string) => sanitizedSvgBlob(bytesOf(body))!.text();
const b64 = (...bytes: (number | string)[]) =>
    btoa(
        bytes
            .map((b) => (typeof b === "string" ? b : String.fromCharCode(b)))
            .join(""),
    );
/** Every `data:image/svg+xml` in `svg`, decoded, with those inside them. */
function nested(svg: string): string[] {
    return [
        ...svg.matchAll(/data:image\/svg\+xml;base64,([A-Za-z0-9+/=]*)/g),
    ].flatMap((m) => [atob(m[1]), ...nested(atob(m[1]))]);
}

const PNG = b64(0x89, "PNG\r\n\x1a\n");
const JXL = b64(0xff, 0x0a, 8);
const HEIC = b64(0, 0, 0, 24, "ftypheic", 0, 0, 0, 0, "mif1heic");

describe("large embedded pictures", () => {
    // 9 KB of data after a GIF header, all of it base64 letters.
    const GIF = b64("GIF89a", "\x01\x02\x03".repeat(3000));
    const uri = `data:image/gif;base64,${GIF}`;

    it("come out whole, wherever they are", async () => {
        const inner = `<svg ${NS}><image href="${uri}"/></svg>`;
        const out = await clean(
            `<style>rect{fill:url('${uri}')}</style>` +
                `<image href="${uri}"/><image xlink:href='${uri}='/>` +
                `<image href="data:image/svg+xml;base64,${btoa(inner)}"/>` +
                `<image href="data:image/svg+xml,${encodeURIComponent(inner)}"/>` +
                `<image href="data:image/svg+xml,${inner.replace(/[<>"]/g, (c) => `&#${c.charCodeAt(0)};`)}"/>`,
        );
        expect(out.split(uri)).toHaveLength(4);
        const inside = nested(out);
        expect(inside).toHaveLength(3);
        for (const svg of inside) expect(svg).toContain(uri);
        expect(out + inside.join("")).not.toContain("zamHeld");
    });

    it("never hide a link that follows the data", async () => {
        const tail = `${uri}/url`;
        for (const body of [
            `<style>rect{fill:x;base64,${GIF}/url(${EVIL})}</style>`,
            `<style>rect{fill:x;base64,${GIF}/url&#40;${EVIL})}</style>`,
            `<style>rect{fill:x;base64,${GIF}/url<![CDATA[(]]>${EVIL})}</style>`,
            `<rect style="fill:${tail}(${EVIL})"/>`,
            `<rect style="fill:${tail}&#x28;${EVIL})"/>`,
            `<rect style="fill:url(${uri}) /url(${EVIL})"/>`,
            `<image href="${uri}"/><image href="${EVIL}"/>`,
        ])
            expect(await clean(body)).not.toContain("evil.example");
    });
});

describe("links in an SVG", () => {
    // Each of these made a browser fetch EVIL when opened as a document, or
    // would in one that supports the syntax.
    const attacks: Record<string, string> = {
        image: `<image href="${EVIL}"/>`,
        feImage: `<filter id="f"><feImage href="${EVIL}"/></filter>`,
        use: `<use xlink:href="${EVIL}#a"/>`,
        link: `<a href="${EVIL}"><rect/></a>`,
        import: `<style>@import "${EVIL}";</style>`,
        "import with a semicolon": `<style>@import url("${EVIL}?a;b");</style>`,
        "escaped import": `<style>@\\69mport "${EVIL}";</style>`,
        "import in an embedded stylesheet": `<style>@import url("data:text/css,@import '${EVIL}'");</style>`,
        url: `<style>rect{mask:url(${EVIL})}</style>`,
        "escaped url": `<style>rect{mask:\\75rl(${EVIL})}</style>`,
        "long escaped url": `<style>rect{mask:\\000055\\52 \\l("${EVIL}")}</style>`,
        "url left open": `<style>rect{mask:url("${EVIL}</style>`,
        "url after an embedded one": `<style>a{src:url(data:font/woff2;base64,AAAA),url( ${EVIL})}</style>`,
        "url after an escaped quote": `<style>a{b:url("data:image/png;base64,\\"),url(${EVIL})}</style>`,
        "url between comments": `<style>/* url(" */a{b:url(${EVIL})}/* ") */</style>`,
        "url behind a broken fragment": `<style>a{b:url(#");}c{b:url(${EVIL});}</style>`,
        "image-set": `<style>a{b:image-set("${EVIL}" 1x)}</style>`,
        "prefixed image-set": `<style>a{b:-webkit-image-set("${EVIL}" 1x)}</style>`,
        "image()": `<style>a{b:image("${EVIL}")}</style>`,
        "src()": `<style>@font-face{src:src("${EVIL}")}</style>`,
        "style attribute": `<g style="mask:image-set('${EVIL}' 1x)"/>`,
        "escaped property": `<rect mask="\\75rl(${EVIL})"/>`,
        "animated property": `<rect><set attributeName="mask" to="\\75rl(${EVIL})"/></rect>`,
        "animated link": `<image><set attributeName="href" to="${EVIL}"/></image>`,
        HTML: `<img xmlns="http://www.w3.org/1999/xhtml" src="${EVIL}"/>`,
    };
    for (const [name, body] of Object.entries(attacks)) {
        it(`removes: ${name}`, async () => {
            expect(await clean(body)).not.toContain("evil");
            const inner = b64(`<svg ${NS}>${body}</svg>`);
            const outer = await clean(
                `<image href="data:image/svg+xml;base64,${inner}"/>` +
                    `<style>a{b:url("data:image/svg+xml;base64,${inner}")}</style>`,
            );
            expect(nested(outer)).toHaveLength(2);
            expect(nested(outer).join()).not.toContain("evil");
        });
    }

    it("never joins what is left into a new import", async () => {
        const out = await clean(
            `<style>@im@import a;port "${EVIL}";u@import a;rl(${EVIL})</style>`,
        );
        expect(out).not.toMatch(/@import|url\(/);
    });

    it("keeps references inside the document and ordinary CSS", async () => {
        const css =
            '.a\\:b{fill:url(#g);content:"\\201C"}.\\31 a{mask:url("#a b")}';
        const out = await clean(
            `<style>@import "x";${css}</style><use href="#g"/><rect fill="url(#g)"/>`,
        );
        expect(out).toContain(css);
        expect(out).toContain('<use href="#g"');
        expect(out).toContain('fill="url(#g)"');
    });
});

describe("pictures embedded in an SVG", () => {
    const types: Record<string, string> = {
        "image/png": PNG,
        "image/jpeg": b64(0xff, 0xd8, 0xff, 0xe0),
        "image/gif": b64("GIF89a"),
        "image/webp": b64("RIFF", 1, 0, 0, 0, "WEBP"),
        "image/bmp": b64("BM", 1, 2, 3, 4),
        "image/x-icon": b64(0, 0, 1, 0, 1, 0),
        "image/tiff": b64("II*", 0),
        "image/avif": b64(0, 0, 0, 24, "ftypavif", 0, 0, 0, 0, "mif1avif"),
        "image/jxl": JXL,
        "image/heic": HEIC,
    };
    for (const [type, data] of Object.entries(types)) {
        it(`keeps ${type} whatever its label`, async () => {
            for (const label of [type, "", "application/octet-stream"]) {
                const src = `data:${label};base64,${data}`;
                const want = `data:${type};base64,${data}`;
                const out = await clean(
                    `<image href="${src}"/><filter id="f"><feImage href="${src}"/></filter>` +
                        `<rect style="mask:url('${src}')"/><style>a{b:url(${src})}</style>`,
                );
                expect(out.split(want)).toHaveLength(5);
            }
        });
    }

    it("keeps a picture type it doesn't know, but not other files", async () => {
        const out = await clean(
            '<image href="data:image/new;base64,AAEC"/><image href="data:text/html;base64,QUFB"/>',
        );
        expect(out).toContain("data:image/new;base64,AAEC");
        expect(out).not.toContain("QUFB");
    });

    it("accepts line breaks and percent-encoding in the data", async () => {
        const out = await clean(
            `<image href=" data:image/png;base64,${PNG.slice(0, 4)}\n  ${encodeURIComponent(PNG.slice(4))}"/>` +
                '<image href="data:image/gif,GIF89a%00"/>',
        );
        expect(out).toContain(`data:image/png;base64,${PNG}`);
        expect(out).toContain(`data:image/gif;base64,${b64("GIF89a", 0)}`);
    });

    it("keeps an SVG written as plain text, and the part of it meant", async () => {
        const out = await clean(
            `<style><![CDATA[a{filter:url("data:image/svg+xml;utf8,<svg ${NS.replace(/"/g, "'")}><circle r='4' fill='#fff'/></svg>#f")}]]></style>`,
        );
        expect(out).toMatch(/base64,[A-Za-z0-9+/=]+#f"\)/);
        expect(nested(out)[0]).toContain('fill="#fff"');
    });

    it("stops at SVGs nested too deep", async () => {
        let svg = `<svg ${NS}><rect id="deep"/></svg>`;
        for (let i = 0; i < 8; i++)
            svg = `<svg ${NS}><image href="data:image/svg+xml;base64,${b64(svg)}"/></svg>`;
        const out = await sanitizedSvgBlob(
            new TextEncoder().encode(svg),
        )!.text();
        expect(nested(out)).toHaveLength(4);
    });
});

describe("safeSvgBlob", () => {
    afterEach(() => vi.restoreAllMocks());
    const convert = (type: string, text: string) => async (blob: Blob) =>
        blob.type === type ? new Blob([text], { type: "image/png" }) : null;

    it("converts JPEG XL and HEIC wherever they are", async () => {
        const decode = vi
            .spyOn(jxl, "maybeDecodeJxl")
            .mockImplementation(convert("image/jxl", "fromjxl"));
        vi.spyOn(heif, "maybeDecodeHeif").mockImplementation(
            convert("image/heic", "fromheic"),
        );
        const body =
            `<image href="data:image/heic;base64,${HEIC}"/>` +
            `<style>a{b:url(data:image/jxl;base64,${JXL})}</style>`;
        const out = await (await safeSvgBlob(
            bytesOf(
                `${body}<image href="data:image/svg+xml;base64,${b64(`<svg ${NS}>${body}</svg>`)}"/>`,
            ).buffer as ArrayBuffer,
        ))!.text();
        for (const svg of [out, nested(out)[0]]) {
            expect(svg).toContain(`data:image/png;base64,${b64("fromjxl")}`);
            expect(svg).toContain(`data:image/png;base64,${b64("fromheic")}`);
            expect(svg).not.toMatch(/image\/(?:jxl|heic)/);
        }
        expect(decode).toHaveBeenCalledTimes(2);
    });

    it("keeps the picture where the browser shows it itself", async () => {
        vi.spyOn(jxl, "maybeDecodeJxl").mockResolvedValue(null);
        vi.spyOn(heif, "maybeDecodeHeif").mockResolvedValue(null);
        const svg = bytesOf(`<image href="data:image/jxl;base64,${JXL}"/>`);
        const out = await safeSvgBlob(svg.buffer as ArrayBuffer);
        expect(await out!.text()).toContain("data:image/jxl");
    });
});
