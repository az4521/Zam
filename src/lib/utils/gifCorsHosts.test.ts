import { describe, it, expect } from "vitest";
import { corsModeFor, isCorsGifHost } from "./gifCorsHosts";

describe("gifCorsHosts", () => {
    it("asks for CORS on the listed GIF hosts", () => {
        expect(corsModeFor("https://static.klipy.com/a.webp")).toBe(
            "anonymous",
        );
        expect(corsModeFor("https://static2.klipy.com/a.webp")).toBe(
            "anonymous",
        );
        expect(corsModeFor("https://media.tenor.com/x/y.gif")).toBe(
            "anonymous",
        );
        expect(corsModeFor("https://media.giphy.com/media/a/giphy.webp")).toBe(
            "anonymous",
        );
        expect(corsModeFor("https://i.giphy.com/a.webp")).toBe("anonymous");
    });

    it("matches a subdomain of a listed host, not a lookalike", () => {
        expect(isCorsGifHost("https://cdn.media.tenor.com/a.gif")).toBe(true);
        expect(isCorsGifHost("https://evilmedia.tenor.com.example/a.gif")).toBe(
            false,
        );
        expect(isCorsGifHost("https://tenor.com.example/a.gif")).toBe(false);
        expect(isCorsGifHost("https://notgiphy.com/a.gif")).toBe(false);
    });

    it("gives no attribute to any other host, plain http or a bad URL", () => {
        expect(
            corsModeFor("https://matrix.example.org/_matrix/media/x"),
        ).toBeUndefined();
        expect(corsModeFor("https://api.klipy.com/api/v1/x")).toBeUndefined();
        expect(corsModeFor("http://static.klipy.com/a.webp")).toBeUndefined();
        expect(corsModeFor("not a url")).toBeUndefined();
        expect(corsModeFor(undefined)).toBeUndefined();
        expect(corsModeFor("")).toBeUndefined();
    });
});
