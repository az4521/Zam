import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const h = vi.hoisted(() => ({
    sendFile: vi.fn(),
    sendGallery: vi.fn(),
    sendExistingMedia: vi.fn(),
    offerFile: vi.fn(),
    claimPreUpload: vi.fn(),
    cancelPreUpload: vi.fn(),
    echoes: new WeakSet<object>(),
}));

vi.mock("$lib/matrix/client", () => ({
    sendFile: h.sendFile,
    sendExistingMedia: h.sendExistingMedia,
}));
vi.mock("$lib/matrix/media", () => ({
    sendGallery: h.sendGallery,
    claimPreUpload: h.claimPreUpload,
    cancelPreUpload: h.cancelPreUpload,
    leftFailedEcho: (err: object) => h.echoes.has(err),
}));
vi.mock("$lib/matrix/fileTransfer", () => ({ offerFile: h.offerFile }));

import {
    abandonAttachmentSends,
    attachmentSendsFor,
    cancelAttachmentSend,
    hasAttachmentSends,
    lastAttachmentSend,
    startAttachmentSend,
    type AttachmentSendJob,
} from "./attachmentSends.svelte";
import type { QueuedFile } from "./composerFileQueue.svelte";
import { pageKeepAliveHolds } from "./pageKeepAlive";
import { runSessionTeardown } from "$lib/utils/sessionCleanup";

const ROOM = "!room:server";
const OTHER = "!other:server";

