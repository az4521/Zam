import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const addBundleWidget = vi.fn();
const prepareBundleFromBytes = vi.fn();
const updateBundleWidget = vi.fn();
const uploadWidgetIcon = vi.fn();
vi.mock("$lib/matrix/widgetHost", () => ({
    addBundleWidget: (...a: unknown[]) => addBundleWidget(...a),
    prepareBundleFromBytes: (...a: unknown[]) => prepareBundleFromBytes(...a),
    updateBundleWidget: (...a: unknown[]) => updateBundleWidget(...a),
    uploadWidgetIcon: (...a: unknown[]) => uploadWidgetIcon(...a),
}));

import {
    findRepoWidgetUpdate,
    findWidgetEntry,
    installRepoWidget,
    sha256Hex,
    updateRepoWidget,
    verifyWidgetBytes,
} from "./widgetRepo";
import type { WidgetIndexEntry } from "./repo";
import type { RoomWidget } from "$lib/utils/widgets";

const SHA_HELLO =
    "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824";
const COMMIT = "a".repeat(40);

function bytesOf(s: string): ArrayBuffer {
    const u = new TextEncoder().encode(s);
    return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength);
}

function entry(over: Partial<WidgetIndexEntry> = {}): WidgetIndexEntry {
    return {
        id: "clock",
        name: "Clock",
        version: "1.0.0",
        description: "d",
        author: "a",
        path: "widgets/clock/widget.html",
        sha256: SHA_HELLO,
        size: 5,
        ...over,
    };
}

describe("findWidgetEntry", () => {
    it("returns the entry with the matching id", () => {
        const list = [entry({ id: "a" }), entry({ id: "b" })];
        expect(findWidgetEntry(list, "b")?.id).toBe("b");
    });

    it("returns null when no id matches", () => {
        expect(findWidgetEntry([entry()], "missing")).toBeNull();
        expect(findWidgetEntry([], "clock")).toBeNull();
    });
});

describe("sha256Hex", () => {
    it("hashes bytes to lowercase hex", async () => {
        expect(await sha256Hex(bytesOf("hello"))).toBe(SHA_HELLO);
    });
});

describe("verifyWidgetBytes", () => {
    it("accepts bytes matching size and hash", async () => {
        await expect(
            verifyWidgetBytes(bytesOf("hello"), entry()),
        ).resolves.toBeUndefined();
    });

    it("rejects bytes with a different length", async () => {
        await expect(
            verifyWidgetBytes(bytesOf("hello!"), entry()),
        ).rejects.toThrow();
    });

    it("rejects bytes with the right length but a different hash", async () => {
        await expect(
            verifyWidgetBytes(bytesOf("hellp"), entry()),
        ).rejects.toThrow();
    });
});

