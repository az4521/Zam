import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const slot = vi.hoisted(() => ({ client: null as unknown }));
const room = vi.hoisted(() => ({ encrypted: false }));

vi.mock("./runtime", () => ({
    get matrixClient() {
        return slot.client;
    },
    getClient: () => slot.client,
    captureClient: () => {
        if (!slot.client) throw new Error("Not logged in");
        return { client: slot.client, generation: 1 };
    },
    ownedClientOrThrow: (owner: { client: unknown }) => owner.client,
}));
vi.mock("./client", () => ({
    threadRelationParams: (_roomId: string, rootEventId: string) => ({
        rootEventId,
        latestEventId: "$latest",
    }),
}));
vi.mock("./mediaUpload", () => ({
    uploadToMediaRepo: (
        client: ReturnType<typeof makeClient>,
        file: Blob,
        opts?: object,
    ) => client.uploadContent(file, opts),
}));
vi.mock("$lib/matrix/crypto", () => ({
    isRoomEncrypted: () => room.encrypted,
    isRoomEncryptedForSend: async () => room.encrypted,
}));

const faststart = vi.hoisted(() => ({
    fn: vi.fn(
        async (f: File) =>
            new File([f], f.name, { type: f.type, lastModified: 1 }),
    ),
}));
vi.mock("$lib/utils/mp4Faststart", () => ({ faststartMp4: faststart.fn }));

import {
    fetchAttachmentBlob,
    fetchRawAttachment,
    fetchRawDecryptedAttachment,
    leftFailedEcho,
    sendExistingMedia,
    sendFile,
    sendGallery,
    setOutgoingFileTransform,
    resetMediaUploadSizeLimit,
    startPreUpload,
    detachPreUpload,
    claimPreUpload,
} from "./media";
import { encryptAttachment } from "$lib/utils/encryptAttachment";
import { GIF_VIDEO_INFO_FLAGS } from "$lib/utils/gifVideo";
import type { ReusableMedia } from "./favouriteFile";
import {
    setFaststartVideos,
    setPreUploadAttachments,
} from "$lib/stores/settings.svelte";

function makeClient() {
    return {
        getMediaConfig: vi.fn().mockResolvedValue({}),
        uploadContent: vi
            .fn()
            .mockResolvedValue({ content_uri: "mxc://s/file" }),
        sendMessage: vi.fn().mockResolvedValue({ event_id: "$e" }),
        makeTxnId: vi.fn(() => "txn1"),
        pending: new Map<string, { status: string }>(),
        getRoom: vi.fn(function (this: { pending: Map<string, unknown> }) {
            const pending = this.pending;
            return { getPendingEvent: (id: string) => pending.get(id) };
        }),
        cancelPendingEvent: vi.fn(),
        getHomeserverUrl: () => "https://hs.example",
        getAccessToken: () => "secret-token",
    };
}

function sentContent(client: ReturnType<typeof makeClient>) {
    return client.sendMessage.mock.calls[0][1] as Record<string, unknown>;
}

beforeEach(() => {
    slot.client = makeClient();
    room.encrypted = false;
});

