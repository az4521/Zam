package moe.crafty.matrix;

import android.os.SystemClock;
import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/**
 * Lets MatrixMessagingService ask the web layer to decrypt an encrypted event
 * for its notification (see src/lib/pushDecrypt.ts). The E2EE keys live in the
 * WebView's crypto store, so only a running web layer can do it; when the app
 * UI is not running there is nobody to ask and request() returns null at once.
 *
 * Registered in MainActivity.onCreate.
 */
@CapacitorPlugin(name = "PushDecrypt")
public class PushDecryptPlugin extends Plugin {

    private static final String EVENT = "decryptRequest";
    private static final String REPLY_EVENT = "replyRequest";
    static final String TAP_EVENT = "notificationTap";
    // Same tag as HeadlessDecryptor: one logcat filter shows the whole path.
    private static final String TAG = "PushDecrypt";

    private static volatile PushDecryptPlugin instance;
    private static final PendingNotificationTap PENDING_TAP = new PendingNotificationTap();
    // False while the web layer has let go of its crypto store in the
    // background (src/lib/backgroundRelease.ts): it can't decrypt then, and
    // Android may have frozen it, so don't wait on it. The hidden decryptor
    // (HeadlessDecryptor) can take the store instead.
    private static volatile boolean pageActive = true;
    private static final Map<String, Pending> pending = new ConcurrentHashMap<>();

    /** The decrypted event: its cleartext type and content. */
    static final class Result {
        final String type;
        final JSONObject content;
        /** The message it replies to, when that was decrypted along with it. */
        final Result quoted;

        Result(String type, JSONObject content) {
            this(type, content, null);
        }

        Result(String type, JSONObject content, Result quoted) {
            this.type = type;
            this.content = content;
            this.quoted = quoted;
        }
    }

    private static final class Pending {
        final CountDownLatch latch = new CountDownLatch(1);
        final long askedAt = SystemClock.elapsedRealtime();
        volatile Result result;
    }

    /** A notification reply the page was asked to send; see requestReply. */
    private static final class PendingReply {
        final CountDownLatch latch = new CountDownLatch(1);
        volatile String outcome;
    }

    private static final Map<String, PendingReply> pendingReplies = new ConcurrentHashMap<>();

    /** The page sent the reply. */
    static final String REPLY_SENT = "sent";
    /** The page tried and failed (it kept the text as a draft). */
    static final String REPLY_FAILED = "failed";
    /** Not the page's to send (another account, no client): send it elsewhere. */
    static final String REPLY_SKIPPED = "skipped";
    /** The page did not answer in time: it may still send. */
    static final String REPLY_TIMEOUT = "timeout";

    /**
     * Ask the running page to send a reply typed into a message notification,
     * without bringing the app forward. Blocking (up to timeoutMs): off the
     * main thread only. Null when there is no active page to ask.
     */
    static String requestReply(String roomId, String userId, String eventId, String text,
            long timeoutMs) {
        PushDecryptPlugin p = instance;
        if (p == null || !pageActive || !p.hasListeners(REPLY_EVENT)) return null;
        String requestId = UUID.randomUUID().toString();
        PendingReply req = new PendingReply();
        pendingReplies.put(requestId, req);
        try {
            JSObject data = new JSObject();
            data.put("requestId", requestId);
            data.put("roomId", roomId);
            data.put("userId", userId);
            if (eventId != null) data.put("eventId", eventId);
            data.put("text", text);
            p.notifyListeners(REPLY_EVENT, data);
            if (!req.latch.await(timeoutMs, TimeUnit.MILLISECONDS)) return REPLY_TIMEOUT;
            String outcome = req.outcome;
            // Released while we waited (setActive(false) below): the page
            // let go of its store without sending, so it is free for the
            // hidden page.
            return outcome != null ? outcome : REPLY_SKIPPED;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return REPLY_TIMEOUT;
        } catch (Throwable t) {
            return null;
        } finally {
            pendingReplies.remove(requestId);
        }
    }

    // Requests that ran out of time, kept briefly so a late answer can still
    // say how late it was: the difference between a slow page and a dead one.
    private static final Map<String, Long> timedOut = new ConcurrentHashMap<>();

    @Override
    public void load() {
        instance = this;
    }

    @Override
    protected void handleOnDestroy() {
        if (instance == this) instance = null;
    }

    /**
     * Ask the web layer to decrypt one event. Blocking (up to timeoutMs), so
     * it must run off the main thread. Null when the web layer is not running,
     * has not subscribed yet, cannot decrypt the event, or does not answer in
     * time.
     */
    static Result request(String roomId, String eventId, long timeoutMs) {
        PushDecryptPlugin p = instance;
        if (p == null || !pageActive || !p.hasListeners(EVENT)) return null;
        String requestId = UUID.randomUUID().toString();
        Pending req = new Pending();
        pending.put(requestId, req);
        try {
            JSObject data = new JSObject();
            data.put("requestId", requestId);
            data.put("roomId", roomId);
            data.put("eventId", eventId);
            p.notifyListeners(EVENT, data);
            if (!req.latch.await(timeoutMs, TimeUnit.MILLISECONDS)) {
                Log.i(TAG, "page missed the " + timeoutMs + "ms deadline");
                if (timedOut.size() > 32) timedOut.clear();
                timedOut.put(requestId, req.askedAt);
                return null;
            }
            return req.result;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return null;
        } catch (Throwable t) {
            return null;
        } finally {
            pending.remove(requestId);
        }
    }

