package moe.crafty.matrix;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.view.WindowManager;

import androidx.activity.EdgeToEdge;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.RemoteInput;

import com.getcapacitor.BridgeActivity;

import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    // Shared files are streamed into the app cache (SharedIncomingFiles) and the
    // web layer reads them by path. Larger files are skipped, as before.
    private static final long MAX_SHARE_FILE_BYTES = 25L * 1024L * 1024L;

    // How many 500 ms polls the notification-tap bridge makes while waiting
    // for the web app's hooks (window.__matrixOpenRoom and friends). 360 polls
    // is 3 minutes: long enough for a cold start that restores the session and
    // runs its first sync, still bounded if the app never gets that far.
    private static final int HOOK_WAIT_POLLS = 360;

    // Whether the UI is in front. MatrixMessagingService reads it to leave an
    // incoming call to the in-app ringer instead of ringing a second time,
    // and to skip message notifications the open app already shows.
    private static volatile boolean inForeground = false;

    // True while super.onCreate() is running BridgeActivity.load(), which calls
    // this.onNewIntent(getIntent()) and would otherwise bypass onCreate()'s
    // savedInstanceState / LAUNCHED_FROM_HISTORY guards.
    private boolean inOnCreate = false;

    static boolean isInForeground() {
        return inForeground;
    }

    // Whether this process has created the Capacitor bridge, which installs
    // the service worker client HeadlessDecryptor must then leave alone.
    private static volatile boolean bridgeStarted = false;

    static boolean bridgeStarted() {
        return bridgeStarted;
    }

    /**
     * Show the app over the lock screen (and wake the screen) for an incoming
     * call, like the phone app does. Scoped to the ring and the call it turns
     * into: CallServicePlugin turns it off again when the ring ends unanswered
     * or the call ends, so the app is never left reachable without unlocking.
     */
    static void setOverLockScreen(Activity activity, boolean show) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            activity.setShowWhenLocked(show);
            activity.setTurnScreenOn(show);
        } else {
            int flags =
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON;
            if (show) activity.getWindow().addFlags(flags);
            else activity.getWindow().clearFlags(flags);
        }
    }

    // Set when this activity starts another one (a file picker, the camera, a
    // share sheet, the browser for SSO), cleared when it comes back. Stopping
    // for one of those is not the user leaving the app, so a staged web bundle
    // must not reload the page under it (WebBundlePlugin.handleOnStop).
    private static volatile boolean leftForAnotherScreen = false;

    static boolean leftForAnotherScreen() {
        return leftForAnotherScreen;
    }

    // Covers the empty window of a cold start with the screen that was left.
    private final LaunchPicture launchPicture = new LaunchPicture(this);

    LaunchPicture launchPicture() {
        return launchPicture;
    }

    @Override
    public void startActivityForResult(Intent intent, int requestCode, Bundle options) {
        leftForAnotherScreen = true;
        super.startActivityForResult(intent, requestCode, options);
    }

    @Override
    public void startActivity(Intent intent, Bundle options) {
        leftForAnotherScreen = true;
        super.startActivity(intent, options);
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Decide which web UI the WebView serves (a downloaded web bundle or
        // the one packed in the APK) before the bridge reads it.
        WebBundleHost.prepareLaunch(this);
        // A saved state also comes with a start after Android ended the process.
        // Its intent is the one that first opened the task, maybe a notification
        // tap long ago; a new one follows in onNewIntent.
        boolean opensLastScreen = savedInstanceState == null
            ? LaunchPicture.opensApp(getIntent())
            : !bridgeStarted;
        if (opensLastScreen) launchPicture.load();
        // Register custom plugins BEFORE the Capacitor bridge is created in
        // super.onCreate — plugins added afterwards are not picked up.
        registerPlugin(WebBundlePlugin.class);
        registerPlugin(ApkUpdaterPlugin.class);
        registerPlugin(MediaSaverPlugin.class);
        registerPlugin(FileTransferPlugin.class);
        registerPlugin(CallServicePlugin.class);
        registerPlugin(UnifiedPushPlugin.class);
        registerPlugin(PushDecryptPlugin.class);
        registerPlugin(PluginNativePlugin.class);
        registerPlugin(DebugToolsPlugin.class);
        registerPlugin(WindowColorPlugin.class);
        registerPlugin(ProxyPlugin.class);
        registerPlugin(HistoryPrefetchPlugin.class);
        registerPlugin(ScreenSharePlugin.class);
        registerPlugin(PluginSocketsPlugin.class);
        registerPlugin(SharedFilePlugin.class);
        registerPlugin(LinkPagePlugin.class);
        registerPlugin(GitRefsPlugin.class);
        registerPlugin(NativeVaultPlugin.class);
        registerPlugin(FolderPickerPlugin.class);
        registerPlugin(GalleryPlugin.class);
        registerPlugin(LaunchPicturePlugin.class);
        bridgeStarted = true;
        inOnCreate = true;
        try {
            super.onCreate(savedInstanceState);
        } finally {
            inOnCreate = false;
        }
        if (getBridge() != null) getBridge().setWebViewClient(new PreflightAnswer(getBridge()));
        // The page draws behind the system bars on every Android version, not
        // only from 15 on; SystemBars passes it their sizes. After super.onCreate,
        // which replaces the launch theme: enabling it creates the window's view,
        // and with the launch theme that has a title bar.
        EdgeToEdge.enable(this);
        launchPicture.show();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            // Without this, three-button navigation gets a translucent strip.
            getWindow().setNavigationBarContrastEnforced(false);
        }
        // After the bridge, which sets debugging from the build type.
        DebugToolsPlugin.applySaved(this);
        // Staged share copies the web layer never released (app killed mid-read),
        // and old pictures from message notifications.
        new Thread(() -> {
            SharedIncomingFiles.sweep(this);
            MatrixMessagingService.sweepNotificationImages(this);
        }, "cache-sweep").start();
        // Only a FRESH launch carries a fresh action. A recreated activity
        // (savedInstanceState) gets its old intent back, and Recents relaunches
        // with the task's original intent: acting on either again would re-send
        // a quick reply, re-join a call or re-stage a share.
        Intent intent = getIntent();
        boolean fromHistory = intent != null
            && (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        if (savedInstanceState == null && !fromHistory) {
            handleRoomIntent(intent);
            handleShareIntent(intent);
        }
        consumeIntent(intent);
    }

    /** True the first time a reply nonce is seen (shared with the receiver). */
    private boolean claimReply(String nonce) {
        return MessageActionReceiver.claimReply(this, nonce);
    }

    /** Strip the one-shot action extras once handled, so nothing that hands
     *  this intent back later (recreation, getIntent()) can replay them. */
    private void consumeIntent(Intent intent) {
        if (intent == null || intent.getExtras() == null) return;
        Intent stripped = new Intent(intent);
        stripped.replaceExtras(new Bundle());
        setIntent(stripped);
    }

    @Override
    public void onResume() {
        super.onResume();
        // It pictures the time in the background; what is done from here on
        // (streamer mode, another room) must not bring it back after a crash.
        launchPicture.discard();
        inForeground = true;
        leftForAnotherScreen = false;
    }

    @Override
    public void onPause() {
        launchPicture.capture();
        super.onPause();
        inForeground = false;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        if (inOnCreate) {
            super.onNewIntent(intent);
            return;
        }
        launchPicture.onNewIntent(intent);
        super.onNewIntent(intent);
        setIntent(intent);
        handleRoomIntent(intent);
        handleShareIntent(intent);
        consumeIntent(intent);
    }

    /**
     * When the app is opened by tapping a notification posted by
     * MatrixMessagingService, navigate the web layer to the room. The web app
     * exposes window.__matrixOpenRoom(roomId, userId) (see AppShell.svelte).
     *
     * The second argument is the account the notification was posted under, so
     * the web layer can refuse to open the room in a different session (audit
     * PRIV-02). The one-argument call is the backwards-compatibility path for
     * an APK OLDER than the web layer: its PendingIntents carry only room_id,
     * so the tap still routes (unattributed) against a newer web app. This
     * build never attaches room_id without user_id — when the service cannot
     * name the account it omits the room id too, so the notification shows but
     * is not routable. The one-argument branch below is therefore only
     * reachable from a PendingIntent created by a pre-update APK.
     */
    private void handleRoomIntent(Intent intent) {
        if (intent == null) return;
        // MainActivity is exported: any app can send these extras. Act on them
        // only when Zam built the intent (carries the install secret). An
        // untrusted intent opens the app normally and nothing else: no room,
        // no call join, no reply, no mark-read, no lock-screen wake.
        if (!TrustedIntent.isTrusted(this, intent)) return;
        // Full-screen launch of a ringing DM call (screen off / locked): come
        // up over the lock screen so the in-app Accept / Decline card is
        // reachable. Checked before the room id, which an unattributed
        // notification omits — waking for the ring must not depend on it.
        if (intent.getBooleanExtra("incoming_call", false)) {
            setOverLockScreen(this, true);
        }
        final String roomId = intent.getStringExtra("room_id");
        if (roomId == null || roomId.isEmpty()) return;
        final String userId = intent.getStringExtra("user_id");
        // Logged so an exported log shows the tap reached the app and whether
        // it named its account (the web layer logs what it did with it).
        PushLog.log(this, "tap room " + PushLog.shortId(roomId)
            + (userId == null || userId.isEmpty() ? " (no account)" : " (account stamped)"));
        // Accept on an incoming-call notification: open the room AND join the
        // call. Passed as a third argument so a plain notification tap (no
        // extra) keeps the two-argument open-only behaviour.
        final boolean joinCall = intent.getBooleanExtra("join_call", false);
        // Accept (or a body tap) on the ringing notification: the app is taking
        // the call over, so stop the notification ringing. Its id scheme must
        // match MatrixMessagingService.showCallNotification(). The full-screen
        // launch deliberately does NOT cancel here — the web layer dismisses
        // it once its own ringer is up (see src/lib/nativeCall.ts).
        if (intent.getBooleanExtra("call_notification", false)) {
            IncomingCallNotification.cancel(this, userId, roomId);
            // Accept: the system call (if the ring went through Telecom) is
            // now answered; the web layer is told to join just below.
            if (joinCall && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                TelecomCalls.answeredFromUi(this, userId, roomId);
            }
        }
        // The message this notification named, so the tap jumps to the exact
        // event, not just the room. Absent on a room-level or pre-stamp intent.
        final String eventId = intent.getStringExtra("event_id");
        // "Reply not sent" tapped (MatrixMessagingService.showReplyNotSent):
        // the reply text, if any, goes back into the composer as a draft and
        // is never sent from here (it may have gone through after all).
        final boolean replyDraft = intent.getBooleanExtra("reply_draft", false);
        // Reply action on a notification posted by an older build, which
        // targeted this activity: the RemoteInput text arrives on this intent.
        // (Current notifications send the reply in MessageActionReceiver.)
        String typedReply = intent.getStringExtra("reply_text");
        if (typedReply == null && MessageActionReceiver.ACTION_REPLY.equals(intent.getAction())) {
            Bundle results = RemoteInput.getResultsFromIntent(intent);
            CharSequence cs = results != null
                ? results.getCharSequence(MessageActionReceiver.KEY_TEXT_REPLY) : null;
            if (cs != null) typedReply = cs.toString();
            // The system can hand this same intent back on a later reopen
            // (the task's launch intent keeps its RemoteInput text in the
            // ClipData, which consumeIntent leaves alone). Send each posted
            // notification's reply once.
            String nonce = intent.getStringExtra("reply_nonce");
            if (typedReply != null && nonce != null && !claimReply(nonce)) {
                // A replay: send nothing, and leave the room's current
                // notification alone.
                return;
            }
            // Acted on: take the message notification down (keyed by account
            // and room, as MatrixMessagingService.showNotification() posts it).
            MatrixMessagingService.cancelRoomNotification(this, userId, roomId);
        }
        final String replyText = typedReply;
        // Mark-read action: silent receipt send, no window focus.
        final boolean markRead = intent.getBooleanExtra("mark_read", false);
        // Accept on an invite notification: the web layer joins (its accept
        // records a DM in m.direct and loads the room's state), then opens it.
        final boolean acceptInvite =
            MessageActionReceiver.ACTION_ACCEPT_INVITE.equals(intent.getAction());
        if (acceptInvite) {
            MatrixMessagingService.cancelRoomNotification(this, userId, roomId);
        }
        final String tapAction = replyText != null
            ? "reply"
            : acceptInvite
                ? "invite"
                : markRead
                    ? "markread"
                    : "open";
        // Store the tap before checking getBridge(), so a cold start or reload
        // can always read/claim it via PushDecryptPlugin without racing.
        final long tapId = PushDecryptPlugin.recordPendingTap(
            tapAction,
            roomId,
            userId,
            eventId,
            joinCall,
            replyText,
            replyDraft,
            acceptInvite
        );
        if (getBridge() == null || getBridge().getWebView() == null) return;
        // Defer so the web app has a chance to define the hook / finish loading.
        getBridge()
            .getWebView()
            .postDelayed(
                () -> {
                    if (!PushDecryptPlugin.isPendingTap(tapId)) return;
                    String safeRoom = roomId.replace("\\", "\\\\").replace("'", "\\'");
                    String js;
                    if (userId == null || userId.isEmpty()) {
                        // Backwards-compat: PendingIntent from a pre-update APK
                        // carries only room_id, no user_id. Still route it
                        // (unattributed) for a one-argument __matrixOpenRoom call.
                        js =
                            "window.__matrixOpenRoom && window.__matrixOpenRoom('" +
                            safeRoom +
                            "')";
                    } else {
                        // Same escaping as the room id — the asymmetry would be
                        // the defect, not the (currently impossible) quote.
                        String safeUser = userId.replace("\\", "\\\\").replace("'", "\\'");
                        // Fourth arg: the event to jump to, or JS undefined when
                        // the intent carried none (room-level tap).
                        String eventArg;
                        if (eventId == null || eventId.isEmpty()) {
                            eventArg = "undefined";
                        } else {
                            String safeEvent = eventId.replace("\\", "\\\\").replace("'", "\\'");
                            eventArg = "'" + safeEvent + "'";
                        }
                        // Branch on the action: reply / mark-read / open.
                        if (replyText != null) {
                            // Quick-reply: the web guard decideNotificationRoute
                            // DROPS the action if the poster userId is missing
                            // (fail-closed, audit SEC-M4). Pass safeUser as the
                            // poster arg so the guard correctly validates it.
                            // JSONObject.quote handles quotes/backslashes/newlines
                            // in the free-text reply the simple .replace() idiom
                            // does NOT (returns a fully-quoted JS/JSON string
                            // literal including the surrounding quotes).
                            js =
                                "window.__matrixReplyFromNotification && " +
                                "window.__matrixReplyFromNotification('" +
                                safeRoom +
                                "', " +
                                eventArg +
                                ", " +
                                JSONObject.quote(replyText) +
                                ", '" +
                                safeUser +
                                "', " +
                                (replyDraft ? "true" : "false") +
                                ")";
                        } else if (acceptInvite) {
                            js =
                                "window.__matrixInviteFromNotification && " +
                                "window.__matrixInviteFromNotification('" +
                                safeRoom +
                                "', '" +
                                safeUser +
                                "', true)";
                        } else if (markRead) {
                            // Mark-read: silent receipt send (the bridge skips
                            // window focus), same fail-closed guard.
                            js =
                                "window.__matrixMarkAsRead && " +
                                "window.__matrixMarkAsRead('" +
                                safeRoom +
                                "', " +
                                eventArg +
                                ", '" +
                                safeUser +
                                "')";
                        } else {
                            // Plain notification tap or call Accept: open the room.
                            js =
                                "window.__matrixOpenRoom && window.__matrixOpenRoom('" +
                                safeRoom +
                                "', '" +
                                safeUser +
                                "', " +
                                (joinCall ? "true" : "false") +
                                ", " +
                                eventArg +
                                ")";
                        }
                    }
                    // A cold start (the notification woke a dead app) reaches
                    // here long before the web app has defined its hooks, and a
                    // bare `hook && hook(...)` silently dropped the reply / tap.
                    // Wait for the hook instead. The hook only exists once the
                    // web app has restored the session and started its client
                    // (AppShell.onMount, after the crypto init and the startup
                    // network round trips). On a slow start that is well past
                    // 30s: a shorter cap silently dropped the tap and left the
                    // user on the last-viewed room.
                    java.util.regex.Matcher hook = java.util.regex.Pattern
                        .compile("^window\\.(\\w+) &&").matcher(js);
                    if (hook.find()) {
                        js =
                            "(function(n){var f=function(){if(window.__matrixNativeTapBridge)return;if(window." +
                            hook.group(1) +
                            "){" +
                            js +
                            "}else if(n-->0){setTimeout(f,500)}};f()})(" +
                            HOOK_WAIT_POLLS + ")";
                    } else {
                        js = "if(!window.__matrixNativeTapBridge){" + js + "}";
                    }
                    getBridge().getWebView().evaluateJavascript(js, null);
                },
                500
            );
    }

    /**
     * Forward an Android share-sheet intent (ACTION_SEND / ACTION_SEND_MULTIPLE)
     * into the web layer via window.__matrixShare(json). The web side only
     * STAGES the payload into the room picker — a forged intent cannot send
     * anything (audit SEC-M4). Mirrors handleRoomIntent's bridge pattern.
     */
    private void handleShareIntent(Intent intent) {
        if (intent == null) return;
        final String action = intent.getAction();
        if (
            !Intent.ACTION_SEND.equals(action) &&
            !Intent.ACTION_SEND_MULTIPLE.equals(action)
        ) return;

        final String text = intent.getStringExtra(Intent.EXTRA_TEXT);
        final String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);

        final List<Uri> uris = new ArrayList<>();
        if (Intent.ACTION_SEND.equals(action)) {
            Uri u = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (u != null) uris.add(u);
        } else {
            ArrayList<Uri> list = intent.getParcelableArrayListExtra(
                Intent.EXTRA_STREAM
            );
            if (list != null) uris.addAll(list);
        }

        // Nothing usable → do not disturb the app.
        if ((text == null || text.isEmpty()) && uris.isEmpty()) return;

        // Copying a shared file can take a while on a slow provider, so the
        // copy runs off the UI thread; the bridge call is posted back to it.
        new Thread(
            () -> {
                final JSONArray files = new JSONArray();
                for (Uri uri : uris) {
                    SharedIncomingFiles.Staged staged = SharedIncomingFiles.stage(
                        this,
                        uri,
                        MAX_SHARE_FILE_BYTES
                    );
                    if (staged == null) continue; // unreadable or over the size cap — skip
                    try {
                        JSONObject f = new JSONObject();
                        f.put("name", queryDisplayName(uri));
                        String type = getContentResolver().getType(uri);
                        f.put("mimeType", type != null ? type : "application/octet-stream");
                        f.put("size", staged.size);
                        f.put("path", staged.path);
                        files.put(f);
                    } catch (JSONException e) {
                        SharedIncomingFiles.release(this, staged.path);
                    }
                }

                final JSONObject payload = new JSONObject();
                try {
                    payload.put("source", "android");
                    if (text != null && !text.isEmpty()) payload.put("text", text);
                    if (subject != null && !subject.isEmpty())
                        payload.put("subject", subject);
                    if (files.length() > 0) payload.put("files", files);
                } catch (JSONException e) {
                    releaseStaged(files);
                    return;
                }

                // If a file read failed AND there was no text, there's nothing to send.
                if (payload.length() <= 1) return;

                final String json = payload.toString();
                runOnUiThread(() -> {
                    if (getBridge() == null || getBridge().getWebView() == null) {
                        releaseStaged(files);
                        return;
                    }
                    // Defer so the web app has defined window.__matrixShare (same
                    // 500ms the notification bridge uses).
                    getBridge()
                        .getWebView()
                        .postDelayed(
                            () -> {
                                String js =
                                    "window.__matrixShare && window.__matrixShare(" +
                                    JSONObject.quote(json) +
                                    ")";
                                getBridge().getWebView().evaluateJavascript(js, null);
                            },
                            500
                        );
                });
            },
            "share-stage"
        ).start();
    }

    /** Delete the staged copies named in a files array the web layer will not read. */
    private void releaseStaged(JSONArray files) {
        for (int i = 0; i < files.length(); i++) {
            JSONObject f = files.optJSONObject(i);
            if (f != null) SharedIncomingFiles.release(this, f.optString("path", null));
        }
    }

    /** Best-effort display name for a shared content:// URI. */
    private String queryDisplayName(Uri uri) {
        try (
            Cursor c = getContentResolver()
                .query(
                    uri,
                    new String[] { OpenableColumns.DISPLAY_NAME },
                    null,
                    null,
                    null
                )
        ) {
            if (c != null && c.moveToFirst()) {
                int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) {
                    String name = c.getString(idx);
                    if (name != null && !name.isEmpty()) return name;
                }
            }
        } catch (Exception ignored) {
            /* fall through to default */
        }
        return "file";
    }
}
