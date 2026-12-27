import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { client, fetchAttachmentBlob } = vi.hoisted(() => ({
    client: { homeserver: "https://hs.example" as string | null },
    fetchAttachmentBlob: vi.fn(),
}));

vi.mock("$lib/matrix/client", () => ({
    fetchSingleEvent: vi.fn(),
}));

// Mirrors media.ts: the download URL always sits on the signed-in homeserver,
// with the media's own server in the path.
vi.mock("$lib/matrix/media", () => ({
    fetchAttachmentBlob: (url: string) => fetchAttachmentBlob(url),
    fetchDecryptedAttachmentBlob: vi.fn(),
    mxcToHttp: (mxc: string, width = 0, height?: number, method = "crop") => {
        const m = /^mxc:\/\/([^/]+)\/([A-Za-z0-9_-]+)$/.exec(mxc);
        if (!client.homeserver || !m) return null;
        return width > 0
            ? `${client.homeserver}/_matrix/client/v1/media/thumbnail/${m[1]}/${m[2]}?width=${width}&height=${height ?? width}&method=${method}&animated=true`
            : `${client.homeserver}/_matrix/client/v1/media/download/${m[1]}/${m[2]}`;
    },
}));

import { fetchSingleEvent } from "$lib/matrix/client";
import { fetchDecryptedAttachmentBlob } from "$lib/matrix/media";
import {
    resolveEventFavouritePoster,
    resolveMediaPoster,
} from "./favouriteFile";
import { runSessionTeardown } from "$lib/utils/sessionCleanup";
import {
    eventFavouriteFile,
    favouriteFileName,
    favouriteTileUrl,
    filePlayAsGif,
    isMatrixMediaUrl,
    matrixMediaMxc,
    mediaUrlFavouriteFile,
    resolveEventFavouriteUrl,
    reusableMediaOfFile,
} from "./favouriteFile";

const HS_MEDIA =
    "https://hs.example/_matrix/client/v1/media/download/hs.example/AbC123";
const OTHER_MEDIA =
    "https://other.example/_matrix/media/v3/download/other.example/AbC123";

describe("favouriteTileUrl", () => {
    it("rewrites stored media URLs to this homeserver's authed path", () => {
        // A legacy media/v3 URL on another homeserver: the service worker
        // would not authenticate it, so it must not reach the <img> as is.
        expect(favouriteTileUrl(OTHER_MEDIA)).toBe(
            "https://hs.example/_matrix/client/v1/media/download/other.example/AbC123",
        );
        expect(favouriteTileUrl(HS_MEDIA)).toBe(HS_MEDIA);
    });

    it("rewrites a legacy thumbnail URL to this homeserver's authed thumbnail", () => {
        // An old Tenor favourite's tile, as stored.
        expect(
            favouriteTileUrl(
                "https://other.example/_matrix/media/v3/thumbnail/other.example/AbC123?width=800&height=600&method=scale",
            ),
        ).toBe(
            "https://hs.example/_matrix/client/v1/media/thumbnail/other.example/AbC123?width=800&height=600&method=scale&animated=true",
        );
        // An absurd or missing size falls back to a sane one.
        expect(
            favouriteTileUrl(
                "https://hs.example/_matrix/media/v3/thumbnail/hs.example/AbC123?width=99999",
            ),
        ).toBe(
            "https://hs.example/_matrix/client/v1/media/thumbnail/hs.example/AbC123?width=800&height=800&method=scale&animated=true",
        );
    });

    it("leaves non-Matrix URLs and empty values alone", () => {
        const tenor = "https://media.tenor.com/abc/tenor.gif";
        expect(favouriteTileUrl(tenor)).toBe(tenor);
        expect(favouriteTileUrl(undefined)).toBeUndefined();
        expect(favouriteTileUrl("")).toBe("");
    });
});

