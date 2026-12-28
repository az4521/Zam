// HTTP requests made as one signed-in account while another one is active
// (src/lib/accountFetch.ts, and the service worker of a push-started Zam
// through pushWakePreload.cjs). Everything the page fetches itself goes over
// the active account's Tor circuits; these go through a session of the
// account's own (accountSession in proxy.cjs).
//
// A redirect is handed back, not followed: the caller drops the access token
// before going to another host. Android's counterpart is AccountRequest.java.

const MAX_BODY_BYTES = 32 * 1024 * 1024;

function badRequest(r) {
    if (!r || typeof r !== "object") return "bad request";
    if (typeof r.id !== "string" || !r.id) return "bad id";
    if (typeof r.account !== "string" || !r.account) return "bad account";
    if (typeof r.url !== "string" || !/^https?:\/\//i.test(r.url))
        return "bad url";
    if (typeof r.method !== "string" || !/^[A-Z]{1,20}$/.test(r.method))
        return "bad method";
    if (
        !Array.isArray(r.headers) ||
        !r.headers.every(
            (h) =>
                Array.isArray(h) &&
                h.length === 2 &&
                h.every((s) => typeof s === "string"),
        )
    )
        return "bad headers";
    if (r.body !== null && typeof r.body !== "string") return "bad body";
    return null;
}

/** Response headers as pairs; a repeated one comes as an array. */
function headerPairs(headers) {
    return Object.entries(headers).flatMap(([name, value]) =>
        [value].flat().map((v) => [name, String(v)]),
    );
}

/**
 * @param {import("electron").IpcMain} ipcMain
 * @param {typeof import("electron").net} electronNet
 * @param {(account: string) => Promise<import("electron").Session | null>} accountSession
 */
function registerAccountRequests(ipcMain, electronNet, accountSession) {
    /** `${sender.id}:${id}` -> cancel */
    const running = new Map();

    ipcMain.on("proxy:account-cancel", (event, id) =>
        running.get(`${event.sender.id}:${id}`)?.(),
    );

    ipcMain.handle("proxy:account-request", async (event, r) => {
        const bad = badRequest(r);
        if (bad) return { ok: false, error: bad };
        const key = `${event.sender.id}:${r.id}`;
        let cancelled = false;
        let req = null;
        running.set(key, () => {
            cancelled = true;
            req?.abort();
        });
        try {
            const session = await accountSession(r.account);
            if (!session) return null;
            // Not sent at all then: a token refresh the page has given up on
            // must not use up the refresh token.
            if (cancelled) return { ok: false, error: "cancelled" };
            return await new Promise((resolve, reject) => {
                req = electronNet.request({
                    url: r.url,
                    method: r.method,
                    session,
                    redirect: "manual",
                    credentials: "omit",
                    useSessionCookies: false,
                });
                for (const [name, value] of r.headers)
                    req.setHeader(name, value);
                req.on("error", reject);
                req.on("abort", () => reject(new Error("aborted")));
                req.on("redirect", (status, _method, location) =>
                    resolve({
                        ok: true,
                        status,
                        headers: [["location", location]],
                        body: new Uint8Array(),
                    }),
                );
                req.on("response", (res) => {
                    const chunks = [];
                    let size = 0;
                    res.on("data", (chunk) => {
                        size += chunk.length;
                        if (size <= MAX_BODY_BYTES) return chunks.push(chunk);
                        reject(new Error("response too large"));
                        req.abort();
                    });
                    res.on("error", reject);
                    res.on("aborted", () => reject(new Error("aborted")));
                    res.on("end", () =>
                        resolve({
                            ok: true,
                            status: res.statusCode,
                            headers: headerPairs(res.headers),
                            body: new Uint8Array(Buffer.concat(chunks)),
                        }),
                    );
                });
                if (r.body === null) req.end();
                else req.end(r.body, "utf8");
            });
        } catch (err) {
            return { ok: false, error: String(err?.message ?? err) };
        } finally {
            running.delete(key);
        }
    });
}

module.exports = { registerAccountRequests };
