import { describe, it, expect } from "vitest";
import {
    buildSyncPayload,
    failedPullSubset,
    parseSyncPayload,
    summarizePull,
    type LocalSyncSnapshot,
} from "./pluginSync";

const snap = (): LocalSyncSnapshot => ({
    repos: ["a/b"],
    autoUpdate: true,
    plugins: {
        "zam.slash-fun": {
            enabled: true,
            source: "builtin",
            version: "1.0.0",
            settings: { greeting: "hi" },
        },
        "x.y": {
            enabled: false,
            source: "repo",
            version: "2.0.0",
            repoRef: "a/b",
            autoUpdate: false,
        },
    },
});

describe("buildSyncPayload", () => {
    it("stamps version 1 and copies fields", () => {
        const p = buildSyncPayload(snap());
        expect(p.version).toBe(1);
        expect(p.repos).toEqual(["a/b"]);
        expect(p.autoUpdate).toBe(true);
        expect(p.plugins["zam.slash-fun"].settings).toEqual({ greeting: "hi" });
        expect(p.plugins["x.y"].repoRef).toBe("a/b");
    });
    it("returns a fresh object (not the same refs)", () => {
        const s = snap();
        const p = buildSyncPayload(s);
        expect(p.repos).not.toBe(s.repos);
        expect(p.plugins).not.toBe(s.plugins);
    });
    it("whitelists entry fields (drops unknown keys)", () => {
        const s = snap();
        (
            s.plugins["zam.slash-fun"] as unknown as Record<string, unknown>
        ).secretToken = "leak";
        const p = buildSyncPayload(s);
        expect("secretToken" in p.plugins["zam.slash-fun"]).toBe(false);
    });
});

describe("parseSyncPayload", () => {
    it("returns null for a non-object", () => {
        expect(parseSyncPayload(null)).toBeNull();
        expect(parseSyncPayload("x")).toBeNull();
        expect(parseSyncPayload(42)).toBeNull();
    });
    it("returns null when version !== 1", () => {
        expect(
            parseSyncPayload({
                version: 2,
                plugins: {},
                repos: [],
                autoUpdate: false,
            }),
        ).toBeNull();
    });
    it("round-trips a built payload", () => {
        const p = buildSyncPayload(snap());
        const back = parseSyncPayload(JSON.parse(JSON.stringify(p)));
        expect(back).toEqual(p);
    });
    it("defaults autoUpdate to false when absent", () => {
        const back = parseSyncPayload({ version: 1, plugins: {}, repos: [] });
        expect(back?.autoUpdate).toBe(false);
    });
    it("filters non-string repos", () => {
        const back = parseSyncPayload({
            version: 1,
            plugins: {},
            repos: ["a/b", 5, null],
            autoUpdate: false,
        });
        expect(back?.repos).toEqual(["a/b"]);
    });
    it("drops a malformed plugin entry (bad enabled/source) but keeps good ones", () => {
        const back = parseSyncPayload({
            version: 1,
            repos: [],
            autoUpdate: false,
            plugins: {
                good: { enabled: true, source: "repo" },
                badEnabled: { enabled: "yes", source: "repo" },
                badSource: { enabled: true, source: "nope" },
            },
        });
        expect(Object.keys(back!.plugins)).toEqual(["good"]);
    });
    it("keeps a plain-object settings, drops a non-object settings", () => {
        const back = parseSyncPayload({
            version: 1,
            repos: [],
            autoUpdate: false,
            plugins: {
                a: { enabled: true, source: "builtin", settings: { k: 1 } },
                b: { enabled: true, source: "builtin", settings: "oops" },
            },
        });
        expect(back!.plugins.a.settings).toEqual({ k: 1 });
        expect(back!.plugins.b.settings).toBeUndefined();
    });
    it("parseSyncPayload returns a fresh settings object (not the raw ref)", () => {
        const raw = {
            version: 1,
            repos: [],
            autoUpdate: false,
            plugins: {
                a: { enabled: true, source: "builtin", settings: { k: 1 } },
            },
        };
        const back = parseSyncPayload(raw);
        expect(back!.plugins.a.settings).not.toBe(raw.plugins.a.settings);
        expect(back!.plugins.a.settings).toEqual({ k: 1 });
    });
});