describe("matrixMediaMxc", () => {
    it("names the media in our own and in another homeserver's URL", () => {
        expect(matrixMediaMxc(HS_MEDIA)).toBe("mxc://hs.example/AbC123");
        expect(matrixMediaMxc(OTHER_MEDIA)).toBe("mxc://other.example/AbC123");
        expect(
            matrixMediaMxc(
                "https://other.example/matrix/_matrix/client/v1/media/download/other.example/AbC123",
            ),
        ).toBe("mxc://other.example/AbC123");
    });

    it("accepts an mxc uri directly", () => {
        expect(matrixMediaMxc("mxc://other.example/AbC123")).toBe(
            "mxc://other.example/AbC123",
        );
    });

    it("rejects non-media links and malformed media ids", () => {
        expect(matrixMediaMxc("https://klipy.com/gifs/cat")).toBeNull();
        expect(
            matrixMediaMxc(
                "https://hs.example/_matrix/client/v1/media/thumbnail/hs.example/AbC123",
            ),
        ).toBeNull();
        expect(
            matrixMediaMxc(
                "https://hs.example/_matrix/client/v1/media/download/hs.example/a%2Fb",
            ),
        ).toBeNull();
        expect(matrixMediaMxc("not a url")).toBeNull();
    });
});

describe("isMatrixMediaUrl", () => {
    afterEach(() => {
        client.homeserver = "https://hs.example";
    });

    it("accepts Matrix media from any homeserver", () => {
        expect(isMatrixMediaUrl(HS_MEDIA)).toBe(true);
        expect(isMatrixMediaUrl(OTHER_MEDIA)).toBe(true);
        expect(isMatrixMediaUrl("mxc://other.example/AbC123")).toBe(true);
    });

    it("rejects a plain link", () => {
        expect(isMatrixMediaUrl("https://klipy.com/gifs/cat")).toBe(false);
    });

    it("rejects everything when signed out", () => {
        client.homeserver = null;
        expect(isMatrixMediaUrl(HS_MEDIA)).toBe(false);
    });
});

describe("mediaUrlFavouriteFile", () => {
    beforeEach(() => {
        fetchAttachmentBlob.mockReset();
        (URL as unknown as { revokeObjectURL: unknown }).revokeObjectURL =
            vi.fn();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("fetches our own media and returns it as a GIF file", async () => {
        const blob = new Blob(["gif-bytes"], { type: "image/gif" });
        fetchAttachmentBlob.mockResolvedValue("blob:favourite");
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({ blob: async () => blob })),
        );

        const file = await mediaUrlFavouriteFile(HS_MEDIA);

        expect(fetchAttachmentBlob).toHaveBeenCalledWith(HS_MEDIA);
        expect(file?.name).toBe("favourite.gif");
        expect(file?.type).toBe("image/gif");
        expect(await file!.text()).toBe("gif-bytes");
        expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:favourite");
    });

    it("names a non-GIF favourite for its own type", async () => {
        fetchAttachmentBlob.mockResolvedValue("blob:png");
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({
                blob: async () => new Blob(["png"], { type: "image/png" }),
            })),
        );

        const file = await mediaUrlFavouriteFile(HS_MEDIA);

        expect(file?.name).toBe("favourite.png");
        expect(file?.type).toBe("image/png");
    });

    it("keeps the name a GIF was starred with, matched to its bytes", async () => {
        fetchAttachmentBlob.mockResolvedValue("blob:named");
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({
                blob: async () => new Blob(["gif"], { type: "image/gif" }),
            })),
        );

        const named = await mediaUrlFavouriteFile(
            HS_MEDIA,
            undefined,
            undefined,
            "holiday.gif",
        );
        const renamed = await mediaUrlFavouriteFile(
            HS_MEDIA,
            undefined,
            undefined,
            "holiday.png",
        );

        expect(named?.name).toBe("holiday.gif");
        expect(renamed?.name).toBe("holiday.gif");
    });

    it("treats untyped bytes as a GIF", async () => {
        fetchAttachmentBlob.mockResolvedValue("blob:untyped");
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({ blob: async () => new Blob(["x"]) })),
        );

        const file = await mediaUrlFavouriteFile(HS_MEDIA);

        expect(file?.name).toBe("favourite.gif");
        expect(file?.type).toBe("image/gif");
    });

    it("routes another homeserver's media through ours", async () => {
        fetchAttachmentBlob.mockResolvedValue("blob:foreign");
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({
                blob: async () => new Blob(["gif"], { type: "image/gif" }),
            })),
        );

        const file = await mediaUrlFavouriteFile(OTHER_MEDIA);

        expect(fetchAttachmentBlob).toHaveBeenCalledWith(
            "https://hs.example/_matrix/client/v1/media/download/other.example/AbC123",
        );
        expect(file?.type).toBe("image/gif");
    });

    it("never fetches a plain link", async () => {
        expect(
            await mediaUrlFavouriteFile("https://klipy.com/gifs/cat"),
        ).toBeNull();
        expect(fetchAttachmentBlob).not.toHaveBeenCalled();
    });
});

