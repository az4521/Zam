package moe.crafty.matrix;

import android.content.Context;
import android.os.Build;

import androidx.annotation.NonNull;
import androidx.work.Data;
import androidx.work.OneTimeWorkRequest;
import androidx.work.OutOfQuotaPolicy;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

/**
 * Mark-as-read and invite Decline from a notification. A job for the reason
 * ReplyWorker gives: the broadcast has 10 seconds, and refreshing an expired
 * token first can use all of them. Both requests are safe to repeat.
 */
public class NotificationActionWorker extends Worker {

    private static final String KEY_DECLINE = "decline";
    private static final String KEY_ROOM = "room_id";
    private static final String KEY_USER = "user_id";
    private static final String KEY_EVENT = "event_id";

    public NotificationActionWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    static void enqueue(Context ctx, boolean decline, String roomId, String userId,
            String eventId) {
        OneTimeWorkRequest.Builder request =
            new OneTimeWorkRequest.Builder(NotificationActionWorker.class)
                .setInputData(new Data.Builder()
                    .putBoolean(KEY_DECLINE, decline)
                    .putString(KEY_ROOM, roomId)
                    .putString(KEY_USER, userId)
                    .putString(KEY_EVENT, eventId)
                    .build());
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            request.setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST);
        }
        WorkManager.getInstance(ctx).enqueue(request.build());
    }

    @NonNull
    @Override
    public Result doWork() {
        Data in = getInputData();
        String roomId = in.getString(KEY_ROOM);
        String userId = in.getString(KEY_USER);
        if (roomId == null) return Result.success();
        try {
            if (in.getBoolean(KEY_DECLINE, false)) {
                MessageActionReceiver.declineInvite(getApplicationContext(), roomId, userId);
            } else {
                MessageActionReceiver.markRead(getApplicationContext(), roomId, userId,
                    in.getString(KEY_EVENT));
            }
        } catch (Throwable ignored) {
            // Best effort: the next sync of the app reconciles.
        }
        return Result.success();
    }
}
