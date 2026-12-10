import { describe, it, expect } from "vitest";
import { checkWidgetTokenRequest, WIDGET_SLOT_ID } from "./widgetLivekit";

const ROOM = "!room:example.org";
const USER = "@alice:example.org";
const DEVICE = "DEVICE1";
const SFU = "https://lk.example.org/jwt";

const ctx = {
    widgetRoomId: ROOM,
    userId: USER,
    deviceId: DEVICE,
    advertisedUrls: [SFU],
};

function req(over: Record<string, unknown> = {}) {
    return {
        room_id: ROOM,
        url: SFU,
        slot_id: "moe.crafty.bumperlinks#game1",
        member_id: "",
        server_name: "example.org",
        ...over,
    };
}

describe("checkWidgetTokenRequest", () => {
    it("accepts a request and fills in the member when empty", () => {
        expect(checkWidgetTokenRequest(req(), ctx)).toEqual({
            ok: true,
            memberId: `${USER}:${DEVICE}`,
        });
    });

    it("accepts the own member id when given exactly", () => {
        expect(
            checkWidgetTokenRequest(
                req({ member_id: `${USER}:${DEVICE}` }),
                ctx,
            ),
        ).toEqual({ ok: true, memberId: `${USER}:${DEVICE}` });
    });

    it("accepts a missing server_name", () => {
        const r = req();
        delete (r as Record<string, unknown>).server_name;
        expect(checkWidgetTokenRequest(r, ctx).ok).toBe(true);
    });

    it("refuses another room", () => {
        expect(
            checkWidgetTokenRequest(req({ room_id: "!other:example.org" }), ctx)
                .ok,
        ).toBe(false);
    });

    it("refuses a URL that is not an advertised call server", () => {
        expect(
            checkWidgetTokenRequest(
                req({ url: "https://evil.example/jwt" }),
                ctx,
            ).ok,
        ).toBe(false);
        expect(
            checkWidgetTokenRequest(req({ url: 42 as unknown as string }), ctx)
                .ok,
        ).toBe(false);
    });

    it("refuses another member id", () => {
        expect(
            checkWidgetTokenRequest(req({ member_id: `${USER}:OTHER` }), ctx)
                .ok,
        ).toBe(false);
    });

    it("refuses Zam's own call slot m.call#ROOM", () => {
        expect(
            checkWidgetTokenRequest(req({ slot_id: "m.call#ROOM" }), ctx).ok,
        ).toBe(false);
    });

    it("refuses Zam's hidden transfer slots", () => {
        expect(
            checkWidgetTokenRequest(req({ slot_id: "zam-transfer-abc" }), ctx)
                .ok,
        ).toBe(false);
    });

    it("refuses the Zam namespace", () => {
        expect(
            checkWidgetTokenRequest(req({ slot_id: "moe.crafty.zam#x" }), ctx)
                .ok,
        ).toBe(false);
    });

    it("refuses a bad server_name", () => {
        expect(
            checkWidgetTokenRequest(req({ server_name: "evil.example" }), ctx)
                .ok,
        ).toBe(false);
    });

    it("accepts a reverse-domain slot in a game namespace", () => {
        expect(
            checkWidgetTokenRequest(
                req({ slot_id: "moe.crafty.bumperlinks#game1" }),
                ctx,
            ).ok,
        ).toBe(true);
    });

    it("refuses slots that are not namespaced", () => {
        expect(checkWidgetTokenRequest(req({ slot_id: "game1" }), ctx).ok).toBe(
            false,
        );
        expect(checkWidgetTokenRequest(req({ slot_id: "a.b#" }), ctx).ok).toBe(
            false,
        );
    });
});

describe("WIDGET_SLOT_ID", () => {
    it("bounds the id length to 128 characters", () => {
        expect(WIDGET_SLOT_ID.test(`a.b#${"x".repeat(128)}`)).toBe(true);
        expect(WIDGET_SLOT_ID.test(`a.b#${"x".repeat(129)}`)).toBe(false);
    });
});