describe("mediaUrlFavouriteFile reuse", () => {
    beforeEach(() => {
        fetchAttachmentBlob.mockReset();
        fetchAttachmentBlob.mockResolvedValue("blob:reuse");
        (URL as unknown as { revokeObjectURL: unknown }).revokeObjectURL =
            vi.fn();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    const serveBlob = (blob: Blob) =>
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({ blob: async () => blob })),
        );

    it("keeps the media's mxc, the bytes' type and the stored size", async () => {
        serveBlob(new Blob(["png"], { type: "image/png" }));

        const file = await mediaUrlFavouriteFile(HS_MEDIA, 480, 270);

        expect(reusableMediaOfFile(file!)).toEqual({
            url: "mxc://hs.example/AbC123",
            info: { mimetype: "image/png", size: 3, w: 480, h: 270 },
        });
    });

    it("drops a stored size unless both sides are usable", async () => {
        serveBlob(new Blob(["gif"], { type: "image/gif" }));

        const file = await mediaUrlFavouriteFile(HS_MEDIA, "wide", 270);

        expect(reusableMediaOfFile(file!)?.info).toEqual({
            mimetype: "image/gif",
            size: 3,
        });
    });

    it("reuses a video, keeping a Matrix poster as its thumbnail", async () => {
        serveBlob(new Blob(["mp4"], { type: "video/mp4" }));

        const file = await mediaUrlFavouriteFile(
            HS_MEDIA,
            640,
            360,
            "clip.mp4",
            "https://hs.example/_matrix/client/v1/media/download/hs.example/Poster1",
        );

        expect(file?.name).toBe("clip.mp4");
        expect(reusableMediaOfFile(file!)).toEqual({
            url: "mxc://hs.example/AbC123",
            info: {
                mimetype: "video/mp4",
                size: 3,
                w: 640,
                h: 360,
                thumbnail_url: "mxc://hs.example/Poster1",
            },
        });
    });

    it("drops a poster that is not Matrix media", async () => {
        serveBlob(new Blob(["mp4"], { type: "video/mp4" }));

        const file = await mediaUrlFavouriteFile(
            HS_MEDIA,
            undefined,
            undefined,
            undefined,
            "https://evil.example/poster.jpg",
        );

        expect(reusableMediaOfFile(file!)?.info).toEqual({
            mimetype: "video/mp4",
            size: 3,
        });
        expect(filePlayAsGif(file!)).toBe(false);
    });

    it("preserves GIFV flags and filePlayAsGif when playAsGif is true on video", async () => {
        serveBlob(new Blob(["webm"], { type: "video/webm" }));

        const file = await mediaUrlFavouriteFile(
            HS_MEDIA,
            320,
            240,
            "loop.webm",
            undefined,
            true,
        );

        expect(filePlayAsGif(file!)).toBe(true);
        expect(reusableMediaOfFile(file!)?.info).toEqual({
            mimetype: "video/webm",
            size: 4,
            w: 320,
            h: 240,
            "fi.mau.gif": true,
            "fi.mau.loop": true,
            "fi.mau.autoplay": true,
            "fi.mau.hide_controls": true,
            "fi.mau.no_audio": true,
        });
    });

    it("reuses nothing for bytes that are not an image", async () => {
        serveBlob(new Blob(["x"]));

        const file = await mediaUrlFavouriteFile(HS_MEDIA, 480, 270);

        expect(file).not.toBeNull();
        expect(reusableMediaOfFile(file!)).toBeUndefined();
    });
});

