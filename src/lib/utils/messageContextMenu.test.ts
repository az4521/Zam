import { describe, expect, it } from "vitest";
import {
    classifyContextTarget,
    hasTextSelection,
    shouldOpenWebMessageMenu,
} from "./messageContextMenu";

const plain = {
    shiftKey: false,
    hasSelection: false,
    inLink: false,
    inMedia: false,
    inEditable: false,
};

describe("shouldOpenWebMessageMenu", () => {
    it("opens on a plain right-click", () => {
        expect(shouldOpenWebMessageMenu(plain)).toBe(true);
    });

    it.each([
        ["shift held", { shiftKey: true }],
        ["text selected", { hasSelection: true }],
        ["link", { inLink: true }],
        ["media", { inMedia: true }],
        ["editable", { inEditable: true }],
    ])("keeps the native menu for %s", (_name, override) => {
        expect(shouldOpenWebMessageMenu({ ...plain, ...override })).toBe(false);
    });
});

describe("hasTextSelection", () => {
    it("is false for null and collapsed selections", () => {
        expect(hasTextSelection(null)).toBe(false);
        expect(
            hasTextSelection({
                isCollapsed: true,
                toString: () => "",
            } as unknown as Selection),
        ).toBe(false);
    });

    it("is false for a non-collapsed selection of only whitespace", () => {
        expect(
            hasTextSelection({
                isCollapsed: false,
                toString: () => "  \n",
            } as unknown as Selection),
        ).toBe(false);
    });

    it("is true for a non-collapsed selection with text", () => {
        expect(
            hasTextSelection({
                isCollapsed: false,
                toString: () => "hello",
            } as unknown as Selection),
        ).toBe(true);
    });
});

describe("classifyContextTarget", () => {
    it("classifies a link", () => {
        const root = document.createElement("div");
        root.innerHTML = '<p><a href="https://example.org">x</a></p>';
        const a = root.querySelector("a")!;
        expect(classifyContextTarget(a)).toMatchObject({
            inLink: true,
            inMedia: false,
            inEditable: false,
        });
    });

    it("ignores an <a> without href", () => {
        const root = document.createElement("div");
        root.innerHTML = "<a>x</a>";
        expect(classifyContextTarget(root.querySelector("a"))).toMatchObject({
            inLink: false,
        });
    });

    it("classifies media", () => {
        const root = document.createElement("div");
        root.innerHTML = '<img alt="x" src="a.png">';
        expect(classifyContextTarget(root.querySelector("img"))).toMatchObject({
            inMedia: true,
        });
    });

    it("classifies editable and contenteditable descendants", () => {
        const root = document.createElement("div");
        root.innerHTML =
            '<div contenteditable="true"><span>t</span></div><div contenteditable="false"><b>n</b></div>';
        expect(classifyContextTarget(root.querySelector("span"))).toMatchObject(
            { inEditable: true },
        );
        expect(classifyContextTarget(root.querySelector("b"))).toMatchObject({
            inEditable: false,
        });
    });

    it("returns all false for a null target", () => {
        expect(classifyContextTarget(null)).toEqual({
            inLink: false,
            inMedia: false,
            inEditable: false,
        });
    });
});
