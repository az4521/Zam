import { describe, it, expect } from "vitest";
import {
    isEditableGestureTarget,
    isEditingSelectionActive,
    shouldStartSwipe,
} from "./gestureTarget";

function el(html: string): HTMLElement {
    const wrap = document.createElement("div");
    wrap.innerHTML = html;
    document.body.appendChild(wrap);
    return wrap.firstElementChild as HTMLElement;
}

describe("isEditableGestureTarget", () => {
    it("treats a contenteditable composer as editable, including its children", () => {
        const composer = el(
            '<div contenteditable="true"><span id="t">word</span></div>',
        );
        expect(isEditableGestureTarget(composer)).toBe(true);
        expect(isEditableGestureTarget(composer.querySelector("span"))).toBe(
            true,
        );
    });

    it("treats textarea and input as editable", () => {
        expect(isEditableGestureTarget(el("<textarea></textarea>"))).toBe(true);
        expect(isEditableGestureTarget(el("<input />"))).toBe(true);
    });

    it("does not treat a read-only contenteditable as editable", () => {
        expect(
            isEditableGestureTarget(el('<div contenteditable="false">x</div>')),
        ).toBe(false);
    });

    it("does not treat ordinary layout elements as editable", () => {
        expect(isEditableGestureTarget(el("<div>message row</div>"))).toBe(
            false,
        );
    });

    it("handles null and non-element targets", () => {
        expect(isEditableGestureTarget(null)).toBe(false);
        const text = el("<p>hi</p>").firstChild;
        expect(isEditableGestureTarget(text)).toBe(false);
    });
});

describe("isEditingSelectionActive", () => {
    it("is true only for a non-collapsed selection inside a focused editable", () => {
        const composer = el('<div contenteditable="true">abc</div>');
        expect(isEditingSelectionActive(composer, { isCollapsed: false })).toBe(
            true,
        );
        expect(isEditingSelectionActive(composer, { isCollapsed: true })).toBe(
            false,
        );
    });

    it("is false when focus is on a non-editable element or there is no selection", () => {
        const row = el("<div>row</div>");
        expect(isEditingSelectionActive(row, { isCollapsed: false })).toBe(
            false,
        );
        expect(isEditingSelectionActive(null, { isCollapsed: false })).toBe(
            false,
        );
        expect(isEditingSelectionActive(row, null)).toBe(false);
    });
});

describe("shouldStartSwipe", () => {
    it("refuses a touch that starts in the composer", () => {
        const composer = el('<div contenteditable="true">x</div>');
        expect(shouldStartSwipe(composer)).toBe(false);
    });

    it("allows a touch on a normal message row", () => {
        expect(shouldStartSwipe(el("<div>row</div>"))).toBe(true);
    });

    it("refuses everything while an editing selection drag is active", () => {
        expect(shouldStartSwipe(el("<div>row</div>"), true)).toBe(false);
    });
});