describe("favouriteFileName", () => {
    it("keeps a usable name whose extension already matches", () => {
        expect(favouriteFileName("cat.gif", "image/gif")).toBe("cat.gif");
        expect(favouriteFileName("photo.jpeg", "image/jpeg")).toBe(
            "photo.jpeg",
        );
        expect(favouriteFileName("my cat.GIF", "image/gif")).toBe("my cat.GIF");
    });

    it("replaces a wrong extension with the bytes' own", () => {
        expect(favouriteFileName("cat.png", "image/gif")).toBe("cat.gif");
        expect(favouriteFileName("cat.gif", "image/webp")).toBe("cat.webp");
    });

    it("adds the bytes' extension to a name without one", () => {
        expect(favouriteFileName("cat", "image/webp")).toBe("cat.webp");
    });

    it("keeps a name whose type it cannot name", () => {
        expect(favouriteFileName("notes.txt", "application/x-thing")).toBe(
            "notes.txt",
        );
    });

    it("removes path separators and control characters", () => {
        expect(favouriteFileName("../../etc/cat.gif", "image/gif")).toBe(
            "....etccat.gif",
        );
        expect(favouriteFileName("a\\b\u0007c.gif", "image/gif")).toBe(
            "abc.gif",
        );
    });

    it("caps the length, keeping the extension", () => {
        const long = favouriteFileName(`${"a".repeat(300)}.gif`, "image/gif");
        expect(long).toHaveLength(255);
        expect(long.endsWith(".gif")).toBe(true);

        const longPng = favouriteFileName("a".repeat(300), "image/png");
        expect(longPng).toHaveLength(255);
        expect(longPng.endsWith(".png")).toBe(true);
    });

    it("falls back to favourite with the bytes' extension when unusable", () => {
        expect(favouriteFileName(undefined, "image/png")).toBe("favourite.png");
        expect(favouriteFileName(42, "image/png")).toBe("favourite.png");
        expect(favouriteFileName("   ", "image/png")).toBe("favourite.png");
        expect(favouriteFileName("///", "image/png")).toBe("favourite.png");
        expect(favouriteFileName("..", "image/png")).toBe("favourite.png");
        expect(favouriteFileName(".png", "image/gif")).toBe("favourite.gif");
    });
});

