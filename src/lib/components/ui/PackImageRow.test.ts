import { afterEach, describe, expect, it, vi } from "vitest";
import { createRawSnippet, flushSync, mount, unmount } from "svelte";
import type { ComponentProps } from "svelte";
import PackImageRow from "./PackImageRow.svelte";

let instance: Record<string, unknown> | null = null;

afterEach(() => {
    if (instance) unmount(instance);
    instance = null;
    document.body.replaceChildren();
});

function render(renaming: boolean) {
    instance = mount(PackImageRow, {
        target: document.body,
        props: {
            image: {
                shortcode: "party",
                mxcUrl: "mxc://example.org/party",
                url: "https://example.org/party",
            },
            renaming,
            busy: false,
            onRename: vi.fn(),
            onCancelRename: vi.fn(),
            children: createRawSnippet(() => ({
                render: () => "<button>Remove</button>",
            })),
        } as unknown as ComponentProps<typeof PackImageRow>,
    });
    flushSync();
}

const buttons = () =>
    [...document.querySelectorAll("button")].map((b) => b.textContent?.trim());

describe("PackImageRow", () => {
    it("shows the name and the actions", () => {
        render(false);
        expect(document.body.textContent).toContain(":party:");
        expect(buttons()).toEqual(["Remove"]);
    });

    it("gives the field the row while renaming, and the phone keyboard no say in it", () => {
        render(true);
        const field = document.querySelector("input")!;
        expect(field.value).toBe("party");
        expect(document.activeElement).toBe(field);
        expect(field.getAttribute("autocapitalize")).toBe("off");
        expect(field.getAttribute("autocorrect")).toBe("off");
        // The actions left it too narrow to type in on phones.
        expect(buttons()).toEqual(["Save", "Cancel"]);
    });
});
