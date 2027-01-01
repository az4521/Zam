import { describe, it, expect, beforeEach, vi } from "vitest";
import {
    getFileQueue,
    addQueuedFile,
    removeQueuedFile,
    renameQueuedFile,
    markQueuedFilesDirect,
    setQueuedFileDirect,
    dropQueuedFilePreview,
    previewUrlFor,
    clearFileQueue,
    replaceQueuedFile,
} from "./composerFileQueue.svelte";
import { preUploads } from "./preUploads.svelte";

const attachmentStill = vi.hoisted(() => vi.fn());
vi.mock("$lib/utils/imageThumbnail", () => ({
    THUMBNAIL_MIN_SOURCE_BYTES: 1024,
    attachmentStill,
}));

const A = "!a:server";
const B = "!b:server";

const revoke = vi.fn();

function makeFile(name = "photo.png"): File {
    return new File(["x"], name, { type: "image/png" });
}

// jsdom does not implement the object-URL API, and the module-level store
// persists across tests — install a spy and reset the ids we touch.
beforeEach(() => {
    URL.revokeObjectURL = revoke;
    revoke.mockClear();
    clearFileQueue(A);
    clearFileQueue(B);
    revoke.mockClear();
});

describe("direct files", () => {
    it("are uploads unless asked otherwise", () => {
        expect(addQueuedFile(A, makeFile(), "a", null).direct).toBe(false);
        expect(addQueuedFile(A, makeFile(), "b", null, true).direct).toBe(true);
    });

    it("stay direct when renamed", () => {
        const item = addQueuedFile(A, makeFile(), "a", null, true);
        renameQueuedFile(A, item.id, "b.png");
        expect(getFileQueue(A)[0]).toMatchObject({
            name: "b.png",
            direct: true,
        });
    });

    it("can be marked after queueing, only where they match", () => {
        addQueuedFile(A, makeFile("small.png"), "small", null);
        addQueuedFile(A, makeFile("big.png"), "big", null);
        markQueuedFilesDirect(A, (q) => q.name === "big");
        expect(getFileQueue(A).map((q) => q.direct)).toEqual([false, true]);
    });

    it("can be switched either way, one file at a time", () => {
        const a = addQueuedFile(A, makeFile(), "a", null);
        const b = addQueuedFile(A, makeFile(), "b", null, true);
        setQueuedFileDirect(A, a.id, true);
        setQueuedFileDirect(A, b.id, false);
        expect(getFileQueue(A).map((q) => q.direct)).toEqual([true, false]);
    });

    it("leaves other rooms alone", () => {
        addQueuedFile(A, makeFile(), "a", null);
        addQueuedFile(B, makeFile(), "b", null);
        markQueuedFilesDirect(A, () => true);
        expect(getFileQueue(B)[0].direct).toBe(false);
    });
});

describe("previews", () => {
    it("exist for images and videos only", () => {
        URL.createObjectURL = vi.fn(() => "blob:preview");
        const of = (type: string) =>
            previewUrlFor(new File(["x"], "f", { type }));
        expect(of("image/png")).toBe("blob:preview");
        expect(of("video/mp4")).toBe("blob:preview");
        expect(of("application/pdf")).toBeNull();
        expect(of("")).toBeNull();
    });

    it("show a cleaned copy of an SVG, and send the file as it is", async () => {
        const create = vi.fn((_: Blob) => "blob:svg");
        URL.createObjectURL = create as typeof URL.createObjectURL;
        const file = new File(
            [
                '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://evil.example/x"/><rect/></svg>',
            ],
            "a.svg",
            { type: "image/svg+xml" },
        );
        expect(previewUrlFor(file)).toBeNull();
        addQueuedFile(A, file, "a.svg", null);
        await vi.waitFor(() =>
            expect(getFileQueue(A)[0].previewUrl).toBe("blob:svg"),
        );
        const shown = await create.mock.calls[0][0].text();
        expect(shown).toContain("<rect");
        expect(shown).not.toContain("evil");
        expect(getFileQueue(A)[0].file).toBe(file);
    });

    it("can be dropped once, revoking the URL", () => {
        const item = addQueuedFile(A, makeFile(), "a", "blob:a");
        dropQueuedFilePreview(A, item.id);
        dropQueuedFilePreview(A, item.id);
        expect(getFileQueue(A)[0].previewUrl).toBeNull();
        expect(revoke).toHaveBeenCalledTimes(1);
        expect(revoke).toHaveBeenCalledWith("blob:a");
    });
});