describe("eventFavouriteFile name", () => {
    const cleanFile = {
        url: "mxc://hs.example/NameFile",
        key: { kty: "oct", alg: "A256CTR", k: "KEYBYTES", ext: true },
        iv: "IVBYTES",
        hashes: { sha256: "HASH" },
        v: "v2",
    };

    beforeEach(() => {
        vi.mocked(fetchDecryptedAttachmentBlob).mockResolvedValue("blob:name");
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({
                blob: async () => new Blob(["png"], { type: "image/png" }),
            })),
        );
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    const source = (eventId: string) => ({
        roomId: "!room:hs.example",
        eventId,
    });

    it("takes the name from the filename of a captioned event", async () => {
        vi.mocked(fetchSingleEvent).mockResolvedValueOnce({
            getContent: () => ({
                msgtype: "m.image",
                file: cleanFile,
                info: { mimetype: "image/png" },
                filename: "holiday.png",
                body: "look at this",
            }),
        } as never);

        const file = await eventFavouriteFile(source("$captioned"));

        expect(file?.name).toBe("holiday.png");
    });

    it("takes the name from the body of an uncaptioned event", async () => {
        vi.mocked(fetchSingleEvent).mockResolvedValueOnce({
            getContent: () => ({
                msgtype: "m.image",
                file: cleanFile,
                info: { mimetype: "image/png" },
                body: "party.png",
            }),
        } as never);

        const file = await eventFavouriteFile(source("$uncaptioned"));

        expect(file?.name).toBe("party.png");
    });

    it("sanitises a hostile name and falls back when there is none", async () => {
        vi.mocked(fetchSingleEvent)
            .mockResolvedValueOnce({
                getContent: () => ({
                    file: cleanFile,
                    info: { mimetype: "image/png" },
                    body: "../../secret/x.png",
                }),
            } as never)
            .mockResolvedValueOnce({
                getContent: () => ({
                    file: cleanFile,
                    info: { mimetype: "image/png" },
                    body: 7,
                }),
            } as never);

        expect((await eventFavouriteFile(source("$hostile")))?.name).toBe(
            "....secretx.png",
        );
        expect((await eventFavouriteFile(source("$nameless")))?.name).toBe(
            "favourite.png",
        );
    });
});

