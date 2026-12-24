import { describe, expect, it } from "vitest";
import { computeRtcIdentityRaw } from "matrix-js-sdk/lib/matrixrtc/membershipData/rtc";
import {
    hashedRtcIdentity,
    livekitRoomKey,
    memberIdentity,
    rememberRtcMembers,
} from "./rtcIdentity";

const jwt = (payload: unknown) =>
    `h.${btoa(JSON.stringify(payload)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}.s`;

describe("rtcIdentity", () => {
    it("hashes as the SDK does", async () => {
        for (const [user, member] of [
            ["@a:example.org", "@a:example.org:DEV"],
            ["@é:example.org", "0b7c-uuid"],
        ])
            expect(hashedRtcIdentity(user, member)).toBe(
                await computeRtcIdentityRaw(user, member),
            );
    });

    it("turns a known member's hash back into their device", () => {
        const member = {
            userId: "@b:example.org",
            deviceId: "PHONE",
            memberId: "m1",
        };
        const hash = hashedRtcIdentity(member.userId, member.memberId);
        expect(memberIdentity(hash)).toBe(hash);
        expect(rememberRtcMembers([member])).toBe(true);
        expect(rememberRtcMembers([member])).toBe(false);
        expect(memberIdentity(hash)).toBe("@b:example.org:PHONE");
    });

    it("leaves a plain identity alone", () => {
        expect(memberIdentity("@c:example.org:DEV")).toBe("@c:example.org:DEV");
    });

    it("sees the same room through either kind of token", () => {
        const a = jwt({ sub: "x", video: { room: "r?>1" } });
        const b = jwt({ sub: "y", video: { room: "r?>1" } });
        expect(livekitRoomKey("wss://sfu.example.org", a)).toBe(
            livekitRoomKey("https://sfu.example.org/", b),
        );
        expect(livekitRoomKey("wss://sfu.example.org", a)).not.toBe(
            livekitRoomKey("wss://other.example.org", a),
        );
        expect(
            livekitRoomKey(
                "wss://sfu.example.org",
                jwt({ video: { room: "r2" } }),
            ),
        ).not.toBe(livekitRoomKey("wss://sfu.example.org", a));
    });

    it("has no key for a token it can't read", () => {
        expect(livekitRoomKey("wss://sfu.example.org", "nope")).toBeNull();
        expect(livekitRoomKey("wss://sfu.example.org", jwt({}))).toBeNull();
    });
});
