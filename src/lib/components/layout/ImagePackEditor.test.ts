import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync, mount, tick, unmount } from "svelte";
import type { Room } from "matrix-js-sdk";
import type { CustomImagePack } from "$lib/matrix/client";

const packs = vi.hoisted(() => ({ value: [] as unknown[] }));
const removeRoomEmoteImage = vi.hoisted(() => vi.fn());
const renameRoomEmote = vi.hoisted(() => vi.fn());
const importImagesToUserPack = vi.hoisted(() => vi.fn());
const showErrorToast = vi.hoisted(() => vi.fn());

vi.mock("$lib/matrix/client", async (importOriginal) => ({
    ...(await importOriginal<typeof import("$lib/matrix/client")>()),
    getAvailableRoomEmotePacks: () => packs.value,
    getRoomStateAvatar: () => null,
    removeRoomEmoteImage,
    renameRoomEmote,
    importImagesToUserPack,
}));
vi.mock("$lib/stores/toasts.svelte", async (importOriginal) => ({
    ...(await importOriginal<typeof import("$lib/stores/toasts.svelte")>()),
    showErrorToast,
}));

import ImagePackEditor from "./ImagePackEditor.svelte";

const ROOM = "!emoji:example.org";
const room = { roomId: ROOM, name: "Emoji" } as unknown as Room;

function pack(names: string[], editable = true): CustomImagePack {
    return {
        id: `${ROOM}:main`,
        roomId: ROOM,
        stateKey: "main",
        name: "House set",
        sourceName: "Emoji",
        editable,
        images: names.map((shortcode) => ({
            shortcode,
            mxcUrl: `mxc://example.org/${shortcode}`,
            url: `https://example.org/${shortcode}`,
            usage: ["emoticon"],
            canEmoji: true,
            canSticker: false,
        })),
    } as CustomImagePack;
}

/** `named`, and as many others as it takes for the search field to show. */
const many = (...named: string[]) => [
    ...named,
    ...Array.from({ length: 15 }, (_, i) => `other${i}`),
];

let instance: Record<string, unknown> | null = null;

beforeEach(() => {
    // jsdom has no Web Animations, which the dialog's transitions run on.
    Element.prototype.animate ??= () =>
        ({ cancel() {}, finished: Promise.resolve() }) as unknown as Animation;
    removeRoomEmoteImage.mockReset().mockResolvedValue(undefined);
    renameRoomEmote.mockReset().mockResolvedValue(undefined);
    importImagesToUserPack.mockReset().mockResolvedValue([]);
    showErrorToast.mockReset();
});

afterEach(() => {
    if (instance) unmount(instance);
    instance = null;
    document.body.replaceChildren();
});

async function settle() {
    // the client call, then what follows it
    for (let i = 0; i < 4; i++) await tick();
    flushSync();
}

async function render(...value: CustomImagePack[]) {
    packs.value = value;
    instance = mount(ImagePackEditor, {
        target: document.body,
        props: { room, canEdit: true },
    });
    await settle();
}

const shown = () =>
    [...document.querySelectorAll(".setting-row p")]
        .map((p) => p.textContent?.trim() ?? "")
        .filter((text) => /^:.*:$/.test(text));

function row(name: string): HTMLElement {
    const found = [
        ...document.querySelectorAll<HTMLElement>(".setting-row"),
    ].find((r) =>
        [...r.querySelectorAll("p")].some(
            (p) => p.textContent?.trim() === `:${name}:`,
        ),
    );
    if (!found) throw new Error(`no emoji "${name}"`);
    return found;
}

function press(label: string, within: ParentNode = document) {
    const found = [...within.querySelectorAll("button")].find(
        (b) => b.textContent?.trim() === label || b.title === label,
    );
    if (!found) throw new Error(`no button "${label}"`);
    found.click();
    flushSync();
}

function type(field: HTMLInputElement, value: string) {
    field.value = value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    flushSync();
}

const searchField = () =>
    document.querySelector<HTMLInputElement>('input[type="search"]');

