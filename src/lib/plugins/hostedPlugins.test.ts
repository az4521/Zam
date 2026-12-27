import { describe, it, expect } from "vitest";
import { strToU8, zipSync } from "fflate";
import {
    keepsHostedPlugin,
    parseHostedIndex,
    parseListing,
    scanHostedPlugins,
    unzipFiles,
} from "./hostedPlugins";

const BASE = "https://chat.example.org/plugins/";

const manifest = (id: string, extra = {}) =>
    JSON.stringify({
        id,
        name: id,
        version: "1.0.0",
        description: "d",
        author: "a",
        entry: "main.js",
        ...extra,
    });
const CODE = "export default { onload() {} }";

function zip(files: Record<string, string>): Uint8Array {
    return zipSync(
        Object.fromEntries(
            Object.entries(files).map(([k, v]) => [k, strToU8(v)]),
        ),
    );
}

type Body = string | Uint8Array | number;

/** A server with these files, by path in the plugins folder. A number is an
 *  error status; anything else missing gets `fallback`. */
function server(files: Record<string, Body>, fallback: Body = 404) {
    const asked: string[] = [];
    const fetchFn = (async (url: string) => {
        const rel = url.slice(BASE.length);
        asked.push(rel);
        const body = files[rel] ?? fallback;
        if (typeof body === "number") return new Response("", { status: body });
        return new Response(body as BodyInit, {
            headers: { etag: `"${body.length}"` },
        });
    }) as unknown as typeof fetch;
    return { fetchFn, asked };
}

const nginx = (...names: string[]) =>
    JSON.stringify(
        names.map((n) =>
            n.endsWith("/")
                ? { name: n.slice(0, -1), type: "directory" }
                : { name: n, type: "file" },
        ),
    );

const scan = (
    s: ReturnType<typeof server>,
    knownStamps?: Record<string, string>,
) =>
    scanHostedPlugins({
        base: BASE,
        appVersion: "1.70.0",
        fetchFn: s.fetchFn,
        knownStamps,
    });

describe("parseListing", () => {
    it("reads nginx and Caddy JSON", () => {
        expect(parseListing(nginx("dice/", "a b.zip", "x.txt"), BASE)).toEqual([
            "a%20b.zip",
            "dice/",
        ]);
        const caddy = [
            { name: "dice/", url: "./dice/", is_dir: true },
            { name: "a.zip", url: "./a.zip", is_dir: false },
        ];
        expect(parseListing(JSON.stringify(caddy), BASE)).toEqual([
            "a.zip",
            "dice/",
        ]);
    });

    it("reads HTML listings, leaving out sort links and the parent", () => {
        const html = `<a href="?C=N;O=D">Name</a><a href="/">Parent</a>
            <a href="../">../</a><a href="dice/">dice/</a>
            <a href="/plugins/a%20b.zip">a b.zip</a>
            <a href="https://other.example/x.zip">x</a>
            <a href=".git/">.git</a><a href="notes.txt">notes</a>`;
        expect(parseListing(html, BASE)).toEqual(["a%20b.zip", "dice/"]);
    });

    it("finds nothing in the app's own page", () => {
        expect(parseListing("<!doctype html><div id=app></div>", BASE)).toEqual(
            [],
        );
    });
});

it("parseHostedIndex takes names and refuses paths", () => {
    expect(parseHostedIndex(["dice", "b/", "a.zip", "../x", "a/b", 3])).toEqual(
        ["a.zip", "b/", "dice/"],
    );
    expect(parseHostedIndex({ plugins: [] })).toBeNull();
});

it("unzipFiles accepts backslash paths and drops junk", async () => {
    const files = await unzipFiles(
        zip({
            "dice\\main.js": CODE,
            "__MACOSX/dice/main.js": "x",
            "dice/node_modules/y.js": "x",
        }),
    );
    expect([...files.keys()]).toEqual(["dice/main.js"]);
});

