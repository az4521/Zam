import { describe, expect, it, vi } from "vitest";
import { createCommitShaResolver, type CommitShaDeps } from "./commitSha";
import { parseRefAdvertisement } from "./gitRefs";

const SHA_MAIN = "a".repeat(40);
const SHA_API = "9".repeat(40);

const ref = (branch = "main") =>
    ({ owner: "owner", repo: "repo", branch }) as Parameters<
        ReturnType<typeof createCommitShaResolver>
    >[0];

function pkt(payload: string): string {
    const len = new TextEncoder().encode(payload).length + 4;
    return len.toString(16).padStart(4, "0") + payload;
}

const ADVERT =
    pkt("# service=git-upload-pack\n") +
    "0000" +
    pkt(`${SHA_MAIN} HEAD\0multi_ack symref=HEAD:refs/heads/main\n`) +
    pkt(`${SHA_MAIN} refs/heads/main\n`) +
    "0000";

function apiOk(sha: string): Response {
    return new Response(sha, { status: 200 });
}

function deps(over: Partial<CommitShaDeps> = {}) {
    const nativeRefsText = vi.fn(async () => ADVERT as string | null);
    const api = vi.fn(async () => apiOk(SHA_API));
    const d: CommitShaDeps = {
        nativeAvailable: () => true,
        nativeRefsText,
        api,
        devApiOverride: () => false,
        now: () => 1_000_000,
        ...over,
    };
    return { d, nativeRefsText, api };
}

describe("createCommitShaResolver", () => {
    it("resolves from the native advertisement without calling the API", async () => {
        const { d, nativeRefsText, api } = deps();
        const resolve = createCommitShaResolver(d);
        expect(await resolve(ref("main"))).toBe(SHA_MAIN);
        expect(nativeRefsText).toHaveBeenCalledTimes(1);
        expect(api).not.toHaveBeenCalled();
    });

    it("falls back to the API when the native branch is missing", async () => {
        const { d, api } = deps();
        const resolve = createCommitShaResolver(d);
        expect(await resolve(ref("nope"))).toBe(SHA_API);
        expect(api).toHaveBeenCalledTimes(1);
    });

    it("falls back to the API when native returns null", async () => {
        const { d, api } = deps({
            nativeRefsText: vi.fn(async () => null),
        });
        const resolve = createCommitShaResolver(d);
        expect(await resolve(ref("main"))).toBe(SHA_API);
        expect(api).toHaveBeenCalledTimes(1);
    });

    it("falls back to the API when the native fetch throws", async () => {
        const { d, api } = deps({
            nativeRefsText: vi.fn(async () => {
                throw new Error("boom");
            }),
        });
        const resolve = createCommitShaResolver(d);
        expect(await resolve(ref("main"))).toBe(SHA_API);
        expect(api).toHaveBeenCalledTimes(1);
    });

    it("uses the API directly when no native path exists", async () => {
        const { d, nativeRefsText, api } = deps({
            nativeAvailable: () => false,
        });
        const resolve = createCommitShaResolver(d);
        expect(await resolve(ref("main"))).toBe(SHA_API);
        expect(nativeRefsText).not.toHaveBeenCalled();
        expect(api).toHaveBeenCalledTimes(1);
    });

    it("keeps the API path under the dev override", async () => {
        const { d, nativeRefsText, api } = deps({
            devApiOverride: () => true,
        });
        const resolve = createCommitShaResolver(d);
        expect(await resolve(ref("main"))).toBe(SHA_API);
        expect(nativeRefsText).not.toHaveBeenCalled();
        expect(api).toHaveBeenCalledTimes(1);
    });

    it("throws the existing error when the API fails too", async () => {
        const { d } = deps({
            nativeAvailable: () => false,
            api: vi.fn(async () => new Response("", { status: 403 })),
        });
        const resolve = createCommitShaResolver(d);
        await expect(resolve(ref("main"))).rejects.toThrow(
            "Couldn't resolve owner/repo@main to a commit (HTTP 403)",
        );
    });

    it("shares one native fetch between two concurrent lookups", async () => {
        const { d, nativeRefsText } = deps();
        const resolve = createCommitShaResolver(d);
        const [a, b] = await Promise.all([
            resolve(ref("main")),
            resolve(ref("main")),
        ]);
        expect(a).toBe(SHA_MAIN);
        expect(b).toBe(SHA_MAIN);
        expect(nativeRefsText).toHaveBeenCalledTimes(1);
    });

    it("reuses the advertisement for 60 seconds, then refetches", async () => {
        let now = 1_000_000;
        const { d, nativeRefsText } = deps({ now: () => now });
        const resolve = createCommitShaResolver(d);
        await resolve(ref("main"));
        now += 59_000;
        await resolve(ref("main"));
        expect(nativeRefsText).toHaveBeenCalledTimes(1);
        now += 2_000;
        await resolve(ref("main"));
        expect(nativeRefsText).toHaveBeenCalledTimes(2);
    });

    it("keys the cache by lowercase owner/repo", async () => {
        const { d, nativeRefsText } = deps();
        const resolve = createCommitShaResolver(d);
        await resolve({
            owner: "Owner",
            repo: "Repo",
            branch: "main",
        } as Parameters<typeof resolve>[0]);
        await resolve({
            owner: "owner",
            repo: "repo",
            branch: "main",
        } as Parameters<typeof resolve>[0]);
        expect(nativeRefsText).toHaveBeenCalledTimes(1);
    });
});

describe("advertisement parsing contract", () => {
    it("the fixture advertisement resolves main", () => {
        expect(parseRefAdvertisement(ADVERT).get("refs/heads/main")).toBe(
            SHA_MAIN,
        );
    });
});

describe("createCommitShaResolver on a Forgejo or Gitea server", () => {
    const forge = (branch = "main") =>
        ({
            host: "git.example.com",
            owner: "owner",
            repo: "repo",
            branch,
        }) as Parameters<ReturnType<typeof createCommitShaResolver>>[0];

    it("reads commit.id from the branch API and skips the native fetch", async () => {
        const api = vi.fn(
            async () =>
                new Response(JSON.stringify({ commit: { id: SHA_API } }), {
                    status: 200,
                }),
        );
        const { d, nativeRefsText } = deps({ api });
        const resolve = createCommitShaResolver(d);
        expect(await resolve(forge())).toBe(SHA_API);
        expect(nativeRefsText).not.toHaveBeenCalled();
        expect(api).toHaveBeenCalledWith(
            "https://git.example.com/api/v1/repos/owner/repo/branches/main",
            expect.anything(),
        );
    });

    it("throws on an HTTP error or an answer without a SHA", async () => {
        const notFound = deps({
            api: vi.fn(async () => new Response("", { status: 404 })),
        });
        await expect(
            createCommitShaResolver(notFound.d)(forge()),
        ).rejects.toThrow(/404/);
        const junk = deps({
            api: vi.fn(async () => new Response('{"commit":{}}')),
        });
        await expect(createCommitShaResolver(junk.d)(forge())).rejects.toThrow(
            /invalid SHA/,
        );
    });

    it("keeps a SHA given as the branch without asking", async () => {
        const { d, api } = deps();
        expect(await createCommitShaResolver(d)(forge(SHA_MAIN))).toBe(
            SHA_MAIN,
        );
        expect(api).not.toHaveBeenCalled();
    });
});
