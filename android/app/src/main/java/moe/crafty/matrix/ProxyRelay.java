package moe.crafty.matrix;

import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.Proxy;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

/**
 * A loopback SOCKS5 server in front of proxies that need a sign-in: the
 * counterpart of electron/proxyRelay.cjs, which explains the design. The
 * WebView and Java's Proxy can't sign in to a SOCKS5 proxy, so both are
 * pointed here and this signs in to the real one.
 *
 * It listens on 127.0.0.1, on a random port, only while in use. Other apps on
 * the device could use the proxy through it, but never see the password.
 *
 * Plain Java, no Android classes, so unit tests run it.
 */
final class ProxyRelay {

    private static final int HANDSHAKE_MS = 30_000;
    /** Tor answers only once a circuit is up, which can take a while. */
    private static final int CONNECT_MS = 120_000;

    /** A proxy and how to sign in to it. */
    static final class Upstream {
        final String scheme;
        final String host;
        final int port;
        final String username;
        final String password;
        final boolean isolate;
        /** With isolate: whose circuits. Null for the active account's. */
        final String account;

        private Upstream(String scheme, String host, int port, String username, String password,
                boolean isolate, String account) {
            this.scheme = scheme;
            this.host = host;
            this.port = port;
            this.username = username;
            this.password = password;
            this.isolate = isolate;
            this.account = account;
        }

        private String key() {
            return scheme + "\0" + host + "\0" + port + "\0" + username + "\0" + password + "\0"
                    + isolate + "\0" + (account == null ? "" : account);
        }
    }

    private static final Pattern RULE = Pattern.compile(
            "^(?:([a-z0-9]+)://)?(\\[[^\\]]+\\]|[^:/\\s@]+)(?::(\\d{1,5}))?/?$",
            Pattern.CASE_INSENSITIVE);

    /** The upstream for a proxy rule, or null when it needs no relay or the
     *  relay can't front it (SOCKS4, direct, malformed). */
    static Upstream upstreamFor(String rule, String username, String password, boolean isolate) {
        return upstreamFor(rule, username, password, isolate, null);
    }

    /** As above; with isolate, on the circuits of `account`, whichever
     *  account is active. Null for the active one's. */
    static Upstream upstreamFor(String rule, String username, String password, boolean isolate,
            String account) {
        Matcher m = RULE.matcher(rule);
        if (!m.matches()) return null;
        String scheme = m.group(1) == null ? "http" : m.group(1).toLowerCase(Locale.ROOT);
        int port;
        switch (scheme) {
            case "http":
                port = 80;
                break;
            case "https":
                port = 443;
                break;
            case "socks":
            case "socks5":
                scheme = "socks5";
                port = 1080;
                break;
            default:
                return null;
        }
        if (m.group(3) != null) port = Integer.parseInt(m.group(3));
        if (port < 1 || port > 65535) return null;
        String host = m.group(2).replaceAll("^\\[|\\]$", "");
        if (isolate && "socks5".equals(scheme)) {
            return new Upstream(scheme, host, port, "", "", true, account);
        }
        if (username.isEmpty() && password.isEmpty()) return null;
        return new Upstream(scheme, host, port, username, password, false, null);
    }

    private static final Map<String, ProxyRelay> relays = new HashMap<>();
    private static final byte[] secret = new byte[32];
    private static volatile String account = UUID.randomUUID().toString();

    static {
        new SecureRandom().nextBytes(secret);
    }

    /** The local port that leads to `up`, starting its relay if needed. */
    static int portFor(Upstream up) throws IOException {
        synchronized (relays) {
            ProxyRelay relay = relays.get(up.key());
            if (relay == null) {
                relay = new ProxyRelay(up);
                relays.put(up.key(), relay);
            }
            return relay.server.getLocalPort();
        }
    }

    /** Close the relays not in `used`. Their open connections finish. */
    static void retain(Set<Upstream> used) {
        Set<String> keys = new HashSet<>();
        for (Upstream up : used) keys.add(up.key());
        synchronized (relays) {
            Iterator<Map.Entry<String, ProxyRelay>> it = relays.entrySet().iterator();
            while (it.hasNext()) {
                Map.Entry<String, ProxyRelay> e = it.next();
                if (keys.contains(e.getKey())) continue;
                it.remove();
                try {
                    e.getValue().server.close();
                } catch (IOException ignored) {
                    // closed either way
                }
            }
        }
    }

    /**
     * The account whose traffic follows; an empty name is a one-off identity
     * (signing in). Isolated connections of the previous one are cut, or the
     * WebView would reuse them for the new account.
     */
    static void setAccount(String name) {
        String next = name == null || name.isEmpty() ? UUID.randomUUID().toString() : name;
        synchronized (relays) {
            if (next.equals(account)) return;
            account = next;
            for (ProxyRelay relay : relays.values()) {
                if (relay.up.isolate && relay.up.account == null) relay.cutAll();
            }
        }
    }

    private final Upstream up;
    private final ServerSocket server;
    private final Set<Socket> sockets = new HashSet<>();

