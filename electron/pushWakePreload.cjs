// The hidden page a push-started Zam talks to its service worker through
// (pushWake.cjs). It runs no page script, only this.
const { ipcRenderer } = require("electron");

const worker = navigator.serviceWorker.getRegistration("/").then((r) => {
    if (!r?.active) throw new Error("no service worker");
    return r.active;
});
worker.catch(() => {});

ipcRenderer.on("push-wake:push", async (_e, id, data, shown) => {
    const reply = (message) =>
        ipcRenderer.send("push-wake:worker", id, message);
    try {
        const active = await worker;
        const channel = new MessageChannel();
        channel.port1.onmessage = (e) => reply(e.data);
        active.postMessage({ type: "DESKTOP_PUSH", data, shown }, [
            channel.port2,
        ]);
    } catch (err) {
        console.error("[push]", err);
    }
});

ipcRenderer.on("push-wake:closed", async (_e, tag) => {
    try {
        (await worker).postMessage({ type: "DESKTOP_PUSH_CLOSED", tag });
    } catch {
        // No worker, no ring to end.
    }
});
