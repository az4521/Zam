package moe.crafty.matrix;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.annotation.NonNull;
import androidx.work.Data;
import androidx.work.ExistingWorkPolicy;
import androidx.work.OneTimeWorkRequest;
import androidx.work.OutOfQuotaPolicy;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import java.util.concurrent.TimeUnit;

/**
 * Sends a reply typed into a message notification (MessageActionReceiver).
 *
 * A job, not the broadcast itself: Android delivers inline replies as
 * FOREGROUND broadcasts, which get 10 seconds before the process is killed
 * as not responding. Starting the hidden page, refreshing a token and sharing
 * room keys on a slow connection take longer, and the kill left no message, no
 * error and no log line.
 *
 * The running page sends the reply when it holds the account's keys
 * (PushDecryptPlugin.requestReply), otherwise the hidden push page encrypts
 * and sends it (HeadlessDecryptor.sendReply). If neither can, the notification
 * turns into "Reply not sent".
 */
public class ReplyWorker extends Worker {

    private static final long PAGE_REPLY_TIMEOUT_MS = 15000L;
    private static final long HEADLESS_REPLY_TIMEOUT_MS = 45000L;

    private static final String KEY_ROOM = "room_id";
    private static final String KEY_USER = "user_id";
    private static final String KEY_EVENT = "event_id";
    private static final String KEY_TEXT = "text";
    private static final String KEY_NONCE = "nonce";

    public ReplyWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    /** Start sending. Throws when the job cannot be scheduled (a huge text). */
    static void enqueue(Context ctx, String roomId, String userId, String eventId, String text,
            String nonce) {
        OneTimeWorkRequest.Builder request = new OneTimeWorkRequest.Builder(ReplyWorker.class)
            .setInputData(new Data.Builder()
                .putString(KEY_ROOM, roomId)
                .putString(KEY_USER, userId)
                .putString(KEY_EVENT, eventId)
                .putString(KEY_TEXT, text)
                .putString(KEY_NONCE, nonce)
                .build())
            // Do not keep the text around once it is sent.
            .keepResultsForAtLeast(0, TimeUnit.MILLISECONDS);
        // Before Android 12 an expedited job needs a foreground service and
        // its notification; an ordinary one starts at once there anyway.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            request.setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST);
        }
        WorkManager.getInstance(ctx).enqueueUniqueWork("notif-reply-" + nonce,
            ExistingWorkPolicy.KEEP, request.build());
    }

    @NonNull
    @Override
    public Result doWork() {
        final Context app = getApplicationContext();
        final Data in = getInputData();
        final String roomId = in.getString(KEY_ROOM);
        final String userId = in.getString(KEY_USER);
        final String eventId = in.getString(KEY_EVENT);
        final String text = in.getString(KEY_TEXT);
        final String nonce = in.getString(KEY_NONCE);
        if (roomId == null || userId == null || text == null || nonce == null) {
            return Result.success();
        }
        // The hidden page's transaction id: a run repeated after the process
        // died sends the same message, not a second one.
        final String txnId = "zam-notif-" + nonce;
        final SharedPreferences prefs =
            app.getSharedPreferences("notif_reply_page", Context.MODE_PRIVATE);

        String how = "none";
        boolean sent = false;
        boolean draftKept = false;
        PushLog.log(app, "reply in room " + PushLog.shortId(roomId) + ": sending"
            + (getRunAttemptCount() > 0 ? ", attempt " + (getRunAttemptCount() + 1) : ""));
        try {
            String outcome;
            if (prefs.contains(nonce)) {
                // The process died while the page was sending it, under a
                // transaction id of its own: it may have gone out.
                outcome = PushDecryptPlugin.REPLY_TIMEOUT;
            } else {
                prefs.edit().putBoolean(nonce, true).commit();
                outcome = PushDecryptPlugin.requestReply(roomId, userId, eventId, text,
                    PAGE_REPLY_TIMEOUT_MS);
            }
            prefs.edit().remove(nonce).commit();
            if (PushDecryptPlugin.REPLY_SENT.equals(outcome)) {
                sent = true;
                how = "page";
            } else if (PushDecryptPlugin.REPLY_FAILED.equals(outcome)) {
                // The page kept the text as a draft itself.
                draftKept = true;
                how = "page failed";
            } else if (PushDecryptPlugin.REPLY_TIMEOUT.equals(outcome)) {
                // It may still send: the hidden page must not send it too.
                how = "page timeout";
            } else {
                MatrixMessagingService.SessionRecord session =
                    MessageActionReceiver.sessionFor(app, userId);
                if (session != null) {
                    sent = HeadlessDecryptor.sendReply(app, session.homeserverUrl,
                        session.accessToken, session.userId, session.deviceId, roomId,
                        eventId, text, txnId, HEADLESS_REPLY_TIMEOUT_MS) != null;
                    how = "headless";
                } else {
                    how = "no session";
                }
            }
        } catch (Throwable t) {
            how = how + " (" + t.getClass().getSimpleName() + ")";
        }
        PushLog.log(app, "reply in room " + PushLog.shortId(roomId) + " "
            + (sent ? "sent" : "NOT sent") + " via " + how);
        try {
            if (sent) {
                MatrixMessagingService.cancelRoomNotification(app, userId, roomId);
            } else {
                MatrixMessagingService.showReplyNotSent(app, userId, roomId, eventId, text,
                    draftKept);
            }
        } catch (Throwable ignored) {}
        return Result.success();
    }
}
