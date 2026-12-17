import { describe, expect, it } from "vitest";
import {
    isPrivateJoinRule,
    mediaPreviewAllowed,
    parseInviteAvatars,
    parseMediaPreviews,
    resolveMediaPreviewConfig,
    withMediaPreviewOverride,
} from "./mediaPreviewConfig";

describe("parseMediaPreviews", () => {
    it("is undefined when absent or null", () => {
        expect(parseMediaPreviews(undefined)).toBeUndefined();
        expect(parseMediaPreviews(null)).toBeUndefined();
    });

    it("keeps the three known values", () => {
        expect(parseMediaPreviews("off")).toBe("off");
        expect(parseMediaPreviews("private")).toBe("private");
        expect(parseMediaPreviews("on")).toBe("on");
    });

    it("treats unknown values as off", () => {
        expect(parseMediaPreviews("ON")).toBe("off");
        expect(parseMediaPreviews("")).toBe("off");
        expect(parseMediaPreviews(1)).toBe("off");
        expect(parseMediaPreviews(true)).toBe("off");
        expect(parseMediaPreviews({})).toBe("off");
    });
});

describe("parseInviteAvatars", () => {
    it("is undefined when absent or null", () => {
        expect(parseInviteAvatars(undefined)).toBeUndefined();
        expect(parseInviteAvatars(null)).toBeUndefined();
    });

    it("keeps the two known values", () => {
        expect(parseInviteAvatars("off")).toBe("off");
        expect(parseInviteAvatars("on")).toBe("on");
    });

    it("treats unknown values as off", () => {
        expect(parseInviteAvatars("private")).toBe("off");
        expect(parseInviteAvatars("yes")).toBe("off");
        expect(parseInviteAvatars(0)).toBe("off");
    });
});

describe("resolveMediaPreviewConfig", () => {
    it("defaults both properties to on when nothing is set", () => {
        expect(resolveMediaPreviewConfig(undefined, undefined)).toEqual({
            mediaPreviews: "on",
            inviteAvatars: "on",
        });
    });

    it("uses the global value when the room has none", () => {
        expect(
            resolveMediaPreviewConfig(
                { media_previews: "private", invite_avatars: "off" },
                {},
            ),
        ).toEqual({ mediaPreviews: "private", inviteAvatars: "off" });
    });

    it("lets the room value win over the global value", () => {
        expect(
            resolveMediaPreviewConfig(
                { media_previews: "off", invite_avatars: "off" },
                { media_previews: "on", invite_avatars: "on" },
            ),
        ).toEqual({ mediaPreviews: "on", inviteAvatars: "on" });
    });

    it("resolves each property independently", () => {
        expect(
            resolveMediaPreviewConfig(
                { media_previews: "off", invite_avatars: "off" },
                { invite_avatars: "on" },
            ),
        ).toEqual({ mediaPreviews: "off", inviteAvatars: "on" });
        expect(
            resolveMediaPreviewConfig(
                { media_previews: "private" },
                { media_previews: "on", invite_avatars: "off" },
            ),
        ).toEqual({ mediaPreviews: "on", inviteAvatars: "off" });
    });

    it("maps unknown stored values to off, including at the room level", () => {
        expect(
            resolveMediaPreviewConfig(
                { media_previews: "on" },
                { media_previews: "sometimes" },
            ).mediaPreviews,
        ).toBe("off");
        expect(
            resolveMediaPreviewConfig({ invite_avatars: 5 }, undefined)
                .inviteAvatars,
        ).toBe("off");
    });

    it("treats non-object content as empty", () => {
        expect(resolveMediaPreviewConfig("off", ["off"])).toEqual({
            mediaPreviews: "on",
            inviteAvatars: "on",
        });
        expect(resolveMediaPreviewConfig(null, 42)).toEqual({
            mediaPreviews: "on",
            inviteAvatars: "on",
        });
    });

    it("falls through a room that sets only unknown keys", () => {
        expect(
            resolveMediaPreviewConfig(
                { media_previews: "private" },
                { other: "x" },
            ).mediaPreviews,
        ).toBe("private");
    });
});

describe("isPrivateJoinRule", () => {
    it("counts invite, knock, restricted and knock_restricted as private", () => {
        for (const rule of [
            "invite",
            "knock",
            "restricted",
            "knock_restricted",
        ]) {
            expect(isPrivateJoinRule(rule)).toBe(true);
        }
    });

    it("counts public as not private", () => {
        expect(isPrivateJoinRule("public")).toBe(false);
    });

    it("counts unknown and missing rules as not private", () => {
        expect(isPrivateJoinRule("private")).toBe(false);
        expect(isPrivateJoinRule("")).toBe(false);
        expect(isPrivateJoinRule(undefined)).toBe(false);
        expect(isPrivateJoinRule(null)).toBe(false);
        expect(isPrivateJoinRule(3)).toBe(false);
    });
});

describe("mediaPreviewAllowed", () => {
    it("on shows media under any join rule, including missing", () => {
        expect(mediaPreviewAllowed("on", "public")).toBe(true);
        expect(mediaPreviewAllowed("on", "invite")).toBe(true);
        expect(mediaPreviewAllowed("on", undefined)).toBe(true);
    });

    it("off hides media under any join rule", () => {
        expect(mediaPreviewAllowed("off", "invite")).toBe(false);
        expect(mediaPreviewAllowed("off", "public")).toBe(false);
        expect(mediaPreviewAllowed("off", undefined)).toBe(false);
    });

    it("private shows media only for private join rules", () => {
        expect(mediaPreviewAllowed("private", "invite")).toBe(true);
        expect(mediaPreviewAllowed("private", "knock")).toBe(true);
        expect(mediaPreviewAllowed("private", "restricted")).toBe(true);
        expect(mediaPreviewAllowed("private", "knock_restricted")).toBe(true);
        expect(mediaPreviewAllowed("private", "public")).toBe(false);
        expect(mediaPreviewAllowed("private", "unknown_rule")).toBe(false);
        expect(mediaPreviewAllowed("private", undefined)).toBe(false);
    });
});

describe("withMediaPreviewOverride", () => {
    it("sets the key and keeps unknown keys", () => {
        const existing = { media_previews: "on", extra: { a: 1 } };
        expect(
            withMediaPreviewOverride(existing, "invite_avatars", "off"),
        ).toEqual({
            media_previews: "on",
            extra: { a: 1 },
            invite_avatars: "off",
        });
    });

    it("removes the key when value is null and keeps other keys", () => {
        const existing = { media_previews: "private", invite_avatars: "off" };
        expect(
            withMediaPreviewOverride(existing, "media_previews", null),
        ).toEqual({ invite_avatars: "off" });
    });

    it("returns a copy and does not mutate the input", () => {
        const existing = { media_previews: "on" };
        const next = withMediaPreviewOverride(
            existing,
            "media_previews",
            "off",
        );
        expect(next).not.toBe(existing);
        expect(existing).toEqual({ media_previews: "on" });
    });

    it("starts from empty content when existing is not an object", () => {
        expect(
            withMediaPreviewOverride(undefined, "media_previews", "on"),
        ).toEqual({ media_previews: "on" });
        expect(
            withMediaPreviewOverride("junk", "invite_avatars", "off"),
        ).toEqual({ invite_avatars: "off" });
        expect(withMediaPreviewOverride(["x"], "media_previews", null)).toEqual(
            {},
        );
    });
});
