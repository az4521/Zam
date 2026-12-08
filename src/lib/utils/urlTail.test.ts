import { describe, expect, it } from "vitest";
import { trimUrlTail } from "./urlTail";
import { linkifyPlainText } from "./matrixLinks";
import { parseMarkdown } from "./markdown";
import { previewableBodyUrls } from "./urlPreviews";
import { decorateComposerText } from "./composerDecorate";

const WIKI = "https://en.wikipedia.org/wiki/Matrix_(protocol)";

describe("trimUrlTail", () => {
    it("keeps a balanced closing paren", () => {
        expect(trimUrlTail(WIKI)).toBe(WIKI);
    });
    it("drops an unbalanced closing paren", () => {
        expect(trimUrlTail("https://x.org/a)")).toBe("https://x.org/a");
    });
    it("drops trailing punctuation, then the outer paren", () => {
        expect(trimUrlTail(`${WIKI}).`)).toBe(WIKI);
        expect(trimUrlTail("https://x.org/a.")).toBe("https://x.org/a");
    });
    it("keeps inner dots", () => {
        expect(trimUrlTail("https://x.org/a.png")).toBe("https://x.org/a.png");
    });
});

describe("URL end in the linkifiers", () => {
    it("received plain text keeps the Wikipedia paren", () => {
        expect(linkifyPlainText(`see (${WIKI}).`)).toBe(
            `see (<a href="${WIKI}">${WIKI}</a>).`,
        );
    });
    it("sent markdown keeps the Wikipedia paren", () => {
        expect(parseMarkdown(`(${WIKI})`).formattedBody).toContain(
            `(<a href="${WIKI}">${WIKI}</a>)`,
        );
    });
    it("composer highlights the whole URL, not the outer paren", () => {
        const html = decorateComposerText(`(${WIKI}).`, {
            emojiSrc: () => null,
        });
        expect(html).toContain(`(<span class="composer-link">${WIKI}</span>).`);
    });
    it("previews the whole URL", () => {
        expect(
            previewableBodyUrls(`look ${WIKI}, and (https://x.org)`),
        ).toEqual([WIKI, "https://x.org"]);
    });
});
