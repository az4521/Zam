import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync, mount, tick, unmount } from "svelte";

const names = vi.hoisted(() => ({ value: [] as string[] }));
const removeUserEmoteImage = vi.hoisted(() => vi.fn());
const renameUserEmote = vi.hoisted(() => vi.fn());

vi.mock("$lib/matrix/client", async (importOriginal) => ({
    ...(await importOriginal<typeof import("$lib/matrix/client")>()),
    getUserEmotePack: () =>
        names.value.map((shortcode) => ({
            shortcode,
            mxcUrl: `mxc://example.org/${shortcode}`,
            url: `https://example.org/${shortcode}`,
            canEmoji: true,
            canSticker: false,
        })),
    removeUserEmoteImage,
    renameUserEmote,
}));

import CustomPackSettings from "./CustomPackSettings.svelte";

let instance: Record<string, unknown> | null = null;

beforeEach(() => {
    // jsdom has no Web Animations, which the dialog's transitions run on.
    Element.prototype.animate ??= () =>
        ({ cancel() {}, finished: Promise.resolve() }) as unknown as Animation;
    removeUserEmoteImage.mockReset().mockResolvedValue(undefined);
    renameUserEmote.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
    if (instance) unmount(instance);
    instance = null;
    document.body.replaceChildren();
});

async function settle() {
    for (let i = 0; i < 4; i++) await tick();
    flushSync();
}

async function render(...value: string[]) {
    names.value = value;
    instance = mount(CustomPackSettings, {
        target: document.body,
        props: { kind: "emotes" },
    });
    await settle();
}

/** `named`, and as many others as it takes for the search field to show. */
const many = (...named: string[]) => [
    ...named,
    ...Array.from({ length: 15 }, (_, i) => `other${i}`),
];

const shown = () =>
    [...document.querySelectorAll(".setting-row p")]
        .map((p) => p.textContent?.trim() ?? "")
        .filter((text) => /^:.*:$/.test(text));

function press(label: string) {
    const found = [...document.querySelectorAll("button")].find(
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

describe("your own images", () => {
    it("can be searched once there are many", async () => {
        await render(...many("party_dog", "sad"));
        type(searchField()!, "party dog");
        expect(shown()).toEqual([":party_dog:"]);
        type(searchField()!, "zebra");
        expect(document.body.textContent).toContain("No results");
    });

    it("have no search field while there are few", async () => {
        await render("party", "sad");
        expect(searchField()).toBeNull();
    });

    it("stay in view when renamed during a search", async () => {
        await render(...many("party"));
        type(searchField()!, "party");
        press("Rename");
        const field = document.querySelector<HTMLInputElement>(
            'input[aria-label="Rename"]',
        )!;
        type(field, "fiesta");
        press("Save");
        await settle();
        expect(renameUserEmote).toHaveBeenCalledExactlyOnceWith(
            "party",
            "fiesta",
        );
        expect(shown()).toEqual([":fiesta:"]);
    });

    it("are only deleted after asking", async () => {
        await render("party", "sad");
        press("Remove image");
        expect(document.body.textContent).toContain('Delete ":party:"?');
        press("Cancel");
        await settle();
        expect(removeUserEmoteImage).not.toHaveBeenCalled();

        press("Remove image");
        press("Delete");
        await settle();
        expect(removeUserEmoteImage).toHaveBeenCalledExactlyOnceWith("party");
        expect(shown()).toEqual([":sad:"]);
    });
});
