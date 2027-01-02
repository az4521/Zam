import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { mount, unmount, flushSync } from "svelte";
import { fromStore, writable } from "svelte/store";
import type { BundledPreview } from "$lib/utils/bundledPreview";

// Each decrypt waits until the test settles it.
const decrypts = vi.hoisted(
    () =>
        [] as { resolve: (blob: Blob) => void; reject: (err: Error) => void }[],
);

vi.mock("$lib/matrix/media", async (original) => ({
    ...(await original<object>()),
    mxcToHttp: (mxc: string) =>
        mxc.replace(
            "mxc://",
            "https://hs.example/_matrix/client/v1/media/download/",
        ),
    fetchDecryptedAttachment: () =>
        new Promise<Blob>((resolve, reject) => {
            decrypts.push({ resolve, reject });
        }),
}));

vi.mock("$lib/matrix/client", async (original) => ({
    ...(await original<object>()),
    getHomeserverBaseUrl: () => "https://hs.example",
}));

import LinkPreview from "./LinkPreview.svelte";
import { settingsState } from "$lib/stores/settings.svelte";
import { decryptedBlobs } from "$lib/utils/decryptedBlobCache";
import {
    learnedMediaSize,
    learnMediaPreview,
} from "$lib/utils/learnedMediaSize";

