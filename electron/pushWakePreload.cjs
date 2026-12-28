// The hidden page a push-started Zam talks to its service worker through
// (pushWake.cjs). It runs no page script, only this.
const { ipcRenderer } = require("electron");

const worker = navigator.serviceWorker.getRegistration("/").then((r) => {
    if (!r?.active) throw new Error("no service worker");
    return r.active;
});
worker.catch(() => {});

/** Pass a message to the worker, and what it answers to the app as job `id`. */
async function toWorker(id, message) {
    try {
        const active = await worker;
        const channel = new MessageChannel();
        channel.port1.onmessage = async (e) => {
            // The worker's homeserver requests, so each account's go over its
            // own Tor circuits (accountRequests.cjs).
            if (e.data?.type === "request") {
                const { request } = e.data;
                const answer = await ipcRenderer
                    .invoke("proxy:account-request", request)
                    .catch((err) => ({ ok: false, error: String(err) }));
                channel.port1.postMessage({
                    type: "answer",
                    id: request.id,
                    answer,
                });
            } else if (e.data?.type === "request-cancel") {
                ipcRenderer.send("proxy:account-cancel", e.data.id);
            } else ipcRenderer.send("push-wake:worker", id, e.data);
        };
        active.postMessage(message, [channel.port2]);
    } catch (err) {
        console.error("[push]", err);
    }
}

ipcRenderer.on("push-wake:push", (_e, id, data, shown) =>
    toWorker(id, { type: "DESKTOP_PUSH", data, shown }),
);
ipcRenderer.on("push-wake:reply", (_e, id, reply) =>
    toWorker(id, { type: "DESKTOP_REPLY", reply }),
);

ipcRenderer.on("push-wake:closed", async (_e, tag) => {
    try {
        (await worker).postMessage({ type: "DESKTOP_PUSH_CLOSED", tag });
    } catch {
        // No worker, no ring to end.
    }
});
