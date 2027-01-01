import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { focusNextField, followEnterKeyHint } from "./enterKey";

let form: HTMLElement;

beforeEach(() => {
    form = document.createElement("div");
    form.innerHTML = `
        <input id="name" enterkeyhint="next">
        <input type="checkbox">
        <input id="topic" enterkeyhint="done">
        <input id="plain">`;
    document.body.append(form);
    form.addEventListener("keydown", focusNextField);
});

afterEach(() => form.remove());

function pressEnter(id: string, init: KeyboardEventInit = {}) {
    const field = document.getElementById(id)!;
    field.focus();
    const event = new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
        ...init,
    });
    field.dispatchEvent(event);
    return event;
}

describe("focusNextField", () => {
    it("moves to the next text field when the key says next", () => {
        const event = pressEnter("name");

        expect(document.activeElement?.id).toBe("topic");
        expect(event.defaultPrevented).toBe(true);
    });

    it("leaves the field when the key says done", () => {
        pressEnter("topic");

        expect(document.activeElement).toBe(document.body);
    });

    it("closes the keyboard when no field follows", () => {
        document.getElementById("topic")!.remove();
        document.getElementById("plain")!.remove();

        pressEnter("name");

        expect(document.activeElement).toBe(document.body);
    });

    it("leaves Enter alone when the field has no hint", () => {
        const event = pressEnter("plain");

        expect(document.activeElement?.id).toBe("plain");
        expect(event.defaultPrevented).toBe(false);
    });

    it("leaves Enter to the input method while it is composing", () => {
        pressEnter("name", { isComposing: true });

        expect(document.activeElement?.id).toBe("name");
    });
});

describe("followEnterKeyHint", () => {
    let page: HTMLElement;

    beforeEach(() => {
        form.remove();
        page = document.createElement("div");
        page.innerHTML = `
            <section>
                <input id="first" enterkeyhint="next">
                <input id="second" enterkeyhint="done">
            </section>
            <input id="elsewhere">
            <input id="search" enterkeyhint="search">
            <form><input id="keyword" enterkeyhint="done"></form>`;
        document.body.append(page);
        window.addEventListener("keydown", followEnterKeyHint);
    });

    afterEach(() => {
        window.removeEventListener("keydown", followEnterKeyHint);
        page.remove();
    });

    it("moves on within the section, without a handler on the section", () => {
        pressEnter("first");

        expect(document.activeElement?.id).toBe("second");
    });

    it("closes the keyboard after a search", () => {
        pressEnter("search");

        expect(document.activeElement).toBe(document.body);
    });

    it("lets a real form submit", () => {
        const event = pressEnter("keyword");

        expect(event.defaultPrevented).toBe(false);
        expect(document.activeElement?.id).toBe("keyword");
    });

    it("does nothing when the field handled Enter itself", () => {
        page.querySelector("#first")!.addEventListener("keydown", (event) =>
            event.preventDefault(),
        );

        pressEnter("first");

        expect(document.activeElement?.id).toBe("first");
    });
});