function deferred<T = unknown>() {
    let resolve!: (v: T) => void;
    let reject!: (e: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

function file(name: string, extra: Partial<QueuedFile> = {}): QueuedFile {
    return {
        id: name,
        file: new File(["x"], name),
        name,
        previewUrl: null,
        direct: false,
        ...extra,
    };
}

function sized(name: string, size: number): QueuedFile {
    return file(name, { file: new File([new Uint8Array(size)], name) });
}

function job(
    files: QueuedFile[],
    extra: Partial<AttachmentSendJob> = {},
): AttachmentSendJob {
    return {
        composerKey: ROOM,
        roomId: ROOM,
        threadRootId: null,
        files,
        uploads: new Map(),
        caption: null,
        replyToEventId: null,
        galleries: false,
        transform: (c) => c,
        ...extra,
    };
}

/** The file names sendFile was called with, in order. */
const sentNames = () => h.sendFile.mock.calls.map(([, f]) => (f as File).name);

beforeEach(() => {
    vi.resetAllMocks();
    h.claimPreUpload.mockResolvedValue(null);
    h.sendFile.mockImplementation(async (_room, f: File) => `$${f.name}`);
    h.sendGallery.mockResolvedValue("$gallery");
});

afterEach(() => {
    abandonAttachmentSends();
});

describe("order", () => {
    it("starts a conversation's second send only after the first settled", async () => {
        const first = deferred<string>();
        h.sendFile.mockReturnValueOnce(first.promise);
        const a = startAttachmentSend(job([file("a")]));
        const b = startAttachmentSend(job([file("b")]));
        await flush();
        expect(sentNames()).toEqual(["a"]);
        expect(attachmentSendsFor(ROOM)).toEqual([
            { id: a.id, count: 1, percent: null, status: "sending" },
            { id: b.id, count: 1, percent: null, status: "waiting" },
        ]);
        expect(lastAttachmentSend(ROOM)).toBe(b.id);

        first.resolve("$a");
        await a.done;
        await b.done;
        expect(sentNames()).toEqual(["a", "b"]);
        expect(attachmentSendsFor(ROOM)).toEqual([]);
        expect(lastAttachmentSend(ROOM)).toBeNull();
        expect(hasAttachmentSends()).toBe(false);
    });

    it("starts the second send also when the first fails", async () => {
        const first = deferred<string>();
        h.sendFile.mockReturnValueOnce(first.promise);
        const a = startAttachmentSend(job([file("a")]));
        const b = startAttachmentSend(job([file("b")]));
        await flush();
        expect(sentNames()).toEqual(["a"]);
        first.reject(new Error("no"));
        expect((await a.done).status).toBe("failed");
        expect((await b.done).status).toBe("sent");
        expect(sentNames()).toEqual(["a", "b"]);
    });

    it("runs two conversations side by side", async () => {
        h.sendFile.mockReturnValue(new Promise(() => {}));
        startAttachmentSend(job([file("a")]));
        startAttachmentSend(
            job([file("b")], { composerKey: OTHER, roomId: OTHER }),
        );
        await flush();
        expect(h.sendFile.mock.calls.map(([room]) => room)).toEqual([
            ROOM,
            OTHER,
        ]);
        expect(attachmentSendsFor(OTHER)).toHaveLength(1);
    });
});

describe("what each event carries", () => {
    const caption = { body: "cap" };
    const transform = (c: Record<string, unknown>) => c;

    it("puts caption, reply and transform on the first file only", async () => {
        const { done } = startAttachmentSend(
            job([file("a"), file("b")], {
                caption,
                replyToEventId: "$reply",
                threadRootId: "$root",
                transform,
            }),
        );
        expect(await done).toEqual({
            status: "sent",
            unsent: [],
            captionDone: true,
            captionEventId: "$a",
        });
        const [first, second] = h.sendFile.mock.calls;
        expect(first.slice(2, 5)).toEqual([
            caption,
            { rootEventId: "$root", replyToEventId: "$reply" },
            transform,
        ]);
        expect(second.slice(2, 5)).toEqual([
            undefined,
            { rootEventId: "$root" },
            undefined,
        ]);
    });

    it("puts them on the gallery, which goes before the other files", async () => {
        const gallery = deferred<string>();
        h.sendGallery.mockReturnValue(gallery.promise);
        const { done } = startAttachmentSend(
            job([file("v", { gif: true }), file("a"), file("b")], {
                caption,
                replyToEventId: "$reply",
                galleries: true,
                transform,
            }),
        );
        await flush();
        expect(h.sendFile).not.toHaveBeenCalled();
        const call = h.sendGallery.mock.calls[0];
        expect((call[1] as File[]).map((f) => f.name)).toEqual(["a", "b"]);
        expect(call.slice(2, 5)).toEqual([
            caption,
            { replyToEventId: "$reply" },
            transform,
        ]);

        gallery.resolve("$gallery");
        expect((await done).captionEventId).toBe("$gallery");
        expect(h.sendFile.mock.calls[0].slice(2, 5)).toEqual([
            undefined,
            undefined,
            undefined,
        ]);
    });

    it("re-uses media on the server, or uploads when the room can't take it", async () => {
        const reuse = { info: { mimetype: "image/gif" } } as never;
        h.sendExistingMedia.mockResolvedValueOnce("$reused");
        h.sendExistingMedia.mockResolvedValueOnce(false);
        const { done } = startAttachmentSend(
            job([file("a", { reuse }), file("b", { reuse })]),
        );
        expect((await done).status).toBe("sent");
        expect(h.sendExistingMedia).toHaveBeenCalledTimes(2);
        expect(sentNames()).toEqual(["b"]);
    });
});

describe("failures", () => {
    it("gives back only the file that failed", async () => {
        const error = new Error("no");
        const files = [file("a"), file("b"), file("c")];
        h.sendFile.mockImplementation(async (_room, f: File) => {
            if (f.name === "b") throw error;
            return `$${f.name}`;
        });
        const { done } = startAttachmentSend(job(files));
        expect(await done).toEqual({
            status: "failed",
            unsent: [files[1]],
            captionDone: true,
            error,
        });
    });

    it("sends the other files after a gallery failed, and reports the gallery", async () => {
        const error = new Error("gallery");
        h.sendGallery.mockRejectedValue(error);
        h.sendFile.mockRejectedValue(new Error("rest"));
        const files = [file("a"), file("b"), file("v", { gif: true })];
        const { done } = startAttachmentSend(job(files, { galleries: true }));
        const result = await done;
        expect(result).toMatchObject({ captionDone: false, unsent: files });
        expect(result.error).toBe(error);
        expect(sentNames()).toEqual(["v"]);
    });

    it("leaves a failed echo and its caption in the timeline", async () => {
        const error = new Error("policy");
        h.echoes.add(error);
        h.sendFile.mockRejectedValueOnce(error);
        const { done } = startAttachmentSend(
            job([file("a"), file("b")], { caption: { body: "cap" } }),
        );
        expect(await done).toEqual({
            status: "failed",
            unsent: [],
            captionDone: true,
            error,
        });
    });

    it("leaves a gallery's failed echo there with all its files", async () => {
        const error = new Error("policy");
        h.echoes.add(error);
        h.sendGallery.mockRejectedValue(error);
        const { done } = startAttachmentSend(
            job([file("a"), file("b")], { galleries: true }),
        );
        expect(await done).toMatchObject({ unsent: [], captionDone: true });
    });

    it("keeps the caption when its file failed without an echo", async () => {
        h.sendFile.mockRejectedValueOnce(new Error("no"));
        const files = [file("a"), file("b")];
        const { done } = startAttachmentSend(
            job(files, { caption: { body: "cap" } }),
        );
        expect(await done).toMatchObject({
            unsent: [files[0]],
            captionDone: false,
        });
    });
});

describe("cancel", () => {
    const upload = () => ({}) as never;

    it("settles a waiting send at once, with nothing sent", async () => {
        const first = deferred<string>();
        h.sendFile.mockReturnValueOnce(first.promise);
        const a = startAttachmentSend(job([file("a")]));
        const entry = upload();
        const files = [file("b"), file("c")];
        const b = startAttachmentSend(
            job(files, { uploads: new Map([["b", entry]]) }),
        );
        await flush();
        cancelAttachmentSend(b.id);
        expect(await b.done).toEqual({
            status: "cancelled",
            unsent: files,
            captionDone: false,
        });
        expect(h.cancelPreUpload).toHaveBeenCalledWith(entry);
        expect(attachmentSendsFor(ROOM).map((s) => s.id)).toEqual([a.id]);

        first.resolve("$a");
        await a.done;
        await flush();
        expect(sentNames()).toEqual(["a"]);
    });

    it("stops a running send and gives back what was not sent", async () => {
        const entry = upload();
        h.sendFile.mockResolvedValueOnce("$a");
        h.sendFile.mockReturnValueOnce(new Promise(() => {}));
        const files = [file("a"), file("b")];
        const { id, done } = startAttachmentSend(
            job(files, { uploads: new Map([["b", entry]]) }),
        );
        await flush();
        cancelAttachmentSend(id);
        expect(await done).toEqual({
            status: "cancelled",
            unsent: [files[1]],
            captionDone: true,
        });
        const signal = h.sendFile.mock.calls[1][8] as AbortSignal;
        expect(signal.aborted).toBe(true);
        expect(h.cancelPreUpload).toHaveBeenCalledWith(entry);
    });

    it("does not offer a direct file whose turn comes after the cancel", async () => {
        const first = deferred<string>();
        h.sendFile.mockReturnValueOnce(first.promise);
        const { id, done } = startAttachmentSend(
            job([file("a"), file("d", { direct: true })]),
        );
        await flush();
        expect(h.offerFile).not.toHaveBeenCalled();
        cancelAttachmentSend(id);
        await done;
        await flush();
        expect(h.offerFile).not.toHaveBeenCalled();
    });
});

describe("the session ends", () => {
    it("abandons every send and gives no file back", async () => {
        h.sendFile.mockReturnValue(new Promise(() => {}));
        const sends = [
            startAttachmentSend(job([file("a")])),
            startAttachmentSend(job([file("b")])),
            startAttachmentSend(
                job([file("c")], { composerKey: OTHER, roomId: OTHER }),
            ),
        ];
        await flush();
        runSessionTeardown();
        const abandoned = {
            status: "abandoned",
            unsent: [],
            captionDone: false,
        };
        expect(await Promise.all(sends.map((s) => s.done))).toEqual([
            abandoned,
            abandoned,
            abandoned,
        ]);
        await flush();
        expect(sentNames()).toEqual(["a", "c"]);
        expect(hasAttachmentSends()).toBe(false);
        expect(pageKeepAliveHolds()).toBe(0);
    });
});

describe("while it runs", () => {
    it("keeps the page alive until it settles, a waiting send too", async () => {
        const first = deferred<string>();
        h.sendFile.mockReturnValueOnce(first.promise);
        const a = startAttachmentSend(job([file("a")]));
        expect(pageKeepAliveHolds()).toBe(1);
        const b = startAttachmentSend(job([file("b")]));
        expect(pageKeepAliveHolds()).toBe(2);
        cancelAttachmentSend(b.id);
        expect(pageKeepAliveHolds()).toBe(1);
        first.resolve("$a");
        await a.done;
        expect(pageKeepAliveHolds()).toBe(0);
    });

    it("sums the progress of its files by bytes", async () => {
        const reports: ((loaded: number, total: number) => void)[] = [];
        h.sendFile.mockImplementation((...args: unknown[]) => {
            reports.push(args[5] as (l: number, t: number) => void);
            return new Promise(() => {});
        });
        startAttachmentSend(job([sized("a", 100), sized("b", 300)]));
        await flush();
        expect(attachmentSendsFor(ROOM)[0].percent).toBeNull();
        reports[0](50, 100);
        reports[1](150, 300);
        expect(attachmentSendsFor(ROOM)[0].percent).toBe(50);
    });

    it("cancels the pre-uploads nobody claimed", async () => {
        const claimed = { n: 1 } as never;
        const unclaimed = { n: 2 } as never;
        const { done } = startAttachmentSend(
            job([file("a"), file("d", { direct: true })], {
                uploads: new Map([
                    ["a", claimed],
                    ["d", unclaimed],
                ]),
            }),
        );
        await done;
        expect(h.claimPreUpload.mock.calls[0][0]).toBe(claimed);
        expect(h.cancelPreUpload.mock.calls).toEqual([[unclaimed]]);
    });
});
