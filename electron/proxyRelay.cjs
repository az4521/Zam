// A loopback SOCKS5 server in front of proxies that need a sign-in.
//
// Chromium can't sign in to a SOCKS5 proxy at all, and for an HTTP proxy it
// asks per request in ways that miss service workers, WebSockets and
// net.fetch. So with a username and password (or circuit isolation) set, the
// session is pointed at this relay, which has no sign-in of its own, and the
// relay signs in to the real proxy: SOCKS5 (RFC 1929), or CONNECT with Basic
// auth for HTTP and HTTPS proxies.
//
// Isolation is for Tor, which puts connections with different SOCKS
// credentials on different circuits (IsolateSOCKSAuth, its default). Each
// (account, target host) pair gets random credentials, new on every run.
// The relay can't see who made a connection, so its shared ports count as the
// active account's; requests for another account come in on a port of that
// account's own (`rewrite` with an account, accountRequests.cjs).
//
// It listens on 127.0.0.1 only, on a random port, and only while in use.
// Other programs on this computer could use the proxy through it, but never
// see the password. Android's counterpart is ProxyRelay.java.

const net = require("net");
const tls = require("tls");
const crypto = require("crypto");

const HANDSHAKE_MS = 30_000;
// Tor answers a CONNECT only once a circuit is up, which can take a while.
const CONNECT_MS = 120_000;
const DEFAULT_PORTS = { http: 80, https: 443, socks5: 1080 };

/** The proxy a rule names, or null when the relay can't front it (SOCKS4,
 *  direct, malformed): such a rule is left as it is. */
function parseUpstream(rule) {
    const m =
        /^(?:([a-z0-9]+):\/\/)?(\[[^\]]+\]|[^:/\s@]+)(?::(\d+))?\/?$/i.exec(
            rule,
        );
    if (!m) return null;
    let scheme = (m[1] || "http").toLowerCase();
    if (scheme === "socks") scheme = "socks5";
    if (!Object.hasOwn(DEFAULT_PORTS, scheme)) return null;
    const port = m[3] ? Number(m[3]) : DEFAULT_PORTS[scheme];
    if (port < 1 || port > 65535) return null;
    return { scheme, host: m[2].replace(/^\[|\]$/g, ""), port };
}

/** Whether isolation has any effect on `rules`: only SOCKS5 has credentials
 *  Tor looks at. */
function canIsolate(rules) {
    return rules
        .split(/[;,\s]+/)
        .some(
            (rule) =>
                parseUpstream(rule.replace(/^[a-z]+=/i, ""))?.scheme ===
                "socks5",
        );
}

/** Wait until exactly `n` bytes can be taken; the rest stays buffered. */
async function take(sock, n) {
    for (;;) {
        const chunk = sock.read(n);
        if (chunk?.length === n) return chunk;
        if (chunk || sock.readableEnded || sock.destroyed)
            throw new Error("connection closed");
        await new Promise((resolve) => {
            const events = ["readable", "end", "close", "error"];
            const done = () => {
                for (const e of events) sock.off(e, done);
                resolve();
            };
            for (const e of events) sock.on(e, done);
        });
    }
}

/** One SOCKS address (type, address, port) as raw bytes, plus its host. */
async function takeAddress(sock) {
    const type = (await take(sock, 1))[0];
    let host;
    let raw;
    if (type === 1) {
        raw = await take(sock, 4);
        host = raw.join(".");
    } else if (type === 4) {
        raw = await take(sock, 16);
        host = raw.toString("hex").match(/.{4}/g).join(":");
    } else if (type === 3) {
        const len = await take(sock, 1);
        const name = len[0] ? await take(sock, len[0]) : Buffer.alloc(0);
        host = name.toString("latin1");
        raw = Buffer.concat([len, name]);
    } else {
        throw new Error("bad SOCKS address");
    }
    const port = await take(sock, 2);
    return {
        type,
        host,
        port: port.readUInt16BE(0),
        raw: Buffer.concat([Buffer.from([type]), raw, port]),
    };
}

/** An error whose SOCKS reply code is passed on to the browser. */
class ReplyError extends Error {
    constructor(code, message) {
        super(message);
        this.code = code;
    }
}

