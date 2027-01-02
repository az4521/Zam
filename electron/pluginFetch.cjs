// HTTP requests for plugins (zam.network.fetch, src/lib/plugins/
// pluginFetch.ts), made by Chromium's network stack through net.request: the
// user's proxy, the HTTP cache and pooled connections apply, CORS does not.
// No session cookies are sent or kept.
//
// The page picks an id, opens the request, then pulls the body one chunk at a
// time, so a large file is never held here. A redirect is not followed: it is
// returned as the 3xx it is, and the page checks the target against the
// manifest's `fetch` list before asking for it (net.fetch cannot do that, see
// linkPage.cjs). As with pluginSockets.cjs that list is checked in the page:
// main only checks the request is well formed, and ends a page's requests when
// that page goes away.

const PLUGIN_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const METHOD = /^[A-Z]{1,20}$/;
const MAX_REQUESTS_PER_PLUGIN = 64;
const CACHE_MODES = new Set([
    "default",
    "no-store",
    "reload",
    "no-cache",
    "force-cache",
    "only-if-cached",
]);
// Electron's names. A request without one is sent as "idle".
const PRIORITIES = new Set(["lowest", "low", "medium", "highest"]);

const errorText = (err) => String(err?.message ?? err);

function badRequest(r) {
    if (!r || typeof r !== "object") return "bad request";
    if (!Number.isSafeInteger(r.id)) return "bad id";
    if (typeof r.pluginId !== "string" || !PLUGIN_ID.test(r.pluginId))
        return "bad plugin id";
    if (typeof r.url !== "string" || !/^https?:\/\//i.test(r.url))
        return "bad url";
    if (typeof r.method !== "string" || !METHOD.test(r.method))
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
    if (r.body != null && !(r.body instanceof Uint8Array)) return "bad body";
    if (r.cache !== undefined && !CACHE_MODES.has(r.cache)) return "bad cache";
    if (r.priority !== undefined && !PRIORITIES.has(r.priority))
        return "bad priority";
    return null;
}

/**
 * @param {import("electron").IpcMain} ipcMain
 * @param {typeof import("electron").net} electronNet
 */
function registerPluginFetch(ipcMain, electronNet) {
    /** `${sender.id}:${id}` -> { pluginId, sender, req, chunks } */
    const requests = new Map();
    /** webContents ids we already watch for going away. */
    const watched = new Set();
    const keyOf = (event, id) => `${event.sender.id}:${id}`;

    const end = (key) => {
        const entry = requests.get(key);
        if (!entry) return;
        requests.delete(key);
        entry.req.abort();
    };

    const watch = (sender) => {
        if (watched.has(sender.id)) return;
        const senderId = sender.id;
        watched.add(senderId);
        const endAll = () => {
            for (const [key, e] of [...requests])
                if (e.sender === sender) end(key);
        };
        // A reload starts a new page whose plugins know nothing of these.
        sender.on("did-start-navigation", (details) => {
            if (details?.isMainFrame !== false && !details?.isSameDocument)
                endAll();
        });
        sender.on("render-process-gone", endAll);
        sender.once("destroyed", () => {
            endAll();
            watched.delete(senderId);
        });
    };

    ipcMain.handle("plugin-fetch:open", (event, r) => {
        const bad = badRequest(r);
        if (bad) return { ok: false, error: bad };
        const key = keyOf(event, r.id);
        if (requests.has(key)) return { ok: false, error: "bad id" };
        let mine = 0;
        for (const e of requests.values())
            if (e.pluginId === r.pluginId) mine++;
        if (mine >= MAX_REQUESTS_PER_PLUGIN)
            return { ok: false, error: "too many requests" };
        watch(event.sender);
        return new Promise((resolve) => {
            const fail = (err) => {
                // Once the body has begun, the next read tells the page.
                if (requests.get(key)?.chunks) return;
                requests.delete(key);
                resolve({ ok: false, error: errorText(err) });
            };
            let req;
            try {
                req = electronNet.request({
                    url: r.url,
                    method: r.method,
                    redirect: "manual",
                    credentials: "omit",
                    useSessionCookies: false,
                    cache: r.cache ?? "default",
                    ...(r.priority && { priority: r.priority }),
                });
                for (const [name, value] of r.headers)
                    req.setHeader(name, value);
            } catch (err) {
                req?.abort();
                return fail(err);
            }
            const entry = {
                pluginId: r.pluginId,
                sender: event.sender,
                req,
                chunks: null,
            };
            requests.set(key, entry);
            // Stays attached: an error with no listener would end the app.
            req.on("error", fail);
            req.on("abort", () => fail("aborted"));
            req.on("redirect", (status, _method, location) => {
                resolve({
                    ok: true,
                    status,
                    statusText: "",
                    headers: [["location", location]],
                    redirect: location,
                });
                end(key);
            });
            req.on("response", (res) => {
                // Read errors reach the page through `chunks`.
                res.on("error", () => {});
                entry.chunks = res[Symbol.asyncIterator]();
                resolve({
                    ok: true,
                    status: res.statusCode,
                    statusText: res.statusMessage || "",
                    headers: Object.entries(res.headers).map(([k, v]) => [
                        k,
                        Array.isArray(v) ? v.join(", ") : String(v),
                    ]),
                });
            });
            try {
                if (r.body?.length) req.write(Buffer.from(r.body));
                req.end();
            } catch (err) {
                req.abort();
                fail(err);
            }
        });
    });

    // The next piece of the body; no `data` means that was all of it.
    ipcMain.handle("plugin-fetch:read", async (event, id) => {
        const key = keyOf(event, id);
        const entry = requests.get(key);
        if (!entry?.chunks) return { ok: false, error: "aborted" };
        try {
            const { done, value } = await entry.chunks.next();
            if (!done) return { ok: true, data: new Uint8Array(value) };
            requests.delete(key);
            return { ok: true };
        } catch (err) {
            end(key);
            return { ok: false, error: errorText(err) };
        }
    });

    ipcMain.handle("plugin-fetch:cancel", (event, id) => end(keyOf(event, id)));
}

module.exports = { registerPluginFetch };
