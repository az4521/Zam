import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WidgetBundleRef } from "$lib/utils/widgetBundle";

const fetchDecryptedBytes = vi.fn();
vi.mock("$lib/matrix/client", () => ({}));
vi.mock("$lib/matrix/runtime", () => ({}));
vi.mock("$lib/stores/widgets.svelte", () => ({}));
vi.mock("$lib/matrix/media", () => ({ fetchDecryptedBytes }));

const { loadWidgetBundleHtml } = await import("./widgetState");

const bundle = (id: string, sha256 = id) =>
    ({
        file: {
            url: `mxc://x/${id}`,
            hashes: { sha256 },
            key: { k: "k" },
            iv: "iv",
        },
    }) as unknown as WidgetBundleRef;

describe("loadWidgetBundleHtml", () => {
    beforeEach(() => {
        fetchDecryptedBytes.mockReset();
        fetchDecryptedBytes.mockImplementation(
            async (file: { url: string }) =>
                new TextEncoder().encode(file.url).buffer,
        );
    });

    it("downloads a bundle once, and again when its file changed", async () => {
        expect(await loadWidgetBundleHtml(bundle("a"))).toBe("mxc://x/a");
        expect(await loadWidgetBundleHtml(bundle("a"))).toBe("mxc://x/a");
        expect(fetchDecryptedBytes).toHaveBeenCalledTimes(1);
        await loadWidgetBundleHtml(bundle("a", "new"));
        expect(fetchDecryptedBytes).toHaveBeenCalledTimes(2);
    });

    it("does not keep a failed download, and forgets the oldest", async () => {
        fetchDecryptedBytes.mockRejectedValueOnce(new Error("bad hash"));
        await expect(loadWidgetBundleHtml(bundle("f"))).rejects.toThrow();
        for (const id of ["f", "g", "h", "i", "j"])
            await loadWidgetBundleHtml(bundle(id));
        expect(fetchDecryptedBytes).toHaveBeenCalledTimes(6);
        await loadWidgetBundleHtml(bundle("j"));
        expect(fetchDecryptedBytes).toHaveBeenCalledTimes(6);
        await loadWidgetBundleHtml(bundle("f"));
        expect(fetchDecryptedBytes).toHaveBeenCalledTimes(7);
    });
});
