import { describe, expect, it } from "vitest";
import {
    MAX_OVERHANG_X,
    MAX_OVERHANG_Y,
    MAX_STICKERS_PER_MESSAGE,
    MAX_STICKER_SCALE,
    MIN_STICKER_SCALE,
    STICKER_ATTACHMENT_EVENT_TYPE,
    STICKER_ATTACHMENT_PUSH_RULE_ID,
    STICKER_ATTACHMENT_REL_TYPE,
    buildStickerAttachmentContent,
    buildStickerAttachmentPushRule,
    computeStickerPlacement,
    orderAndCapStickers,
    parseStickerAttachment,
    resolveStickerLayout,
    stickerAttachmentTarget,
    stickerDisplaySize,
    wrapStickerRotation,
    type StickerAttachment,
    type StickerPlacement,
} from "./stickerAttachment";

describe("stickerAttachmentTarget", () => {
    it("reads target event id from wire content", () => {
        expect(
            stickerAttachmentTarget({
                "m.relates_to": {
                    rel_type: STICKER_ATTACHMENT_REL_TYPE,
                    event_id: "$msg1",
                },
            }),
        ).toBe("$msg1");
    });

    it("returns null for unrelated or malformed relations", () => {
        expect(stickerAttachmentTarget(null)).toBeNull();
        expect(stickerAttachmentTarget({})).toBeNull();
        expect(
            stickerAttachmentTarget({
                "m.relates_to": { rel_type: "m.annotation", event_id: "$a" },
            }),
        ).toBeNull();
        expect(
            stickerAttachmentTarget({
                "m.relates_to": {
                    rel_type: STICKER_ATTACHMENT_REL_TYPE,
                    event_id: "",
                },
            }),
        ).toBeNull();
    });
});

