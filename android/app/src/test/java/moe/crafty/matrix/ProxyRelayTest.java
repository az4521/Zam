package moe.crafty.matrix;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertNull;

import org.junit.After;
import org.junit.Test;

import java.io.DataInputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

public class ProxyRelayTest {

    private final BlockingQueue<String> seen = new LinkedBlockingQueue<>();

    @After
    public void closeRelays() {
        ProxyRelay.retain(Collections.emptySet());
    }

    private interface Handler {
        void run(DataInputStream in, OutputStream out) throws Exception;
    }

    private static int listen(Handler handler) throws Exception {
        ServerSocket server = new ServerSocket(0, 8, InetAddress.getByName("127.0.0.1"));
        Thread t = new Thread(() -> {
            while (true) {
                try {
                    Socket s = server.accept();
                    new Thread(() -> {
                        try {
                            handler.run(new DataInputStream(s.getInputStream()), s.getOutputStream());
                        } catch (Exception ignored) {
                            // the relay hung up
                        }
                    }).start();
                } catch (Exception e) {
                    return;
                }
            }
        });
        t.setDaemon(true);
        t.start();
        return server.getLocalPort();
    }

    private static String text(DataInputStream in, int length) throws Exception {
        byte[] b = new byte[length];
        in.readFully(b);
        return new String(b, StandardCharsets.UTF_8);
    }

    private int socksProxy() throws Exception {
        return listen((in, out) -> {
            assertEquals(0x050102, in.readUnsignedByte() << 16 | in.readUnsignedShort());
            out.write(new byte[] {5, 2});
            in.readUnsignedByte();
            String user = text(in, in.readUnsignedByte());
            String pass = text(in, in.readUnsignedByte());
            seen.add(user + "/" + pass);
            boolean ok = !"wrong".equals(pass);
            out.write(new byte[] {1, (byte) (ok ? 0 : 1)});
            in.readFully(new byte[4]);
            text(in, in.readUnsignedByte());
            in.readUnsignedShort();
            out.write(new byte[] {5, 0, 0, 1, 0, 0, 0, 0, 0, 0});
            while (true) out.write(in.readUnsignedByte());
        });
    }

    private static Socket connect(ProxyRelay.Upstream up, String host, int expect) throws Exception {
        Socket s = new Socket("127.0.0.1", ProxyRelay.portFor(up));
        s.setSoTimeout(5000);
        DataInputStream in = new DataInputStream(s.getInputStream());
        OutputStream out = s.getOutputStream();
        out.write(new byte[] {5, 1, 0});
        assertEquals(0x0500, in.readUnsignedShort());
        out.write(new byte[] {5, 1, 0, 3, (byte) host.length()});
        out.write(host.getBytes(StandardCharsets.UTF_8));
        out.write(new byte[] {1, (byte) 187});
        byte[] reply = new byte[10];
        in.readFully(reply);
        assertEquals(expect, reply[1]);
        return s;
    }

    @Test
    public void signsInToSocks5() throws Exception {
        String rule = "socks5://127.0.0.1:" + socksProxy();
        Socket s = connect(ProxyRelay.upstreamFor(rule, "az", "pw", false), "a.example", 0);
        s.getOutputStream().write('x');
        assertEquals('x', s.getInputStream().read());
        assertEquals("az/pw", seen.poll(5, TimeUnit.SECONDS));
        connect(ProxyRelay.upstreamFor(rule, "az", "wrong", false), "a.example", 1);
    }

    @Test
    public void signsInToHttp() throws Exception {
        int port = listen((in, out) -> {
            StringBuilder head = new StringBuilder();
            while (head.indexOf("\r\n\r\n") < 0) head.append((char) in.readUnsignedByte());
            seen.add(head.toString());
            out.write("HTTP/1.1 200 OK\r\n\r\nz".getBytes(StandardCharsets.UTF_8));
        });
        Socket s = connect(ProxyRelay.upstreamFor("127.0.0.1:" + port, "u", "p", false),
                "a.example", 0);
        assertEquals('z', s.getInputStream().read());
        assertEquals("CONNECT a.example:443 HTTP/1.1\r\nHost: a.example:443\r\n"
                + "Proxy-Authorization: Basic dTpw\r\n\r\n", seen.poll(5, TimeUnit.SECONDS));
    }

    @Test
    public void isolatesAccounts() throws Exception {
        ProxyRelay.Upstream up = ProxyRelay.upstreamFor(
                "socks5://127.0.0.1:" + socksProxy(), "", "", true);
        ProxyRelay.setAccount("@a:x");
        Socket first = connect(up, "one.example", 0);
        String a = seen.poll(5, TimeUnit.SECONDS);
        connect(up, "one.example", 0);
        assertEquals(a, seen.poll(5, TimeUnit.SECONDS));
        connect(up, "two.example", 0);
        assertNotEquals(a, seen.poll(5, TimeUnit.SECONDS));
        ProxyRelay.setAccount("@b:x");
        int end;
        try {
            end = first.getInputStream().read();
        } catch (java.net.SocketTimeoutException e) {
            throw e;
        } catch (java.io.IOException e) {
            end = -1; // reset
        }
        assertEquals(-1, end);
        connect(up, "one.example", 0);
        assertNotEquals(a, seen.poll(5, TimeUnit.SECONDS));
    }

    @Test
    public void keepsAnAccountsOwnRelayOnItsIdentity() throws Exception {
        String rule = "socks5://127.0.0.1:" + socksProxy();
        ProxyRelay.Upstream shared = ProxyRelay.upstreamFor(rule, "", "", true);
        ProxyRelay.Upstream ofB = ProxyRelay.upstreamFor(rule, "", "", true, "@b:x");
        assertNotEquals(ProxyRelay.portFor(shared), ProxyRelay.portFor(ofB));
        ProxyRelay.setAccount("@a:x");
        connect(shared, "one.example", 0);
        String a = seen.poll(5, TimeUnit.SECONDS);
        Socket s = connect(ofB, "one.example", 0);
        String b = seen.poll(5, TimeUnit.SECONDS);
        assertNotEquals(a, b);
        // Switching to B leaves its connection up and its identity the same.
        ProxyRelay.setAccount("@b:x");
        s.getOutputStream().write('x');
        assertEquals('x', s.getInputStream().read());
        connect(shared, "one.example", 0);
        assertEquals(b, seen.poll(5, TimeUnit.SECONDS));
    }

    @Test
    public void leavesOtherRulesAlone() {
        assertNull(ProxyRelay.upstreamFor("socks5://h:1", "", "", false));
        assertNull(ProxyRelay.upstreamFor("socks4://h:1", "u", "p", false));
        assertNull(ProxyRelay.upstreamFor("h:1", "", "", true));
        assertEquals("::1", ProxyRelay.upstreamFor("socks5://[::1]:1", "u", "", false).host);
    }

    @Test
    public void encodesBase64() {
        for (String s : new String[] {"", "a", "ab", "abc", "ü:p\u00ff"}) {
            byte[] b = s.getBytes(StandardCharsets.UTF_8);
            assertEquals(java.util.Base64.getEncoder().encodeToString(b), ProxyRelay.base64(b));
        }
    }
}
