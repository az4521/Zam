const test = require("node:test");
const assert = require("node:assert/strict");
const net = require("node:net");
const { once } = require("node:events");
const {
    createProxyRelay,
    parseUpstream,
    canIsolate,
} = require("./proxyRelay.cjs");

async function listen(t, onSocket) {
    const open = new Set();
    const server = net.createServer((s) => {
        open.add(s);
        s.on("error", () => {});
        onSocket(s);
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => {
        for (const s of open) s.destroy();
        server.close();
    });
    return server.address().port;
}

/** A SOCKS5 proxy that wants a password; echoes instead of connecting. */
function socksProxy(t, seen, password) {
    return listen(t, (s) => {
        let step = 0;
        s.on("data", (d) => {
            if (step === 0) {
                assert.deepEqual([...d], [5, 1, 2]);
                s.write(Buffer.from([5, 2]));
            } else if (step === 1) {
                const user = d.subarray(2, 2 + d[1]).toString();
                const pass = d.subarray(3 + d[1]).toString();
                const ok = password === undefined || pass === password;
                seen.push({ user, pass });
                s.write(Buffer.from([1, ok ? 0 : 1]));
            } else if (step === 2) {
                seen.at(-1).host = d.subarray(5, 5 + d[4]).toString();
                // Reply and first payload in one packet.
                s.write(
                    Buffer.concat([
                        Buffer.from([5, 0, 0, 1, 0, 0, 0, 0, 0, 0]),
                        Buffer.from("hi "),
                    ]),
                );
            } else s.write(d);
            step++;
        });
    });
}

/** What Chromium does: SOCKS5 without a sign-in, target sent as a name. */
async function connect(rule, host) {
    const s = net.connect(Number(rule.split(":").pop()), "127.0.0.1");
    s.on("error", () => {});
    let got = Buffer.alloc(0);
    const upTo = async (n) => {
        while (got.length < n)
            got = Buffer.concat([got, (await once(s, "data"))[0]]);
        const out = got.subarray(0, n);
        got = got.subarray(n);
        return out;
    };
    s.write(Buffer.from([5, 1, 0]));
    assert.deepEqual([...(await upTo(2))], [5, 0]);
    s.write(
        Buffer.concat([
            Buffer.from([5, 1, 0, 3, host.length]),
            Buffer.from(host),
            Buffer.from([1, 187]),
        ]),
    );
    const code = (await upTo(10))[1];
    return { s, code, read: async (n) => (await upTo(n)).toString() };
}

test("signs in to a SOCKS5 proxy and passes data both ways", async (t) => {
    const seen = [];
    const port = await socksProxy(t, seen, "pä ss");
    const relay = createProxyRelay();
    t.after(() => relay.retain(new Set()));
    const { rules } = await relay.rewrite(`socks5://127.0.0.1:${port}`, {
        username: "az",
        password: "pä ss",
    });
    assert.match(rules, /^socks5:\/\/127\.0\.0\.1:\d+$/);
    const c = await connect(rules, "matrix.example");
    assert.equal(c.code, 0);
    assert.equal(await c.read(3), "hi ");
    c.s.write("ping");
    assert.equal(await c.read(4), "ping");
    assert.deepEqual(seen, [
        { user: "az", pass: "pä ss", host: "matrix.example" },
    ]);
    assert.equal(
        relay.describe(rules.replace("socks5://", "SOCKS5 ")),
        `SOCKS5 127.0.0.1:${port}`,
    );
    c.s.destroy();
});

test("reports a wrong password as a failed connection", async (t) => {
    const port = await socksProxy(t, [], "right");
    const relay = createProxyRelay();
    t.after(() => relay.retain(new Set()));
    const { rules } = await relay.rewrite(`socks5://127.0.0.1:${port}`, {
        username: "az",
        password: "wrong",
    });
    assert.equal((await connect(rules, "a.example")).code, 1);
});

test("signs in to an HTTP proxy with CONNECT and Basic auth", async (t) => {
    let head = "";
    const port = await listen(t, (s) => {
        s.once("data", (d) => {
            head = d.toString();
            s.write("HTTP/1.1 200 OK\r\nX: y\r\n\r\nhello");
        });
    });
    const relay = createProxyRelay();
    t.after(() => relay.retain(new Set()));
    const { rules } = await relay.rewrite(`127.0.0.1:${port}`, {
        username: "u",
        password: "p",
    });
    const c = await connect(rules, "matrix.example");
    assert.equal(c.code, 0);
    assert.equal(await c.read(5), "hello");
    assert.match(head, /^CONNECT matrix\.example:443 HTTP\/1\.1\r\n/);
    assert.match(head, /Proxy-Authorization: Basic dTpw\r\n/);
    c.s.destroy();
});

test("isolates accounts and hosts, and cuts the old account off", async (t) => {
    const seen = [];
    const port = await socksProxy(t, seen);
    const relay = createProxyRelay();
    t.after(() => relay.retain(new Set()));
    const { rules } = await relay.rewrite(`socks5://127.0.0.1:${port}`, {
        username: "",
        password: "",
        isolate: true,
    });
    relay.setAccount("@a:x");
    const first = await connect(rules, "one.example");
    const again = await connect(rules, "ONE.example");
    const other = await connect(rules, "two.example");
    const closed = once(first.s, "close");
    relay.setAccount("@b:x");
    await closed;
    const second = await connect(rules, "one.example");
    const users = seen.map((x) => x.user);
    assert.equal(users[0], users[1]);
    assert.equal(new Set(users).size, 3);
    for (const c of [again, other, second]) c.s.destroy();
});

test("rewrites only what needs a sign-in, and closes unused relays", async () => {
    const relay = createProxyRelay();
    const plain = await relay.rewrite("http=h:1, socks4://i:2;https=j:3", {
        username: "",
        password: "",
    });
    assert.equal(plain.rules, "http=h:1,socks4://i:2;https=j:3");
    assert.equal(plain.used.size, 0);
    const signed = await relay.rewrite(
        "http=h:1, socks4://i:2;https=j:3,direct://",
        { username: "u", password: "" },
    );
    assert.match(
        signed.rules,
        /^http=socks5:\/\/127\.0\.0\.1:\d+,socks4:\/\/i:2;https=socks5:\/\/127\.0\.0\.1:\d+,direct:\/\/$/,
    );
    relay.retain(new Set());
    await new Promise((r) => setTimeout(r, 50));
    const port = Number(/127\.0\.0\.1:(\d+)/.exec(signed.rules)[1]);
    const [err] = await once(net.connect(port, "127.0.0.1"), "error");
    assert.equal(err.code, "ECONNREFUSED");
});

test("parses proxy rules", () => {
    assert.deepEqual(parseUpstream("socks5://[::1]:9050"), {
        scheme: "socks5",
        host: "::1",
        port: 9050,
    });
    assert.equal(parseUpstream("https://p.example").port, 443);
    assert.equal(parseUpstream("direct://"), null);
});

test("an account's own relay stays on its identity", async (t) => {
    const seen = [];
    const port = await socksProxy(t, seen);
    const relay = createProxyRelay();
    t.after(() => relay.retain(new Set()));
    const prefs = { username: "", password: "", isolate: true };
    const rule = `socks5://127.0.0.1:${port}`;
    const shared = await relay.rewrite(rule, prefs);
    const ofB = await relay.rewrite(rule, prefs, "@b:x");
    assert.notEqual(shared.rules, ofB.rules);
    relay.setAccount("@a:x");
    const a = await connect(shared.rules, "one.example");
    const b = await connect(ofB.rules, "one.example");
    assert.notEqual(seen[0].user, seen[1].user);
    // Switching to B cuts A off, not B, whose identity carries over.
    const closed = once(a.s, "close");
    relay.setAccount("@b:x");
    await closed;
    assert.equal(await b.read(3), "hi ");
    b.s.write("still");
    assert.equal(await b.read(5), "still");
    const active = await connect(shared.rules, "one.example");
    assert.equal(seen[2].user, seen[1].user);
    for (const c of [b, active]) c.s.destroy();
});

test("only SOCKS5 proxies can isolate", () => {
    assert.equal(canIsolate("http=h:1; https=socks5://i:2"), true);
    assert.equal(canIsolate("socks://i:2"), true);
    assert.equal(canIsolate("h:1, socks4://i:2"), false);
    assert.equal(canIsolate(""), false);
});