describe("installRepoWidget", () => {
    const realFetch = globalThis.fetch;
    let index: unknown;
    let fileBody: string;
    let fileHeaders: Record<string, string>;

    beforeEach(() => {
        addBundleWidget.mockReset().mockResolvedValue("zam_1");
        prepareBundleFromBytes.mockReset().mockResolvedValue({
            name: undefined,
            file: { url: "mxc://x/y" },
        });
        index = {
            schema: 1,
            plugins: [],
            widgets: [
                {
                    id: "clock",
                    name: "Clock",
                    version: "1.0.0",
                    description: "d",
                    author: "a",
                    path: "widgets/clock/widget.html",
                    sha256: SHA_HELLO,
                    size: 5,
                },
            ],
        };
        fileBody = "hello";
        fileHeaders = {};
        globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
            const url = String(input);
            if (url.includes("/commits/")) {
                return new Response(COMMIT, { status: 200 });
            }
            if (url.endsWith("/index.json")) {
                return new Response(JSON.stringify(index), { status: 200 });
            }
            return new Response(fileBody, {
                status: 200,
                headers: fileHeaders,
            });
        }) as typeof fetch;
    });

    afterEach(() => {
        globalThis.fetch = realFetch;
    });

    it("fetches at the pinned commit, verifies, and adds a bundle with provenance", async () => {
        const id = await installRepoWidget("owner/repo", "clock", "!room:x");
        expect(id).toBe("zam_1");
        const fetched = (
            globalThis.fetch as ReturnType<typeof vi.fn>
        ).mock.calls.map((c) => String(c[0]));
        expect(
            fetched.some((u) =>
                u.endsWith(`/owner/repo/${COMMIT}/widgets/clock/widget.html`),
            ),
        ).toBe(true);
        expect(addBundleWidget).toHaveBeenCalledWith("!room:x", {
            name: "Clock",
            file: { url: "mxc://x/y" },
            source: {
                repo: "owner/repo",
                id: "clock",
                version: "1.0.0",
                sha: COMMIT,
            },
        });
    });

    it("keeps the server and branch in the provenance", async () => {
        const plain = globalThis.fetch;
        globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
            const url = String(input);
            expect(url).toMatch(/^https:\/\/git\.example\.com\/api\/v1\//);
            if (url.includes("/branches/")) {
                return new Response(JSON.stringify({ commit: { id: COMMIT } }));
            }
            if (url.includes("/raw/index.json")) {
                return new Response(JSON.stringify(index));
            }
            return plain(input);
        }) as typeof fetch;
        const repo = "https://git.example.com/owner/repo@dev";
        await installRepoWidget(repo, "clock", "!room:x");
        expect(addBundleWidget.mock.calls[0][1].source.repo).toBe(repo);
    });

    it("refuses a file whose hash does not match the index", async () => {
        fileBody = "hellp";
        await expect(
            installRepoWidget("owner/repo", "clock", "!room:x"),
        ).rejects.toThrow();
        expect(addBundleWidget).not.toHaveBeenCalled();
    });

    it("refuses when Content-Length differs from the index size", async () => {
        fileHeaders = { "content-length": "999" };
        await expect(
            installRepoWidget("owner/repo", "clock", "!room:x"),
        ).rejects.toThrow();
        expect(addBundleWidget).not.toHaveBeenCalled();
    });

    it("accepts a gzip-encoded response whose Content-Length is the compressed size", async () => {
        fileHeaders = {
            "content-encoding": "gzip",
            "content-length": "694",
        };
        await expect(
            installRepoWidget("owner/repo", "clock", "!room:x"),
        ).resolves.toBe("zam_1");
        expect(addBundleWidget).toHaveBeenCalledOnce();
    });

    it("refuses a body that grows past the index size without a Content-Length", async () => {
        fileBody = "hello world";
        await expect(
            installRepoWidget("owner/repo", "clock", "!room:x"),
        ).rejects.toThrow();
        expect(addBundleWidget).not.toHaveBeenCalled();
    });

    it("throws when the id is not in the index", async () => {
        await expect(
            installRepoWidget("owner/repo", "nope", "!room:x"),
        ).rejects.toThrow();
        expect(addBundleWidget).not.toHaveBeenCalled();
    });
});

describe("findRepoWidgetUpdate", () => {
    const realFetch = globalThis.fetch;
    let indexFor: (repo: string) => unknown;
    let indexCalls: string[];

    beforeEach(() => {
        indexCalls = [];
        globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
            const url = String(input);
            indexCalls.push(url);
            return new Response(JSON.stringify(indexFor(url)), { status: 200 });
        }) as typeof fetch;
    });

    afterEach(() => {
        globalThis.fetch = realFetch;
    });

    function indexWithVersion(version: string) {
        return {
            schema: 1,
            plugins: [],
            widgets: [{ ...entry({ version }), description: "d", author: "a" }],
        };
    }

    function sourceFor(repo: string, version = "1.0.0") {
        return { repo, id: "clock", version, sha: COMMIT };
    }

    it("returns the entry when the branch head has a newer version", async () => {
        indexFor = () => indexWithVersion("1.2.0");
        const found = await findRepoWidgetUpdate(sourceFor("owner/newer"));
        expect(found?.version).toBe("1.2.0");
        expect(found?.id).toBe("clock");
    });

    it("returns null when the version is the same or older", async () => {
        indexFor = () => indexWithVersion("1.0.0");
        expect(await findRepoWidgetUpdate(sourceFor("owner/same"))).toBeNull();
        indexFor = () => indexWithVersion("0.9.0");
        expect(
            await findRepoWidgetUpdate(sourceFor("owner/older", "1.0.0")),
        ).toBeNull();
    });

    it("returns null when the widget is no longer in the index", async () => {
        indexFor = () => ({ schema: 1, plugins: [], widgets: [] });
        expect(await findRepoWidgetUpdate(sourceFor("owner/gone"))).toBeNull();
    });

    it("returns null on a network error instead of throwing", async () => {
        globalThis.fetch = vi.fn(async () => {
            throw new TypeError("network down");
        }) as typeof fetch;
        await expect(
            findRepoWidgetUpdate(sourceFor("owner/offline")),
        ).resolves.toBeNull();
    });

    it("never contacts a server other than GitHub", async () => {
        indexFor = () => indexWithVersion("2.0.0");
        expect(
            await findRepoWidgetUpdate(
                sourceFor("https://git.example.com/owner/repo"),
            ),
        ).toBeNull();
        expect(indexCalls).toEqual([]);
    });

    it("reuses the branch-head index for the same repo", async () => {
        indexFor = () => indexWithVersion("2.0.0");
        await findRepoWidgetUpdate(sourceFor("owner/cached"));
        await findRepoWidgetUpdate(sourceFor("owner/cached"));
        const indexFetches = indexCalls.filter((u) =>
            u.endsWith("/index.json"),
        );
        expect(indexFetches).toHaveLength(1);
    });
});

