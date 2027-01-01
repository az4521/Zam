import { afterEach, describe, expect, it } from "vitest";
import { drift, rest } from "./restingRect";

afterEach(() => {
    document.body.innerHTML = "";
});

describe("restingRect", () => {
    it("adds up the translation of an element and its parents", () => {
        const page = document.createElement("div");
        page.style.translate = "120px";
        const bar = document.createElement("div");
        bar.style.translate = "0px 8px";
        page.append(bar);
        document.body.append(page);
        expect(drift(bar)).toEqual({ x: 120, y: 8 });
    });

    it("has no drift without a translation", () => {
        const el = document.createElement("div");
        document.body.append(el);
        expect(drift(el)).toEqual({ x: 0, y: 0 });
        expect(drift(null)).toEqual({ x: 0, y: 0 });
    });

    it("moves a measured box back to where it will rest", () => {
        const r = new DOMRect(130, 20, 100, 40);
        expect(rest(r, { x: 120, y: 8 })).toEqual({
            left: 10,
            right: 110,
            top: 12,
            bottom: 52,
        });
    });
});
