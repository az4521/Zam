import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mocks = vi.hoisted(() => ({
    settingsState: {
        themePresets: {} as Record<string, unknown>,
        activePreset: "Default Dark",
    },
    saveCustomPreset: vi.fn(),
    activateSharedPreset: vi.fn(),
    resolveCommitSha: vi.fn(),
}));

vi.mock("$lib/matrix/widgetHost", () => ({
    addBundleWidget: vi.fn(),
    prepareBundleFromBytes: vi.fn(),
    updateBundleWidget: vi.fn(),
    uploadWidgetIcon: vi.fn(),
}));
vi.mock("$lib/stores/settings.svelte", () => ({
    settingsState: mocks.settingsState,
    saveCustomPreset: (...a: unknown[]) => mocks.saveCustomPreset(...a),
}));
vi.mock("$lib/utils/themeCodeApply", () => ({
    activateSharedPreset: (...a: unknown[]) => mocks.activateSharedPreset(...a),
}));
vi.mock("./commitSha", () => ({
    resolveCommitSha: (...a: unknown[]) => mocks.resolveCommitSha(...a),
}));

import { t } from "$lib/i18n";
import {
    fetchRepoTheme,
    findRepoThemePreset,
    installRepoTheme,
    updateRepoTheme,
} from "./themeRepo";
import { sha256Hex } from "./widgetRepo";
import type { ThemeIndexEntry } from "./repo";

const COMMIT = "a".repeat(40);
const REPO = "az4521/zam-plugins";
const TEXT_ENCODER = new TextEncoder();

function bytesOf(s: string): ArrayBuffer {
    const u = TEXT_ENCODER.encode(s);
    return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength);
}

/** A theme file body and an index entry that describes it exactly. */
async function themeFixture(
    file: Record<string, unknown> | string,
    over: Partial<ThemeIndexEntry> = {},
): Promise<{ body: string; entry: ThemeIndexEntry }> {
    const body =
        typeof file === "string"
            ? file
            : JSON.stringify({
                  name: "Midnight",
                  base: "dark",
                  colors: { accent: "#7c8cff" },
                  ...file,
              });
    const entry: ThemeIndexEntry = {
        id: "com.zam.midnight",
        name: "Midnight",
        version: "1.0.0",
        description: "d",
        author: "a",
        path: "themes/com.zam.midnight/theme.json",
        sha256: await sha256Hex(bytesOf(body)),
        size: TEXT_ENCODER.encode(body).byteLength,
        base: "dark",
        colors: { accent: "#7c8cff" },
        ...over,
    };
    return { body, entry };
}