describe("eventFavouriteFile reuse", () => {
    // Each test uses its own event id: resolved events are cached per id.
    const source = (eventId: string) => ({
        roomId: "!room:hs.example",
        eventId,
    });
    const cleanFile = {
        url: "mxc://hs.example/Enc123",
        key: { kty: "oct", alg: "A256CTR", k: "KEYBYTES", ext: true },
        iv: "IVBYTES",
        hashes: { sha256: "HASH" },
        v: "v2",
    };
    const goodInfo = {
        mimetype: "image/png",
        size: 99,
        w: 40,
        h: 30,
        thumbnail_file: { ...cleanFile, url: "mxc://hs.example/Thumb1" },
        thumbnail_info: { mimetype: "image/jpeg", w: 20, h: 15, size: 5 },
    };

    beforeEach(() => {
        vi.mocked(fetchDecryptedAttachmentBlob).mockResolvedValue("blob:event");
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({
                blob: async () => new Blob(["png"], { type: "image/png" }),
            })),
        );
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    const givenEvent = (eventId: string, content: unknown) =>
        vi
            .mocked(fetchSingleEvent)
            .mockResolvedValueOnce({ getContent: () => content } as never);

    it("keeps the event's encrypted media for reuse", async () => {
        givenEvent("$good", {
            msgtype: "m.image",
            file: cleanFile,
            info: goodInfo,
        });

        const file = await eventFavouriteFile(source("$good"));

        expect(reusableMediaOfFile(file!)).toEqual({
            file: cleanFile,
            info: {
                mimetype: "image/png",
                size: 99,
                w: 40,
                h: 30,
                thumbnail_file: {
                    ...cleanFile,
                    url: "mxc://hs.example/Thumb1",
                },
                thumbnail_info: {
                    mimetype: "image/jpeg",
                    w: 20,
                    h: 15,
                    size: 5,
                },
            },
        });
    });

    it("keeps an encrypted video with its duration", async () => {
        givenEvent("$video", {
            msgtype: "m.video",
            file: cleanFile,
            info: { mimetype: "video/mp4", size: 99, duration: 1234.4 },
        });

        const file = await eventFavouriteFile(source("$video"));

        expect(reusableMediaOfFile(file!)).toEqual({
            file: cleanFile,
            info: { mimetype: "video/mp4", size: 99, duration: 1234 },
        });
        expect(filePlayAsGif(file!)).toBe(false);
    });

    it("preserves fi.mau.* GIFV flags and filePlayAsGif on encrypted GIF videos", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({
                blob: async () => new Blob(["webm"], { type: "video/webm" }),
            })),
        );
        givenEvent("$gifv", {
            msgtype: "m.video",
            file: cleanFile,
            info: {
                mimetype: "video/webm",
                size: 99,
                "fi.mau.gif": true,
                "fi.mau.loop": true,
                "fi.mau.autoplay": true,
                "fi.mau.hide_controls": true,
                "fi.mau.no_audio": true,
            },
        });

        const file = await eventFavouriteFile(source("$gifv"));

        expect(filePlayAsGif(file!)).toBe(true);
        expect(reusableMediaOfFile(file!)).toEqual({
            file: cleanFile,
            info: {
                mimetype: "video/webm",
                size: 99,
                "fi.mau.gif": true,
                "fi.mau.loop": true,
                "fi.mau.autoplay": true,
                "fi.mau.hide_controls": true,
                "fi.mau.no_audio": true,
            },
        });
    });

    it("copies only the fields a decryption needs", async () => {
        givenEvent("$extra", {
            file: {
                ...cleanFile,
                key: { ...cleanFile.key, key_ops: ["decrypt"], evil: "x" },
                extra: "x",
            },
            info: goodInfo,
        });

        const file = await eventFavouriteFile(source("$extra"));

        const reuse = reusableMediaOfFile(file!);
        expect(reuse?.file).toEqual(cleanFile);
        expect(reuse?.file?.key).not.toHaveProperty("key_ops");
    });

    it("keeps only the usable parts of a malformed info", async () => {
        givenEvent("$badinfo", {
            file: cleanFile,
            info: {
                mimetype: "image/png",
                size: "99",
                w: -4,
                h: 30,
                thumbnail_file: "nope",
                thumbnail_info: ["nope"],
            },
        });

        const file = await eventFavouriteFile(source("$badinfo"));

        expect(reusableMediaOfFile(file!)).toEqual({
            file: cleanFile,
            info: { mimetype: "image/png", h: 30 },
        });
    });

    it("reuses nothing when the file's url is not an mxc", async () => {
        givenEvent("$badurl", {
            file: { ...cleanFile, url: "https://evil.example/x" },
            info: goodInfo,
        });

        const file = await eventFavouriteFile(source("$badurl"));

        expect(file).not.toBeNull();
        expect(reusableMediaOfFile(file!)).toBeUndefined();
    });

    it("reuses nothing when the decryption key or iv is missing", async () => {
        givenEvent("$nokey", {
            file: { ...cleanFile, key: { alg: "A256CTR" } },
            info: goodInfo,
        });
        givenEvent("$noiv", {
            file: { ...cleanFile, iv: undefined },
            info: goodInfo,
        });

        expect(
            reusableMediaOfFile((await eventFavouriteFile(source("$nokey")))!),
        ).toBeUndefined();
        expect(
            reusableMediaOfFile((await eventFavouriteFile(source("$noiv")))!),
        ).toBeUndefined();
    });

    it("reuses nothing for media that is not an image or a video", async () => {
        givenEvent("$audio", {
            file: cleanFile,
            info: { ...goodInfo, mimetype: "audio/ogg" },
        });

        const file = await eventFavouriteFile(source("$audio"));

        expect(reusableMediaOfFile(file!)).toBeUndefined();
    });
});

