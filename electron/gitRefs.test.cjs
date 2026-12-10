// Run with: node --test electron/gitRefs.test.cjs

const test = require("node:test");
const assert = require("node:assert/strict");
const {
    fetchGitRefs,
    validName,
    GIT_USER_AGENT,
    MAX_BYTES,
} = require("./gitRefs.cjs");

const BASE =
    "https://github.com/owner/repo.git/info/refs?service=git-upload-pack";

// Fake fetch keyed by URL. Each route is a Response or a function(init).
function fakeFetch(routes) {
    const calls = [];
    const fn = async (url, init) => {
        calls.push({ url, init });
        const route = routes[url];
        if (!route) return new Response("nope", { status: 404 });
        return typeof route === "function" ? route(init) : route;
    };
    return { fn, calls };
}

test("validName accepts GitHub-style names and rejects traversal", () => {
    assert.equal(validName("owner"), true);
    assert.equal(validName("zam-plugins"), true);
    assert.equal(validName("a.b_c"), true);
    assert.equal(validName(".."), false);
    assert.equal(validName("a..b"), false);
    assert.equal(validName("-leading"), false);
    assert.equal(validName("has/slash"), false);
    assert.equal(validName("x".repeat(101)), false);
    assert.equal(validName(undefined), false);
});

test("returns the body text and sends the git User-Agent", async () => {
    const { fn, calls } = fakeFetch({
        [BASE]: new Response("0000ADVERT", { status: 200 }),
    });
    const text = await fetchGitRefs("owner", "repo", { fetch: fn });
    assert.equal(text, "0000ADVERT");
    assert.equal(calls.length, 1);
    assert.equal(calls[0].init.headers["User-Agent"], GIT_USER_AGENT);
    assert.equal(calls[0].init.headers["User-Agent"], "git/2.45.0");
});

test("invalid owner or repo never requests", async () => {
    const { fn, calls } = fakeFetch({});
    assert.equal(await fetchGitRefs("..", "repo", { fetch: fn }), null);
    assert.equal(await fetchGitRefs("owner", "a/b", { fetch: fn }), null);
    assert.equal(calls.length, 0);
});

test("follows a redirect to github.com", async () => {
    const { fn, calls } = fakeFetch({
        [BASE]: new Response(null, {
            status: 301,
            headers: {
                location:
                    "https://github.com/owner/renamed.git/info/refs?service=git-upload-pack",
            },
        }),
        "https://github.com/owner/renamed.git/info/refs?service=git-upload-pack":
            new Response("ok", { status: 200 }),
    });
    assert.equal(await fetchGitRefs("owner", "repo", { fetch: fn }), "ok");
    assert.equal(calls.length, 2);
});

test("refuses a redirect to another host", async () => {
    const { fn, calls } = fakeFetch({
        [BASE]: new Response(null, {
            status: 302,
            headers: { location: "https://evil.example/info/refs" },
        }),
        "https://evil.example/info/refs": new Response("secret", {
            status: 200,
        }),
    });
    assert.equal(await fetchGitRefs("owner", "repo", { fetch: fn }), null);
    assert.equal(calls.length, 1);
});

test("refuses a redirect to a non-https github.com URL", async () => {
    const { fn } = fakeFetch({
        [BASE]: new Response(null, {
            status: 302,
            headers: { location: "http://github.com/owner/repo.git/info/refs" },
        }),
    });
    assert.equal(await fetchGitRefs("owner", "repo", { fetch: fn }), null);
});

test("stops after too many redirects", async () => {
    const loop = () =>
        new Response(null, {
            status: 302,
            headers: { location: BASE },
        });
    const { fn, calls } = fakeFetch({ [BASE]: loop });
    assert.equal(await fetchGitRefs("owner", "repo", { fetch: fn }), null);
    assert.equal(calls.length, 4); // the first request plus MAX_REDIRECTS (3)
});

test("non-200 gives null", async () => {
    const { fn } = fakeFetch({ [BASE]: new Response("x", { status: 403 }) });
    assert.equal(await fetchGitRefs("owner", "repo", { fetch: fn }), null);
});

test("a body over the cap gives null", async () => {
    const big = "a".repeat(MAX_BYTES + 1);
    const { fn } = fakeFetch({ [BASE]: new Response(big, { status: 200 }) });
    assert.equal(await fetchGitRefs("owner", "repo", { fetch: fn }), null);
});

test("a fetch that throws gives null", async () => {
    const fn = async () => {
        throw new Error("network down");
    };
    assert.equal(await fetchGitRefs("owner", "repo", { fetch: fn }), null);
});

test("a stalled fetch times out to null", async () => {
    const fn = (_url, init) =>
        new Promise((_resolve, reject) => {
            init.signal.addEventListener("abort", () =>
                reject(new Error("aborted")),
            );
        });
    assert.equal(
        await fetchGitRefs("owner", "repo", { fetch: fn, timeoutMs: 20 }),
        null,
    );
});