describe("repo widget icons", () => {
    // The icon bytes are "hello", so SHA_HELLO and size 5 verify them.
    const realFetch = globalThis.fetch;
    let iconStatus: number;
    let iconBody: string;

    function indexWith(icon: unknown) {
        return {
            schema: 1,
            plugins: [],
            widgets: [
                {
                    id: "clock",
                    name: "Clock",
                    version: "1.1.0",
                    description: "d",
                    author: "a",
                    path: "widgets/clock/widget.html",
                    sha256: SHA_HELLO,
                    size: 5,
                    icon,
                },
            ],
        };
    }

    function mockFetch(icon: unknown) {
        globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
            const url = String(input);
            if (url.includes("/commits/")) {
                return new Response(COMMIT, { status: 200 });
            }
            if (url.endsWith("/index.json")) {
                return new Response(JSON.stringify(indexWith(icon)), {
                    status: 200,
                });
            }
            if (url.endsWith("/icon.png")) {
                return new Response(iconBody, { status: iconStatus });
            }
            return new Response("hello", { status: 200 });
        }) as typeof fetch;
    }

    const validIcon = {
        path: "widgets/clock/icon.png",
        sha256: SHA_HELLO,
        size: 5,
    };

    beforeEach(() => {
        addBundleWidget.mockReset().mockResolvedValue("zam_1");
        updateBundleWidget.mockReset().mockResolvedValue(undefined);
        uploadWidgetIcon.mockReset().mockResolvedValue("mxc://x/icon");
        prepareBundleFromBytes.mockReset().mockResolvedValue({
            name: undefined,
            file: { url: "mxc://x/y" },
        });
        iconStatus = 200;
        iconBody = "hello";
    });

    afterEach(() => {
        globalThis.fetch = realFetch;
    });

    it("uploads a verified icon and passes it as the avatar on install", async () => {
        mockFetch(validIcon);
        await installRepoWidget("owner/repo", "clock", "!room:x");
        expect(uploadWidgetIcon).toHaveBeenCalledTimes(1);
        expect(
            new TextDecoder().decode(uploadWidgetIcon.mock.calls[0][0]),
        ).toBe("hello");
        expect(addBundleWidget.mock.calls[0][1].avatarUrl).toBe("mxc://x/icon");
    });

    it("installs without an avatar when the icon hash is wrong", async () => {
        mockFetch({ ...validIcon, sha256: "0".repeat(64) });
        const id = await installRepoWidget("owner/repo", "clock", "!room:x");
        expect(id).toBe("zam_1");
        expect(uploadWidgetIcon).not.toHaveBeenCalled();
        expect(addBundleWidget.mock.calls[0][1].avatarUrl).toBeUndefined();
    });

    it("installs without an avatar when the icon download fails", async () => {
        iconStatus = 404;
        mockFetch(validIcon);
        const id = await installRepoWidget("owner/repo", "clock", "!room:x");
        expect(id).toBe("zam_1");
        expect(uploadWidgetIcon).not.toHaveBeenCalled();
        expect(addBundleWidget).toHaveBeenCalledTimes(1);
    });

    it("installs without an avatar when the icon upload throws", async () => {
        uploadWidgetIcon.mockRejectedValue(new Error("quota"));
        mockFetch(validIcon);
        const id = await installRepoWidget("owner/repo", "clock", "!room:x");
        expect(id).toBe("zam_1");
        expect(addBundleWidget.mock.calls[0][1].avatarUrl).toBeUndefined();
    });

    it("passes no icon work when the entry has no icon", async () => {
        mockFetch(undefined);
        await installRepoWidget("owner/repo", "clock", "!room:x");
        expect(uploadWidgetIcon).not.toHaveBeenCalled();
        expect(addBundleWidget.mock.calls[0][1].avatarUrl).toBeUndefined();
    });

    it("uploads the icon on update and passes it as the avatar", async () => {
        mockFetch(validIcon);
        const widget = {
            id: "zam_old",
            stateType: "im.vector.modular.widgets",
            type: "m.custom",
            url: "https://zam.crafty.moe/widget.html",
            name: "Clock",
            data: {},
            creatorUserId: "@a:x",
            senderId: "@a:x",
            waitForIframeLoad: true,
            avatarUrl: "mxc://x/old",
            bundle: {
                file: {
                    url: "mxc://x/old",
                    key: {},
                    iv: "i",
                    hashes: {},
                    v: "v2",
                },
                source: {
                    repo: "owner/repo",
                    id: "clock",
                    version: "1.0.0",
                    sha: "b".repeat(40),
                },
            },
        } as unknown as RoomWidget;
        await updateRepoWidget("!room:x", widget);
        expect(updateBundleWidget.mock.calls[0][2].avatarUrl).toBe(
            "mxc://x/icon",
        );
    });
});

