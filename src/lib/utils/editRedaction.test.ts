import { describe, expect, it } from "vitest";
import { editIdsToRedact, parseEditHistoryMode } from "./editRedaction";

describe("parseEditHistoryMode", () => {
    it("uses a valid stored mode", () => {
        expect(parseEditHistoryMode("full", "true")).toBe("full");
        expect(parseEditHistoryMode("hidden", null)).toBe("hidden");
    });

    it("maps a legacy 'hide edit history' on to hidden", () => {
        expect(parseEditHistoryMode(null, "true")).toBe("hidden");
    });

    it("defaults to full otherwise", () => {
        expect(parseEditHistoryMode(null, null)).toBe("full");
        expect(parseEditHistoryMode(null, "false")).toBe("full");
        expect(parseEditHistoryMode("bogus", "true")).toBe("full");
    });
});

describe("editIdsToRedact", () => {
    it("keeps only edits sent by the original sender", () => {
        const ids = editIdsToRedact(
            [
                { id: "$a", sender: "@alice:x", redacted: false },
                { id: "$b", sender: "@mod:x", redacted: false },
                { id: "$c", sender: "@alice:x", redacted: false },
            ],
            "@alice:x",
        );
        expect(ids).toEqual(["$a", "$c"]);
    });

    it("skips the kept edit and already-redacted edits", () => {
        const ids = editIdsToRedact(
            [
                { id: "$new", sender: "@me:x", redacted: false },
                { id: "$gone", sender: "@me:x", redacted: true },
                { id: "$old", sender: "@me:x", redacted: false },
            ],
            "@me:x",
            "$new",
        );
        expect(ids).toEqual(["$old"]);
    });

    it("ignores edits with an unknown sender", () => {
        const ids = editIdsToRedact(
            [{ id: "$x", sender: undefined, redacted: false }],
            "@me:x",
        );
        expect(ids).toEqual([]);
    });
});
