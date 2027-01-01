import { describe, expect, it } from "vitest";
import {
    formatMessageTimestamp,
    renderMessageTimestamps,
} from "./timestampMarkup";

describe("renderMessageTimestamps", () => {
    it("renders an escaped <t:UNIX> as a <time> element", () => {
        const out = renderMessageTimestamps("at &lt;t:1700000000&gt; ok");
        expect(out).toContain('<time datetime="2023-11-14T22:13:20.000Z"');
        expect(out).not.toContain("&lt;t:");
    });

    it("honours the style suffix", () => {
        const t = renderMessageTimestamps("&lt;t:1700000000:t&gt;");
        const f = renderMessageTimestamps("&lt;t:1700000000:F&gt;");
        expect(t).not.toBe(f);
    });

    it("leaves links and code alone", () => {
        const html =
            '<a href="x">&lt;t:1700000000&gt;</a><code>&lt;t:1700000000&gt;</code>';
        expect(renderMessageTimestamps(html)).toBe(html);
    });

    it("ignores values that are not dates", () => {
        const html = "&lt;t:99999999999999&gt;";
        expect(renderMessageTimestamps(html)).toBe(html);
        expect(formatMessageTimestamp(1e13 * 1000)).toBeNull();
    });

    it("formats relative times against the supplied clock", () => {
        const out = formatMessageTimestamp(1000, "R", 1000 * 1000 + 3600_000);
        // In the machine's own language, like the app.
        const expected = new Intl.RelativeTimeFormat(undefined, {
            numeric: "auto",
        }).format(-1, "hour");
        expect(out?.text).toBe(expected);
    });
});

describe("renderMessageTimestamps — per-message cap", () => {
    it("formats only the first 100 tokens and leaves the rest as text", () => {
        const html = Array.from(
            { length: 150 },
            () => "&lt;t:1700000000&gt;",
        ).join(" ");
        const out = renderMessageTimestamps(html);
        expect(out.split("<time ").length - 1).toBe(100);
        expect(out.split("&lt;t:").length - 1).toBe(50);
    });

    it("formats every token of a normal message", () => {
        const out = renderMessageTimestamps(
            "a &lt;t:1700000000:d&gt; b &lt;t:1700000000:t&gt; c &lt;t:1700000000:R&gt;",
        );
        expect(out.split("<time ").length - 1).toBe(3);
        expect(out).not.toContain("&lt;t:");
    });
});

describe("Intl formatter reuse", () => {
    it("builds only a couple of Intl formatters for many tokens", () => {
        const Original = Intl.DateTimeFormat;
        let built = 0;
        function Counting(
            locale?: string | string[],
            options?: Intl.DateTimeFormatOptions,
        ) {
            built += 1;
            return new Original(locale, options);
        }
        Intl.DateTimeFormat = Counting as unknown as typeof Intl.DateTimeFormat;
        try {
            const html = Array.from(
                { length: 100 },
                () => "&lt;t:1700000000&gt;",
            ).join(" ");
            renderMessageTimestamps(html);
            expect(built).toBeLessThanOrEqual(2);
        } finally {
            Intl.DateTimeFormat = Original;
        }
    });
});