describe("sendExistingMedia", () => {
    const client = () => slot.client as ReturnType<typeof makeClient>;
    const plain: ReusableMedia = {
        url: "mxc://s/original",
        info: { mimetype: "image/gif", size: 9, w: 4, h: 3 },
    };
    const encryptedFile = {
        url: "mxc://s/secret",
        key: { k: "KEY", kty: "oct", alg: "A256CTR", ext: true },
        iv: "IV",
        hashes: { sha256: "HASH" },
        v: "v2",
    };
    const encrypted: ReusableMedia = {
        file: encryptedFile,
        info: { mimetype: "image/png", size: 9 },
    };

    it("points a new m.image at plaintext media without uploading", async () => {
        expect(await sendExistingMedia("!r", plain, "cat.gif")).toBe("$e");
        expect(client().uploadContent).not.toHaveBeenCalled();
        expect(sentContent(client())).toEqual({
            msgtype: "m.image",
            body: "cat.gif",
            url: "mxc://s/original",
            info: { mimetype: "image/gif", size: 9, w: 4, h: 3 },
            "m.mentions": {},
        });
    });

    it("points a new m.video at a reused video", async () => {
        const video: ReusableMedia = {
            url: "mxc://s/clip",
            info: { mimetype: "video/mp4", size: 9 },
        };
        expect(await sendExistingMedia("!r", video, "clip.mp4")).toBe("$e");
        expect(sentContent(client()).msgtype).toBe("m.video");
    });

    it("adds GIF_VIDEO_INFO_FLAGS when playAsGif is true on a reused video", async () => {
        const video: ReusableMedia = {
            url: "mxc://s/clip",
            info: { mimetype: "video/webm", size: 9 },
        };
        await sendExistingMedia(
            "!r",
            video,
            "clip.webm",
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            true,
        );
        expect(sentContent(client()).info).toEqual({
            mimetype: "video/webm",
            size: 9,
            ...GIF_VIDEO_INFO_FLAGS,
        });
    });

    it("strips GIF_VIDEO_INFO_FLAGS when playAsGif is false on a reused GIFV", async () => {
        const gifv: ReusableMedia = {
            url: "mxc://s/gifv",
            info: {
                mimetype: "video/webm",
                size: 9,
                ...GIF_VIDEO_INFO_FLAGS,
            },
        };
        await sendExistingMedia(
            "!r",
            gifv,
            "gifv.webm",
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            false,
        );
        expect(sentContent(client()).info).toEqual({
            mimetype: "video/webm",
            size: 9,
        });
    });

    it("does not add GIF_VIDEO_INFO_FLAGS to reused images even if playAsGif is true", async () => {
        await sendExistingMedia(
            "!r",
            plain,
            "cat.gif",
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            true,
        );
        expect(sentContent(client()).info).toEqual({
            mimetype: "image/gif",
            size: 9,
            w: 4,
            h: 3,
        });
    });

    it("sends encrypted media in an encrypted room, without uploading", async () => {
        room.encrypted = true;
        expect(await sendExistingMedia("!r", encrypted, "cat.png")).toBe("$e");
        expect(client().uploadContent).not.toHaveBeenCalled();
        const content = sentContent(client());
        expect(content.file).toEqual(encryptedFile);
        expect(content).not.toHaveProperty("url");
    });

    it("sends nothing for encrypted media in a plaintext room", async () => {
        expect(await sendExistingMedia("!r", encrypted, "cat.png")).toBe(false);
        expect(client().sendMessage).not.toHaveBeenCalled();
        expect(client().uploadContent).not.toHaveBeenCalled();
    });

    it("refuses media that has neither a url nor a file", async () => {
        expect(
            await sendExistingMedia("!r", { info: {} } as ReusableMedia, "x"),
        ).toBe(false);
        expect(client().sendMessage).not.toHaveBeenCalled();
    });

    it("builds caption fields the way sendFile does", async () => {
        await sendExistingMedia("!r", plain, "cat.gif", {
            body: "look",
            formattedBody: "<b>look</b>",
            mentions: { room: true },
        });
        expect(sentContent(client())).toMatchObject({
            body: "look",
            filename: "cat.gif",
            format: "org.matrix.custom.html",
            formatted_body: "<b>look</b>",
            "m.mentions": { room: true },
        });
    });

    it("applies the transform and the thread relation, and waits before sending", async () => {
        const order: string[] = [];
        const transform = vi.fn((c: Record<string, unknown>) => {
            order.push("transform");
            return { ...c, "com.example.tag": true };
        });
        const beforeSend = vi.fn(async () => {
            order.push("ready");
        });
        await sendExistingMedia(
            "!r",
            plain,
            "cat.gif",
            undefined,
            { rootEventId: "$root" },
            transform,
            beforeSend,
        );
        expect(order).toEqual(["transform", "ready"]);
        const content = sentContent(client());
        expect(content["com.example.tag"]).toBe(true);
        expect(content["m.relates_to"]).toMatchObject({
            rel_type: "m.thread",
            event_id: "$root",
        });
    });
});

