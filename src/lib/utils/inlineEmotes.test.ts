import { describe, expect, it } from "vitest";
import { splitInlineEmotes } from "./inlineEmotes";

const WAVE = '<img data-mx-emoticon src="mxc://a/wave" alt=":wave:">';

describe("splitInlineEmotes", () => {
    it("splits the text at each custom emoji the message has an image for", () => {
        expect(
            splitInlineEmotes(
                "hi :wave: at 10:30: ok",
                `hi ${WAVE} at 10:30: ok`,
            ),
        ).toEqual([
            { kind: "text", text: "hi " },
            { kind: "emote", name: ":wave:", mxc: "mxc://a/wave" },
            { kind: "text", text: " at 10" },
            { kind: "text", text: ":30:" },
            { kind: "text", text: " ok" },
        ]);
    });

    it("leaves names without an image, or with a remote one, as text", () => {
        const remote =
            '<img data-mx-emoticon src="https://evil.example/x" alt=":x:">';
        expect(splitInlineEmotes(":x:", remote)).toEqual([
            { kind: "text", text: ":x:" },
        ]);
        expect(splitInlineEmotes(":x:", undefined)).toEqual([
            { kind: "text", text: ":x:" },
        ]);
    });
});
