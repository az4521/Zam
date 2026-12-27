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
        channel.port1.onmessage = (e) =>
            ipcRenderer.send("push-wake:worker", id, e.data);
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
