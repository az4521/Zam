const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
    createDesktopPush,
    discoverGateway,
    serviceFile,
    FALLBACK_GATEWAY,
    SERVICE_NAME,
} = require("./desktopPush.cjs");
const { sortDistributors } = require("./unifiedPush.cjs");

const KDE = "org.unifiedpush.Distributor.kde";
const OTHER = "org.unifiedpush.Distributor.other";
const ownGateway = async () => ({
    status: 200,
    json: async () => ({ unifiedpush: { gateway: "matrix" } }),
});

function rig({ distributors = [KDE], registerError = null, dir } = {}) {
    dir ??= fs.mkdtempSync(path.join(os.tmpdir(), "zam-push-"));
    const calls = [];
    const statuses = [];
    const messages = [];
    let handlers = null;
    const push = createDesktopPush({
        app: {
            getPath: (p) => (p === "exe" ? "/opt/zam" : dir),
            isPackaged: true,
        },
        inFlatpak: false,
        fetch: ownGateway,
        platform: "linux",
        env: { XDG_DATA_HOME: dir, APPIMAGE: "/home/me/Zam 1.AppImage" },
        onStatus: (s) => statuses.push(s),
        onMessage: (m) => messages.push(m.toString()),
        createConnector: (opts) => {
            handlers = opts;
            const log =
                (name, value) =>
                async (...args) => {
                    calls.push([name, ...args]);
                    return value;
                };
            return {
                claimName: log("claim"),
                releaseName: log("release"),
                reloadServices: log("reload"),
                distributors: async () =>
                    distributors.map((name) => ({ name, label: name })),
                register: async (...args) => {
                    calls.push(["register", ...args]);
                    if (registerError) throw registerError;
                },
                unregister: log("unregister"),
                close: () => {},
            };
        },
    });
    const service = path.join(
        dir,
        "dbus-1",
        "services",
        `${SERVICE_NAME}.service`,
    );
    const settled = () => new Promise((r) => setTimeout(r, 20));
    return {
        push,
        calls,
        statuses,
        messages,
        dir,
        service,
        settled,
        handlers: () => handlers,
        token: () => calls.findLast((c) => c[0] === "register")[2],
    };
}

test("KDE's distributor comes first and other names are left out", () => {
    assert.deepEqual(
        sortDistributors([
            "org.unifiedpush.Distributor.aaa",
            "org.freedesktop.DBus",
            KDE,
            KDE,
        ]),
        [KDE, "org.unifiedpush.Distributor.aaa"],
    );
});

test("the push server's own Matrix gateway is used only when it says so", async () => {
    assert.equal(
        await discoverGateway("https://ntfy.example/up123?up=1", ownGateway),
        "https://ntfy.example/_matrix/push/v1/notify",
    );
    for (const fetchFn of [
        async () => ({ status: 404 }),
        async () => ({ status: 200, json: async () => ({}) }),
        async () => {
            throw new Error("offline");
        },
    ])
        assert.equal(
            await discoverGateway("https://p.example/x", fetchFn),
            FALLBACK_GATEWAY,
        );
});

test("enabling writes the service file before registering", async () => {
    const r = rig();
    const status = await r.push.setEnabled(true);
    assert.equal(status.enabled, true);
    assert.deepEqual(
        r.calls.map((c) => c[0]),
        ["reload", "claim", "register"],
    );
    assert.equal(
        fs.readFileSync(r.service, "utf8"),
        serviceFile(["/home/me/Zam 1.AppImage"]),
    );
});

test("an endpoint is reported with its gateway and survives a restart", async () => {
    const r = rig();
    await r.push.setEnabled(true);
    r.handlers().onEndpoint("someone-else", "https://p.example/no");
    r.handlers().onEndpoint(r.token(), "https://p.example/yes");
    await r.settled();
    assert.equal(r.statuses.at(-1).endpoint, "https://p.example/yes");
    assert.equal(
        r.statuses.at(-1).gateway,
        "https://p.example/_matrix/push/v1/notify",
    );
    const again = rig({ dir: r.dir });
    await again.push.start();
    assert.equal(again.token(), r.token());
    assert.equal(again.push.status().endpoint, "https://p.example/yes");
});

test("only messages for our own token are handled", async () => {
    const r = rig();
    await r.push.setEnabled(true);
    r.handlers().onMessage("stale", Buffer.from("no"));
    r.handlers().onMessage(r.token(), Buffer.from("yes"));
    assert.deepEqual(r.messages, ["yes"]);
});

test("disabling unregisters and removes the service file", async () => {
    const r = rig();
    await r.push.setEnabled(true);
    const token = r.token();
    const status = await r.push.setEnabled(false);
    assert.equal(status.enabled, false);
    assert.equal(status.endpoint, null);
    assert.deepEqual(r.calls.at(-2), ["unregister", KDE, token]);
    assert.equal(fs.existsSync(r.service), false);
    r.handlers().onMessage(token, Buffer.from("late"));
    assert.deepEqual(r.messages, []);
});

test("changing distributor unregisters from the old one and takes a new token", async () => {
    const r = rig({ distributors: [KDE, OTHER] });
    await r.push.setEnabled(true);
    const token = r.token();
    await r.push.setEnabled(true, OTHER);
    assert.ok(r.calls.some((c) => c[0] === "unregister" && c[1] === KDE));
    assert.equal(r.calls.at(-1)[1], OTHER);
    assert.notEqual(r.token(), token);
});

test("a refused registration reports the distributor's reason", async () => {
    const err = Object.assign(new Error("x"), { reason: "ACTION_REQUIRED" });
    const r = rig({ registerError: err });
    assert.equal((await r.push.setEnabled(true)).error, "ACTION_REQUIRED");
    const none = rig({ distributors: [] });
    assert.equal((await none.push.setEnabled(true)).error, "NO_DISTRIBUTOR");
});