describe("sendFile content transform", () => {
    const file = new File(["x"], "notes.txt", { type: "text/plain" });

    it("sends the untransformed content when no transform is given", async () => {
        await sendFile("!r", file, { body: "hello" });
        const content = sentContent(
            slot.client as ReturnType<typeof makeClient>,
        );
        expect(content.body).toBe("hello");
        expect(content.filename).toBe("notes.txt");
    });

    it("runs the transform over the fully-built caption content", async () => {
        const transform = vi.fn((c: Record<string, unknown>) => ({
            ...c,
            body: `${c.body as string}!`,
            "com.example.tag": true,
        }));
        await sendFile("!r", file, { body: "hello" }, undefined, transform);
        const seen = transform.mock.calls[0][0];
        expect(seen.url).toBe("mxc://s/file");
        expect(seen.filename).toBe("notes.txt");
        const content = sentContent(
            slot.client as ReturnType<typeof makeClient>,
        );
        expect(content.body).toBe("hello!");
        expect(content["com.example.tag"]).toBe(true);
    });

    it("hands a thread caption to the transform with its thread relation", async () => {
        const transform = vi.fn((c: Record<string, unknown>) => c);
        await sendFile(
            "!r",
            file,
            { body: "hello" },
            { rootEventId: "$root" },
            transform,
        );
        const seen = transform.mock.calls[0][0];
        expect(seen["m.relates_to"]).toMatchObject({
            rel_type: "m.thread",
            event_id: "$root",
        });
        const content = sentContent(
            slot.client as ReturnType<typeof makeClient>,
        );
        expect(content["m.relates_to"]).toMatchObject({
            rel_type: "m.thread",
            event_id: "$root",
        });
    });

    it("sends a captioned file as a reply", async () => {
        await sendFile("!r", file, { body: "hello" }, { replyToEventId: "$q" });
        const content = sentContent(
            slot.client as ReturnType<typeof makeClient>,
        );
        expect(content["m.relates_to"]).toEqual({
            "m.in_reply_to": { event_id: "$q" },
        });
        expect(content.body).toBe("hello");
    });
});

describe("sendFile video faststart", () => {
    const video = new File(["v"], "clip.mp4", { type: "video/mp4" });
    const uploaded = () =>
        (slot.client as ReturnType<typeof makeClient>).uploadContent.mock
            .calls[0][0] as File;

    // The thumbnail step needs a real <video>, which jsdom does not have, so
    // sendFile rejects after the upload. The upload is what these tests are about.
    const send = (f: File) => sendFile("!r", f).catch(() => undefined);

    const realCreateObjectURL = URL.createObjectURL;

    beforeEach(() => {
        faststart.fn.mockClear();
        setFaststartVideos(true);
        // Make the thumbnail step fail at once instead of waiting forever on a
        // video element that never reports anything.
        URL.createObjectURL = () => {
            throw new Error("no object URLs in tests");
        };
    });

    afterEach(() => {
        URL.createObjectURL = realCreateObjectURL;
    });

    it("uploads the rewritten file when the setting is on", async () => {
        await send(video);
        expect(faststart.fn).toHaveBeenCalledWith(video);
        expect(uploaded()).not.toBe(video);
        expect(uploaded().lastModified).toBe(1);
    });

    it("uploads the original, untouched, when the setting is off", async () => {
        setFaststartVideos(false);
        await send(video);
        expect(faststart.fn).not.toHaveBeenCalled();
        expect(uploaded()).toBe(video);
    });

    it("leaves non-video files alone", async () => {
        const doc = new File(["x"], "notes.txt", { type: "text/plain" });
        await send(doc);
        expect(faststart.fn).not.toHaveBeenCalled();
        expect(uploaded()).toBe(doc);
    });
});

