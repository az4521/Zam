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
const ME = "@me:example.org";
const ALT = "@alt:example.org";
const ownGateway = async () => ({
    status: 200,
    json: async () => ({ unifiedpush: { gateway: "matrix" } }),
});

async function rig({
    distributors = [KDE],
    registerError = null,
    dir,
    account = ME,
} = {}) {
    dir ??= fs.mkdtempSync(path.join(os.tmpdir(), "zam-push-"));
    const calls = [];
    const statuses = [];
    const messages = [];
    const asked = [];
    let handlers = null;
    const push = createDesktopPush({
        app: {
            getPath: (p) => (p === "exe" ? "/opt/zam" : dir),
            isPackaged: true,
        },
        inFlatpak: false,
        fetch: (url, init, userId) => {
            asked.push(userId);
            return ownGateway();
        },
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
    if (account) await push.account(account, [account]);
    return {
        push,
        asked,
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
    const r = await rig();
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
    const r = await rig();
    await r.push.setEnabled(true);
    r.handlers().onEndpoint("someone-else", "https://p.example/no");
    r.handlers().onEndpoint(r.token(), "https://p.example/yes");
    await r.settled();
    assert.equal(r.statuses.at(-1).endpoint, "https://p.example/yes");
    assert.equal(
        r.statuses.at(-1).gateway,
        "https://p.example/_matrix/push/v1/notify",
    );
    const again = await rig({ dir: r.dir });
    await again.push.start();
    assert.equal(again.token(), r.token());
    assert.equal(again.push.status().endpoint, "https://p.example/yes");
});

test("only messages for our own token are handled", async () => {
    const r = await rig();
    await r.push.setEnabled(true);
    r.handlers().onMessage("stale", Buffer.from("no"));
    r.handlers().onMessage(r.token(), Buffer.from("yes"));
    assert.deepEqual(r.messages, ["yes"]);
});

test("disabling unregisters and removes the service file", async () => {
    const r = await rig();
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
    const r = await rig({ distributors: [KDE, OTHER] });
    await r.push.setEnabled(true);
    const token = r.token();
    await r.push.setEnabled(true, OTHER);
    assert.ok(r.calls.some((c) => c[0] === "unregister" && c[1] === KDE));
    assert.equal(r.calls.at(-1)[1], OTHER);
    assert.notEqual(r.token(), token);
});

test("a refused registration reports the distributor's reason", async () => {
    const err = Object.assign(new Error("x"), { reason: "ACTION_REQUIRED" });
    const r = await rig({ registerError: err });
    assert.equal((await r.push.setEnabled(true)).error, "ACTION_REQUIRED");
    const none = await rig({ distributors: [] });
    assert.equal((await none.push.setEnabled(true)).error, "NO_DISTRIBUTOR");
});

const tokens = (r) =>
    JSON.parse(fs.readFileSync(path.join(r.dir, "desktop-push.json"), "utf8"));

test("each account has its own endpoint, asked about as that account", async () => {
    const r = await rig();
    await r.push.setEnabled(true);
    const mine = r.token();
    r.handlers().onEndpoint(mine, "https://p.example/me");
    await r.settled();
    const before = await r.push.account(ALT, [ME, ALT]);
    assert.deepEqual(
        before.accounts.map((a) => a.userId),
        [ME],
    );
    assert.equal(before.userId, ALT);
    assert.equal(before.endpoint, null);
    const alts = tokens(r).accounts[ALT].token;
    assert.notEqual(alts, mine);
    r.handlers().onEndpoint(alts, "https://p.example/alt");
    await r.settled();
    assert.equal(r.statuses.at(-1).endpoint, "https://p.example/alt");
    assert.deepEqual(r.asked, [ME, ALT]);
    r.handlers().onMessage(mine, Buffer.from("a"));
    r.handlers().onMessage(alts, Buffer.from("b"));
    assert.deepEqual(r.messages, ["a", "b"]);
    assert.equal(
        (await r.push.account(ME, [ME, ALT])).endpoint,
        "https://p.example/me",
    );
});

test("accounts that are not open get a registration too", async () => {
    const r = await rig({ account: null });
    await r.push.account(ME, [ME, ALT]);
    await r.push.setEnabled(true);
    const alts = tokens(r).accounts[ALT].token;
    assert.ok(r.calls.some((c) => c[0] === "register" && c[2] === alts));
    r.handlers().onEndpoint(alts, "https://p.example/alt");
    await r.settled();
    assert.equal(r.statuses.at(-1).endpoint, null);
    assert.deepEqual(r.statuses.at(-1).accounts, [
        {
            userId: ALT,
            endpoint: "https://p.example/alt",
            gateway: "https://p.example/_matrix/push/v1/notify",
        },
    ]);
});

test("signing out unregisters only that account", async () => {
    const r = await rig();
    await r.push.setEnabled(true);
    const mine = r.token();
    await r.push.account(ALT, [ME, ALT]);
    const alts = tokens(r).accounts[ALT].token;
    await r.push.forget(ALT);
    assert.deepEqual(r.calls.at(-1), ["unregister", KDE, alts]);
    assert.deepEqual(Object.keys(tokens(r).accounts), [ME]);
    // One removed while Zam was not looking.
    await r.push.account(ALT, [ALT]);
    assert.ok(r.calls.some((c) => c[0] === "unregister" && c[2] === mine));
});

test("the shared registration stays until every account has moved off it", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zam-push-"));
    fs.writeFileSync(
        path.join(dir, "desktop-push.json"),
        JSON.stringify({
            enabled: true,
            distributor: KDE,
            token: "shared",
            endpoint: "https://p.example/shared",
            gateway: FALLBACK_GATEWAY,
        }),
    );
    const r = await rig({ dir, account: null });
    await r.push.start();
    assert.equal(r.push.status().endpoint, null);
    const dropped = () =>
        r.calls.some((c) => c[0] === "unregister" && c[2] === "shared");
    for (const user of [ME, ALT]) {
        await r.push.account(user, [ME, ALT]);
        assert.equal(dropped(), false);
        r.handlers().onMessage("shared", Buffer.from(user));
        r.handlers().onEndpoint(
            tokens(r).accounts[user].token,
            `https://p.example/${user === ME ? "me" : "alt"}`,
        );
        await r.settled();
    }
    assert.equal(dropped(), true);
    assert.deepEqual(r.messages, [ME, ALT]);
    r.handlers().onMessage("shared", Buffer.from("late"));
    assert.equal(r.messages.length, 2);
});