async function socksConnect(sock, target, auth) {
    const user = Buffer.from(auth.username, "utf8");
    const pass = Buffer.from(auth.password, "utf8");
    if (user.length > 255 || pass.length > 255)
        throw new ReplyError(1, "proxy username or password too long");
    // Only "username and password" is offered: a proxy taking "none" as well
    // would otherwise be free to ignore the credentials (Tor would then not
    // isolate).
    sock.write(Buffer.from([5, 1, 2]));
    const method = await take(sock, 2);
    if (method[0] !== 5 || method[1] !== 2)
        throw new ReplyError(1, "proxy refused username and password");
    sock.write(
        Buffer.concat([
            Buffer.from([1, user.length]),
            user,
            Buffer.from([pass.length]),
            pass,
        ]),
    );
    if ((await take(sock, 2))[1] !== 0)
        throw new ReplyError(1, "wrong proxy username or password");
    sock.write(Buffer.concat([Buffer.from([5, 1, 0]), target.raw]));
    const reply = await take(sock, 3);
    if (reply[1] !== 0) throw new ReplyError(reply[1], "proxy: no connection");
    await takeAddress(sock);
}

async function httpConnect(sock, target, auth) {
    const host = target.type === 4 ? `[${target.host}]` : target.host;
    // The name came from a page: nothing that could end the header line.
    if (!/^[\x21-\x7e]+$/.test(host)) throw new ReplyError(1, "bad host");
    const basic = Buffer.from(
        `${auth.username}:${auth.password}`,
        "utf8",
    ).toString("base64");
    sock.write(
        `CONNECT ${host}:${target.port} HTTP/1.1\r\n` +
            `Host: ${host}:${target.port}\r\n` +
            `Proxy-Authorization: Basic ${basic}\r\n\r\n`,
    );
    let head = "";
    while (!head.endsWith("\r\n\r\n")) {
        if (head.length > 16384) throw new ReplyError(1, "bad proxy reply");
        head += (await take(sock, 1)).toString("latin1");
    }
    const status = Number(/^HTTP\/1\.[01] (\d{3})/.exec(head)?.[1]);
    if (!(status >= 200 && status < 300))
        throw new ReplyError(1, `proxy answered HTTP ${status}`);
}

function openUpstream(up) {
    return new Promise((resolve, reject) => {
        const options = { host: up.host, port: up.port, allowHalfOpen: true };
        const secure = up.scheme === "https";
        const sock = secure
            ? tls.connect({
                  ...options,
                  servername: net.isIP(up.host) ? undefined : up.host,
                  ALPNProtocols: ["http/1.1"],
              })
            : net.connect(options);
        sock.setTimeout(HANDSHAKE_MS, () =>
            sock.destroy(new Error("proxy timed out")),
        );
        sock.once("error", reject);
        sock.once(secure ? "secureConnect" : "connect", () => resolve(sock));
    });
}

