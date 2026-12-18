import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
    swReceiptTypeFor,
    parseReceiptRoomPrivacy,
    ringNotificationTag,
    messageNotificationTag,
    roomNotificationTags,
    isRingToDismiss,
    buildReadReceiptPath,
    quickReplyStashKey,
    buildQuickReplyStash,
    QUICK_REPLY_STASH_PREFIX,
} from "./notifActions";
import {
    RECEIPT_TYPE_CASES,
    SW_RECEIPT_TYPE_CASES,
    SW_RECEIPT_ROOM_CASES,
    RECEIPT_ROOM_PARSE_CASES,
    RING_DISMISS_CASES,
} from "./notifActions.test";

// static/sw.js is hand-written and un-bundled, so it hand-mirrors
// notifActions.ts. This test EXECUTES the mirrored region and runs
// the real case table against it.
const SW_SOURCE = readFileSync(
    resolve(dirname(fileURLToPath(import.meta.url)), "../../../static/sw.js"),
    "utf-8",
);

function regionSource(name: string): string {
    const startMarker = `// #region mirrored:${name}`;
    const endMarker = `// #endregion mirrored:${name}`;
    const start = SW_SOURCE.indexOf(startMarker);
    const end = SW_SOURCE.indexOf(endMarker);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    return SW_SOURCE.slice(start + startMarker.length, end);
}

const mirrored = new Function(
    `${regionSource("notifActions")}
    return {
        buildReadReceiptPath,
        swReceiptTypeFor,
        parseReceiptRoomPrivacy,
        ringNotificationTag,
        messageNotificationTag,
        roomNotificationTags,
        isRingToDismiss,
        QUICK_REPLY_STASH_PREFIX,
        quickReplyStashKey,
        buildQuickReplyStash,
    };`,
)() as {
    buildReadReceiptPath: (
        roomId: string,
        eventId: string,
        receiptType: string,
    ) => string;
    swReceiptTypeFor: (
        privacyByUser: Record<string, boolean> | null | undefined,
        userId: string | null | undefined,
        roomId?: string | null,
        roomPrivacy?: Record<string, boolean> | null,
    ) => string;
    parseReceiptRoomPrivacy: (raw: unknown) => Record<string, boolean>;
    ringNotificationTag: (roomId: string, userId?: string | null) => string;
    messageNotificationTag: (roomId: string, userId?: string | null) => string;
    roomNotificationTags: (roomId: string, userId?: string | null) => string[];
    isRingToDismiss: (data: unknown, ringEventId: string) => boolean;
    QUICK_REPLY_STASH_PREFIX: string;
    quickReplyStashKey: (id: string) => string;
    buildQuickReplyStash: (params: {
        id: string;
        roomId: string;
        eventId: string | null | undefined;
        text: string;
        userId: string;
        ts: number;
    }) => {
        id: string;
        roomId: string;
        eventId: string | null;
        text: string;
        userId: string;
        ts: number;
    } | null;
};

describe("static/sw.js mirrors notifActions.ts", () => {
    it("mirrors QUICK_REPLY_STASH_PREFIX", () => {
        expect(mirrored.QUICK_REPLY_STASH_PREFIX).toBe(
            QUICK_REPLY_STASH_PREFIX,
        );
    });

    for (const c of RECEIPT_TYPE_CASES) {
        it(`buildReadReceiptPath: ${c.name}`, () => {
            expect(
                mirrored.buildReadReceiptPath(
                    c.roomId,
                    c.eventId,
                    c.receiptType,
                ),
            ).toBe(c.expected);
        });
    }

    for (const c of SW_RECEIPT_TYPE_CASES) {
        it(`swReceiptTypeFor: ${c.name}`, () => {
            expect(mirrored.swReceiptTypeFor(c.privacyByUser, c.userId)).toBe(
                c.expected,
            );
        });
    }

    for (const c of SW_RECEIPT_ROOM_CASES) {
        it(`swReceiptTypeFor per-room: ${c.name}`, () => {
            expect(
                mirrored.swReceiptTypeFor(
                    c.privacyByUser,
                    c.userId,
                    c.roomId,
                    c.roomPrivacy,
                ),
            ).toBe(c.expected);
        });
    }

    for (const c of RECEIPT_ROOM_PARSE_CASES) {
        it(`parseReceiptRoomPrivacy: ${c.name}`, () => {
            expect(mirrored.parseReceiptRoomPrivacy(c.raw)).toEqual(
                parseReceiptRoomPrivacy(c.raw),
            );
            expect(mirrored.parseReceiptRoomPrivacy(c.raw)).toEqual(c.expected);
        });
    }

    for (const c of RING_DISMISS_CASES) {
        it(`isRingToDismiss: ${c.name}`, () => {
            expect(mirrored.isRingToDismiss(c.data, c.ringEventId)).toBe(
                c.expected,
            );
        });
    }

    it("ringNotificationTag prefixes call:", () => {
        const roomId = "!test:hs";
        expect(mirrored.ringNotificationTag(roomId)).toBe(
            ringNotificationTag(roomId),
        );
        expect(mirrored.ringNotificationTag(roomId, "@a:hs")).toBe(
            ringNotificationTag(roomId, "@a:hs"),
        );
    });

    it("messageNotificationTag returns roomId or scoped tag", () => {
        const roomId = "!test:hs";
        expect(mirrored.messageNotificationTag(roomId)).toBe(
            messageNotificationTag(roomId),
        );
        expect(mirrored.messageNotificationTag(roomId, "@a:hs")).toBe(
            messageNotificationTag(roomId, "@a:hs"),
        );
    });

    it("roomNotificationTags returns both tags", () => {
        const roomId = "!test:hs";
        expect(mirrored.roomNotificationTags(roomId)).toEqual(
            roomNotificationTags(roomId),
        );
        expect(mirrored.roomNotificationTags(roomId, "@a:hs")).toEqual(
            roomNotificationTags(roomId, "@a:hs"),
        );
    });

    it("quickReplyStashKey prefixes correctly", () => {
        const id = "abc123";
        expect(mirrored.quickReplyStashKey(id)).toBe(quickReplyStashKey(id));
    });

    describe("buildQuickReplyStash", () => {
        it("builds valid stash matching TS version", () => {
            const params = {
                id: "1",
                roomId: "!r:s",
                eventId: "$e",
                text: "  hello  ",
                userId: "@u:s",
                ts: 1000,
            };
            expect(mirrored.buildQuickReplyStash(params)).toEqual(
                buildQuickReplyStash(params),
            );
        });

        it("returns null for blank text", () => {
            const params = {
                id: "1",
                roomId: "!r:s",
                eventId: "$e",
                text: "   ",
                userId: "@u:s",
                ts: 1000,
            };
            expect(mirrored.buildQuickReplyStash(params)).toBe(null);
        });

        it("stores an undefined eventId as null, like the TS version", () => {
            const params = {
                id: "1",
                roomId: "!r:s",
                eventId: undefined,
                text: "hello",
                userId: "@u:s",
                ts: 1000,
            };
            const result = mirrored.buildQuickReplyStash(params);
            expect(result?.eventId).toBeNull();
            expect(result).toEqual(buildQuickReplyStash(params));
        });

        it("accepts null eventId", () => {
            const params = {
                id: "1",
                roomId: "!r:s",
                eventId: null,
                text: "hello",
                userId: "@u:s",
                ts: 1000,
            };
            expect(mirrored.buildQuickReplyStash(params)).toEqual(
                buildQuickReplyStash(params),
            );
        });
    });
});
