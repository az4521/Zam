import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { floatOverChat } from "./floatOverChat";

const MESSAGES_HEIGHT = 2000;

let chat: HTMLElement;
let box: HTMLElement;
let size: { width: number; height: number };
let boxHeight: number;
let position: number;
let resized: () => void;
let paused: boolean;
let floats: boolean;
let action: ReturnType<typeof floatOverChat>;

const space = () =>
    parseFloat(chat.style.getPropertyValue("--covered-end")) || 0;
const end = () => MESSAGES_HEIGHT + space() - size.height;
/** What the browser does: keep the top edge, as far as the content allows. */
const fit = (top: number) => Math.max(0, Math.min(top, end()));

function resizeChat(height: number, width = size.width) {
    size = { width, height };
    const before = position;
    position = fit(position);
    if (position !== before) chat.dispatchEvent(new Event("scroll"));
    resized();
}

function resizeBox(height: number) {
    boxHeight = height;
    resized();
}

function scrollTo(top: number) {
    chat.scrollTop = top;
    chat.dispatchEvent(new Event("scroll"));
}

/** The line of the chat that is right above the box. */
const lineAboveBox = () => chat.scrollTop + size.height - boxHeight;

beforeEach(() => {
    size = { width: 400, height: 580 };
    boxHeight = 80;
    position = 0;
    paused = false;
    floats = true;
    vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(callback: () => void) {
                resized = callback;
            }
            observe() {}
            disconnect() {
                resized = () => {};
            }
        },
    );
    chat = document.createElement("div");
    Object.defineProperties(chat, {
        clientHeight: { get: () => size.height },
        clientWidth: { get: () => size.width },
        scrollHeight: { get: () => MESSAGES_HEIGHT + space() },
        scrollTop: {
            get: () => (position = fit(position)),
            set: (top: number) => (position = fit(top)),
        },
    });
    box = document.createElement("div");
    Object.defineProperty(box, "offsetHeight", { get: () => boxHeight });
    action = floatOverChat(box, {
        chat: () => chat,
        floats: () => floats,
        isPaused: () => paused,
    });
});

afterEach(() => vi.unstubAllGlobals());

describe("floatOverChat", () => {
    it("leaves space for the box after the newest message", () => {
        expect(space()).toBe(80);
        resizeBox(120);
        expect(space()).toBe(120);
    });

    describe.each([
        ["scrolled up", 700],
        ["a little above the end", 1470],
        ["at the end", 1500],
    ])("%s", (_, top) => {
        beforeEach(() => scrollTo(top));

        it("keeps what is above the box while that grows and shrinks", () => {
            const line = lineAboveBox();
            for (const height of [106, 180, 80]) {
                resizeBox(height);
                expect(lineAboveBox()).toBe(line);
            }
            expect(chat.scrollTop).toBe(top);
        });

        it("keeps it while the keyboard opens and closes", () => {
            const line = lineAboveBox();
            for (const height of [300, 580]) {
                resizeChat(height);
                expect(lineAboveBox()).toBe(line);
            }
        });
    });

    it("keeps the last lines above a box that is below the chat", () => {
        floats = false;
        resizeBox(80);
        expect(space()).toBe(0);
        scrollTo(700);
        const bottom = 700 + size.height;
        for (const height of [474, 400, 580]) {
            resizeChat(height);
            expect(chat.scrollTop + size.height).toBe(bottom);
        }
    });

    it("keeps the last lines when the setting is switched", () => {
        scrollTo(700);
        const line = lineAboveBox();
        floats = false;
        resizeChat(500);
        expect(space()).toBe(0);
        expect(chat.scrollTop + size.height).toBe(line);
        floats = true;
        resizeChat(580);
        expect(lineAboveBox()).toBe(line);
    });

    it("leaves the view to a jump, but makes space", () => {
        scrollTo(700);
        paused = true;
        resizeBox(180);
        expect(chat.scrollTop).toBe(700);
        expect(space()).toBe(180);
        paused = false;
        resizeBox(200);
        expect(chat.scrollTop).toBe(720);
    });

    it("keeps the position when hidden, shown again or made wider", () => {
        scrollTo(700);
        size.height = 0;
        resizeBox(0);
        size.height = 480;
        resizeBox(80);
        resizeChat(400, 800);
        expect(chat.scrollTop).toBe(700);
    });

    it("stops with its element", () => {
        scrollTo(700);
        action?.destroy();
        resizeBox(180);
        expect(chat.scrollTop).toBe(700);
    });
});
