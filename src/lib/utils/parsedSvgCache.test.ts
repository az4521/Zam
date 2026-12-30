import { beforeEach, describe, expect, it } from "vitest";
import {
    keepParsedSvg,
    keptParsedSvgs,
    PARSED_SVG_KEPT,
} from "./parsedSvgCache";
import { runSessionTeardown } from "./sessionCleanup";

function shown(url: string): HTMLImageElement {
    const img = new Image();
    img.src = url;
    return img;
}

describe("keepParsedSvg", () => {
    beforeEach(() => runSessionTeardown());

    it("drops the least recently shown past the limit", () => {
        for (let i = 0; i < PARSED_SVG_KEPT; i++)
            keepParsedSvg(shown(`blob:http://localhost/${i}`));
        keepParsedSvg(shown("blob:http://localhost/0"));
        keepParsedSvg(shown("blob:http://localhost/new"));
        const kept = keptParsedSvgs();
        expect(kept).toHaveLength(PARSED_SVG_KEPT);
        expect(kept).toContain("blob:http://localhost/0");
        expect(kept).not.toContain("blob:http://localhost/1");
    });

    it("keeps nothing for an image without a src, or after sign-out", () => {
        keepParsedSvg(new Image());
        expect(keptParsedSvgs()).toEqual([]);
        keepParsedSvg(shown("blob:http://localhost/a"));
        runSessionTeardown();
        expect(keptParsedSvgs()).toEqual([]);
    });
});
