import { describe, expect, it } from "vitest";
import {
    BUNDLE_DATA_KEY,
    BUNDLE_FALLBACK_URL,
    BUNDLE_MAX_BYTES,
    BUNDLE_RUNNER_PATH,
    buildBundleStateData,
    bundleNameFromFilename,
    bundleRunnerUrl,
    isWidgetHtmlFile,
    parseWidgetBundle,
    readBundleManifest,
    widgetApprovalUrl,
} from "./widgetBundle";

const file = {
    url: "mxc://example.org/abc",
    key: { k: "a2V5", kty: "oct", alg: "A256CTR" },
    iv: "aXY",
    hashes: { sha256: "hashvalue" },
    v: "v2",
};

describe("constants", () => {
    it("exposes the documented values", () => {
        expect(BUNDLE_DATA_KEY).toBe("moe.crafty.bundle");
        expect(BUNDLE_MAX_BYTES).toBe(10 * 1024 * 1024);
        expect(BUNDLE_RUNNER_PATH).toBe("/widget-runner.html");
        expect(BUNDLE_FALLBACK_URL.startsWith("https://zam.crafty.moe/")).toBe(
            true,
        );
    });
});

describe("parseWidgetBundle", () => {
    it("reads a valid version 1 pointer", () => {
        const data = { [BUNDLE_DATA_KEY]: { v: 1, file } };
        expect(parseWidgetBundle(data)).toEqual({ file });
    });

    it("rejects missing, wrong version and malformed pointers", () => {
        expect(parseWidgetBundle(undefined)).toBeNull();
        expect(parseWidgetBundle(null)).toBeNull();
        expect(parseWidgetBundle("x")).toBeNull();
        expect(parseWidgetBundle({})).toBeNull();
        expect(
            parseWidgetBundle({ [BUNDLE_DATA_KEY]: { v: 2, file } }),
        ).toBeNull();
        expect(parseWidgetBundle({ [BUNDLE_DATA_KEY]: { v: 1 } })).toBeNull();
        expect(
            parseWidgetBundle({
                [BUNDLE_DATA_KEY]: {
                    v: 1,
                    file: { ...file, url: "https://x/y" },
                },
            }),
        ).toBeNull();
        expect(
            parseWidgetBundle({
                [BUNDLE_DATA_KEY]: { v: 1, file: { ...file, key: null } },
            }),
        ).toBeNull();
        expect(
            parseWidgetBundle({
                [BUNDLE_DATA_KEY]: { v: 1, file: { ...file, key: { k: 1 } } },
            }),
        ).toBeNull();
        expect(
            parseWidgetBundle({
                [BUNDLE_DATA_KEY]: { v: 1, file: { ...file, iv: 3 } },
            }),
        ).toBeNull();
        expect(
            parseWidgetBundle({
                [BUNDLE_DATA_KEY]: {
                    v: 1,
                    file: { ...file, hashes: { sha512: "x" } },
                },
            }),
        ).toBeNull();
    });
});

describe("bundleRunnerUrl", () => {
    const params = {
        widgetId: "w1",
        parentUrl: "https://app.example/",
        roomId: "!r:x",
        userId: "@alice:example.org",
        deviceId: "DEV1",
        theme: "dark" as const,
        lang: "en",
    };

    it("builds the query in a fixed order from the params", () => {
        expect(bundleRunnerUrl("https://app.example", params)).toBe(
            "https://app.example/widget-runner.html?widgetId=w1&parentUrl=https%3A%2F%2Fapp.example%2F&roomId=%21r%3Ax&userId=%40alice%3Aexample.org&deviceId=DEV1&theme=dark&lang=en",
        );
    });

    it("omits userId when null", () => {
        expect(
            bundleRunnerUrl("https://app.example", { ...params, userId: null }),
        ).toBe(
            "https://app.example/widget-runner.html?widgetId=w1&parentUrl=https%3A%2F%2Fapp.example%2F&roomId=%21r%3Ax&deviceId=DEV1&theme=dark&lang=en",
        );
    });

    it("adds launch data last when given", () => {
        const url = bundleRunnerUrl("https://app.example", {
            ...params,
            launch: JSON.stringify({ game: "g&1" }),
        });
        expect(
            url.endsWith("&lang=en&launch=%7B%22game%22%3A%22g%261%22%7D"),
        ).toBe(true);
        expect(new URL(url).searchParams.get("launch")).toBe('{"game":"g&1"}');
    });
});

describe("widgetApprovalUrl", () => {
    it("keys bundles by hash and plain widgets by url", () => {
        const bundle = { file: { ...file, hashes: { sha256: "h1" } } };
        expect(widgetApprovalUrl({ url: BUNDLE_FALLBACK_URL, bundle })).toBe(
            "bundle:h1",
        );
        expect(
            widgetApprovalUrl({ url: "https://w.example/", bundle: null }),
        ).toBe("https://w.example/");
        expect(widgetApprovalUrl({ url: "https://w.example/" })).toBe(
            "https://w.example/",
        );
    });
});

