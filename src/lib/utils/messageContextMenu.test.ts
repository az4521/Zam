import { describe, expect, it } from "vitest";
import {
    classifyContextTarget,
    hasTextSelection,
    linkHrefOf,
    noteMenuRightDismiss,
    shouldOpenWebMessageMenu,
    takeMenuRightDismiss,
} from "./messageContextMenu";

function bodyWith(html: string): HTMLElement {
    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);
    return host;
}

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

describe("shouldOpenWebMessageMenu on desktop", () => {
    const desktop = { ...plain, desktop: true };
    it.each([
        ["link", { inLink: true }],
        ["media", { inMedia: true }],
    ])("opens Zam's menu on a %s", (_name, override) => {
        expect(shouldOpenWebMessageMenu({ ...desktop, ...override })).toBe(
            true,
        );
    });

    it.each([
        ["shift held", { shiftKey: true }],
        ["text selected", { hasSelection: true }],
        ["editable", { inEditable: true }],
    ])("keeps the native menu for %s", (_name, override) => {
        expect(shouldOpenWebMessageMenu({ ...desktop, ...override })).toBe(
            false,
        );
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

describe("linkHrefOf", () => {
    it("is null for a missing target or one that is not on a link", () => {
        expect(linkHrefOf(null)).toBeNull();
        const row = bodyWith("<p>plain text</p>");
        expect(linkHrefOf(row.querySelector("p"))).toBeNull();
        row.remove();
    });

    it("returns the href of the link the target is on", () => {
        const row = bodyWith(
            '<p><a href="https://example.org/a?b=1">example</a></p>',
        );
        expect(linkHrefOf(row.querySelector("a"))).toBe(
            "https://example.org/a?b=1",
        );
        row.remove();
    });

    it("finds the link when the target is nested inside it", () => {
        const row = bodyWith(
            '<a href="https://example.org/x"><strong>bold</strong></a>',
        );
        expect(linkHrefOf(row.querySelector("strong"))).toBe(
            "https://example.org/x",
        );
        row.remove();
    });

    it("ignores an anchor without an href", () => {
        const row = bodyWith('<a name="top">anchor</a>');
        expect(linkHrefOf(row.querySelector("a"))).toBeNull();
        row.remove();
    });

    it("resolves a relative href against the document", () => {
        const row = bodyWith('<a href="/rooms/here">room</a>');
        expect(linkHrefOf(row.querySelector("a"))).toBe(
            new URL("/rooms/here", document.baseURI).href,
        );
        row.remove();
    });
});

describe("takeMenuRightDismiss", () => {
    it("is false with no note", () => {
        expect(takeMenuRightDismiss(5000)).toBe(false);
    });

    it("is true once right after a note, then cleared", () => {
        noteMenuRightDismiss(1000);
        expect(takeMenuRightDismiss(1200)).toBe(true);
        expect(takeMenuRightDismiss(1300)).toBe(false);
    });

    it("is false once the note is stale", () => {
        noteMenuRightDismiss(1000);
        expect(takeMenuRightDismiss(2500)).toBe(false);
    });
});