function serve(body: string) {
    const fetchMock = vi.fn(async () => new Response(body, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
}

beforeEach(() => {
    mocks.resolveCommitSha.mockReset().mockResolvedValue(COMMIT);
    mocks.saveCustomPreset.mockReset();
    mocks.activateSharedPreset.mockReset();
    mocks.settingsState.themePresets = {};
    mocks.settingsState.activePreset = "Default Dark";
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("fetchRepoTheme", () => {
    it("fetches the file at the pinned commit and returns its preset and source", async () => {
        const { body, entry } = await themeFixture({});
        const fetchMock = serve(body);

        const out = await fetchRepoTheme(REPO, entry);

        expect(fetchMock).toHaveBeenCalledWith(
            `https://raw.githubusercontent.com/az4521/zam-plugins/${COMMIT}/themes/com.zam.midnight/theme.json`,
        );
        expect(out.preset).toEqual({
            name: "Midnight",
            base: "dark",
            colors: { accent: "#7c8cff" },
        });
        expect(out.source).toEqual({
            repo: "az4521/zam-plugins@main",
            id: "com.zam.midnight",
            version: "1.0.0",
            sha: COMMIT,
        });
    });

    it("refuses a file whose size differs from the index", async () => {
        const { body, entry } = await themeFixture({});
        serve(body);
        await expect(
            fetchRepoTheme(REPO, { ...entry, size: entry.size + 1 }),
        ).rejects.toThrow(t("widgetRepo.sizeMismatch"));
    });

    it("refuses a file whose SHA-256 differs from the index", async () => {
        const { body, entry } = await themeFixture({});
        serve(body);
        await expect(
            fetchRepoTheme(REPO, { ...entry, sha256: "0".repeat(64) }),
        ).rejects.toThrow(t("widgetRepo.checksumMismatch"));
    });

    it("stops a body that grows past the declared size", async () => {
        const { body, entry } = await themeFixture({});
        serve(body + " ".repeat(200));
        await expect(
            fetchRepoTheme(REPO, { ...entry, size: entry.size }),
        ).rejects.toThrow(t("widgetRepo.sizeMismatch"));
    });

    it("refuses bytes that are not JSON", async () => {
        const body = "{not json";
        const { entry } = await themeFixture(body);
        serve(body);
        await expect(fetchRepoTheme(REPO, entry)).rejects.toThrow(
            t("themeRepo.invalidTheme"),
        );
    });

    it("refuses a file with no valid base", async () => {
        const { body, entry } = await themeFixture({ base: "blue" });
        serve(body);
        await expect(fetchRepoTheme(REPO, entry)).rejects.toThrow(
            t("themeRepo.invalidTheme"),
        );
    });

    it("strips external URLs from the CSS", async () => {
        const css =
            ".a{background:url(https://evil.example/x.png)} .b{color:red}";
        const { body, entry } = await themeFixture({ css });
        serve(body);
        const out = await fetchRepoTheme(REPO, entry);
        expect(out.preset.css ?? "").not.toContain("evil.example");
        expect(out.preset.css ?? "").not.toContain("https://");
    });

    it("drops a font block, since a repo theme cannot bring a font", async () => {
        const { body, entry } = await themeFixture({
            font: { mxc: "mxc://evil.example/abc", name: "X" },
        });
        serve(body);
        const out = await fetchRepoTheme(REPO, entry);
        expect(out.preset).not.toHaveProperty("font");
    });
});

describe("installRepoTheme", () => {
    it("hands the fetched theme and its source to the shared activate path", async () => {
        const { body, entry } = await themeFixture({});
        serve(body);
        const applied = { name: "Midnight", reuse: false, prevActive: "x" };
        mocks.activateSharedPreset.mockResolvedValue(applied);

        await expect(installRepoTheme(REPO, entry)).resolves.toBe(applied);

        const [preset, options] = mocks.activateSharedPreset.mock.calls[0];
        expect(preset.name).toBe("Midnight");
        expect(options.source).toMatchObject({
            repo: "az4521/zam-plugins@main",
            id: "com.zam.midnight",
            sha: COMMIT,
        });
    });
});

describe("updateRepoTheme", () => {
    it("overwrites the preset in place and keeps its name", async () => {
        const { body, entry } = await themeFixture({
            colors: { accent: "#123456" },
        });
        serve(body);
        mocks.settingsState.themePresets = {
            Forest: {
                base: "light",
                colors: { accent: "#000000" },
                source: {
                    repo: "az4521/zam-plugins@main",
                    id: "com.zam.midnight",
                    version: "0.9.0",
                    sha: "b".repeat(40),
                },
            },
        };

        await updateRepoTheme("Forest", REPO, { ...entry, version: "1.1.0" });

        expect(mocks.saveCustomPreset).toHaveBeenCalledTimes(1);
        const [name, base, colors, font, css, options] =
            mocks.saveCustomPreset.mock.calls[0];
        expect(name).toBe("Forest");
        expect(base).toBe("dark");
        expect(colors).toEqual({ accent: "#123456" });
        expect(font).toBeUndefined();
        expect(css).toBeNull();
        expect(options.source).toEqual({
            repo: "az4521/zam-plugins@main",
            id: "com.zam.midnight",
            version: "1.1.0",
            sha: COMMIT,
        });
    });

    it("refuses when the preset is not installed", async () => {
        const { body, entry } = await themeFixture({});
        serve(body);
        await expect(updateRepoTheme("Nope", REPO, entry)).rejects.toThrow(
            t("themeRepo.notInstalled"),
        );
        expect(mocks.saveCustomPreset).not.toHaveBeenCalled();
    });
});

describe("findRepoThemePreset", () => {
    const source = {
        repo: "az4521/zam-plugins@main",
        id: "com.zam.midnight",
        version: "1.0.0",
        sha: COMMIT,
    };

    it("finds the preset installed from that repo and theme id", () => {
        const presets = {
            Other: { base: "dark" as const, colors: {} },
            Midnight: { base: "dark" as const, colors: {}, source },
        };
        expect(
            findRepoThemePreset(
                presets,
                "Az4521/Zam-Plugins",
                "com.zam.midnight",
            ),
        ).toBe("Midnight");
    });

    it("returns null for another repo, another id or no source", () => {
        const presets = {
            Midnight: { base: "dark" as const, colors: {}, source },
        };
        expect(
            findRepoThemePreset(presets, "someone/else", "com.zam.midnight"),
        ).toBeNull();
        expect(findRepoThemePreset(presets, REPO, "com.zam.rose")).toBeNull();
        expect(
            findRepoThemePreset({ a: { base: "dark", colors: {} } }, REPO, "x"),
        ).toBeNull();
    });
});