describe("buildStickerAttachmentContent & parseStickerAttachment", () => {
    function assertAllNumbersAreSafeIntegers(value: unknown): void {
        if (typeof value === "number") {
            expect(Number.isSafeInteger(value)).toBe(true);
            return;
        }
        if (Array.isArray(value)) {
            for (const item of value) assertAllNumbersAreSafeIntegers(item);
            return;
        }
        if (value && typeof value === "object") {
            for (const v of Object.values(value)) {
                assertAllNumbersAreSafeIntegers(v);
            }
        }
    }

    it("encodes all numeric fields as Canonical-JSON-safe integers and round-trips", () => {
        const content = buildStickerAttachmentContent(
            "$target",
            {
                mxcUrl: "mxc://example.org/abc123",
                body: "   happy cat   ",
                info: {
                    w: 128.7,
                    h: 128.2,
                    size: 4321.9,
                    mimetype: "image/webp",
                    extraFloat: 1.5,
                },
            },
            {
                x: 0.123456,
                y: 0.987654,
                ox: 24.44,
                oy: -10.56,
                scale: 1.256,
                rotation: 12.7,
                align: "end",
            },
        );

        assertAllNumbersAreSafeIntegers(content);
        expect(content["m.mentions"]).toEqual({});
        expect(content["m.relates_to"]).toEqual({
            rel_type: STICKER_ATTACHMENT_REL_TYPE,
            event_id: "$target",
        });
        expect(content.placement).toEqual({
            v: 2,
            x: 1235,
            y: 9877,
            ox: 24,
            oy: -11,
            scale: 126,
            rotation: 13,
            align: "end",
        });
        expect(content.info).toEqual({
            mimetype: "image/webp",
            w: 129,
            h: 128,
            size: 4322,
        });

        const parsed = parseStickerAttachment({
            eventId: "$stk1",
            sender: "@alice:example.org",
            ts: 1700000000000,
            content,
            isPending: false,
        });

        expect(parsed).toEqual({
            eventId: "$stk1",
            sender: "@alice:example.org",
            ts: 1700000000000,
            url: "mxc://example.org/abc123",
            body: "happy cat",
            info: { mimetype: "image/webp", w: 129, h: 128, size: 4322 },
            placement: {
                x: 0.1235,
                y: 0.9877,
                ox: 24,
                oy: -11,
                scale: 1.26,
                rotation: 13,
                align: "end",
            },
            isPending: false,
        });
    });

    it("still parses legacy v1 float placement events (without v: 2)", () => {
        const parsed = parseStickerAttachment({
            eventId: "$legacy",
            sender: "@alice:example.org",
            ts: 1700000000000,
            content: {
                url: "mxc://example.org/abc123",
                body: "cat",
                "m.relates_to": {
                    rel_type: STICKER_ATTACHMENT_REL_TYPE,
                    event_id: "$target",
                },
                placement: {
                    x: 0.25,
                    y: 0.75,
                    ox: -12,
                    oy: 6,
                    scale: 1.15,
                    rotation: -8,
                    align: "start",
                },
            },
        });
        expect(parsed?.placement).toEqual({
            x: 0.25,
            y: 0.75,
            ox: -12,
            oy: 6,
            scale: 1.15,
            rotation: -8,
            align: "start",
        });
    });

    it("reads relation from wireContent when decrypted content omits it", () => {
        const parsed = parseStickerAttachment({
            eventId: "$stk2",
            sender: "@bob:example.org",
            ts: 100,
            content: {
                url: "mxc://example.org/s1",
                body: "wave",
                placement: {
                    x: 0.5,
                    y: 0.5,
                    ox: 0,
                    oy: 0,
                    scale: 1,
                    rotation: 0,
                    align: "start",
                },
            },
            wireContent: {
                "m.relates_to": {
                    rel_type: STICKER_ATTACHMENT_REL_TYPE,
                    event_id: "$root",
                },
            },
        });
        expect(parsed?.eventId).toBe("$stk2");
    });

    it("rejects invalid mxc urls and non-finite coordinates", () => {
        const validRel = {
            "m.relates_to": {
                rel_type: STICKER_ATTACHMENT_REL_TYPE,
                event_id: "$e1",
            },
        };
        expect(
            parseStickerAttachment({
                eventId: "$bad1",
                sender: "@a:b",
                ts: 1,
                content: {
                    ...validRel,
                    url: "https://evil.example/a.png",
                    placement: { x: 0.5, y: 0.5 },
                },
            }),
        ).toBeNull();

        expect(
            parseStickerAttachment({
                eventId: "$bad2",
                sender: "@a:b",
                ts: 1,
                content: {
                    ...validRel,
                    url: "mxc://example.org/a/b",
                    placement: { x: 0.5, y: 0.5 },
                },
            }),
        ).toBeNull();

        expect(
            parseStickerAttachment({
                eventId: "$bad3",
                sender: "@a:b",
                ts: 1,
                content: {
                    ...validRel,
                    url: "mxc://example.org/ok",
                    placement: { x: Number.NaN, y: 0.5 },
                },
            }),
        ).toBeNull();
    });

    it("clamps out-of-range placement fields and truncates long body", () => {
        const longBody = "a".repeat(150);
        const parsed = parseStickerAttachment({
            eventId: "$clamp",
            sender: "@a:b",
            ts: 1,
            content: {
                "m.relates_to": {
                    rel_type: STICKER_ATTACHMENT_REL_TYPE,
                    event_id: "$e1",
                },
                url: "mxc://example.org/ok",
                body: longBody,
                placement: {
                    x: -2,
                    y: 3,
                    ox: 999,
                    oy: -999,
                    scale: 99,
                    rotation: -540,
                    align: "weird",
                },
            },
        });
        expect(parsed?.body.length).toBe(100);
        expect(parsed?.placement).toEqual({
            x: 0,
            y: 1,
            ox: MAX_OVERHANG_X,
            oy: -MAX_OVERHANG_Y,
            scale: MAX_STICKER_SCALE,
            rotation: 180,
            align: "start",
        });

        const lowScale = parseStickerAttachment({
            eventId: "$clamp2",
            sender: "@a:b",
            ts: 1,
            content: {
                "m.relates_to": {
                    rel_type: STICKER_ATTACHMENT_REL_TYPE,
                    event_id: "$e1",
                },
                url: "mxc://example.org/ok",
                placement: { x: 0.5, y: 0.5, scale: 0.01 },
            },
        });
        expect(lowScale?.placement.scale).toBe(MIN_STICKER_SCALE);
    });

    it("supports scaling up to 1600% as an integer wire scale and clamps above 16", () => {
        expect(MAX_STICKER_SCALE).toBe(16);
        const content = buildStickerAttachmentContent(
            "$target",
            {
                mxcUrl: "mxc://example.org/big",
                body: "big cat",
            },
            {
                x: 0.5,
                y: 0.5,
                ox: 0,
                oy: 0,
                scale: 16,
                rotation: 0,
                align: "start",
            },
        );
        assertAllNumbersAreSafeIntegers(content);
        expect((content.placement as Record<string, unknown>).v).toBe(2);
        expect((content.placement as Record<string, unknown>).scale).toBe(1600);

        const parsed = parseStickerAttachment({
            eventId: "$stk-big",
            sender: "@alice:example.org",
            ts: 1700000000000,
            content,
        });
        expect(parsed?.placement.scale).toBe(16);

        const over = parseStickerAttachment({
            eventId: "$stk-over",
            sender: "@alice:example.org",
            ts: 1700000000000,
            content: {
                "m.relates_to": {
                    rel_type: STICKER_ATTACHMENT_REL_TYPE,
                    event_id: "$target",
                },
                url: "mxc://example.org/big",
                placement: { v: 2, x: 5000, y: 5000, scale: 2500 },
            },
        });
        expect(over?.placement.scale).toBe(16);
    });
});