function createProxyRelay() {
    /** Upstream key -> { up, port, server, sockets } (as a promise). */
    const relays = new Map();
    const byPort = new Map();
    const secret = crypto.randomBytes(32);
    let account = crypto.randomUUID();

    function credentials(up, target) {
        if (!up.isolate) return up;
        const hex = crypto
            .createHmac("sha256", secret)
            .update(`${up.account ?? account}\0${target.host.toLowerCase()}`)
            .digest("hex");
        return { username: hex.slice(0, 32), password: hex.slice(32) };
    }

    async function serve(client, relay) {
        const { up, sockets } = relay;
        let upstream = null;
        const track = (sock) => {
            sockets.add(sock);
            sock.on("error", () => {});
            sock.on("close", () => {
                sockets.delete(sock);
                client.destroy();
                upstream?.destroy();
            });
        };
        track(client);
        client.setNoDelay(true);
        client.setTimeout(HANDSHAKE_MS, () => client.destroy());
        const reply = (code) => Buffer.from([5, code, 0, 1, 0, 0, 0, 0, 0, 0]);
        try {
            const hello = await take(client, 2);
            if (hello[0] !== 5) throw new Error("not SOCKS5");
            const methods = await take(client, hello[1] || 1);
            if (!methods.includes(0)) throw new Error("no usable method");
            client.write(Buffer.from([5, 0]));
            const request = await take(client, 3);
            const target = await takeAddress(client);
            if (request[1] !== 1) {
                client.end(reply(7));
                return;
            }
            client.setTimeout(0);
            // Picked before connecting, so an account switch meanwhile
            // can't put this connection on the new account's circuit.
            const auth = credentials(up, target);
            const opened = await openUpstream(up);
            if (client.destroyed) {
                opened.destroy();
                return;
            }
            upstream = opened;
            track(upstream);
            upstream.setNoDelay(true);
            upstream.setTimeout(CONNECT_MS);
            if (up.scheme === "socks5")
                await socksConnect(upstream, target, auth);
            else await httpConnect(upstream, target, auth);
            upstream.setTimeout(0);
            client.write(reply(0));
            client.pipe(upstream);
            upstream.pipe(client);
        } catch (err) {
            if (!client.destroyed && client.writable)
                client.end(reply(err instanceof ReplyError ? err.code : 1));
            upstream?.destroy();
        }
    }

    function start(up) {
        const relay = { up, port: 0, server: null, sockets: new Set() };
        return new Promise((resolve, reject) => {
            relay.server = net.createServer(
                { allowHalfOpen: true },
                (client) => void serve(client, relay),
            );
            relay.server.once("error", reject);
            relay.server.listen(0, "127.0.0.1", () => {
                relay.port = relay.server.address().port;
                byPort.set(relay.port, relay);
                resolve(relay);
            });
        });
    }

    /**
     * `rules` with every proxy that needs the relay replaced by it, and the
     * relays in use (for `retain`). A rule it can't front stays, so the
     * traffic still goes to that proxy, never around it. With `owner`, the
     * isolated ones are that account's own, whichever account is active.
     */
    async function rewrite(rules, { username, password, isolate }, owner) {
        const used = new Set();
        const one = async (rule) => {
            const parsed = parseUpstream(rule);
            if (!parsed) return rule;
            const isolated = !!isolate && parsed.scheme === "socks5";
            if (!isolated && !username && !password) return rule;
            const up = isolated
                ? { ...parsed, isolate: true, account: owner }
                : { ...parsed, username, password };
            const key = JSON.stringify(up);
            if (!relays.has(key)) {
                const starting = start(up);
                starting.catch(() => relays.delete(key));
                relays.set(key, starting);
            }
            used.add(key);
            return `socks5://127.0.0.1:${(await relays.get(key)).port}`;
        };
        const parts = [];
        for (const part of rules.split(";")) {
            const [, scope, list] = /^(\s*[a-z]+\s*=)?(.*)$/is.exec(part);
            const out = [];
            for (const rule of list.split(/[,\s]+/).filter(Boolean))
                out.push(await one(rule));
            if (out.length) parts.push((scope ?? "").trim() + out.join(","));
        }
        return { rules: parts.join(";"), used };
    }

    /** Close the relays not in `used`. Their open connections finish. */
    function retain(used) {
        for (const [key, starting] of relays) {
            if (used.has(key)) continue;
            relays.delete(key);
            void starting.then(
                (relay) => {
                    byPort.delete(relay.port);
                    relay.server.close();
                },
                () => {},
            );
        }
    }

    /**
     * The account whose traffic follows; an empty name is a one-off identity
     * (signing in). Isolated connections of the previous one are cut, or the
     * browser would reuse them for the new account.
     */
    function setAccount(name) {
        const next = name || crypto.randomUUID();
        if (next === account) return;
        account = next;
        for (const relay of byPort.values()) {
            if (!relay.up.isolate || relay.up.account) continue;
            for (const sock of relay.sockets) sock.destroy();
        }
    }

    /** A resolveProxy answer with the real proxy in the relay's place. */
    function describe(route) {
        return route.replace(/SOCKS5 127\.0\.0\.1:(\d+)/g, (all, port) => {
            const up = byPort.get(Number(port))?.up;
            if (!up) return all;
            const kind = { http: "PROXY", https: "HTTPS", socks5: "SOCKS5" };
            const host = net.isIPv6(up.host) ? `[${up.host}]` : up.host;
            return `${kind[up.scheme]} ${host}:${up.port}`;
        });
    }

    return { rewrite, retain, setAccount, describe };
}

module.exports = { createProxyRelay, parseUpstream, canIsolate };
