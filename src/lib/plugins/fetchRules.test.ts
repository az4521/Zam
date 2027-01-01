import { describe, it, expect } from "vitest";
import { fetchAllowed, parseFetchRule, type FetchRule } from "./fetchRules";

const allowed = (rule: string, url: string) =>
    fetchAllowed([parseFetchRule(rule) as FetchRule], new URL(url));

describe("parseFetchRule", () => {
    it("fills in the scheme's port", () => {
        expect(parseFetchRule("https://Example.org")).toEqual({
            scheme: "https",
            host: "example.org",
            port: 443,
        });
        expect(parseFetchRule("http://[::1]:*")?.port).toBe("*");
    });

    it("rejects malformed rules", () => {
        for (const raw of [
            "example.org",
            "ftp://example.org",
            "https://example.org/",
            "https://example.org/path",
            "https://a.*.org",
            "https://user@example.org",
            "https://example.org:0",
            "https://example.org:70000",
            "*",
            "",
        ])
            expect(parseFetchRule(raw), raw).toBeNull();
    });
});

describe("fetchAllowed", () => {
    it("compares scheme, host and port", () => {
        expect(allowed("https://a.org", "https://A.org/x?y")).toBe(true);
        expect(allowed("https://a.org", "http://a.org/")).toBe(false);
        expect(allowed("https://a.org", "https://a.org:444/")).toBe(false);
        expect(allowed("https://a.org:*", "https://a.org:444/")).toBe(true);
        expect(allowed("https://a.org", "https://b.a.org/")).toBe(false);
    });

    it("matches subdomains only with *.", () => {
        expect(allowed("https://*.a.org", "https://x.y.a.org/")).toBe(true);
        expect(allowed("https://*.a.org", "https://a.org/")).toBe(false);
        expect(allowed("https://*.a.org", "https://bada.org/")).toBe(false);
    });

    it("keeps * away from IP addresses and localhost", () => {
        expect(allowed("http://*", "http://a.org/")).toBe(true);
        for (const h of ["127.0.0.1", "2130706433", "[::1]", "localhost"])
            expect(allowed("http://*", `http://${h}/`), h).toBe(false);
        expect(allowed("http://127.0.0.1", "http://127.0.0.1/")).toBe(true);
        expect(allowed("http://[::1]", "http://[::1]/")).toBe(true);
    });
});