// Every row is near the viewport, so a preview loads at once.
class NearObserver {
    constructor(private cb: IntersectionObserverCallback) {}
    observe(el: Element) {
        this.cb(
            [{ isIntersecting: true, target: el } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
        );
    }
    unobserve() {}
    disconnect() {}
}

let made = 0;
/** A bundled preview with an encrypted 1200x630 picture of its own. */
function bundle(over: Partial<BundledPreview> = {}): BundledPreview {
    return {
        imageFile: {
            url: `mxc://hs.example/pic${++made}`,
            key: {
                kty: "oct",
                key_ops: ["decrypt"],
                alg: "A256CTR",
                k: "k",
                ext: true,
            },
            iv: "iv",
            hashes: { sha256: "h" },
            v: "v2",
        },
        imageType: "image/png",
        imageWidth: 1200,
        imageHeight: 630,
        ...over,
    };
}

describe("LinkPreview placeholders", () => {
    let host: HTMLElement;
    let instance: Record<string, unknown> | null = null;
    const message = writable<BundledPreview | null>(null);

    async function show(
        bundled: BundledPreview,
        url = "https://a.example/page",
    ) {
        message.set(bundled);
        const current = fromStore(message);
        instance = mount(LinkPreview, {
            target: host,
            props: {
                url,
                get bundled() {
                    return current.current;
                },
            },
        });
        // The row is watched from the next frame on.
        await new Promise(requestAnimationFrame);
        flushSync();
    }
    /** The box held for a picture that is still being decrypted. */
    const box = () => host.querySelector<HTMLElement>("[data-pending-image]");
    const boxSize = () => {
        const held = box()!.firstElementChild!;
        return [held.getAttribute("width"), held.getAttribute("height")];
    };
    const pictures = () =>
        [...host.querySelectorAll("img")].filter(
            (img) => !img.closest("[data-pending-image]"),
        );

    beforeEach(() => {
        vi.stubGlobal("IntersectionObserver", NearObserver);
        URL.createObjectURL = () => `blob:${made}`;
        URL.revokeObjectURL = () => {};
        settingsState.linkPreviewMedia = "all";
        decrypts.length = 0;
        host = document.createElement("div");
        document.body.appendChild(host);
    });
    afterEach(() => {
        if (instance) unmount(instance);
        instance = null;
        host.remove();
        decryptedBlobs.clear();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it("holds the picture's box while it decrypts", async () => {
        await show(bundle({ title: "A page" }));
        expect(boxSize()).toEqual(["480", "252"]);
        expect(pictures()).toHaveLength(0);

        decrypts[0].resolve(new Blob(["x"]));
        await vi.waitFor(() => expect(pictures()).toHaveLength(1));
        expect(pictures()[0].getAttribute("width")).toBe("480");
        expect(pictures()[0].getAttribute("height")).toBe("252");
        expect(box()).toBeNull();
    });

    it("shows a box for a preview with only a picture", async () => {
        await show(bundle());
        expect(boxSize()).toEqual(["512", "269"]);
        decrypts[0].resolve(new Blob(["x"]));
        await vi.waitFor(() => expect(pictures()).toHaveLength(1));
        expect(pictures()[0].getAttribute("width")).toBe("512");
        expect(box()).toBeNull();
    });

    it("holds the box of a GIF link, which shows its picture without text", async () => {
        settingsState.linkPreviewMedia = "proxied";
        await show(
            bundle({ title: "A GIF" }),
            "https://tenor.com/view/wave-123456",
        );
        expect(boxSize()).toEqual(["512", "269"]);
        expect(host.textContent).not.toContain("A GIF");
        decrypts[0].resolve(new Blob(["x"]));
        await vi.waitFor(() => expect(pictures()).toHaveLength(1));
        expect(pictures()[0].getAttribute("width")).toBe("512");
        expect(host.textContent).not.toContain("A GIF");
    });

    it("drops the box when decrypting fails", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
        await show(bundle({ title: "A page" }));
        expect(box()).not.toBeNull();
        decrypts[0].reject(new Error("bad hash"));
        await vi.waitFor(() => expect(box()).toBeNull());
        expect(pictures()).toHaveLength(0);
        expect(host.textContent).toContain("A page");
    });

    it("drops the box when the setting is tightened meanwhile", async () => {
        settingsState.linkPreviewMedia = "proxied";
        await show(bundle({ title: "A page" }));
        expect(box()).not.toBeNull();
        settingsState.linkPreviewMedia = "none";
        flushSync();
        expect(box()).toBeNull();
        decrypts[0].resolve(new Blob(["x"]));
        await Promise.resolve();
        flushSync();
        expect(pictures()).toHaveLength(0);
    });

    it("keeps the box of an edited message when the old picture fails", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        await show(bundle({ title: "Before" }));
        message.set(bundle({ title: "After" }));
        flushSync();
        decrypts[0].reject(new Error("bad hash"));
        await vi.waitFor(() => expect(warn).toHaveBeenCalled());
        flushSync();
        expect(host.textContent).toContain("After");
        expect(box()).not.toBeNull();
    });

    it("shows a picture decrypted before at once, also after an edit", async () => {
        const first = bundle({ title: "Before" });
        decryptedBlobs.cache(first.imageFile!.url, new Blob(["x"]));
        await show(first);
        expect(box()).toBeNull();
        expect(pictures()).toHaveLength(1);
        message.set({ ...first, title: "After" });
        flushSync();
        expect(host.textContent).toContain("After");
        expect(pictures()).toHaveLength(1);
        expect(decrypts).toHaveLength(0);
    });

    it("remembers a decrypted picture and draws its kept copy next time", async () => {
        const page = bundle({ title: "A page" });
        const mxc = page.imageFile!.url;
        await show(page);
        expect(host.innerHTML).not.toContain("data:image/bmp");
        decrypts[0].resolve(new Blob(["x"]));
        await vi.waitFor(() => expect(pictures()).toHaveLength(1));
        const img = pictures()[0];
        Object.defineProperty(img, "naturalWidth", { value: 1200 });
        Object.defineProperty(img, "naturalHeight", { value: 630 });
        img.dispatchEvent(new Event("load"));
        expect(learnedMediaSize(mxc)).toEqual({ width: 1200, height: 630 });

        // jsdom has no canvas to take the copy from.
        learnMediaPreview(mxc, 1200, 630, "1x1:AAAA");
        unmount(instance!);
        decryptedBlobs.clear();
        await show(page);
        expect(box()!.outerHTML).toContain("data:image/bmp");
    });

    it("an Instagram play card keeps its shape while its poster decrypts", async () => {
        await show(
            bundle({ title: "A post" }),
            "https://www.instagram.com/p/abc123/",
        );
        const button = () => host.querySelector("button")!;
        expect(button().className).toContain("aspect-[4/5]");
        decrypts[0].resolve(new Blob(["x"]));
        await vi.waitFor(() => expect(pictures()).toHaveLength(1));
        expect(button().className).toContain("aspect-[4/5]");
        expect(button().className).not.toContain("h-28");
    });

    it("a picture the browser loads itself is not hidden while it loads", async () => {
        await show(
            bundle({
                title: "A page",
                imageFile: undefined,
                imageMxc: "mxc://hs.example/plain",
            }),
        );
        const [img] = pictures();
        expect(img.getAttribute("src")).toMatch(/^https:/);
        expect(img.classList.contains("embed-pending")).toBe(false);
        // No broken-image icon or title text in its place.
        expect(img.getAttribute("alt")).toBe("");
    });
});