describe("computeStickerPlacement", () => {
    const anchor = { left: 100, top: 200, width: 200, height: 40 };

    it("computes normalized coords inside the box with zero overhang", () => {
        const p = computeStickerPlacement({
            pointerX: 150,
            pointerY: 210,
            anchorRect: anchor,
            align: "start",
            rotation: -10,
            scale: 1.1,
        });
        expect(p).toEqual({
            x: 0.25,
            y: 0.25,
            ox: 0,
            oy: 0,
            scale: 1.1,
            rotation: -10,
            align: "start",
        });
    });

    it("clamps overhang on all four sides", () => {
        const farRight = computeStickerPlacement({
            pointerX: 600,
            pointerY: 100,
            anchorRect: anchor,
            align: "start",
        });
        expect(farRight.x).toBe(1);
        expect(farRight.ox).toBe(MAX_OVERHANG_X);
        expect(farRight.y).toBe(0);
        expect(farRight.oy).toBe(-MAX_OVERHANG_Y);

        const farLeft = computeStickerPlacement({
            pointerX: -200,
            pointerY: 300,
            anchorRect: anchor,
            align: "end",
        });
        expect(farLeft.x).toBe(0);
        expect(farLeft.ox).toBe(-MAX_OVERHANG_X);
        expect(farLeft.y).toBe(1);
        expect(farLeft.oy).toBe(MAX_OVERHANG_Y);
    });

    it("handles RTL logical start and end edges", () => {
        // RTL: start is right edge (300), end is left edge (100)
        const pastStart = computeStickerPlacement({
            pointerX: 330,
            pointerY: 220,
            anchorRect: anchor,
            align: "start",
            isRtl: true,
        });
        expect(pastStart.x).toBe(0);
        expect(pastStart.ox).toBe(-30);

        const pastEnd = computeStickerPlacement({
            pointerX: 60,
            pointerY: 220,
            anchorRect: anchor,
            align: "start",
            isRtl: true,
        });
        expect(pastEnd.x).toBe(1);
        expect(pastEnd.ox).toBe(40);
    });
});