describe("sendFile file transform", () => {
    // The upload limit is looked up once per session.
    beforeEach(() => resetMediaUploadSizeLimit());
    const client = () => slot.client as ReturnType<typeof makeClient>;
    afterEach(() => {
        setOutgoingFileTransform(null);
        resetMediaUploadSizeLimit();
    });
    type Run = Parameters<typeof setOutgoingFileTransform>[0] & object;
    const use = (run: Run["run"], key = "1") =>
        setOutgoingFileTransform({ run, key: () => key });
    /** Attach `file`, let its pre-upload settle, and claim it as Send does. */
    const claim = async (file: File, beforeSend?: () => void) => {
        setPreUploadAttachments(true);
        startPreUpload("q", "!r:s", file, file.name, () => true);
        await new Promise((r) => setTimeout(r, 30));
        beforeSend?.();
        return claimPreUpload(detachPreUpload("q"), "!r:s", file, file.name);
    };

    it("uploads and describes the file the transform returns", async () => {
        const small = new File(["s"], "small.txt", { type: "text/plain" });
        use(async () => small);
        await sendFile("!r:s", new File(["large"], "large.bin"));
        const uploaded = client().uploadContent.mock.calls[0][0] as File;
        expect(uploaded.name).toBe("small.txt");
        expect(sentContent(client())).toMatchObject({
            body: "small.txt",
            info: { mimetype: "text/plain", size: 1 },
        });
    });

    it("checks the upload limit against the transformed file", async () => {
        client().getMediaConfig.mockResolvedValue({ "m.upload.size": 2 });
        use(async () => new File(["s"], "small.txt"));
        await sendFile("!r:s", new File(["large"], "large.bin"));
        expect(client().sendMessage).toHaveBeenCalledOnce();
    });

    it("uploads nothing when cancelled during the transform", async () => {
        const abort = new AbortController();
        use(async (file) => {
            abort.abort();
            return file;
        });
        await expect(
            sendFile(
                "!r:s",
                new File(["x"], "x.bin"),
                undefined,
                undefined,
                undefined,
                undefined,
                undefined,
                undefined,
                abort.signal,
            ),
        ).rejects.toMatchObject({ name: "AbortError" });
        expect(client().uploadContent).not.toHaveBeenCalled();
    });

    it("does not wait for a transform that ignores the cancel", async () => {
        const abort = new AbortController();
        use(() => new Promise(() => {}));
        const sent = sendFile(
            "!r:s",
            new File(["x"], "x.bin"),
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            abort.signal,
        );
        abort.abort();
        await expect(sent).rejects.toMatchObject({ name: "AbortError" });
    });

    it("reuses the result when the pre-upload failed", async () => {
        client().uploadContent.mockRejectedValueOnce(new Error("offline"));
        const run = vi.fn(async () => new File(["s"], "small.bin"));
        use(run);
        const file = new File(["large"], "large.bin");
        expect(await claim(file)).toBeNull();
        await sendFile("!r:s", file);
        expect(run).toHaveBeenCalledOnce();
        expect(sentContent(client())).toMatchObject({ body: "small.bin" });
    });

    it("runs again once a reused result was still too large", async () => {
        client().getMediaConfig.mockResolvedValue({ "m.upload.size": 2 });
        const run = vi.fn(async () => new File(["still"], "small.bin"));
        use(run);
        const file = new File(["largest"], "large.bin");
        expect(await claim(file)).toBeNull();
        await expect(sendFile("!r:s", file)).rejects.toThrow();
        expect(run).toHaveBeenCalledOnce();
        await expect(sendFile("!r:s", file)).rejects.toThrow();
        expect(run).toHaveBeenCalledTimes(2);
    });

    it("drops a pre-upload when the transforms changed since", async () => {
        use(async () => new File(["s"], "small.bin"));
        const file = new File(["large"], "large.bin");
        expect(await claim(file, () => setOutgoingFileTransform(null))).toBe(
            null,
        );
        await sendFile("!r:s", file);
        expect(sentContent(client())).toMatchObject({ body: "large.bin" });
    });
});