describe("composerFileQueue", () => {
    it("returns an empty queue for a room with nothing queued", () => {
        expect(getFileQueue(A)).toEqual([]);
    });

    it("appends files in the order they were added", () => {
        addQueuedFile(A, makeFile("one.png"), "one.png", null);
        addQueuedFile(A, makeFile("two.png"), "two.png", null);
        expect(getFileQueue(A).map((q) => q.name)).toEqual([
            "one.png",
            "two.png",
        ]);
    });

    it("returns the stored item, including a unique id", () => {
        const first = addQueuedFile(A, makeFile(), "one.png", "blob:one");
        const second = addQueuedFile(A, makeFile(), "two.png", "blob:two");
        expect(first.id).not.toBe(second.id);
        expect(first.previewUrl).toBe("blob:one");
        expect(getFileQueue(A)[0]).toEqual(first);
    });

    it("keeps each room's queue separate", () => {
        addQueuedFile(A, makeFile(), "for-a.png", null);
        expect(getFileQueue(B)).toEqual([]);
        addQueuedFile(B, makeFile(), "for-b.png", null);
        expect(getFileQueue(A).map((q) => q.name)).toEqual(["for-a.png"]);
        expect(getFileQueue(B).map((q) => q.name)).toEqual(["for-b.png"]);
    });

    it("replaces the queues record on every add so a derived read re-runs", () => {
        addQueuedFile(A, makeFile(), "one.png", null);
        const before = getFileQueue(A);
        addQueuedFile(A, makeFile(), "two.png", null);
        expect(getFileQueue(A)).not.toBe(before);
    });

    it("replaces the queues record on removal so a derived read re-runs", () => {
        const first = addQueuedFile(A, makeFile(), "one.png", null);
        addQueuedFile(A, makeFile(), "two.png", null);
        const before = getFileQueue(A);
        removeQueuedFile(A, first.id);
        expect(getFileQueue(A)).not.toBe(before);
    });

    it("replaces the queues record on clear so a derived read re-runs", () => {
        addQueuedFile(A, makeFile(), "one.png", null);
        const before = getFileQueue(A);
        clearFileQueue(A);
        expect(getFileQueue(A)).not.toBe(before);
    });

    it("removes a single item by id and leaves the rest", () => {
        const first = addQueuedFile(A, makeFile(), "one.png", null);
        addQueuedFile(A, makeFile(), "two.png", null);
        removeQueuedFile(A, first.id);
        expect(getFileQueue(A).map((q) => q.name)).toEqual(["two.png"]);
    });

    it("removes a middle item by id, not by position", () => {
        addQueuedFile(A, makeFile(), "one.png", "blob:one");
        const second = addQueuedFile(A, makeFile(), "two.png", "blob:two");
        addQueuedFile(A, makeFile(), "three.png", "blob:three");
        removeQueuedFile(A, second.id);
        expect(getFileQueue(A).map((q) => q.name)).toEqual([
            "one.png",
            "three.png",
        ]);
        expect(revoke).toHaveBeenCalledTimes(1);
        expect(revoke).toHaveBeenCalledWith("blob:two");
    });

    it("revokes the removed item's object URL exactly once", () => {
        const item = addQueuedFile(A, makeFile(), "one.png", "blob:one");
        removeQueuedFile(A, item.id);
        expect(revoke).toHaveBeenCalledTimes(1);
        expect(revoke).toHaveBeenCalledWith("blob:one");
    });

    it("does not revoke for an item with no preview URL", () => {
        const item = addQueuedFile(A, makeFile("doc.pdf"), "doc.pdf", null);
        removeQueuedFile(A, item.id);
        expect(revoke).not.toHaveBeenCalled();
    });

    it("ignores a remove for an unknown id without revoking anything", () => {
        addQueuedFile(A, makeFile(), "one.png", "blob:one");
        removeQueuedFile(A, "nope");
        expect(getFileQueue(A)).toHaveLength(1);
        expect(revoke).not.toHaveBeenCalled();
    });

    it("ignores a remove for a room with no queue", () => {
        expect(() => removeQueuedFile(B, "nope")).not.toThrow();
    });

    it("does not remove an id that belongs to another room", () => {
        const item = addQueuedFile(A, makeFile(), "one.png", "blob:one");
        addQueuedFile(B, makeFile(), "other.png", null);
        removeQueuedFile(B, item.id);
        expect(getFileQueue(A)).toHaveLength(1);
        expect(revoke).not.toHaveBeenCalled();
    });

    it("clears a room's queue and revokes every preview URL", () => {
        addQueuedFile(A, makeFile(), "one.png", "blob:one");
        addQueuedFile(A, makeFile(), "two.png", "blob:two");
        addQueuedFile(A, makeFile("doc.pdf"), "doc.pdf", null);
        clearFileQueue(A);
        expect(getFileQueue(A)).toEqual([]);
        expect(revoke).toHaveBeenCalledTimes(2);
        expect(revoke).toHaveBeenCalledWith("blob:one");
        expect(revoke).toHaveBeenCalledWith("blob:two");
    });

    it("clearing one room leaves another room's queue intact", () => {
        addQueuedFile(A, makeFile(), "one.png", null);
        addQueuedFile(B, makeFile(), "two.png", null);
        clearFileQueue(A);
        expect(getFileQueue(B)).toHaveLength(1);
    });

    it("emptying a room by removal leaves an empty queue, not a stale entry", () => {
        const item = addQueuedFile(A, makeFile(), "one.png", null);
        removeQueuedFile(A, item.id);
        expect(getFileQueue(A)).toEqual([]);
    });
});

