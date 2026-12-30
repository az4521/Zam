import { beforeEach, describe, expect, it, vi } from "vitest";

const getUrlPreview = vi.fn();
const fetchGifEmbed = vi.fn();
vi.mock("$lib/matrix/client", () => ({ getUrlPreview }));
vi.mock("$lib/stores/plugins.svelte", () => ({
    pluginRegistry: { previewUrlTransforms: [] },
}));
let replace = (url: string) => url;
vi.mock("$lib/plugins/outgoingTransforms", () => ({
    applyPreviewUrlTransforms: (url: string) => replace(url),
}));
vi.mock("$lib/utils/gifEmbed", async (orig) => ({
    ...(await orig<typeof import("$lib/utils/gifEmbed")>()),
    fetchGifEmbed,
}));

const { fetchLinkPreview } = await import("$lib/utils/linkPreviewFetch");

const TENOR = "https://tenor.com/view/cat-meme-gif-25804931";
const HS_IMAGE = "https://hs.example/_matrix/client/v1/media/download/a/b";
const SITE_IMAGE = `${TENOR}.gif`;

describe("fetchLinkPreview", () => {
    beforeEach(() => {
        getUrlPreview.mockReset();
        fetchGifEmbed.mockReset();
        replace = (url) => url;
    });

    it("asks for a plugin's replacement of a GIF-site link first", async () => {
        replace = (url) => url.replace("tenor.com", "mirror.example");
        getUrlPreview.mockResolvedValue({ title: "Cat", imageUrl: HS_IMAGE });
        const r = await fetchLinkPreview(TENOR, true);
        expect(getUrlPreview.mock.calls[0][0]).toBe(
            TENOR.replace("tenor.com", "mirror.example"),
        );
        expect(r.preview?.imageUrl).toBe(HS_IMAGE);
        expect(fetchGifEmbed).not.toHaveBeenCalled();
    });

    it("falls back to the GIF site when the replacement has no media", async () => {
        replace = (url) => url.replace("tenor.com", "mirror.example");
        getUrlPreview.mockResolvedValue({ title: "Cat" });
        fetchGifEmbed.mockResolvedValue({ imageUrl: SITE_IMAGE });
        const r = await fetchLinkPreview(TENOR, true);
        expect(r.preview?.imageUrl).toBe(SITE_IMAGE);
    });

    it("loads a GIF-site link from the site without asking the homeserver", async () => {
        fetchGifEmbed.mockResolvedValue({ imageUrl: SITE_IMAGE });
        const r = await fetchLinkPreview(TENOR, true);
        expect(r).toEqual({
            preview: { imageUrl: SITE_IMAGE },
            gifHostHeld: false,
        });
        expect(getUrlPreview).not.toHaveBeenCalled();
    });

    it("falls back to the homeserver when the site gives nothing", async () => {
        fetchGifEmbed.mockRejectedValue(new Error("down"));
        getUrlPreview.mockResolvedValue({ title: "Cat", imageUrl: HS_IMAGE });
        const r = await fetchLinkPreview(TENOR, true);
        expect(r.preview?.imageUrl).toBe(HS_IMAGE);
        expect(r.gifHostHeld).toBe(false);
    });

    it("never asks the site when embeds are not allowed", async () => {
        getUrlPreview.mockResolvedValue({ title: "Cat", imageUrl: HS_IMAGE });
        const r = await fetchLinkPreview(TENOR, false);
        expect(fetchGifEmbed).not.toHaveBeenCalled();
        expect(r).toMatchObject({ gifHostHeld: false });
        expect(r.preview?.imageUrl).toBe(HS_IMAGE);
    });

    it("holds a GIF-site link the homeserver has no media for", async () => {
        getUrlPreview.mockResolvedValue({ title: "Cat" });
        const r = await fetchLinkPreview(TENOR, false);
        expect(fetchGifEmbed).not.toHaveBeenCalled();
        expect(r.gifHostHeld).toBe(true);
    });

    it("asks only the homeserver for other links", async () => {
        getUrlPreview.mockResolvedValue({ title: "Page" });
        const r = await fetchLinkPreview("https://example.com/", true);
        expect(fetchGifEmbed).not.toHaveBeenCalled();
        expect(r).toEqual({ preview: { title: "Page" }, gifHostHeld: false });
    });

    it("passes the abort signal on to the homeserver request", async () => {
        getUrlPreview.mockResolvedValue({ title: "Page" });
        const ac = new AbortController();
        await fetchLinkPreview("https://example.com/", false, ac.signal);
        expect(getUrlPreview).toHaveBeenCalledWith(
            "https://example.com/",
            ac.signal,
        );
    });

    it("lets an abort reject instead of answering a miss", async () => {
        const abortError = new DOMException("Aborted", "AbortError");
        getUrlPreview.mockRejectedValue(abortError);
        const ac = new AbortController();
        ac.abort();
        await expect(
            fetchLinkPreview("https://example.com/", false, ac.signal),
        ).rejects.toMatchObject({ name: "AbortError" });
    });
});
