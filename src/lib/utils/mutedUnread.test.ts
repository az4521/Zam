import { describe, expect, it } from "vitest";
import { shownUnread } from "./mutedUnread";

const unread = { unread: true, highlight: 0 };
const quiet = { hideMuted: true, muted: true, markedUnread: false };

describe("shownUnread", () => {
    it("shows a muted unread room as read when the setting is on", () => {
        expect(shownUnread(unread, quiet)).toEqual({
            unread: false,
            highlight: 0,
        });
    });
    it("changes nothing when the setting is off", () => {
        expect(shownUnread(unread, { ...quiet, hideMuted: false })).toBe(
            unread,
        );
    });
    it("leaves rooms that are not muted alone", () => {
        expect(shownUnread(unread, { ...quiet, muted: false })).toBe(unread);
    });
    it("keeps mentions", () => {
        const mentioned = { unread: true, highlight: 2 };
        expect(shownUnread(mentioned, quiet)).toBe(mentioned);
    });
    it("keeps a room the user marked unread", () => {
        expect(shownUnread(unread, { ...quiet, markedUnread: true })).toBe(
            unread,
        );
    });
});