describe("sendGallery", () => {
    const client = () => slot.client as ReturnType<typeof makeClient>;
    const a = new File(["a"], "a.txt", { type: "text/plain" });
    const b = new File(["bb"], "b.txt", { type: "text/plain" });

    it("sends one gallery event with one item per file, in order", async () => {
        await sendGallery("!r", [a, b], { body: "two files" });
        expect(client().sendMessage).toHaveBeenCalledTimes(1);
        const content = sentContent(client());
        expect(content.msgtype).toBe("dm.filament.gallery");
        expect(content.body).toBe("two files");
        const items = content.itemtypes as Record<string, unknown>[];
        expect(items.map((i) => i.body)).toEqual(["a.txt", "b.txt"]);
        expect(items.map((i) => i.itemtype)).toEqual(["m.file", "m.file"]);
        expect(items[0]).not.toHaveProperty("msgtype");
        expect(items[0].url).toBe("mxc://s/file");
    });

    it("sends an empty caption when none is given", async () => {
        await sendGallery("!r", [a, b]);
        expect(sentContent(client()).body).toBe("");
    });

    it("reports progress by file index", async () => {
        const onProgress = vi.fn();
        client().uploadContent.mockImplementation(
            async (
                _file: unknown,
                opts?: { progressHandler?: (l: number, t: number) => void },
            ) => {
                opts?.progressHandler?.(1, 2);
                return { content_uri: "mxc://s/file" };
            },
        );
        await sendGallery(
            "!r",
            [a, b],
            undefined,
            undefined,
            undefined,
            onProgress,
        );
        const indexes = new Set(onProgress.mock.calls.map((c) => c[0]));
        expect(indexes).toEqual(new Set([0, 1]));
    });

    it("puts a reply relation on the gallery, not on the items", async () => {
        await sendGallery("!r", [a, b], undefined, { replyToEventId: "$q" });
        const content = sentContent(client());
        expect(content["m.relates_to"]).toEqual({
            "m.in_reply_to": { event_id: "$q" },
        });
        for (const item of content.itemtypes as Record<string, unknown>[]) {
            expect(item).not.toHaveProperty("m.relates_to");
        }
    });

    it("sends nothing when beforeSend rejects", async () => {
        const beforeSend = vi.fn().mockRejectedValue(new Error("stop"));
        await expect(
            sendGallery(
                "!r",
                [a, b],
                undefined,
                undefined,
                undefined,
                undefined,
                beforeSend,
            ),
        ).rejects.toThrow("stop");
        expect(client().sendMessage).not.toHaveBeenCalled();
    });
});

describe("posting a media event", () => {
    const client = () => slot.client as ReturnType<typeof makeClient>;
    const plain: ReusableMedia = {
        url: "mxc://s/original",
        info: { mimetype: "image/gif", size: 9 },
    };

    it("names its own txn id so the echo can be found", async () => {
        await sendExistingMedia("!r", plain, "cat.gif");
        expect(client().sendMessage.mock.calls[0][2]).toBe("txn1");
    });

    it("marks a failure that left a failed echo in the timeline", async () => {
        const refused = Object.assign(new Error("refused"), {
            errcode: "M_FORBIDDEN",
        });
        client().sendMessage.mockImplementation(async () => {
            client().pending.set("~!r:txn1", { status: "not_sent" });
            throw refused;
        });
        const err = await sendExistingMedia("!r", plain, "cat.gif").catch(
            (e: unknown) => e,
        );
        expect(err).toBe(refused);
        expect(leftFailedEcho(err)).toBe(true);
        expect(leftFailedEcho(new Error("other"))).toBe(false);
    });

    it("does not post once cancelled", async () => {
        const abort = new AbortController();
        abort.abort();
        await expect(
            sendExistingMedia(
                "!r",
                plain,
                "cat.gif",
                undefined,
                undefined,
                undefined,
                undefined,
                abort.signal,
            ),
        ).rejects.toMatchObject({ name: "AbortError" });
        expect(client().sendMessage).not.toHaveBeenCalled();
    });

    it("takes back an echo still encrypting and stops waiting", async () => {
        const abort = new AbortController();
        client().sendMessage.mockImplementation(() => {
            client().pending.set("~!r:txn1", { status: "encrypting" });
            return new Promise(() => {}); // never settles
        });
        const sent = sendExistingMedia(
            "!r",
            plain,
            "cat.gif",
            undefined,
            undefined,
            undefined,
            undefined,
            abort.signal,
        );
        await Promise.resolve();
        await new Promise((r) => setTimeout(r, 0));
        abort.abort();
        await expect(sent).rejects.toMatchObject({ name: "AbortError" });
        expect(client().cancelPendingEvent).toHaveBeenCalledWith({
            status: "encrypting",
        });
    });

    it("classifies .avif files with empty or octet-stream type as m.image", async () => {
        const clientMock = client();
        const file = new File(["avif-bytes"], "photo.avif", {
            type: "application/octet-stream",
        });
        await sendFile("!r", file);
        expect(clientMock.uploadContent).toHaveBeenCalledWith(
            expect.any(File),
            expect.objectContaining({
                name: "photo.avif",
                type: "image/avif",
            }),
        );
        expect(sentContent(clientMock)).toMatchObject({
            msgtype: "m.image",
            body: "photo.avif",
            info: expect.objectContaining({
                mimetype: "image/avif",
            }),
        });
    });

    it("classifies .heic files with empty type as m.image", async () => {
        const clientMock = client();
        const file = new File(["heic-bytes"], "photo.heic", { type: "" });
        await sendFile("!r", file);
        expect(clientMock.uploadContent).toHaveBeenCalledWith(
            expect.any(File),
            expect.objectContaining({
                name: "photo.heic",
                type: "image/heic",
            }),
        );
        expect(sentContent(clientMock)).toMatchObject({
            msgtype: "m.image",
            body: "photo.heic",
            info: expect.objectContaining({
                mimetype: "image/heic",
            }),
        });
    });
});

