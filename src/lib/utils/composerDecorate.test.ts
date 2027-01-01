import { describe, expect, it } from "vitest";
import { decorateComposerText } from "./composerDecorate";

const emojiSrc = (code: string) =>
    code === "blob" ? "https://x/blob.png" : null;

/** With "Hide emoji codes" on, and off. */
const BLOB =
    '<img class="composer-emoji-only" src="https://x/blob.png" alt=":blob:" draggable="false" />';
const BLOB_AND_CODE =
    '<span class="composer-custom-emoji" spellcheck="false"><img class="composer-emoji-beside-code" src="https://x/blob.png" alt="" draggable="false" contenteditable="false" />:blob:</span>';
const hidden = { emojiSrc, hideEmojiCodes: true };

describe("decorateComposerText", () => {
    it("shows a custom emote's image and keeps its token text", () => {
        expect(decorateComposerText("hi :blob: :nope:", { emojiSrc })).toBe(
            `hi ${BLOB_AND_CODE} :nope:`,
        );
        expect(decorateComposerText("**a :blob:**", { emojiSrc })).toBe(
            `<strong>**a ${BLOB_AND_CODE}**</strong>`,
        );
    });

    it("shows a custom emote's image in place of its token", () => {
        expect(decorateComposerText("hi :blob: :nope:", hidden)).toBe(
            `hi ${BLOB} :nope:`,
        );
    });

    it("shows emotes inside formatted text, but not in code", () => {
        expect(decorateComposerText("**a :blob:** `:blob:`", hidden)).toBe(
            `<strong>**a ${BLOB}**</strong> <code>\`:blob:\`</code>`,
        );
    });

    it("keeps an emote while a name is typed in front of it", () => {
        expect(decorateComposerText(":sm:blob:", hidden)).toBe(`:sm${BLOB}`);
        expect(decorateComposerText(":blob:blob:", hidden)).toBe(
            `:blob${BLOB}`,
        );
        expect(decorateComposerText(":blob::blob:", hidden)).toBe(BLOB + BLOB);
    });

    it("escapes text and keeps markdown markers", () => {
        expect(decorateComposerText("<b> **x**", { emojiSrc })).toBe(
            "&lt;b&gt; <strong>**x**</strong>",
        );
    });

    it("doesn't take *emote* for a :shortcode:", () => {
        expect(decorateComposerText("*blob*", { emojiSrc })).toBe(
            "<em>*blob*</em>",
        );
    });

    it("highlights mentions only when asked", () => {
        expect(decorateComposerText("@al", { emojiSrc })).toBe(
            '<span spellcheck="false">@al</span>',
        );
        expect(
            decorateComposerText("@al", { emojiSrc, isMention: () => true }),
        ).toBe('<span class="composer-mention" spellcheck="false">@al</span>');
    });

    it("keeps a trailing newline visible", () => {
        expect(decorateComposerText("a\nb\n", { emojiSrc })).toBe(
            "a<br>b<br><br>",
        );
    });

    // These used to rely on a regex lookbehind (Safari < 16.4 can't parse it).
    it("leaves underscores inside a word alone", () => {
        expect(decorateComposerText("snake_case_name", { emojiSrc })).toBe(
            "snake_case_name",
        );
        expect(decorateComposerText("a__b__", { emojiSrc })).toBe("a__b__");
    });

    it("still underlines and italicises at a word boundary", () => {
        expect(decorateComposerText("x __u__ _e_", { emojiSrc })).toBe(
            "x <u>__u__</u> <em>_e_</em>",
        );
    });

    it("finds a token right after an underscore glued to a word", () => {
        expect(decorateComposerText("a_:blob:_", { emojiSrc })).toBe(
            `a_${BLOB_AND_CODE}_`,
        );
    });

    it("highlights entire multi-word room links while leaving trailing punctuation outside", () => {
        const mentionTokens = ["#My Cool Channel"];
        const isMention = (t: string) => mentionTokens.includes(t);
        expect(
            decorateComposerText("join #My Cool Channel! today", {
                emojiSrc,
                isMention,
                mentionTokens,
            }),
        ).toBe(
            'join <span class="composer-mention" spellcheck="false">#My Cool Channel</span>! today',
        );
    });

    it("highlights entire multi-word @Display Name mentions", () => {
        const mentionTokens = ["@John Doe"];
        const isMention = (t: string) => mentionTokens.includes(t);
        expect(
            decorateComposerText("hi @John Doe, welcome", {
                emojiSrc,
                isMention,
                mentionTokens,
            }),
        ).toBe(
            'hi <span class="composer-mention" spellcheck="false">@John Doe</span>, welcome',
        );
    });

    it("picks the longest matching mention when one is a prefix of another", () => {
        const mentionTokens = ["#My Channel", "#My Channel 2"];
        const isMention = (t: string) => mentionTokens.includes(t);
        expect(
            decorateComposerText("see #My Channel 2 and #My Channel!", {
                emojiSrc,
                isMention,
                mentionTokens,
            }),
        ).toBe(
            'see <span class="composer-mention" spellcheck="false">#My Channel 2</span> and <span class="composer-mention" spellcheck="false">#My Channel</span>!',
        );
    });

    it("does not highlight partial or truncated multi-word room names", () => {
        const mentionTokens = ["#My Cool Channel"];
        const isMention = (t: string) => mentionTokens.includes(t);
        expect(
            decorateComposerText("join #My Cool today", {
                emojiSrc,
                isMention,
                mentionTokens,
            }),
        ).toBe('join <span spellcheck="false">#My</span> Cool today');
    });

    it("keeps markdown-like characters inside multi-word room names intact and escaped", () => {
        const mentionTokens = ["#Q&A *live*", "#foo_bar_baz"];
        const isMention = (t: string) => mentionTokens.includes(t);
        expect(
            decorateComposerText("#Q&A *live* and #foo_bar_baz", {
                emojiSrc,
                isMention,
                mentionTokens,
            }),
        ).toBe(
            '<span class="composer-mention" spellcheck="false">#Q&amp;A *live*</span> and <span class="composer-mention" spellcheck="false">#foo_bar_baz</span>',
        );
    });
});
