import { describe, expect, it } from "vitest";
import { renameImagePackEntry, renameSoundEntry } from "./packRename";
import { JOIN_SOUND_CHOICE_KEY } from "./joinSound";

const IMG = "mxc://example.org/a";

describe("renameImagePackEntry", () => {
    it("moves the entry to the new key and keeps its fields", () => {
        const content = {
            pack: { display_name: "Pack" },
            images: {
                wave: { url: IMG, usage: ["emoticon"], info: { w: 2 } },
            },
        };
        const result = renameImagePackEntry(content, "wave", "hello");
        expect(result).toEqual({
            ok: true,
            content: {
                pack: { display_name: "Pack" },
                images: {
                    hello: { url: IMG, usage: ["emoticon"], info: { w: 2 } },
                },
            },
        });
    });

    it("keeps the order of the other entries", () => {
        const content = {
            images: {
                a: { url: IMG },
                b: { url: IMG },
                c: { url: IMG },
            },
        };
        const result = renameImagePackEntry(content, "b", "x");
        expect(result.ok && Object.keys(result.content.images)).toEqual([
            "a",
            "x",
            "c",
        ]);
    });

    it("updates body only when it equalled the old name", () => {
        const content: { images: Record<string, Record<string, unknown>> } = {
            images: {
                wave: { url: IMG, body: "wave" },
                nod: { url: IMG, body: "Nods slowly" },
            },
        };
        const renamed = renameImagePackEntry(content, "wave", "hi");
        expect(renamed.ok && renamed.content.images.hi).toEqual({
            url: IMG,
            body: "hi",
        });
        const kept = renameImagePackEntry(content, "nod", "yes");
        expect(kept.ok && kept.content.images.yes).toEqual({
            url: IMG,
            body: "Nods slowly",
        });
    });

    it("normalises colons and whitespace in the new name", () => {
        const result = renameImagePackEntry(
            { images: { a: { url: IMG } } },
            "a",
            "  :party:  ",
        );
        expect(result.ok && Object.keys(result.content.images)).toEqual([
            "party",
        ]);
    });

    it("reports a clash with another entry and leaves the input alone", () => {
        const content = {
            images: { a: { url: IMG }, b: { url: IMG } },
        };
        expect(renameImagePackEntry(content, "a", "b")).toEqual({
            ok: false,
            problem: "clash",
        });
        expect(Object.keys(content.images)).toEqual(["a", "b"]);
    });

    it("reports a missing entry", () => {
        expect(
            renameImagePackEntry({ images: { a: { url: IMG } } }, "zz", "y"),
        ).toEqual({ ok: false, problem: "missing" });
        expect(renameImagePackEntry({}, "zz", "y")).toEqual({
            ok: false,
            problem: "missing",
        });
    });

    it("treats the same name as a no-op", () => {
        const content = { images: { a: { url: IMG, body: "a" } } };
        expect(renameImagePackEntry(content, "a", "a")).toEqual({
            ok: true,
            content,
        });
    });
});

describe("renameSoundEntry", () => {
    const sound = (name: string) => ({
        url: `mxc://example.org/${name}`,
        body: `desc ${name}`,
        info: { duration: 1200 },
    });

    it("moves the sound and keeps its description and info", () => {
        const content = {
            pack: { display_name: "Mine" },
            sounds: { a: sound("a"), b: sound("b") },
        };
        const result = renameSoundEntry(content, "a", "airhorn");
        expect(result).toEqual({
            ok: true,
            content: {
                pack: { display_name: "Mine" },
                sounds: { airhorn: sound("a"), b: sound("b") },
            },
        });
    });

    it("reports a clash and a missing sound", () => {
        const content = { sounds: { a: sound("a"), b: sound("b") } };
        expect(renameSoundEntry(content, "a", "b")).toEqual({
            ok: false,
            problem: "clash",
        });
        expect(renameSoundEntry(content, "nope", "c")).toEqual({
            ok: false,
            problem: "missing",
        });
    });

    it("moves the join-sound choice along with the sound", () => {
        const content = {
            sounds: { a: sound("a") },
            [JOIN_SOUND_CHOICE_KEY]: "a",
        };
        const result = renameSoundEntry(content, "a", "b");
        expect(result.ok && result.content[JOIN_SOUND_CHOICE_KEY]).toBe("b");
    });

    it("leaves a join-sound choice of another sound alone", () => {
        const content = {
            sounds: { a: sound("a"), c: sound("c") },
            [JOIN_SOUND_CHOICE_KEY]: "c",
        };
        const result = renameSoundEntry(content, "a", "b");
        expect(result.ok && result.content[JOIN_SOUND_CHOICE_KEY]).toBe("c");
    });
});