describe("scanHostedPlugins", () => {
    it("reads folders and zips", async () => {
        const res = await scan(
            server({
                "": nginx("dice/", "whisper.zip"),
                "dice/manifest.json": manifest("dice"),
                "dice/main.js": CODE,
                "whisper.zip": zip({
                    "whisper/manifest.json": manifest("whisper"),
                    "whisper/main.js": CODE,
                }),
            }),
        );
        expect(res?.errors).toEqual([]);
        expect(res?.plugins.map((p) => [p.manifest.id, p.location])).toEqual([
            ["dice", "dice/"],
            ["whisper", "whisper.zip"],
        ]);
        expect(res?.plugins[0].assets).toBeNull();
        expect(res?.plugins[1].stamp).toBeTruthy();
    });

    it("finds a plugin one folder further down", async () => {
        const res = await scan(
            server({
                "": nginx("dice/"),
                "dice/": nginx("dice/"),
                "dice/dice/manifest.json": manifest("dice"),
                "dice/dice/main.js": CODE,
            }),
        );
        expect(res?.plugins[0].location).toBe("dice/dice/");
    });

    it("uses index.json without a listing, also behind an SPA fallback", async () => {
        const files = {
            "index.json": '["dice"]',
            "dice/manifest.json": manifest("dice"),
            "dice/main.js": CODE,
        };
        for (const s of [
            server({ ...files, "": 403 }),
            server(files, "<!doctype html><p>app</p>"),
        ])
            expect((await scan(s))?.plugins).toHaveLength(1);
    });

    it("gives an empty result for a server with no plugins folder", async () => {
        for (const fallback of [404, "<!doctype html><p>app</p>"])
            expect(await scan(server({}, fallback))).toEqual({
                plugins: [],
                unchanged: [],
                errors: [],
            });
    });

    it("gives null when the server can't be asked", async () => {
        expect(await scan(server({}, 502))).toBeNull();
        const offline = (async () => {
            throw new TypeError("offline");
        }) as unknown as typeof fetch;
        expect(
            await scanHostedPlugins({
                base: BASE,
                appVersion: "1.70.0",
                fetchFn: offline,
            }),
        ).toBeNull();
    });

    it("skips a zip it already has", async () => {
        const s = server({
            "": nginx("dice.zip"),
            "dice.zip": zip({
                "manifest.json": manifest("dice"),
                "main.js": CODE,
            }),
        });
        const stamp = (await scan(s))!.plugins[0].stamp!;
        const again = await scan(s, { "dice.zip": stamp });
        expect(again).toEqual({
            plugins: [],
            unchanged: ["dice.zip"],
            errors: [],
        });
        expect(keepsHostedPlugin(again!, "dice.zip")).toBe(true);
    });

    it("reports a broken plugin, keeps it, and still reads the others", async () => {
        const res = await scan(
            server({
                "": nginx("bad/", "dice/", "new/", "broken.zip"),
                "bad/manifest.json": "{",
                "broken.zip": "not a zip",
                "new/manifest.json": manifest("new", {
                    minAppVersion: "9.0.0",
                }),
                "new/main.js": CODE,
                "dice/manifest.json": manifest("dice"),
                "dice/main.js": CODE,
            }),
        );
        expect(res?.plugins.map((p) => p.manifest.id)).toEqual(["dice"]);
        expect(res?.errors.map((e) => e.location)).toEqual([
            "bad/",
            "broken.zip",
            "new/",
        ]);
        expect(keepsHostedPlugin(res!, "bad/")).toBe(true);
        expect(keepsHostedPlugin(res!, "gone/")).toBe(false);
    });

    it("refuses the second copy of a plugin and re-reads that zip next time", async () => {
        const files = { "manifest.json": manifest("dice"), "main.js": CODE };
        const res = await scan(
            server({
                "": nginx("a.zip", "b.zip"),
                "a.zip": zip(files),
                "b.zip": zip(files),
            }),
        );
        expect(res?.plugins.map((p) => p.location)).toEqual(["a.zip"]);
        expect(res?.errors[0].location).toBe("b.zip");
    });
});
