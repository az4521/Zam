import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
    customEventSuffix,
    isCustomNotifyType,
    isMessageNotifyType,
    shouldNotifyCustomEvent,
    type CustomNotifyInput,
} from "./customEventNotify";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

// static/sw.js is un-bundled: run its hand-mirrored copy against the same table.
const SW_SOURCE = readFileSync(resolve(ROOT, "static/sw.js"), "utf-8");
const start = SW_SOURCE.indexOf("// #region mirrored:customNotify");
const end = SW_SOURCE.indexOf("// #endregion mirrored:customNotify");
const sw = new Function(
    `${SW_SOURCE.slice(start, end)}
    return { isCustomNotifyType };`,
)() as { isCustomNotifyType: (type: unknown) => boolean };

const CASES: [string, boolean][] = [
    ["moe.crafty.eightball", true],
    ["com.example.game.move", true],
    ["com.zam.call.kick", false],
    ["moe.crafty.matrix.sticker_attachment", false],
    ["m.room.message", false],
    ["m.sticker", false],
    ["m.poll.start", false],
    ["org.matrix.msc3381.poll.start", false],
    ["moe.crafty.matrix.file_offer", false],
    ["m.reaction", false],
    ["m.room.encrypted", false],
    ["m.call.invite", false],
    ["org.matrix.msc4075.rtc.notification", false],
    ["org.matrix.msc3401.call.member", false],
    ["io.element.widgets.layout", false],
    ["im.vector.modular.widgets", false],
    ["nodots", false],
    ["", false],
];

describe("isCustomNotifyType", () => {
    it.each(CASES)("%s -> %s", (type, expected) => {
        expect(isCustomNotifyType(type)).toBe(expected);
    });

    it.each(CASES)("sw.js mirror: %s -> %s", (type, expected) => {
        expect(sw.isCustomNotifyType(type)).toBe(expected);
    });

    it("sw.js mirror tolerates non-strings", () => {
        expect(sw.isCustomNotifyType(undefined)).toBe(false);
        expect(sw.isCustomNotifyType(5)).toBe(false);
    });

    it("MatrixMessagingService.java lists the same types", () => {
        const java = readFileSync(
            resolve(
                ROOT,
                "android/app/src/main/java/moe/crafty/matrix/MatrixMessagingService.java",
            ),
            "utf-8",
        );
        // The quoted strings between `<name> = <open>` and the next `<close>`.
        const quoted = (source: string, head: string, close: string) => {
            const from = source.indexOf(head);
            if (from < 0) return [];
            const body = source.slice(
                from + head.length,
                source.indexOf(close, from + head.length),
            );
            return [...body.matchAll(/"([^"]*)"/g)].map((x) => x[1]);
        };
        const list = (name: string) => quoted(java, `${name} = {`, "}");
        const swList = (name: string) =>
            quoted(SW_SOURCE, `const ${name} = [`, "]");
        for (const name of [
            "CUSTOM_NOTIFY_MESSAGE_TYPES",
            "CUSTOM_NOTIFY_SILENT_TYPES",
            "CUSTOM_NOTIFY_RESERVED_PREFIXES",
        ]) {
            expect(list(name).length).toBeGreaterThan(0);
            expect(list(name)).toEqual(swList(name));
        }
        for (const type of swList("CUSTOM_NOTIFY_MESSAGE_TYPES"))
            expect(isMessageNotifyType(type)).toBe(true);
    });
});

describe("isMessageNotifyType", () => {
    it("covers messages, stickers, polls and file offers", () => {
        expect(isMessageNotifyType("m.room.message")).toBe(true);
        expect(isMessageNotifyType("m.sticker")).toBe(true);
        expect(isMessageNotifyType("m.poll.start")).toBe(true);
        expect(isMessageNotifyType("moe.crafty.matrix.file_offer")).toBe(true);
        expect(isMessageNotifyType("moe.crafty.eightball")).toBe(false);
    });
});

describe("shouldNotifyCustomEvent", () => {
    const base: CustomNotifyInput = {
        eventId: "$e",
        alreadyNotified: false,
        isLiveAppend: true,
        isOwnEvent: false,
        isState: false,
        highlight: true,
    };

    it("notifies a live mention", () => {
        expect(shouldNotifyCustomEvent(base)).toBe(true);
    });

    it("needs a highlight, not just notify", () => {
        expect(shouldNotifyCustomEvent({ ...base, highlight: false })).toBe(
            false,
        );
    });

    it.each([
        ["no id", { eventId: null }],
        ["already notified", { alreadyNotified: true }],
        ["not live", { isLiveAppend: false }],
        ["own event", { isOwnEvent: true }],
        ["state event", { isState: true }],
    ])("skips %s", (_label, patch) => {
        expect(shouldNotifyCustomEvent({ ...base, ...patch })).toBe(false);
    });
});

describe("customEventSuffix", () => {
    it("is the English update line", () => {
        expect(customEventSuffix()).toBe("sent an update");
    });
});
