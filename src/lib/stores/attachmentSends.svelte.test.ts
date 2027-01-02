import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const h = vi.hoisted(() => ({
    sendFile: vi.fn(),
    sendGallery: vi.fn(),
    sendExistingMedia: vi.fn(),
    offerFile: vi.fn(),
    claimPreUpload: vi.fn(),
    cancelPreUpload: vi.fn(),
    echoes: new WeakSet<object>(),
    sendOutboxMessage: vi.fn(),
    native: false,
}));

vi.mock("$lib/matrix/client", () => ({
    sendFile: h.sendFile,
    sendExistingMedia: h.sendExistingMedia,
    sendOutboxMessage: h.sendOutboxMessage,
    isRoomReadyToSend: () => true,
    onSyncReconnected: () => () => {},
    onRoomsMayBeReady: () => () => {},
    getRoom: (roomId: string) => ({ roomId, name: "General" }),
    getDirectRoomIds: () => new Set(["!dm:server"]),
}));
vi.mock("@capacitor/core", async (original) => {
    const actual = await original<typeof import("@capacitor/core")>();
    return {
        ...actual,
        Capacitor: {
            ...actual.Capacitor,
            isNativePlatform: () => h.native,
            getPlatform: () => "web",
        },
    };
});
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
import {
    clearDraft,
    getDraft,
    registerLiveComposer,
    setDraft,
    type RestoreExtra,
} from "./composerDrafts.svelte";
import {
    addQueuedFile,
    clearFileQueue,
    getFileQueue,
    type QueuedFile,
} from "./composerFileQueue.svelte";
import { getOutboxItems, queueMessage, resetOutbox } from "./outbox.svelte";
import { settingsState } from "./settings.svelte";
import { toastsState } from "./toasts.svelte";
import { FileTooLargeError } from "$lib/utils/uploadLimits";
import { pageKeepAliveHolds } from "./pageKeepAlive";
import { runSessionTeardown } from "$lib/utils/sessionCleanup";

const ROOM = "!room:server";
const OTHER = "!other:server";
const DM = "!dm:server";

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
        source: null,
        replyToEventId: null,
        replyPing: true,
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
    h.sendOutboxMessage.mockResolvedValue("$text");
    h.native = false;
    resetOutbox();
    toastsState.toasts = [];
    for (const key of [ROOM, OTHER, DM]) {
        clearDraft(key);
        clearFileQueue(key);
    }
});