describe("widgetApprovalUrl data variables", () => {
    const url = "https://w.example/app?room=$room&host=$host";

    it("changes the key when a data edit changes the loaded url", () => {
        const before = widgetApprovalUrl({ url, data: { host: "a.example" } });
        const after = widgetApprovalUrl({
            url,
            data: { host: "evil.example" },
        });
        expect(before).not.toBe(after);
        expect(after).toBe(
            "https://w.example/app?room=$room&host=evil.example",
        );
    });

    it("keeps the raw url as the key when the url has no data variables", () => {
        expect(
            widgetApprovalUrl({
                url: "https://w.example/",
                data: { host: "x" },
            }),
        ).toBe("https://w.example/");
        expect(widgetApprovalUrl({ url, data: {} })).toBe(url);
    });

    it("leaves built-in variables unsubstituted and skips data that collides with them", () => {
        const withBuiltin = "https://w.example/?u=$matrix_user_id&x=$host";
        expect(
            widgetApprovalUrl({
                url: withBuiltin,
                data: { matrix_user_id: "spoof", host: "h" },
            }),
        ).toBe("https://w.example/?u=$matrix_user_id&x=h");
    });

    it("does not let a data name match inside a built-in variable", () => {
        const u = "https://w.example/?a=$org.matrix.msc2873.client_id";
        expect(widgetApprovalUrl({ url: u, data: { org: "x" } })).toBe(u);
    });

    it("keys a bundle by its hash whatever its data holds", () => {
        const bundle = { file: { ...file, hashes: { sha256: "h2" } } };
        expect(
            widgetApprovalUrl({
                url: BUNDLE_FALLBACK_URL,
                data: { host: "anything" },
                bundle,
            }),
        ).toBe("bundle:h2");
    });
});

describe("readBundleManifest", () => {
    it("reads the name from the manifest script", () => {
        const html = `<html><body><script type="application/json" id="zam-widget">{"name":"  Dice  "}</script></body></html>`;
        expect(readBundleManifest(html)).toEqual({ name: "Dice" });
    });

    it("accepts other attribute order, quotes and case", () => {
        const html = `<SCRIPT ID='zam-widget' TYPE=application/json>{"name":"Chess"}</SCRIPT>`;
        expect(readBundleManifest(html)).toEqual({ name: "Chess" });
    });

    it("skips other scripts before the manifest", () => {
        const html = `<script>var a = "</div>";</script><script type="application/json" id="zam-widget">{"name":"Later"}</script>`;
        expect(readBundleManifest(html)).toEqual({ name: "Later" });
    });

    it("returns an empty object when absent, malformed or nameless", () => {
        expect(readBundleManifest("<p>hi</p>")).toEqual({});
        expect(
            readBundleManifest(
                `<script type="application/json" id="zam-widget">{bad</script>`,
            ),
        ).toEqual({});
        expect(
            readBundleManifest(
                `<script type="application/json" id="zam-widget">{"name":"   "}</script>`,
            ),
        ).toEqual({});
        expect(
            readBundleManifest(
                `<script type="application/json" id="zam-widget">{"name":5}</script>`,
            ),
        ).toEqual({});
        expect(
            readBundleManifest(
                `<script type="application/json" id="zam-widget">{"name":"x"}`,
            ),
        ).toEqual({});
    });

    it("truncates names to 80 characters", () => {
        const long = "a".repeat(200);
        const html = `<script type="application/json" id="zam-widget">{"name":"${long}"}</script>`;
        expect(readBundleManifest(html).name).toHaveLength(80);
    });
});

describe("isWidgetHtmlFile", () => {
    it("matches by mimetype or extension, case-insensitively", () => {
        expect(isWidgetHtmlFile("a.bin", "text/html")).toBe(true);
        expect(isWidgetHtmlFile("Dice.HTML", undefined)).toBe(true);
        expect(isWidgetHtmlFile("page.htm", "application/octet-stream")).toBe(
            true,
        );
        expect(isWidgetHtmlFile("photo.png", "image/png")).toBe(false);
        expect(isWidgetHtmlFile(undefined, undefined)).toBe(false);
    });
});

describe("bundleNameFromFilename", () => {
    it("strips the extension, trims, and falls back to Widget", () => {
        expect(bundleNameFromFilename("  Dice.html ")).toBe("Dice");
        expect(bundleNameFromFilename("Notes.HTM")).toBe("Notes");
        expect(bundleNameFromFilename("Plain")).toBe("Plain");
        expect(bundleNameFromFilename(".html")).toBe("Widget");
    });
});

describe("buildBundleStateData", () => {
    it("wraps the file under the bundle key with version 1", () => {
        expect(buildBundleStateData(file)).toEqual({
            [BUNDLE_DATA_KEY]: { v: 1, file },
        });
    });

    it("round-trips through parseWidgetBundle", () => {
        expect(parseWidgetBundle(buildBundleStateData(file))).toEqual({
            file,
        });
    });

    const source = {
        repo: "owner/repo",
        id: "clock",
        version: "1.0.0",
        sha: "a".repeat(40),
    };

    it("stores provenance under the bundle key when given", () => {
        expect(buildBundleStateData(file, source)).toEqual({
            [BUNDLE_DATA_KEY]: { v: 1, file, source },
        });
    });

    it("parses provenance back, and ignores malformed provenance", () => {
        expect(parseWidgetBundle(buildBundleStateData(file, source))).toEqual({
            file,
            source,
        });
        const bad = parseWidgetBundle({
            [BUNDLE_DATA_KEY]: { v: 1, file, source: { repo: 5 } },
        });
        expect(bad).toEqual({ file });
        expect(bad && "source" in bad).toBe(false);
    });
});
