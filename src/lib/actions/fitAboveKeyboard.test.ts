import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fitAboveKeyboard } from "./fitAboveKeyboard";

const SCREEN_HEIGHT = 800;

let viewport: EventTarget & {
    height: number;
    offsetTop: number;
    scale: number;
};
let app: HTMLElement;
let field: HTMLTextAreaElement;
let action: ReturnType<typeof fitAboveKeyboard>;

function resizeTo(height: number, offsetTop = 0) {
    Object.assign(viewport, { height, offsetTop });
    viewport.dispatchEvent(new Event("resize"));
}

beforeEach(() => {
    vi.useFakeTimers();
    viewport = Object.assign(new EventTarget(), {
        height: SCREEN_HEIGHT,
        offsetTop: 0,
        scale: 1,
    });
    vi.stubGlobal("innerHeight", SCREEN_HEIGHT);
    vi.stubGlobal("visualViewport", viewport);
    vi.stubGlobal("scrollTo", vi.fn());
    app = document.createElement("div");
    field = document.createElement("textarea");
    app.append(field);
    document.body.append(app);
    action = fitAboveKeyboard(app);
});

afterEach(() => {
    action?.destroy();
    app.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

const isFitted = () => app.hasAttribute("data-keyboard-open");

describe("fitAboveKeyboard", () => {
    it("takes up the area above the keyboard, wherever iOS slid the page", () => {
        field.focus();
        resizeTo(450, 200);
        expect(app.style.top).toBe("200px");
        expect(app.style.height).toBe("450px");
        expect(app.style.getPropertyValue("--fitted-height")).toBe("450px");
        expect(isFitted()).toBe(true);
    });

    it("fills the window again when the keyboard closes", () => {
        field.focus();
        resizeTo(450);
        resizeTo(SCREEN_HEIGHT);
        expect(app.style.height).toBe("");
        expect(app.style.getPropertyValue("--fitted-height")).toBe("");
        expect(app.style.bottom).toBe("0px");
        expect(isFitted()).toBe(false);
    });

    it("notices a keyboard that gets its height without a resize event", () => {
        field.focus();
        resizeTo(600);
        viewport.height = 450;
        vi.advanceTimersByTime(2000);
        expect(app.style.height).toBe("450px");
    });

    it("notices a keyboard brought back by tapping the focused field", () => {
        field.focus();
        vi.advanceTimersByTime(5000);
        viewport.height = 450;
        field.click();
        vi.advanceTimersByTime(2000);
        expect(app.style.height).toBe("450px");
    });

    it("fits when the window reports the height of the visible area", () => {
        field.focus();
        vi.stubGlobal("innerHeight", 450);
        resizeTo(450);
        expect(app.style.height).toBe("450px");
    });

    it("stays put for a moment when the field loses focus", () => {
        field.focus();
        resizeTo(450);
        field.blur();
        expect(isFitted()).toBe(true);
        vi.advanceTimersByTime(200);
        expect(isFitted()).toBe(false);
    });

    it("leaves the app alone for a field outside it, a toolbar or a zoom", () => {
        const outside = document.createElement("input");
        document.body.append(outside);
        outside.focus();
        resizeTo(450);
        expect(isFitted()).toBe(false);
        outside.remove();

        field.focus();
        resizeTo(SCREEN_HEIGHT - 60);
        expect(isFitted()).toBe(false);

        viewport.scale = 2;
        resizeTo(400);
        expect(isFitted()).toBe(false);
    });

    it("keeps the bottom edge of a marked scroller in view", () => {
        const scroller = document.createElement("div");
        scroller.dataset.keepBottom = "";
        Object.defineProperty(scroller, "clientHeight", {
            get: () => (app.style.height ? 350 : 700),
        });
        app.append(scroller);
        scroller.scrollTop = 1000;

        field.focus();
        resizeTo(450);
        expect(scroller.scrollTop).toBe(1350);
        resizeTo(SCREEN_HEIGHT);
        expect(scroller.scrollTop).toBe(1000);
    });

    it("stops following the keyboard after the app is gone", () => {
        field.focus();
        action?.destroy();
        resizeTo(450);
        vi.advanceTimersByTime(2000);
        expect(isFitted()).toBe(false);
    });
});