describe("attachment thumbnails", () => {
    const photo = () =>
        new File([new Uint8Array(2048)], "photo.jpg", { type: "image/jpeg" });
    let finish: (still: Blob | null) => void;

    beforeEach(() => {
        URL.createObjectURL = vi.fn(() => "blob:still");
        attachmentStill.mockReturnValue(
            new Promise((resolve) => (finish = resolve)),
        );
    });

    it("shows the small picture once it is ready, and revokes it", async () => {
        const item = addQueuedFile(A, photo(), "photo.jpg", "blob:photo");
        expect(item.thumbnailPending).toBe(true);

        finish(new Blob(["still"]));
        await vi.waitFor(() =>
            expect(getFileQueue(A)[0]).toMatchObject({
                thumbnailUrl: "blob:still",
                thumbnailPending: false,
            }),
        );

        removeQueuedFile(A, item.id);
        expect(revoke).toHaveBeenCalledWith("blob:photo");
        expect(revoke).toHaveBeenCalledWith("blob:still");
    });

    it("falls back to the file when no small picture can be made", async () => {
        addQueuedFile(A, photo(), "photo.jpg", "blob:photo");
        finish(null);
        await vi.waitFor(() =>
            expect(getFileQueue(A)[0]).toMatchObject({
                previewUrl: "blob:photo",
                thumbnailUrl: undefined,
                thumbnailPending: false,
            }),
        );
    });

    it("makes no URL for a file that was removed meanwhile", async () => {
        const item = addQueuedFile(A, photo(), "photo.jpg", "blob:photo");
        removeQueuedFile(A, item.id);
        finish(new Blob(["still"]));
        await Promise.resolve();
        await Promise.resolve();
        expect(URL.createObjectURL).not.toHaveBeenCalled();
        expect(getFileQueue(A)).toEqual([]);
    });
});

describe("replaceQueuedFile", () => {
    // Opaque to the store, which only stores it.
    const edit = (source: File) => ({ source, state: {} as never });

    beforeEach(() => {
        URL.createObjectURL = vi.fn(() => "blob:new");
    });

    it("keeps the id, position and direct flag, and clears reuse", () => {
        const discard = vi.spyOn(preUploads, "discard");
        const first = addQueuedFile(A, makeFile("a.png"), "a.png", null, true);
        const second = addQueuedFile(A, makeFile("b.png"), "b.png", null);
        const source = makeFile("orig.png");
        const next = replaceQueuedFile(
            A,
            first.id,
            makeFile("c.png"),
            edit(source),
        );
        expect(next).toMatchObject({
            id: first.id,
            name: "c.png",
            direct: true,
            edit: { source },
        });
        expect(next?.reuse).toBeUndefined();
        expect(getFileQueue(A).map((q) => q.id)).toEqual([first.id, second.id]);
        expect(discard).toHaveBeenCalledWith(first.id);
        discard.mockRestore();
    });

    it("revokes the old preview and uses a new one for the new file", () => {
        const item = addQueuedFile(A, makeFile(), "a.png", "blob:old");
        const next = replaceQueuedFile(A, item.id, makeFile("b.png"));
        expect(revoke).toHaveBeenCalledWith("blob:old");
        expect(next?.previewUrl).toBe("blob:new");
        expect(getFileQueue(A)[0].previewUrl).toBe("blob:new");
    });

    it("returns null for an item that is no longer queued", () => {
        const item = addQueuedFile(A, makeFile(), "a.png", null);
        removeQueuedFile(A, item.id);
        expect(replaceQueuedFile(A, item.id, makeFile())).toBeNull();
        expect(replaceQueuedFile(B, item.id, makeFile())).toBeNull();
        expect(getFileQueue(A)).toEqual([]);
    });

    it("ignores the thumbnail of the file it replaced", async () => {
        const photo = (name: string) =>
            new File([new Uint8Array(2048)], name, { type: "image/jpeg" });
        let finishOld: (still: Blob | null) => void = () => {};
        attachmentStill
            .mockReturnValueOnce(
                new Promise((resolve) => (finishOld = resolve)),
            )
            .mockReturnValueOnce(new Promise(() => {}));
        const item = addQueuedFile(A, photo("p1.jpg"), "p1.jpg", "blob:p1");
        replaceQueuedFile(A, item.id, photo("p2.jpg"));
        finishOld(new Blob(["still"]));
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(getFileQueue(A)[0]).toMatchObject({
            name: "p2.jpg",
            thumbnailPending: true,
        });
        expect(getFileQueue(A)[0].thumbnailUrl).toBeUndefined();
        // Only the new file's preview was made; the old still made no URL.
        expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    });
});
