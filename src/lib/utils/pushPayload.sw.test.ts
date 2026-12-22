import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// static/sw.js is un-bundled: evaluate its payload helpers from the source.
const SW_SOURCE = readFileSync(
    resolve(dirname(fileURLToPath(import.meta.url)), "../../../static/sw.js"),
    "utf-8",
);
const start = SW_SOURCE.indexOf("// #region pushPayload");
const end = SW_SOURCE.indexOf("// #endregion pushPayload");
type Payload = Record<string, unknown>;
const sw = new Function(
    `${SW_SOURCE.slice(start, end)}
    return { unwrapPushPayload, isBadgePush };`,
)() as {
    unwrapPushPayload: (json: unknown) => Payload;
    isBadgePush: (data: Payload) => boolean;
};

describe("sw push payload", () => {
    it("reads the counts Sygnal puts at the top level", () => {
        const data = sw.unwrapPushPayload({ unread: 3, missed_calls: 1 });
        expect(data.counts).toEqual({ unread: 3, missed_calls: 1 });
        expect(sw.isBadgePush(data)).toBe(true);
    });

    it("keeps an unread count of 0", () => {
        const data = sw.unwrapPushPayload({ unread: 0 });
        expect(data.counts).toEqual({ unread: 0 });
        expect(sw.isBadgePush(data)).toBe(true);
    });

    it("keeps the nested Matrix shape", () => {
        const data = sw.unwrapPushPayload({
            notification: { counts: { unread: 2 } },
        });
        expect(data.counts).toEqual({ unread: 2 });
        expect(sw.isBadgePush(data)).toBe(true);
    });

    it("treats a push naming only the account as a badge push", () => {
        expect(sw.isBadgePush(sw.unwrapPushPayload({ zam_tag: "abc" }))).toBe(
            true,
        );
    });

    it("never treats a push for an event as a badge push", () => {
        const data = sw.unwrapPushPayload({
            room_id: "!r:hs",
            event_id: "$e",
            unread: 0,
            zam_tag: "abc",
        });
        expect(sw.isBadgePush(data)).toBe(false);
    });

    it("does not swallow an unreadable push", () => {
        expect(sw.isBadgePush({ _raw: "hello" })).toBe(false);
        expect(sw.isBadgePush(sw.unwrapPushPayload({}))).toBe(false);
    });
});
