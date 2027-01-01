import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync, mount, tick, unmount, type Component } from "svelte";
import { closeSheet, interfaceState } from "$lib/stores/interface.svelte";
import ConfirmDialog from "./ConfirmDialog.svelte";
import ConfirmFixture from "./ConfirmDialog.fixture.svelte";
import Fixture from "./phoneDialogs.fixture.svelte";

let instance: Record<string, unknown> | null = null;

beforeEach(() => {
    // jsdom has no Web Animations, which the sheet's transitions run on.
    Element.prototype.animate ??= () =>
        ({ cancel() {}, finished: Promise.resolve() }) as unknown as Animation;
});

afterEach(() => {
    if (instance) unmount(instance);
    instance = null;
    interfaceState.isMobile = false;
    document.body.replaceChildren();
});

async function render<Props extends Record<string, unknown>>(
    component: Component<Props>,
    props: Props,
) {
    instance = mount(component, { target: document.body, props });
    await tick();
    flushSync();
}

function button(text: string) {
    const found = [...document.querySelectorAll("button")].find(
        (b) => b.textContent?.trim() === text,
    );
    if (!found) throw new Error(`no button "${text}"`);
    return found;
}

function pressEnter(id: string) {
    const field = document.getElementById(id)!;
    field.focus();
    field.dispatchEvent(
        new KeyboardEvent("keydown", {
            key: "Enter",
            bubbles: true,
            cancelable: true,
        }),
    );
    flushSync();
}

describe("FormDialog", () => {
    it("submits on Enter from any field on desktop", async () => {
        const onEnter = vi.fn();
        await render(Fixture, { onEnter });

        pressEnter("name");

        expect(onEnter).toHaveBeenCalledOnce();
    });

    it("follows the key's label on phones instead of submitting", async () => {
        interfaceState.isMobile = true;
        const onEnter = vi.fn();
        await render(Fixture, { onEnter });

        pressEnter("name");
        expect(document.activeElement?.id).toBe("topic");

        pressEnter("topic");
        expect(document.activeElement).toBe(document.body);
        expect(onEnter).not.toHaveBeenCalled();
    });
});

describe("Select on phones", () => {
    it("shows the current option and reports the one picked in the sheet", async () => {
        interfaceState.isMobile = true;
        const onChoose = vi.fn();
        await render(Fixture, { onChoose });
        const field = button("Latest message");

        field.click();
        flushSync();
        button("Name").click();
        flushSync();
        await tick();

        expect(onChoose).toHaveBeenCalledExactlyOnceWith("name");
        expect(field.textContent?.trim()).toBe("Name");
    });
});

describe("ConfirmDialog", () => {
    const question = {
        title: 'Delete "Trail cats"?',
        message: "This deletes the pack and all of its images.",
        confirmLabel: "Delete pack",
        danger: true,
    };

    it.each([false, true])(
        "runs the action only when confirmed (phone: %s)",
        async (phone) => {
            interfaceState.isMobile = phone;
            const onConfirm = vi.fn();
            const onClose = vi.fn();
            await render(ConfirmDialog, { ...question, onConfirm, onClose });

            button("Cancel").click();
            expect(onClose).toHaveBeenCalledOnce();
            expect(onConfirm).not.toHaveBeenCalled();

            button("Delete pack").click();
            expect(onConfirm).toHaveBeenCalledOnce();
        },
    );

    it("closes on the back button without running the action", async () => {
        interfaceState.isMobile = true;
        const onConfirm = vi.fn();
        const onClose = vi.fn();
        await render(ConfirmDialog, { ...question, onConfirm, onClose });

        // AppShell's back button and Escape close the topmost slot
        closeSheet();

        expect(onClose).toHaveBeenCalledOnce();
        expect(onConfirm).not.toHaveBeenCalled();
    });
});

describe("ConfirmDialog about an item", () => {
    it("runs the action with the item, though closing clears it", async () => {
        const onDelete = vi.fn();
        await render(ConfirmFixture, { onDelete });
        button("Delete").click();
        flushSync();
        expect(onDelete).toHaveBeenCalledExactlyOnceWith("party");
        expect(document.body.textContent).not.toContain("Delete party?");
    });
});
