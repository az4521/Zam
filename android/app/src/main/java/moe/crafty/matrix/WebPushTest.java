package moe.crafty.matrix;

import android.content.Context;

import com.google.firebase.messaging.RemoteMessage;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * A push this device sends itself through the relay, before the relay's Web
 * Push replaces plain FCM. It shows that pushes arrive and are readable, and
 * that the relay sends them as urgent: Sygnal's own webpush app does not, and
 * a sleeping phone then gets them only when it next wakes.
 *
 * The push comes in twice: decrypted to UnifiedPushService, and as it is to
 * MatrixMessagingService, where Firebase says how urgent it was.
 */
final class WebPushTest {
    /** Payload field with the test's nonce. */
    static final String KEY = "zam_push_test";

    private static final long WAIT_MS = 30_000L;
    // The two arrivals are moments apart.
    private static final long PRIORITY_WAIT_MS = 3_000L;
    private static final int HTTP_TIMEOUT_MS = 10_000;

    private static final Object LOCK = new Object();
    private static String expected;
    private static boolean arrived;
    // Of the last Web Push since the test began; -1 before there is one.
    private static int priority = -1;

    private WebPushTest() {}

    /** Blocking. One test at a time: a second one waits for the first. */
    static synchronized String run(Context ctx, String userId, String url, String nonce,
            String body) {
        synchronized (LOCK) {
            expected = nonce;
            arrived = false;
            priority = -1;
        }
        try {
            if (!send(url, userId, body)) return "unsent";
            synchronized (LOCK) {
                waitUntil(WAIT_MS, () -> arrived);
                if (!arrived) return "lost";
                waitUntil(PRIORITY_WAIT_MS, () -> priority != -1);
                return verdict(priority);
            }
        } catch (Exception e) {
            return "unsent";
        } finally {
            synchronized (LOCK) {
                expected = null;
            }
        }
    }

    static String verdict(int priority) {
        return priority == RemoteMessage.PRIORITY_HIGH ? "ok" : "slow";
    }

    /** Whether this push is a test, which shows no notification. */
    static boolean arrived(String nonce) {
        if (nonce == null) return false;
        synchronized (LOCK) {
            if (nonce.equals(expected)) {
                arrived = true;
                LOCK.notifyAll();
            }
        }
        return true;
    }

    static void sawPriority(int sentAs) {
        synchronized (LOCK) {
            priority = sentAs;
            LOCK.notifyAll();
        }
    }

    private interface Condition {
        boolean met();
    }

    private static void waitUntil(long ms, Condition condition) throws InterruptedException {
        long end = System.nanoTime() + ms * 1_000_000L;
        while (!condition.met()) {
            long left = (end - System.nanoTime()) / 1_000_000L;
            if (left <= 0) return;
            LOCK.wait(left);
        }
    }

    private static boolean send(String url, String userId, String body) throws Exception {
        HttpURLConnection conn = ZamProxy.open(new URL(url), userId);
        try {
            conn.setConnectTimeout(HTTP_TIMEOUT_MS);
            conn.setReadTimeout(HTTP_TIMEOUT_MS);
            conn.setInstanceFollowRedirects(false);
            conn.setRequestMethod("POST");
            conn.setRequestProperty("Content-Type", "application/json");
            conn.setDoOutput(true);
            try (OutputStream out = conn.getOutputStream()) {
                out.write(body.getBytes(StandardCharsets.UTF_8));
            }
            return conn.getResponseCode() == 200;
        } finally {
            conn.disconnect();
        }
    }
}
