import { describe, it, expect } from "vitest";
import {
    attachmentRelation,
    captionRides,
    planAttachmentSend,
} from "./attachmentSendPlan";

type Item = { id: string; direct: boolean; reuse?: object; gif?: boolean };

const item = (id: string, extra: Partial<Item> = {}): Item => ({
    id,
    direct: false,
    ...extra,
});
const ids = (items: readonly Item[]) => items.map((i) => i.id);

describe("captionRides", () => {
    it("needs text and a first file that is uploaded", () => {
        expect(captionRides([item("a")], true)).toBe(true);
        expect(captionRides([item("a")], false)).toBe(false);
        expect(captionRides([], true)).toBe(false);
    });

    it("is false when the first file is a direct offer", () => {
        expect(captionRides([item("a", { direct: true })], true)).toBe(false);
        expect(
            captionRides([item("a"), item("b", { direct: true })], true),
        ).toBe(true);
    });
});

describe("planAttachmentSend", () => {
    it("puts two photos in one gallery", () => {
        const files = [item("a"), item("b")];
        const plan = planAttachmentSend(files, true);
        expect(plan.galleryChunks.map(ids)).toEqual([["a", "b"]]);
        expect(plan.rest).toEqual([]);
        expect(plan.first).toBe(files[0]);
    });

    it("sends a single gallery candidate on its own", () => {
        for (const files of [
            [item("a")],
            [item("a"), item("v", { gif: true })],
            [item("a"), item("r", { reuse: {} })],
            [item("a"), item("d", { direct: true })],
        ]) {
            const plan = planAttachmentSend(files, true);
            expect(plan.galleryChunks).toEqual([]);
            expect(plan.rest).toEqual(files);
            expect(plan.first).toBe(files[0]);
        }
    });

    it("splits 41 photos into galleries of 40 and 1", () => {
        const files = Array.from({ length: 41 }, (_, i) => item(`p${i}`));
        const plan = planAttachmentSend(files, true);
        expect(plan.galleryChunks.map((c) => c.length)).toEqual([40, 1]);
        expect(plan.galleryChunks.flat()).toEqual(files);
        expect(plan.rest).toEqual([]);
    });

    it("gives the caption to the first gallery, not to a file queued before it", () => {
        const files = [
            item("gif", { gif: true }),
            item("a"),
            item("offer", { direct: true }),
            item("b"),
        ];
        const plan = planAttachmentSend(files, true);
        expect(plan.galleryChunks.map(ids)).toEqual([["a", "b"]]);
        expect(ids(plan.rest)).toEqual(["gif", "offer"]);
        expect(plan.first).toBe(files[1]);
    });

    it("keeps everything in order with galleries off", () => {
        const files = [item("a"), item("b"), item("c")];
        const plan = planAttachmentSend(files, false);
        expect(plan.galleryChunks).toEqual([]);
        expect(ids(plan.rest)).toEqual(["a", "b", "c"]);
        expect(plan.first).toBe(files[0]);
    });

    it("has no first file when there is none", () => {
        expect(planAttachmentSend([], true).first).toBeNull();
    });
});

describe("attachmentRelation", () => {
    const both = { threadRootId: "$root", replyToEventId: "$reply" };

    it("puts the reply on the first event only, the thread on all", () => {
        expect(attachmentRelation({ ...both, first: true })).toEqual({
            rootEventId: "$root",
            replyToEventId: "$reply",
        });
        expect(attachmentRelation({ ...both, first: false })).toEqual({
            rootEventId: "$root",
        });
    });

    it("has a reply without a thread for the first event only", () => {
        const reply = { threadRootId: null, replyToEventId: "$reply" };
        expect(attachmentRelation({ ...reply, first: true })).toEqual({
            replyToEventId: "$reply",
        });
        expect(attachmentRelation({ ...reply, first: false })).toBeUndefined();
    });

    it("is undefined with neither", () => {
        expect(
            attachmentRelation({
                threadRootId: null,
                replyToEventId: null,
                first: true,
            }),
        ).toBeUndefined();
    });
});
