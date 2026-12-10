// Branch-to-SHA lookups for plugin installs and updates, through git's
// smart-HTTP ref advertisement (github.com/<owner>/<repo>.git/info/refs). That
// endpoint is not subject to the REST API's 60 requests/hour limit, but it has
// no CORS headers, so only this main process (and the Android shell) can read
// it. The body is returned as text; the renderer parses it (gitRefs.ts).
//
// Fails closed: any problem gives null. Redirects are followed by hand and only
// to https://github.com. The fetch is injected (netRequestFetch(net) in
// main.cjs) so the proxy setting applies and the module is testable.

const NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
const GIT_USER_AGENT = "git/2.45.0";
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 15000;

/** A GitHub owner or repo name we will put in a URL. */
function validName(name) {
    return (
        typeof name === "string" &&
        NAME_PATTERN.test(name) &&
        !name.includes("..")
    );
}

/** The redirect target is acceptable only if it is https on github.com. */
function isGithubUrl(u) {
    return u.protocol === "https:" && u.hostname === "github.com";
}

/** Reads the body as text up to `limit` bytes; null when over the limit. */
async function readCapped(res, limit) {
    if (!res.body) {
        const text = await res.text();
        return Buffer.byteLength(text) > limit ? null : text;
    }
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > limit) {
            await reader.cancel().catch(() => {});
            return null;
        }
        chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks, total).toString("utf8");
}

async function fetchWithin(owner, repo, deps, signal) {
    let current = new URL(
        `https://github.com/${owner}/${repo}.git/info/refs?service=git-upload-pack`,
    );
    for (let hop = 0; ; hop++) {
        const res = await deps.fetch(current.href, {
            method: "GET",
            redirect: "manual",
            credentials: "omit",
            signal,
            headers: { "User-Agent": GIT_USER_AGENT, Accept: "*/*" },
        });
        if (res.status >= 300 && res.status < 400) {
            const location = res.headers?.get?.("location");
            if (res.body) res.body.cancel().catch(() => {});
            if (!location || hop >= MAX_REDIRECTS) return null;
            const next = new URL(location, current);
            if (!isGithubUrl(next)) return null;
            current = next;
            continue;
        }
        if (res.status !== 200) {
            if (res.body) res.body.cancel().catch(() => {});
            return null;
        }
        return await readCapped(res, MAX_BYTES);
    }
}

/**
 * The ref advertisement text for owner/repo, or null on any failure.
 * @param {string} owner
 * @param {string} repo
 * @param {{ fetch: (url: string, init: object) => Promise<Response>, timeoutMs?: number }} deps
 */
async function fetchGitRefs(owner, repo, deps) {
    if (!validName(owner) || !validName(repo)) return null;
    const controller = new AbortController();
    let timer;
    const timeout = new Promise((resolve) => {
        timer = setTimeout(() => {
            controller.abort();
            resolve(null);
        }, deps.timeoutMs ?? TIMEOUT_MS);
    });
    try {
        const work = fetchWithin(owner, repo, deps, controller.signal);
        return await Promise.race([work, timeout]).catch(() => null);
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

module.exports = {
    fetchGitRefs,
    validName,
    GIT_USER_AGENT,
    MAX_BYTES,
    MAX_REDIRECTS,
};