    static boolean isPageActive() {
        return pageActive;
    }

    /** The web layer saying whether it can answer: { active }. */
    @PluginMethod
    public void setActive(PluginCall call) {
        boolean active = call.getBoolean("active", true);
        pageActive = active;
        if (!active) {
            for (Pending req : pending.values()) {
                req.latch.countDown();
            }
            // A release only happens with no send in flight
            // (backgroundRelease.ts waits for hasSendsInFlight), so an
            // unanswered reply was not started.
            for (PendingReply req : pendingReplies.values()) {
                req.latch.countDown();
            }
        }
        call.resolve();
    }

    /**
     * The web layer's answer: { requestId, type?, content?, timings? }.
     * `timings` is the page's stage breakdown (names and milliseconds only).
     */
    @PluginMethod
    public void respond(PluginCall call) {
        String requestId = call.getString("requestId");
        String timings = call.getString("timings", "");
        Pending req = requestId != null ? pending.get(requestId) : null;
        if (req == null && requestId != null) {
            Long askedAt = timedOut.remove(requestId);
            if (askedAt != null) {
                Log.i(TAG, "page answered " + (SystemClock.elapsedRealtime() - askedAt)
                    + "ms after being asked, too late (" + timings + ")");
            }
        }
        if (req != null) {
            Log.i(TAG, "page answered in " + (SystemClock.elapsedRealtime() - req.askedAt)
                + "ms (" + timings + ")");
            String type = call.getString("type");
            JSObject content = call.getObject("content");
            if (type != null && !type.isEmpty()
                    && !"m.room.encrypted".equals(type) && content != null) {
                req.result = new Result(type, content);
            }
            req.latch.countDown();
        }
        call.resolve();
    }

    /** The web layer's answer to a reply request: { requestId, outcome }. */
    @PluginMethod
    public void respondReply(PluginCall call) {
        String requestId = call.getString("requestId");
        PendingReply req = requestId != null ? pendingReplies.get(requestId) : null;
        if (req != null) {
            req.outcome = call.getString("outcome", REPLY_FAILED);
            req.latch.countDown();
        }
        call.resolve();
    }

    private static JSObject tapToJs(PendingNotificationTap.Entry e) {
        JSObject o = new JSObject();
        o.put("id", String.valueOf(e.id));
        o.put("action", e.action);
        o.put("roomId", e.roomId);
        if (e.userId != null && !e.userId.isEmpty()) o.put("userId", e.userId);
        if (e.eventId != null && !e.eventId.isEmpty()) o.put("eventId", e.eventId);
        o.put("joinCall", e.joinCall);
        if (e.replyText != null) o.put("replyText", e.replyText);
        o.put("replyDraft", e.replyDraft);
        o.put("acceptInvite", e.acceptInvite);
        return o;
    }

    private static Long parseTapId(PluginCall call) {
        Object raw = call.getData().opt("id");
        if (raw == null || raw == JSONObject.NULL) return null;
        if (raw instanceof Number) return ((Number) raw).longValue();
        if (raw instanceof String) {
            String s = ((String) raw).trim();
            if (s.isEmpty()) return null;
            try {
                return Long.parseLong(s);
            } catch (NumberFormatException ignored) {
                return -1L;
            }
        }
        return -1L;
    }

    /**
     * Record a notification tap from MainActivity so the web layer can read it
     * on boot/reload and receive live events without racing evaluateJavascript.
     */
    static long recordPendingTap(
        String action,
        String roomId,
        String userId,
        String eventId,
        boolean joinCall,
        String replyText,
        boolean replyDraft,
        boolean acceptInvite
    ) {
        PendingNotificationTap.Entry entry = PENDING_TAP.set(
            action,
            roomId,
            userId,
            eventId,
            joinCall,
            replyText,
            replyDraft,
            acceptInvite,
            SystemClock.elapsedRealtime()
        );
        PushDecryptPlugin p = instance;
        if (p != null && p.hasListeners(TAP_EVENT)) {
            p.notifyListeners(TAP_EVENT, tapToJs(entry));
        }
        return entry.id;
    }

    static boolean isPendingTap(long id) {
        return PENDING_TAP.isPending(id, SystemClock.elapsedRealtime());
    }

    @PluginMethod
    public void peekPendingTap(PluginCall call) {
        PendingNotificationTap.Entry entry = PENDING_TAP.peek(SystemClock.elapsedRealtime());
        JSObject out = new JSObject();
        out.put("tap", entry != null ? tapToJs(entry) : JSONObject.NULL);
        call.resolve(out);
    }

    @PluginMethod
    public void takePendingTap(PluginCall call) {
        Long expectedId = parseTapId(call);
        PendingNotificationTap.Entry entry = PENDING_TAP.take(
            expectedId,
            SystemClock.elapsedRealtime()
        );
        JSObject out = new JSObject();
        out.put("tap", entry != null ? tapToJs(entry) : JSONObject.NULL);
        call.resolve(out);
    }

    @PluginMethod
    public void clearPendingTap(PluginCall call) {
        PENDING_TAP.clear(parseTapId(call));
        call.resolve();
    }
}