    private ProxyRelay(Upstream up) throws IOException {
        this.up = up;
        // By address, so no lookup: this may run on the main thread.
        server = new ServerSocket(0, 64, InetAddress.getByAddress(new byte[] {127, 0, 0, 1}));
        spawn(this::acceptLoop);
    }

    private static void spawn(Runnable work) {
        Thread t = new Thread(work, "ZamProxyRelay");
        t.setDaemon(true);
        t.start();
    }

    private void acceptLoop() {
        while (!server.isClosed()) {
            try {
                Socket client = server.accept();
                spawn(() -> serve(client));
            } catch (IOException e) {
                if (server.isClosed()) return;
                try {
                    Thread.sleep(100); // out of file descriptors, say
                } catch (InterruptedException stop) {
                    return;
                }
            }
        }
    }

    private void track(Socket s) {
        synchronized (sockets) {
            sockets.add(s);
        }
    }

    private void close(Socket s) {
        if (s == null) return;
        synchronized (sockets) {
            sockets.remove(s);
        }
        try {
            s.close();
        } catch (IOException ignored) {
            // closed either way
        }
    }

    private void cutAll() {
        Socket[] open;
        synchronized (sockets) {
            open = sockets.toArray(new Socket[0]);
        }
        // Off this thread: closing a TLS socket writes to the network.
        spawn(() -> {
            for (Socket s : open) close(s);
        });
    }

    private static final class ReplyException extends IOException {
        final int code;

        ReplyException(int code, String message) {
            super(message);
            this.code = code;
        }
    }

    /** A SOCKS address (type, address, port) as raw bytes, plus its parts. */
    private static final class Target {
        int type;
        String host;
        int port;
        byte[] raw;
    }

    private static Target readAddress(DataInputStream in) throws IOException {
        Target t = new Target();
        ByteArrayOutputStream raw = new ByteArrayOutputStream();
        t.type = in.readUnsignedByte();
        raw.write(t.type);
        int length;
        if (t.type == 1) {
            length = 4;
        } else if (t.type == 4) {
            length = 16;
        } else if (t.type == 3) {
            length = in.readUnsignedByte();
            raw.write(length);
        } else {
            throw new IOException("bad SOCKS address");
        }
        byte[] address = new byte[length];
        in.readFully(address);
        raw.write(address, 0, length);
        t.host = t.type == 3
                ? new String(address, StandardCharsets.ISO_8859_1)
                : InetAddress.getByAddress(address).getHostAddress();
        t.port = in.readUnsignedShort();
        raw.write(t.port >> 8);
        raw.write(t.port);
        t.raw = raw.toByteArray();
        return t;
    }

    private static byte[] reply(int code) {
        return new byte[] {5, (byte) code, 0, 1, 0, 0, 0, 0, 0, 0};
    }

    private void serve(Socket client) {
        Socket upstream = null;
        track(client);
        try {
            client.setTcpNoDelay(true);
            client.setSoTimeout(HANDSHAKE_MS);
            DataInputStream in = new DataInputStream(client.getInputStream());
            OutputStream out = client.getOutputStream();
            if (in.readUnsignedByte() != 5) throw new IOException("not SOCKS5");
            byte[] methods = new byte[in.readUnsignedByte()];
            in.readFully(methods);
            boolean open = false;
            for (byte b : methods) open |= b == 0;
            if (!open) throw new IOException("no usable method");
            out.write(new byte[] {5, 0});
            in.readUnsignedByte();
            int command = in.readUnsignedByte();
            in.readUnsignedByte();
            Target target = readAddress(in);
            if (command != 1) {
                out.write(reply(7));
                return;
            }
            client.setSoTimeout(0);
            try {
                // Picked before connecting, so an account switch meanwhile
                // can't put this connection on the new account's circuit.
                String[] auth = credentials(target);
                upstream = openUpstream();
                track(upstream);
                upstream.setSoTimeout(CONNECT_MS);
                if ("socks5".equals(up.scheme)) socksConnect(upstream, target, auth);
                else httpConnect(upstream, target, auth);
                upstream.setSoTimeout(0);
            } catch (IOException | RuntimeException e) {
                out.write(reply(e instanceof ReplyException ? ((ReplyException) e).code : 1));
                return;
            }
            out.write(reply(0));
            final Socket far = upstream;
            Thread back = new Thread(() -> pump(far, client), "ZamProxyRelay");
            back.setDaemon(true);
            back.start();
            pump(client, far);
            back.join();
        } catch (IOException | RuntimeException ignored) {
            // The browser sees a closed connection.
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } finally {
            close(client);
            close(upstream);
        }
    }

    /** Copy until `from` ends, then pass the end on; an error ends both. */
    private void pump(Socket from, Socket to) {
        try {
            InputStream in = from.getInputStream();
            OutputStream out = to.getOutputStream();
            byte[] buf = new byte[16384];
            for (int n; (n = in.read(buf)) >= 0; ) out.write(buf, 0, n);
            to.shutdownOutput();
        } catch (IOException | RuntimeException e) {
            close(from);
            close(to);
        }
    }

