import { describe, expect, it } from "vitest";
import { parseHomeLinks } from "./homeLinks";
import { parseRuntimeConfig } from "./runtimeConfig";

describe("parseHomeLinks", () => {
    it("reads links in order, with the host and an optional icon", () => {
        expect(
            parseHomeLinks([
                { name: " Web ", url: "https://example.org", icon: "🌐" },
                { name: "Mail", url: "https://mail.example.org/inbox?a=1" },
            ]),
        ).toEqual([
            {
                name: "Web",
                url: "https://example.org/",
                host: "example.org",
                icon: "🌐",
            },
            {
                name: "Mail",
                url: "https://mail.example.org/inbox?a=1",
                host: "mail.example.org",
            },
        ]);
    });

    it("drops malformed entries and unsafe schemes, keeping the rest", () => {
        expect(
            parseHomeLinks([
                null,
                "https://example.org",
                { name: "No URL" },
                { name: "", url: "https://example.org" },
                { name: "Script", url: "javascript:alert(1)" },
                { name: "Relative", url: "/mail" },
                { name: "Good", url: "https://ok.example.org", icon: 5 },
            ]).map((l) => l.name),
        ).toEqual(["Good"]);
        expect(parseHomeLinks({ name: "x" })).toEqual([]);
    });

    it("ignores an icon that is really text", () => {
        const [link] = parseHomeLinks([
            {
                name: "Web",
                url: "https://example.org",
                icon: "https://example.org/icon.png",
            },
        ]);
        expect(link.icon).toBeUndefined();
    });

    it("is read from config.json as home_links", () => {
        const { homeLinks } = parseRuntimeConfig({
            home_links: [{ name: "Web", url: "https://example.org" }],
        });
        expect(homeLinks).toHaveLength(1);
        expect(parseRuntimeConfig({ home_links: [] })).toEqual({});
    });
});