const remote = {
    version: 1 as const,
    repos: ["a/b", "c/d"],
    autoUpdate: true,
    plugins: {
        onlyRemoteBuiltin: { enabled: true, source: "builtin" as const },
        onlyRemoteRepo: {
            enabled: true,
            source: "repo" as const,
            repoRef: "c/d",
        },
        installedEnableIt: { enabled: true, source: "builtin" as const },
        installedDisableIt: { enabled: false, source: "builtin" as const },
        settingsDiffer: {
            enabled: true,
            source: "builtin" as const,
            settings: { g: "new" },
        },
    },
};

const local: LocalSyncSnapshot = {
    repos: ["a/b"],
    autoUpdate: false,
    plugins: {
        installedEnableIt: { enabled: false, source: "builtin" },
        installedDisableIt: { enabled: true, source: "builtin" },
        settingsDiffer: {
            enabled: true,
            source: "builtin",
            settings: { g: "old" },
        },
    },
};

describe("summarizePull", () => {
    it("lists new repos to add", () => {
        expect(summarizePull(remote, local).reposToAdd).toEqual(["c/d"]);
    });
    it("lists plugins to enable / disable", () => {
        const s = summarizePull(remote, local);
        expect(s.toEnable).toContain("installedEnableIt");
        expect(s.toDisable).toContain("installedDisableIt");
    });
    it("flags settings changes for installed plugins", () => {
        expect(summarizePull(remote, local).settingsChanges).toEqual([
            "settingsDiffer",
        ]);
    });
    it("plans to install remote-only repo plugins from their repo", () => {
        const s = summarizePull(remote, local);
        expect(s.toInstall).toEqual([{ id: "onlyRemoteRepo", repoRef: "c/d" }]);
    });
    it("lists remote-only plugins it can't install as notInstalledHere", () => {
        const s = summarizePull(remote, local);
        expect(s.notInstalledHere.map((n) => n.id)).toEqual([
            "onlyRemoteBuiltin",
        ]);
    });
    it("reports the global auto-update change", () => {
        expect(summarizePull(remote, local).autoUpdateChange).toBe(true);
    });
    it("reports no auto-update change when equal", () => {
        const s = summarizePull({ ...remote, autoUpdate: false }, local);
        expect(s.autoUpdateChange).toBeNull();
    });
    it("no changes when remote equals local", () => {
        const same = summarizePull(
            {
                version: 1,
                repos: ["a/b"],
                autoUpdate: false,
                plugins: { p: { enabled: true, source: "builtin" } },
            },
            {
                repos: ["a/b"],
                autoUpdate: false,
                plugins: { p: { enabled: true, source: "builtin" } },
            },
        );
        expect(same.reposToAdd).toEqual([]);
        expect(same.toEnable).toEqual([]);
        expect(same.toDisable).toEqual([]);
        expect(same.settingsChanges).toEqual([]);
        expect(same.notInstalledHere).toEqual([]);
        expect(same.autoUpdateChange).toBeNull();
        expect(same.autoUpdateOverrides).toEqual([]);
    });
    it("reports per-plugin autoUpdate overrides when remote differs from local", () => {
        const s = summarizePull(
            {
                version: 1,
                repos: ["a/b"],
                autoUpdate: false,
                plugins: {
                    turnOn: {
                        enabled: true,
                        source: "repo",
                        autoUpdate: true,
                    },
                    turnOff: {
                        enabled: true,
                        source: "repo",
                        autoUpdate: false,
                    },
                },
            },
            {
                repos: ["a/b"],
                autoUpdate: false,
                plugins: {
                    turnOn: { enabled: true, source: "repo" },
                    turnOff: {
                        enabled: true,
                        source: "repo",
                        autoUpdate: true,
                    },
                },
            },
        );
        expect(s.autoUpdateOverrides).toContainEqual({
            id: "turnOff",
            value: false,
        });
    });
});

describe("failedPullSubset", () => {
    it("keeps only failed plugin entries and preserves repos and autoUpdate", () => {
        const subset = failedPullSubset(remote, [
            "onlyRemoteRepo",
            "installedEnableIt",
        ]);
        expect(subset.version).toBe(remote.version);
        expect(subset.repos).toEqual(remote.repos);
        expect(subset.autoUpdate).toBe(remote.autoUpdate);
        expect(Object.keys(subset.plugins).sort()).toEqual([
            "installedEnableIt",
            "onlyRemoteRepo",
        ]);
        expect(subset.plugins.onlyRemoteRepo).toEqual(
            remote.plugins.onlyRemoteRepo,
        );
        expect(subset.plugins.onlyRemoteBuiltin).toBeUndefined();
    });
});