describe("searching a pack", () => {
    it("shows the images whose name contains the text", async () => {
        await render(pack(many("PartyCat", "party_dog", "sad")));
        type(searchField()!, "party");
        expect(shown()).toHaveLength(2);
        expect(shown()).toEqual(
            expect.arrayContaining([":PartyCat:", ":party_dog:"]),
        );

        type(searchField()!, "");
        expect(shown()).toHaveLength(18);
    });

    it("takes the name with its colons", async () => {
        await render(pack(many("sad")));
        type(searchField()!, ":sad:");
        expect(shown()).toEqual([":sad:"]);
    });

    it("says so when nothing matches", async () => {
        await render(pack(many()));
        type(searchField()!, "zebra");
        expect(shown()).toEqual([]);
        expect(document.body.textContent).toContain("No results");
    });

    it("leaves what the pack's own buttons do alone", async () => {
        await render(pack(many("party", "sad")));
        type(searchField()!, "party");
        press("Add to mine");
        await settle();
        expect(importImagesToUserPack.mock.calls[0][0]).toHaveLength(17);
    });

    it("isn't offered for a handful of images", async () => {
        await render(pack(["party", "sad"]));
        expect(searchField()).toBeNull();
    });
});

describe("deleting an image", () => {
    it("asks first, and keeps the image when told to", async () => {
        await render(pack(["party", "sad"]));
        press("Remove image", row("party"));
        expect(document.body.textContent).toContain('Delete ":party:"?');
        expect(removeRoomEmoteImage).not.toHaveBeenCalled();

        press("Cancel");
        await settle();
        expect(removeRoomEmoteImage).not.toHaveBeenCalled();
        expect(shown()).toEqual([":party:", ":sad:"]);
    });

    it("deletes the image that was asked about", async () => {
        await render(pack(["party", "sad"]));
        press("Remove image", row("party"));
        press("Delete");
        await settle();
        expect(removeRoomEmoteImage).toHaveBeenCalledExactlyOnceWith(
            ROOM,
            "main",
            "party",
        );
        expect(shown()).toEqual([":sad:"]);
    });

    it("isn't offered to someone who may not change the pack", async () => {
        await render(pack(["party"], false));
        expect(() => press("Remove image", row("party"))).toThrow();
        expect(() => press("Rename", row("party"))).toThrow();
    });
});

describe("renaming an image", () => {
    const nameField = () =>
        document.querySelector<HTMLInputElement>('input[aria-label="Rename"]');

    async function rename(from: string, to: string) {
        press("Rename", row(from));
        type(nameField()!, to);
        nameField()!.dispatchEvent(
            new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
        );
        await settle();
    }

    it("saves the new name", async () => {
        await render(pack(["party", "sad"]));
        await rename("party", ":fiesta:");
        expect(renameRoomEmote).toHaveBeenCalledExactlyOnceWith(
            ROOM,
            "main",
            "party",
            "fiesta",
        );
        expect(shown()).toContain(":fiesta:");
        expect(nameField()).toBeNull();
    });

    it("refuses a name that is taken", async () => {
        await render(pack(["party", "sad"]));
        await rename("party", "sad");
        expect(renameRoomEmote).not.toHaveBeenCalled();
        expect(showErrorToast).toHaveBeenCalledOnce();
        expect(nameField()).not.toBeNull();
    });

    it("refuses a taken name that the search hides", async () => {
        await render(pack(many("party", "sad")));
        type(searchField()!, "party");
        await rename("party", "sad");
        expect(renameRoomEmote).not.toHaveBeenCalled();
        expect(showErrorToast).toHaveBeenCalledOnce();
    });

    it("keeps the image in view until the next search", async () => {
        await render(pack(many("party", "sad")));
        type(searchField()!, "party");
        await rename("party", "fiesta");
        expect(shown()).toEqual([":fiesta:"]);

        type(searchField()!, "part");
        expect(shown()).toEqual([]);
    });

    it("puts the old name back when saving fails", async () => {
        renameRoomEmote.mockRejectedValue(new Error("offline"));
        await render(pack(["party", "sad"]));
        await rename("party", "fiesta");
        expect(showErrorToast).toHaveBeenCalledExactlyOnceWith("offline");
        expect(shown()).toEqual([":party:", ":sad:"]);
    });
});