afterEach(() => {
    abandonAttachmentSends();
    delete window.desktop;
    settingsState.streamerMode = false;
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
    it("empties every attachment drawer", () => {
        addQueuedFile(ROOM, new File(["x"], "a"), "a", null);
        addQueuedFile(OTHER, new File(["x"], "b"), "b", null);
        runSessionTeardown();
        expect(getFileQueue(ROOM)).toEqual([]);
        expect(getFileQueue(OTHER)).toEqual([]);
    });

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

describe("what was not sent goes back", () => {
    const caption = { body: "cap" };
    const source = {
        text: "cap @bob",
        mentions: [["@bob", "@bob:server"]] as [string, string][],
    };
    const drawer = (key: string) => getFileQueue(key).map((q) => q.name);
    const messages = () => toastsState.toasts.map((toast) => toast.message);

    it("to the conversation it was sent in, before a held text goes", async () => {
        const upload = deferred<string>();
        h.sendFile.mockReturnValueOnce(upload.promise);
        setDraft(ROOM, "typed", new Map());
        setDraft(OTHER, "elsewhere", new Map());
        const { id, done } = startAttachmentSend(
            job([file("a", { gif: true })], { caption, source }),
        );
        let atRelease: unknown;
        h.sendOutboxMessage.mockImplementation(async () => {
            atRelease = [drawer(ROOM), getDraft(ROOM)?.text];
            return "$text";
        });
        queueMessage(ROOM, { body: "held" }, undefined, { after: id });
        await flush();
        upload.reject(new Error("no"));
        await done;
        await flush();
        expect(atRelease).toEqual([["a"], "typed cap @bob"]);
        expect(getFileQueue(ROOM)[0].gif).toBe(true);
        expect(getDraft(ROOM)?.mentions).toEqual(source.mentions);
        expect(getDraft(OTHER)?.text).toBe("elsewhere");
        expect(getFileQueue(OTHER)).toEqual([]);
        expect(h.sendOutboxMessage).toHaveBeenCalledTimes(1);
    });

    it("with the reply and its ping choice, also without a caption", async () => {
        const got: [string, RestoreExtra | undefined][] = [];
        const off = registerLiveComposer(ROOM, (text, extra) =>
            got.push([text, extra]),
        );
        h.sendFile.mockRejectedValue(new Error("no"));
        await startAttachmentSend(
            job([file("a")], { replyToEventId: "$r", replyPing: false }),
        ).done;
        off();
        expect(got).toEqual([
            [
                "",
                {
                    mentions: undefined,
                    replyToEventId: "$r",
                    replyPing: false,
                },
            ],
        ]);
    });

    it("but not a caption that was sent", async () => {
        h.sendFile.mockImplementation(async (_room, f: File) => {
            if (f.name === "b") throw new Error("no");
            return "$a";
        });
        await startAttachmentSend(
            job([file("a"), file("b")], { caption, source }),
        ).done;
        expect(drawer(ROOM)).toEqual(["b"]);
        expect(getDraft(ROOM)).toBeNull();
    });

    it("without a toast after a cancel", async () => {
        h.sendFile.mockReturnValue(new Promise(() => {}));
        const a = startAttachmentSend(job([file("a")], { caption, source }));
        const b = startAttachmentSend(job([file("b")]));
        await flush();
        cancelAttachmentSend(b.id);
        cancelAttachmentSend(a.id);
        await a.done;
        expect(drawer(ROOM)).toEqual(["b", "a"]);
        expect(getDraft(ROOM)?.text).toBe("cap @bob");
        expect(toastsState.toasts).toEqual([]);
    });

    it("names the room when its message box is not open", async () => {
        h.sendFile.mockRejectedValue(new Error("no"));
        const off = registerLiveComposer(ROOM, () => {});
        await startAttachmentSend(job([file("a")])).done;
        off();
        expect(messages()).toEqual(["no"]);
        toastsState.toasts = [];
        await startAttachmentSend(job([file("a")])).done;
        expect(messages()[0]).toContain("#General");
        toastsState.toasts = [];
        settingsState.streamerMode = true;
        await startAttachmentSend(
            job([file("a")], { composerKey: DM, roomId: DM }),
        ).done;
        expect(messages()[0]).not.toContain("General");
    });

    it("offers to send a too large file directly, not in a thread", async () => {
        h.sendFile.mockRejectedValue(new FileTooLargeError("big", 9, 5));
        const big = () =>
            file("big", { file: new File([new Uint8Array(9)], "big") });
        await startAttachmentSend(job([big()])).done;
        toastsState.toasts[0].action?.run();
        expect(getFileQueue(ROOM)[0].direct).toBe(true);
        toastsState.toasts = [];
        await startAttachmentSend(job([big()], { threadRootId: "$t" })).done;
        expect(toastsState.toasts).toHaveLength(1);
        expect(toastsState.toasts[0].action).toBeUndefined();
    });
});

describe("texts between the sends", () => {
    const order: string[] = [];
    beforeEach(() => {
        order.length = 0;
        h.sendOutboxMessage.mockImplementation(async (_room, content) => {
            order.push(content.body);
            return "$text";
        });
        h.sendFile.mockImplementation(async (_room, f: File) => {
            order.push(f.name);
            return `$${f.name}`;
        });
    });

    it("keeps file, text, file in order", async () => {
        const text = deferred<string>();
        h.sendOutboxMessage.mockImplementation((_room, content) => {
            order.push(content.body);
            return text.promise;
        });
        const a = startAttachmentSend(job([file("a")]));
        queueMessage(ROOM, { body: "text" }, undefined, { after: a.id });
        const b = startAttachmentSend(job([file("b")]));
        await a.done;
        await flush();
        expect(order).toEqual(["a", "text"]);
        expect(attachmentSendsFor(ROOM)).toMatchObject([
            { id: b.id, status: "waiting" },
        ]);
        text.resolve("$text");
        expect((await b.done).status).toBe("sent");
        expect(order).toEqual(["a", "text", "b"]);
    });

    it("waits for a text that is on its way when nothing else is sent", async () => {
        queueMessage(ROOM, { body: "offline" });
        queueMessage(OTHER, { body: "other room" });
        const { id, done } = startAttachmentSend(job([file("a")]));
        await flush();
        expect(order).toEqual([]);
        expect(attachmentSendsFor(ROOM)[0].status).toBe("waiting");
        cancelAttachmentSend(id);
        expect(await done).toMatchObject({ status: "cancelled" });
        await flush();
        expect(order).toEqual([]);
        expect(hasAttachmentSends()).toBe(false);
    });

    it("lets a text of a cancelled send wait for the one before it", async () => {
        const upload = deferred<string>();
        h.sendFile.mockReturnValueOnce(upload.promise);
        const a = startAttachmentSend(job([file("a")]));
        const b = startAttachmentSend(job([file("b")]));
        queueMessage(ROOM, { body: "text" }, undefined, { after: b.id });
        await flush();
        cancelAttachmentSend(b.id);
        await flush();
        expect(order).toEqual([]);
        expect(getOutboxItems(ROOM)[0].after).toBe(a.id);
        upload.resolve("$a");
        await a.done;
        await flush();
        expect(order).toEqual(["text"]);
    });

    it("holds no text for a send that was abandoned", async () => {
        h.sendFile.mockReturnValue(new Promise(() => {}));
        const a = startAttachmentSend(
            job([file("a")], { source: { text: "cap", mentions: [] } }),
        );
        queueMessage(ROOM, { body: "text" }, undefined, { after: a.id });
        await flush();
        abandonAttachmentSends();
        expect(getOutboxItems(ROOM)[0].after).toBeUndefined();
        expect(order).toEqual([]);
        expect(getFileQueue(ROOM)).toEqual([]);
        expect(getDraft(ROOM)).toBeNull();
    });
});

describe("leaving the page", () => {
    /** Whether the browser would ask. */
    const asks = () => {
        const event = new Event("beforeunload", { cancelable: true });
        window.dispatchEvent(event);
        return event.defaultPrevented;
    };

    it("asks in a browser until the last send is over", async () => {
        expect(asks()).toBe(false);
        h.sendFile.mockReturnValue(new Promise(() => {}));
        const a = startAttachmentSend(job([file("a")]));
        startAttachmentSend(
            job([file("b")], { composerKey: OTHER, roomId: OTHER }),
        );
        await flush();
        cancelAttachmentSend(a.id);
        await a.done;
        expect(asks()).toBe(true);
        abandonAttachmentSends();
        expect(asks()).toBe(false);
    });

    it("never asks in the desktop or the phone app", () => {
        h.sendFile.mockReturnValue(new Promise(() => {}));
        window.desktop = {} as typeof window.desktop;
        startAttachmentSend(job([file("a")]));
        expect(asks()).toBe(false);
        abandonAttachmentSends();
        delete window.desktop;
        h.native = true;
        startAttachmentSend(job([file("a")]));
        expect(asks()).toBe(false);
    });
});