describe("raw attachment downloads vs sanitized rendering", () => {
    const rawSvg =
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><stop></stop><rect width="1" height="1"/></svg>';

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it("fetchRawAttachment returns exact unmodified SVG bytes pinned to application/octet-stream", async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            new Response(rawSvg, {
                status: 200,
                headers: { "content-type": "image/svg+xml; charset=utf-8" },
            }),
        );
        vi.stubGlobal("fetch", fetchMock);

        const res = await fetchRawAttachment(
            "https://hs.example/_matrix/client/v1/media/download/hs.example/abc",
        );

        expect(res.mimetype).toBe("image/svg+xml; charset=utf-8");
        expect(res.blob.type).toBe("application/octet-stream");
        expect(await res.blob.text()).toBe(rawSvg);
        await expect(
            fetchRawAttachment("https://evil.example/_matrix/media/abc"),
        ).rejects.toThrow("Refusing to fetch a non-homeserver URL with auth");
    });

    it("fetchRawDecryptedAttachment decrypts exact unmodified SVG bytes pinned to application/octet-stream", async () => {
        const plaintext = new TextEncoder().encode(rawSvg);
        const { data, info } = await encryptAttachment(plaintext.buffer);
        const fetchMock = vi.fn().mockResolvedValue(
            new Response(data, {
                status: 200,
                headers: { "content-type": "application/octet-stream" },
            }),
        );
        vi.stubGlobal("fetch", fetchMock);

        const res = await fetchRawDecryptedAttachment(
            { ...info, url: "mxc://hs.example/enc123" },
            "image/svg+xml",
        );

        expect(res.mimetype).toBe("image/svg+xml");
        expect(res.blob.type).toBe("application/octet-stream");
        expect(await res.blob.text()).toBe(rawSvg);
    });

    it("fetchAttachmentBlob still sanitizes SVGs and keeps image/svg+xml for rendering", async () => {
        let renderedBlob: Blob | null = null;
        vi.spyOn(URL, "createObjectURL").mockImplementation(
            (obj: Blob | MediaSource) => {
                renderedBlob = obj as Blob;
                return "blob:rendered-svg";
            },
        );
        const fetchMock = vi.fn().mockResolvedValue(
            new Response(rawSvg, {
                status: 200,
                headers: { "content-type": "image/svg+xml" },
            }),
        );
        vi.stubGlobal("fetch", fetchMock);

        const url = await fetchAttachmentBlob(
            "https://hs.example/_matrix/client/v1/media/download/hs.example/abc",
        );

        expect(url).toBe("blob:rendered-svg");
        expect(renderedBlob).not.toBeNull();
        expect(renderedBlob!.type).toBe("image/svg+xml");
        const text = await renderedBlob!.text();
        expect(text).not.toContain("<script");
        expect(text).toContain("<rect");
    });
});