describe("updateRepoWidget", () => {
    const realFetch = globalThis.fetch;
    let version: string;

    function roomWidget(): RoomWidget {
        return {
            id: "zam_old",
            stateType: "im.vector.modular.widgets",
            type: "m.custom",
            url: "https://zam.crafty.moe/widget.html",
            name: "Clock",
            data: {},
            creatorUserId: "@a:x",
            senderId: "@a:x",
            waitForIframeLoad: true,
            bundle: {
                file: {
                    url: "mxc://x/old",
                    key: { k: "k" },
                    iv: "i",
                    hashes: { sha256: "h" },
                    v: "v2",
                },
                source: {
                    repo: "owner/update",
                    id: "clock",
                    version: "1.0.0",
                    sha: "b".repeat(40),
                },
            },
        } as unknown as RoomWidget;
    }

    beforeEach(() => {
        updateBundleWidget.mockReset().mockResolvedValue(undefined);
        prepareBundleFromBytes.mockReset().mockResolvedValue({
            name: undefined,
            file: { url: "mxc://x/new" },
        });
        version = "1.1.0";
        globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
            const url = String(input);
            if (url.includes("/commits/")) {
                return new Response(COMMIT, { status: 200 });
            }
            if (url.endsWith("/index.json")) {
                return new Response(
                    JSON.stringify({
                        schema: 1,
                        plugins: [],
                        widgets: [
                            {
                                id: "clock",
                                name: "Clock",
                                version,
                                description: "d",
                                author: "a",
                                path: "widgets/clock/widget.html",
                                sha256: SHA_HELLO,
                                size: 5,
                            },
                        ],
                    }),
                    { status: 200 },
                );
            }
            return new Response("hello", { status: 200 });
        }) as typeof fetch;
    });

    afterEach(() => {
        globalThis.fetch = realFetch;
    });

    it("downloads the pinned file and replaces the widget under the same state key", async () => {
        const w = roomWidget();
        await updateRepoWidget("!room:x", w);
        expect(updateBundleWidget).toHaveBeenCalledWith("!room:x", w, {
            name: "Clock",
            file: { url: "mxc://x/new" },
            source: {
                repo: "owner/update",
                id: "clock",
                version: "1.1.0",
                sha: COMMIT,
            },
        });
    });

    it("refuses a version that is not newer, without touching the room", async () => {
        version = "1.0.0";
        await expect(
            updateRepoWidget("!room:x", roomWidget()),
        ).rejects.toThrow();
        expect(updateBundleWidget).not.toHaveBeenCalled();
    });

    it("refuses a widget that has no repo source", async () => {
        const w = roomWidget();
        w.bundle = { file: w.bundle!.file };
        await expect(updateRepoWidget("!room:x", w)).rejects.toThrow();
        expect(updateBundleWidget).not.toHaveBeenCalled();
    });
});
