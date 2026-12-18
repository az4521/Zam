import { describe, expect, it } from "vitest";
import {
    isUiOpeningTap,
    parseNativeNotificationTap,
    tapBootAccount,
    tapPreferredRoomId,
} from "./nativeNotificationTap";

describe("parseNativeNotificationTap", () => {
    it("parses a full open tap with string or numeric id", () => {
        expect(
            parseNativeNotificationTap({
                id: "42",
                action: "open",
                roomId: "!room:hs",
                userId: "@bob:hs",
                eventId: "$ev",
                joinCall: false,
            }),
        ).toEqual({
            id: "42",
            action: "open",
            roomId: "!room:hs",
            userId: "@bob:hs",
            eventId: "$ev",
            joinCall: false,
        });

        expect(
            parseNativeNotificationTap({
                id: 7,
                action: "reply",
                roomId: "!room:hs",
                userId: "@bob:hs",
                replyText: "",
                replyDraft: true,
            }),
        ).toEqual({
            id: "7",
            action: "reply",
            roomId: "!room:hs",
            userId: "@bob:hs",
            replyText: "",
            replyDraft: true,
        });
    });

    it("rejects missing/invalid id, action, or roomId", () => {
        expect(parseNativeNotificationTap(null)).toBeNull();
        expect(parseNativeNotificationTap([])).toBeNull();
        expect(
            parseNativeNotificationTap({
                id: "",
                action: "open",
                roomId: "!r:hs",
            }),
        ).toBeNull();
        expect(
            parseNativeNotificationTap({
                id: "1",
                action: "unknown",
                roomId: "!r:hs",
            }),
        ).toBeNull();
        expect(
            parseNativeNotificationTap({
                id: "1",
                action: "open",
                roomId: "",
            }),
        ).toBeNull();
    });

    it("drops empty optional string fields", () => {
        expect(
            parseNativeNotificationTap({
                id: "1",
                action: "open",
                roomId: "!r:hs",
                userId: "",
                eventId: "",
            }),
        ).toEqual({
            id: "1",
            action: "open",
            roomId: "!r:hs",
        });
    });
});

describe("isUiOpeningTap", () => {
    it("is true for open, accept invite, and draft reply", () => {
        expect(
            isUiOpeningTap({ id: "1", action: "open", roomId: "!r:hs" }),
        ).toBe(true);
        expect(
            isUiOpeningTap({
                id: "2",
                action: "invite",
                roomId: "!r:hs",
                acceptInvite: true,
            }),
        ).toBe(true);
        expect(
            isUiOpeningTap({
                id: "3",
                action: "reply",
                roomId: "!r:hs",
                replyDraft: true,
            }),
        ).toBe(true);
    });

    it("is false for markread, non-draft reply, and decline invite", () => {
        expect(
            isUiOpeningTap({ id: "1", action: "markread", roomId: "!r:hs" }),
        ).toBe(false);
        expect(
            isUiOpeningTap({
                id: "2",
                action: "reply",
                roomId: "!r:hs",
                replyDraft: false,
            }),
        ).toBe(false);
        expect(
            isUiOpeningTap({
                id: "3",
                action: "invite",
                roomId: "!r:hs",
                acceptInvite: false,
            }),
        ).toBe(false);
    });
});

describe("tapBootAccount and tapPreferredRoomId", () => {
    const tap = {
        id: "1",
        action: "open" as const,
        roomId: "!r:hs",
        userId: "@bob:hs",
    };

    it("returns the tapped account when signed in and not active", () => {
        expect(tapBootAccount(tap, ["@alice:hs", "@bob:hs"], "@alice:hs")).toBe(
            "@bob:hs",
        );
        expect(tapBootAccount(tap, ["@alice:hs", "@bob:hs"], null)).toBe(
            "@bob:hs",
        );
    });

    it("returns null when already active, not signed in, or non-UI action", () => {
        expect(
            tapBootAccount(tap, ["@alice:hs", "@bob:hs"], "@bob:hs"),
        ).toBeNull();
        expect(tapBootAccount(tap, ["@alice:hs"], "@alice:hs")).toBeNull();
        expect(
            tapBootAccount(
                { ...tap, action: "markread" },
                ["@alice:hs", "@bob:hs"],
                "@alice:hs",
            ),
        ).toBeNull();
    });

    it("returns preferredRoomId only for matching or unattributed UI-opening taps", () => {
        expect(tapPreferredRoomId(tap, "@bob:hs")).toBe("!r:hs");
        expect(tapPreferredRoomId(tap, "@alice:hs")).toBeNull();
        expect(
            tapPreferredRoomId(
                { id: "2", action: "open", roomId: "!legacy:hs" },
                "@alice:hs",
            ),
        ).toBe("!legacy:hs");
        expect(
            tapPreferredRoomId({ ...tap, action: "markread" }, "@bob:hs"),
        ).toBeNull();
    });
});