    private String[] credentials(Target target) throws IOException {
        if (!up.isolate) return new String[] {up.username, up.password};
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            byte[] sum = mac.doFinal(((up.account != null ? up.account : account) + "\0" + target.host.toLowerCase(Locale.ROOT))
                    .getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte b : sum) hex.append(String.format(Locale.ROOT, "%02x", b & 0xff));
            return new String[] {hex.substring(0, 32), hex.substring(32)};
        } catch (java.security.GeneralSecurityException e) {
            throw new IOException(e);
        }
    }

    private Socket openUpstream() throws IOException {
        Socket s = new Socket(Proxy.NO_PROXY);
        try {
            s.connect(new InetSocketAddress(up.host, up.port), HANDSHAKE_MS);
            s.setTcpNoDelay(true);
            if (!"https".equals(up.scheme)) return s;
            s.setSoTimeout(HANDSHAKE_MS);
            SSLSocket tls = (SSLSocket) ((SSLSocketFactory) SSLSocketFactory.getDefault())
                    .createSocket(s, up.host, up.port, true);
            SSLParameters params = tls.getSSLParameters();
            params.setEndpointIdentificationAlgorithm("HTTPS");
            tls.setSSLParameters(params);
            tls.startHandshake();
            return tls;
        } catch (IOException | RuntimeException e) {
            s.close();
            throw e;
        }
    }

    private static void socksConnect(Socket s, Target target, String[] auth) throws IOException {
        byte[] user = auth[0].getBytes(StandardCharsets.UTF_8);
        byte[] pass = auth[1].getBytes(StandardCharsets.UTF_8);
        if (user.length > 255 || pass.length > 255) {
            throw new ReplyException(1, "proxy username or password too long");
        }
        DataInputStream in = new DataInputStream(s.getInputStream());
        OutputStream out = s.getOutputStream();
        // Only "username and password": a proxy that takes "none" as well could
        // ignore the credentials, and Tor would then not isolate.
        out.write(new byte[] {5, 1, 2});
        if (in.readUnsignedByte() != 5 || in.readUnsignedByte() != 2) {
            throw new ReplyException(1, "proxy refused username and password");
        }
        ByteArrayOutputStream login = new ByteArrayOutputStream();
        login.write(1);
        login.write(user.length);
        login.write(user, 0, user.length);
        login.write(pass.length);
        login.write(pass, 0, pass.length);
        out.write(login.toByteArray());
        in.readUnsignedByte();
        if (in.readUnsignedByte() != 0) {
            throw new ReplyException(1, "wrong proxy username or password");
        }
        ByteArrayOutputStream request = new ByteArrayOutputStream();
        request.write(5);
        request.write(1);
        request.write(0);
        request.write(target.raw, 0, target.raw.length);
        out.write(request.toByteArray());
        in.readUnsignedByte();
        int code = in.readUnsignedByte();
        in.readUnsignedByte();
        if (code != 0) throw new ReplyException(code, "proxy: no connection");
        readAddress(in);
    }

    private static void httpConnect(Socket s, Target target, String[] auth) throws IOException {
        String host = target.type == 4 ? "[" + target.host + "]" : target.host;
        // The name came from a page: nothing that could end the header line.
        if (!host.matches("[\\x21-\\x7e]+")) throw new ReplyException(1, "bad host");
        String to = host + ":" + target.port;
        String head = "CONNECT " + to + " HTTP/1.1\r\nHost: " + to
                + "\r\nProxy-Authorization: Basic "
                + base64((auth[0] + ":" + auth[1]).getBytes(StandardCharsets.UTF_8))
                + "\r\n\r\n";
        s.getOutputStream().write(head.getBytes(StandardCharsets.ISO_8859_1));
        InputStream in = s.getInputStream();
        StringBuilder answer = new StringBuilder();
        while (answer.length() < 4
                || !"\r\n\r\n".contentEquals(answer.subSequence(answer.length() - 4, answer.length()))) {
            int b = in.read();
            if (b < 0 || answer.length() > 16384) throw new ReplyException(1, "bad proxy reply");
            answer.append((char) b);
        }
        if (!answer.toString().matches("(?s)HTTP/1\\.[01] 2\\d\\d.*")) {
            throw new ReplyException(1, "proxy refused the connection");
        }
    }

    /** java.util.Base64 needs API 26, android.util.Base64 a device. */
    static String base64(byte[] data) {
        String digits = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < data.length; i += 3) {
            int left = data.length - i;
            int v = (data[i] & 0xff) << 16
                    | (left > 1 ? (data[i + 1] & 0xff) << 8 : 0)
                    | (left > 2 ? data[i + 2] & 0xff : 0);
            out.append(digits.charAt(v >> 18)).append(digits.charAt(v >> 12 & 63));
            out.append(left > 1 ? digits.charAt(v >> 6 & 63) : '=');
            out.append(left > 2 ? digits.charAt(v & 63) : '=');
        }
        return out.toString();
    }
}