describe("resolveStickerLayout", () => {
    it("places a sticker on a short message identically on desktop and mobile", () => {
        const desktopPlacement = computeStickerPlacement({
            pointerX: 52,
            pointerY: 20,
            anchorRect: { left: 40, top: 10, width: 44, height: 24 },
            align: "start",
        });

        const desktopLayout = resolveStickerLayout(desktopPlacement, {
            anchor: { left: 40, top: 10, width: 44, height: 24 },
            container: { minX: 0, maxX: 1000, minY: 0, maxY: 60, width: 1000 },
            viewerAlign: "start",
        });
        const mobileLayout = resolveStickerLayout(desktopPlacement, {
            anchor: { left: 40, top: 10, width: 44, height: 24 },
            container: { minX: 0, maxX: 360, minY: 0, maxY: 60, width: 360 },
            viewerAlign: "start",
        });

        expect(desktopLayout.left).toBeCloseTo(52, 1);
        expect(mobileLayout.left).toBeCloseTo(52, 1);
        expect(desktopLayout.size).toBe(64);
        expect(mobileLayout.size).toBe(56);
    });

    it("keeps a corner sticker on a wrapped paragraph when width halves", () => {
        const placement: StickerPlacement = {
            x: 1,
            y: 1,
            ox: 0,
            oy: 0,
            scale: 1,
            rotation: 10,
            align: "start",
        };
        const wide = resolveStickerLayout(placement, {
            anchor: { left: 0, top: 0, width: 500, height: 44 },
            container: { minX: 0, maxX: 900, minY: 0, maxY: 80, width: 900 },
            viewerAlign: "start",
        });
        const narrow = resolveStickerLayout(placement, {
            anchor: { left: 0, top: 0, width: 250, height: 88 },
            container: { minX: 0, maxX: 360, minY: 0, maxY: 110, width: 360 },
            viewerAlign: "start",
        });
        expect(wide.left).toBe(500);
        expect(wide.top).toBe(44);
        expect(narrow.left).toBe(250);
        expect(narrow.top).toBe(88);
    });

    it("wraps rotation so a sticker can turn a full circle", () => {
        expect(wrapStickerRotation(90)).toBe(90);
        expect(wrapStickerRotation(180)).toBe(180);
        expect(wrapStickerRotation(190)).toBe(-170);
        expect(wrapStickerRotation(-190)).toBe(170);
        expect(wrapStickerRotation(-360)).toBe(0);
        expect(wrapStickerRotation(12.7)).toBe(13);
    });

    it("mirrors free-side overhang between left and right alignment modes", () => {
        // Placer right-aligned own message ("end"), stuck 40px past its left (free) edge
        const endOverhang: StickerPlacement = {
            x: 0,
            y: 0.5,
            ox: -40,
            oy: 0,
            scale: 1,
            rotation: -15,
            align: "end",
        };

        // Viewer in left-aligned Discord mode ("start"): mirrors to right free side (+40 past right edge)
        const mirroredToStart = resolveStickerLayout(endOverhang, {
            anchor: { left: 0, top: 0, width: 100, height: 40 },
            container: { minX: 0, maxX: 800, minY: 0, maxY: 80, width: 800 },
            viewerAlign: "start",
        });
        expect(mirroredToStart.mirrored).toBe(true);
        expect(mirroredToStart.left).toBe(140);
        expect(mirroredToStart.rotation).toBe(15);

        // Placer left-aligned ("start"), stuck 50px past right (free) edge -> viewer right-aligned ("end")
        const startOverhang: StickerPlacement = {
            x: 1,
            y: 0.5,
            ox: 50,
            oy: 0,
            scale: 1,
            rotation: 12,
            align: "start",
        };
        const mirroredToEnd = resolveStickerLayout(startOverhang, {
            anchor: { left: 600, top: 0, width: 100, height: 40 },
            container: { minX: 0, maxX: 800, minY: 0, maxY: 80, width: 800 },
            viewerAlign: "end",
        });
        expect(mirroredToEnd.mirrored).toBe(true);
        expect(mirroredToEnd.left).toBe(550);
        expect(mirroredToEnd.rotation).toBe(-12);
    });

    it("does NOT mirror stickers placed directly on message content (ox === 0)", () => {
        const onContent: StickerPlacement = {
            x: 0.25,
            y: 0.4,
            ox: 0,
            oy: 0,
            scale: 1,
            rotation: 10,
            align: "end",
        };
        const viewedAsStart = resolveStickerLayout(onContent, {
            anchor: { left: 0, top: 0, width: 200, height: 100 },
            container: { minX: 0, maxX: 800, minY: 0, maxY: 120, width: 800 },
            viewerAlign: "start",
        });
        expect(viewedAsStart.mirrored).toBe(false);
        expect(viewedAsStart.left).toBe(50);
        expect(viewedAsStart.rotation).toBe(10);
    });

    it("clamps large desktop overhang inside narrow mobile container bounds", () => {
        const farOverhang: StickerPlacement = {
            x: 1,
            y: 0.5,
            ox: 150,
            oy: 0,
            scale: 1,
            rotation: 0,
            align: "start",
        };
        const mobile = resolveStickerLayout(farOverhang, {
            anchor: { left: 0, top: 0, width: 240, height: 40 },
            container: {
                minX: -52,
                maxX: 300,
                minY: -10,
                maxY: 60,
                width: 352,
            },
            viewerAlign: "start",
        });
        // rawLeft would be 390, size is 56 -> half = 28 -> maxX - half = 272
        expect(mobile.size).toBe(56);
        expect(mobile.left).toBe(272);
    });

    it("computes stickerDisplaySize for wide vs compact containers", () => {
        expect(stickerDisplaySize(1, 800)).toBe(64);
        expect(stickerDisplaySize(1, 360)).toBe(56);
        expect(stickerDisplaySize(1.5, 800)).toBe(96);
    });
});

describe("orderAndCapStickers & push rule", () => {
    const make = (id: string, ts: number): StickerAttachment => ({
        eventId: id,
        sender: "@a:b",
        ts,
        url: "mxc://example.org/s",
        body: "s",
        placement: {
            x: 0.5,
            y: 0.5,
            ox: 0,
            oy: 0,
            scale: 1,
            rotation: 0,
            align: "start",
        },
        isPending: false,
    });

    it("dedupes, sorts chronologically, and caps to newest 20", () => {
        const list: StickerAttachment[] = [];
        for (let i = 25; i >= 1; i--) {
            list.push(make(`$s${String(i).padStart(2, "0")}`, i * 100));
        }
        list.push(make("$s05", 500)); // duplicate

        const out = orderAndCapStickers(list);
        expect(out.length).toBe(MAX_STICKERS_PER_MESSAGE);
        expect(out[0].eventId).toBe("$s06");
        expect(out[out.length - 1].eventId).toBe("$s25");
    });

    it("builds the silent override push rule", () => {
        expect(buildStickerAttachmentPushRule()).toEqual({
            ruleId: STICKER_ATTACHMENT_PUSH_RULE_ID,
            kind: "override",
            body: {
                conditions: [
                    {
                        kind: "event_property_is",
                        key: "content.m\\.relates_to.rel_type",
                        value: STICKER_ATTACHMENT_REL_TYPE,
                    },
                ],
                actions: [],
            },
        });
        expect(STICKER_ATTACHMENT_EVENT_TYPE).toBe(STICKER_ATTACHMENT_REL_TYPE);
    });
});
