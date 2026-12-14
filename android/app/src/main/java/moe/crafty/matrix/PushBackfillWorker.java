package moe.crafty.matrix;

import android.content.Context;

import androidx.annotation.NonNull;
import androidx.work.BackoffPolicy;
import androidx.work.Constraints;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Second tries at pushes whose event could not be fetched in time, which
 * left a "new message" placeholder line in the room's notification.
 *
 * A push has to finish inside Android's short time limit, so its requests
 * use short timeouts. A connection that is slow to START (a cold Tor
 * circuit, a proxy, a radio waking from Doze) can miss that window although
 * it works a few seconds later. Two triggers:
 *
 *   - a placeholder was posted: retry about 20 s later, then back off;
 *   - a later push WAS readable: the connection works now, retry every
 *     pending placeholder straight away.
 *
 * Each retry re-runs the push handler in backfill mode, which only upgrades
 * a placeholder line in place (quietly, no second alert), and only for an
 * event still shown as a placeholder: a dismissed or read notification is
 * never brought back.
 */
public class PushBackfillWorker extends Worker {

    private static final String RETRY_NAME = "push-backfill-retry";
    private static final String NOW_NAME = "push-backfill-now";
    private static final long FIRST_RETRY_S = 20L;
    private static final long BACKOFF_S = 30L;
    private static final int MAX_ATTEMPTS = 4;
    // Upper bound on events retried in one run (each is several requests).
    private static final int MAX_PER_RUN = 20;
    private static final String KEY_RETRYING = "retrying";

    // One run at a time in this process: the two triggers can overlap.
    private static final AtomicBoolean RUNNING = new AtomicBoolean(false);

    public PushBackfillWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    private static Constraints constraints() {
        return new Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build();
    }

    /** A placeholder was just posted: try it again shortly. Keeps one already scheduled. */
    static void scheduleRetry(Context ctx) {
        try {
            OneTimeWorkRequest request = new OneTimeWorkRequest.Builder(PushBackfillWorker.class)
                .setConstraints(constraints())
                .setInitialDelay(FIRST_RETRY_S, TimeUnit.SECONDS)
                .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, BACKOFF_S, TimeUnit.SECONDS)
                .setInputData(new androidx.work.Data.Builder()
                    .putBoolean(KEY_RETRYING, true).build())
                .build();
            WorkManager.getInstance(ctx)
                .enqueueUniqueWork(RETRY_NAME, ExistingWorkPolicy.KEEP, request);
        } catch (Throwable t) {
            PushLog.log(ctx, "backfill: could not schedule (" + t.getClass().getSimpleName() + ")");
        }
    }

    /** A push was readable: retry the pending placeholders now, if there are any. */
    static void runNowIfPending(Context ctx) {
        try {
            if (MatrixMessagingService.pendingPlaceholders(ctx).isEmpty()) return;
            OneTimeWorkRequest request = new OneTimeWorkRequest.Builder(PushBackfillWorker.class)
                .setConstraints(constraints())
                .build();
            WorkManager.getInstance(ctx)
                .enqueueUniqueWork(NOW_NAME, ExistingWorkPolicy.KEEP, request);
        } catch (Throwable t) {
            PushLog.log(ctx, "backfill: could not start (" + t.getClass().getSimpleName() + ")");
        }
    }

    @NonNull
    @Override
    public Result doWork() {
        Context ctx = getApplicationContext();
        boolean retrying = getInputData().getBoolean(KEY_RETRYING, false);
        if (!RUNNING.compareAndSet(false, true)) {
            // The other trigger is on it; the scheduled retry looks again later.
            return retrying && getRunAttemptCount() < MAX_ATTEMPTS
                ? Result.retry() : Result.success();
        }
        try {
            List<String[]> pending = MatrixMessagingService.pendingPlaceholders(ctx);
            if (pending.isEmpty()) return Result.success();
            PushLog.log(ctx, "backfill: " + pending.size() + " unreadable event(s), attempt "
                + (getRunAttemptCount() + 1));
            int done = 0;
            for (String[] p : pending) {
                if (isStopped() || done >= MAX_PER_RUN) break;
                // Re-checked per event: an earlier one in this run (or a
                // push meanwhile) may have changed the notification.
                if (!MatrixMessagingService.isPendingPlaceholder(ctx, p[0], p[1], p[2])) continue;
                MatrixMessagingService.handleMatrixPush(ctx, p[1], p[2], null, p[0], true);
                done++;
            }
            boolean left = !MatrixMessagingService.pendingPlaceholders(ctx).isEmpty();
            if (left && retrying && getRunAttemptCount() + 1 < MAX_ATTEMPTS) return Result.retry();
            if (left) PushLog.log(ctx, "backfill: giving up for now, events still unreadable");
            return Result.success();
        } catch (Throwable t) {
            PushLog.log(ctx, "backfill failed: " + t.getClass().getSimpleName());
            return Result.success();
        } finally {
            RUNNING.set(false);
        }
    }
}