describe("resolveEventFavouriteUrl cache bounds", () => {
    const cleanFile = {
        url: "mxc://hs.example/Evict",
        key: { kty: "oct", alg: "A256CTR", k: "KEYBYTES", ext: true },
        iv: "IVBYTES",
        hashes: { sha256: "HASH" },
        v: "v2",
    };

    const source = (eventId: string) => ({
        roomId: "!evict:hs.example",
        eventId,
    });

    beforeEach(() => {
        runSessionTeardown();
        vi.mocked(fetchSingleEvent).mockReset();
        vi.mocked(fetchDecryptedAttachmentBlob).mockReset();
        (URL as unknown as { revokeObjectURL: unknown }).revokeObjectURL =
            vi.fn();
    });

    afterEach(() => {
        runSessionTeardown();
    });

    it("evicts least recently used entries past the count cap and revokes their URLs", async () => {
        let seq = 0;
        vi.mocked(fetchSingleEvent).mockImplementation(
            async () =>
                ({
                    getContent: () => ({
                        file: cleanFile,
                        info: { mimetype: "image/gif", size: 100 },
                    }),
                }) as never,
        );
        vi.mocked(fetchDecryptedAttachmentBlob).mockImplementation(
            async () => `blob:fav-${++seq}`,
        );

        const first = await resolveEventFavouriteUrl(source("$fav0"));
        const second = await resolveEventFavouriteUrl(source("$fav1"));
        // Touch $fav0 so $fav1 becomes the least recently used entry.
        expect(await resolveEventFavouriteUrl(source("$fav0"))).toBe(first);

        for (let i = 2; i <= 32; i++) {
            await resolveEventFavouriteUrl(source(`$fav${i}`));
        }

        expect(URL.revokeObjectURL).toHaveBeenCalledWith(second);
        expect(URL.revokeObjectURL).not.toHaveBeenCalledWith(first);
    });

    it("evicts entries over the byte budget and revokes all URLs on session teardown", async () => {
        let seq = 0;
        vi.mocked(fetchSingleEvent).mockImplementation(
            async () =>
                ({
                    getContent: () => ({
                        file: cleanFile,
                        info: { mimetype: "video/mp4", size: 30 * 1024 * 1024 },
                    }),
                }) as never,
        );
        vi.mocked(fetchDecryptedAttachmentBlob).mockImplementation(
            async () => `blob:big-${++seq}`,
        );

        const a = await resolveEventFavouriteUrl(source("$bigA"));
        const b = await resolveEventFavouriteUrl(source("$bigB"));
        expect(URL.revokeObjectURL).toHaveBeenCalledWith(a);
        expect(URL.revokeObjectURL).not.toHaveBeenCalledWith(b);

        runSessionTeardown();
        expect(URL.revokeObjectURL).toHaveBeenCalledWith(b);
    });
});

describe("posters of favourite videos", () => {
    const src = { roomId: "!room:hs.example", eventId: "$poster" };
    const thumb = {
        url: "mxc://hs.example/thumb",
        key: { k: "k", kty: "oct", alg: "A256CTR", ext: true, key_ops: [] },
        iv: "iv",
        hashes: { sha256: "h" },
        v: "v2",
    };
    it("decrypts the thumbnail, never the video itself", async () => {
        vi.mocked(fetchSingleEvent).mockResolvedValueOnce({
            getContent: () => ({
                file: { ...thumb, url: "mxc://hs.example/video" },
                info: {
                    thumbnail_file: thumb,
                    thumbnail_info: { mimetype: "image/webp" },
                },
            }),
        } as never);
        vi.mocked(fetchDecryptedAttachmentBlob).mockResolvedValueOnce(
            "blob:poster",
        );
        expect(await resolveEventFavouritePoster(src)).toBe("blob:poster");
        const [file, mime] = vi
            .mocked(fetchDecryptedAttachmentBlob)
            .mock.calls.at(-1)!;
        expect(file.url).toBe("mxc://hs.example/thumb");
        expect(mime).toBe("image/webp");
    });
    it("gives null for a video without one, and for a poster that is not Matrix media", async () => {
        vi.mocked(fetchSingleEvent).mockResolvedValueOnce({
            getContent: () => ({ file: thumb, info: {} }),
        } as never);
        expect(await resolveEventFavouritePoster(src)).toBeNull();
        expect(await resolveMediaPoster("")).toBeNull();
        expect(await resolveMediaPoster("https://x.example/a.jpg")).toBeNull();
    });
});
