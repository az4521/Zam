import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// fitAboveKeyboard.test.ts covers the action. These components can't be mounted
// here, so this only checks that they still take part in it: without that the
// composer ends up behind the phone keyboard again, and nothing else fails.

const read = (path: string) =>
    readFileSync(resolve(__dirname, "../..", path), "utf8");

/** The opening tag that has `attribute`, up to the end of its attributes. */
function openingTag(source: string, attribute: string): string {
    const at = source.indexOf(attribute);
    expect(at, `${attribute} is in the source`).toBeGreaterThan(-1);
    const end = source.slice(at).search(/^\s*>$/m);
    return source.slice(source.lastIndexOf("<div", at), at + end);
}

describe("fitAboveKeyboard wiring", () => {
    it("fits the whole app", () => {
        const app = openingTag(
            read("lib/components/layout/AppShell.svelte"),
            'data-zam-region="app"',
        );
        expect(app).toContain("use:fitAboveKeyboard");
    });

    it("keeps the bottom of the timeline and threads in view", () => {
        const timeline = openingTag(
            read("lib/components/layout/MessageArea.svelte"),
            'data-zam-region="timeline"',
        );
        expect(timeline).toContain("use:holdBottomEdge");
        const thread = openingTag(
            read("lib/components/layout/ThreadPanel.svelte"),
            'data-thread-scroll="true"',
        );
        expect(thread).toContain("use:holdBottomEdge");
    });

    it("drops the home indicator's space above the keyboard", () => {
        expect(read("app.css")).toMatch(
            /\[data-keyboard-open\]\s*\{\s*--safe-bottom: 0px;/,
        );
        const composer = openingTag(
            read("lib/components/messages/MessageInput.svelte"),
            '"composer"}',
        );
        // phones, then wide screens
        expect(composer.match(/var\(--safe-bottom\)/g)).toHaveLength(2);
        expect(composer).not.toContain("safe-area-inset-bottom");
    });

    it("makes the suggestion lists fit in what is left", () => {
        expect(read("lib/components/messages/suggestionList.ts")).toContain(
            "var(--fitted-height",
        );
    });
});
