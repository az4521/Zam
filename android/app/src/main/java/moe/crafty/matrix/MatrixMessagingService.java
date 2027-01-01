package moe.crafty.matrix;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Build;
import android.os.Bundle;
import android.net.Uri;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.Person;
import androidx.core.app.RemoteInput;
import androidx.core.content.pm.ShortcutInfoCompat;
import androidx.core.content.pm.ShortcutManagerCompat;
import androidx.core.graphics.drawable.IconCompat;
import android.service.notification.StatusBarNotification;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import com.capacitorjs.plugins.pushnotifications.PushNotificationsPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Firebase messaging service that DISPLAYS a notification for the data-only
 * messages Sygnal sends.
 *
 * Sygnal pushes are "event_id_only" — they contain just event_id / room_id, no
 * content. To show a useful notification (sender, message, room icon) we call
 * the homeserver from here using the single session RECORD mirrored into
 * SharedPreferences by the web layer (see src/lib/nativeSession.ts). If the
 * record is missing or invalid, or a request fails, we fall back to a generic
 * notification.
 *
 * Before enriching, we also read the `moe.crafty.matrix.active_session`
 * account-data blob: if a DIFFERENT device of this account was focused within
 * its grace window, this device stays silent (see shouldStayQuiet below).
 *
 * Still forwards to the Capacitor plugin so token registration and foreground
 * events keep working. Declared with a higher-priority intent-filter than the
 * plugin's MessagingService so MESSAGING_EVENT routes here.
 */
public class MatrixMessagingService extends FirebaseMessagingService {

    private static final String CHANNEL_ID = "matrix_messages";
    private static final String CHANNEL_NAME = "Messages";

    // Matches the Capacitor Preferences store + the single session record
    // written by src/lib/utils/nativeSessionRecord.ts (via nativeSession.ts).
    // Both strings are hand-typed: KEY_SESSION must stay equal to
    // NATIVE_SESSION_KEY there (and SESSION_KEY in static/sw.js).
    static final String PREFS = "CapacitorStorage";
    private static final String KEY_SESSION = "matrix_session_record";
    // Every signed-in account's record, keyed by user id: NATIVE_ACCOUNTS_KEY
    // in nativeSessionRecord.ts. Each value is a record string as above.
    private static final String KEY_SESSION_ACCOUNTS = "matrix_session_accounts";
    // The push data fields naming the account a push is for: the pusher's
    // default_payload, set in src/lib/push.ts. PUSH_TAG_KEY carries a random
    // per-account tag (src/lib/utils/pushTag.ts, which this mirrors), mapped
    // back to the account through the records' "pushTag". ACCOUNT_KEY is the
    // plain user id that pushers sent before tags; still honoured until they
    // re-register.
    static final String PUSH_TAG_KEY = "zam_tag";
    static final String ACCOUNT_KEY = "zam_account";
    // Mirrors NATIVE_SESSION_VERSION. A record of any other version may mean
    // something else by the same field names, so it is refused, not guessed at.
    private static final int SESSION_VERSION = 1;

    // Active-session suppression (see shouldStayQuiet below).
    private static final String ACTIVE_SESSION_KEY = "moe.crafty.matrix.active_session";
    // Mirrors MAX_FUTURE_SKEW_MS in activeSession.ts: `ts` comes from another
    // device's clock, so anything further ahead than this is a broken clock.
    private static final long MAX_FUTURE_SKEW_MS = 300000L;
    // Mirrors MAX_GRACE_MS in activeSession.ts: a blob past this is a bug,
    // and honouring it would mute this device indefinitely. Must stay above
    // the longest duration Settings can produce (2h custom ceiling) — this
    // clamp is silent, so a lower value would quietly shorten the setting.
    private static final long MAX_GRACE_MS = 7200000L;

    private static final String KEY_HIDE_BODY = "matrix_hide_notification_body";
    // The account's "Ring for incoming DM calls" setting, mirrored by
    // syncNativeRingEnabled() in src/lib/nativeSession.ts. Absent → ring
    // (the setting's default).
    private static final String KEY_RING_ENABLED = "matrix_ring_enabled";

    private static final int CONNECT_TIMEOUT = 5000;
    private static final int READ_TIMEOUT = 5000;
    // How long to wait for the web layer to decrypt an encrypted message.
    private static final long DECRYPT_TIMEOUT = 4000L;
    // The message it replies to is only context: not worth a long wait.
    private static final long QUOTE_DECRYPT_TIMEOUT = 2000L;
    // ...and for the hidden WebView to start, load the crypto WASM and decrypt
    // it when the app is not running.
    private static final long HEADLESS_DECRYPT_TIMEOUT = 12000L;
    // How long a push waits for the network to be validated after the phone
    // wakes from Doze (waitForValidatedNetwork), and the pause before the one
    // retry of a failed enrichment request.
    // Kept short: FCM gives onMessageReceived roughly 20s in all, and the
    // enrichment requests and decryption still have to fit after it.
    private static final long NETWORK_WAIT_MS = 5000L;
    private static final long RETRY_DELAY_MS = 1500L;
    // Keys on each MessagingStyle line, for the event-id dedupe in showNotification.
    private static final String LINE_EVENT_ID = "zam_event_id";
    private static final String LINE_PLACEHOLDER = "zam_placeholder";
    // On the one collapsed placeholder line: the event ids it stands for, as
    // a JSON array (PushTokens.idsToJson).
    private static final String LINE_PLACEHOLDER_IDS = "zam_placeholder_ids";
    /** Notification extra: the room a conversation notification is for. */
    private static final String NOTIF_ROOM_ID = "zam_room_id";
    /** Notification extra: the account (user id) a conversation notification was posted for. */
    private static final String NOTIF_ACCOUNT = "zam_account_id";
    // Push-rule id prefix for a room's "mentions only" override (the room id
    // is appended). Mirrors src/lib/utils/encryptedMentions.ts and
    // static/sw.js (region mirrored:mentions); keep the three in step.
    private static final String ENCRYPTED_MENTIONS_RULE_PREFIX = "moe.crafty.matrix.e2ee_mentions.";

    @Override
    public void onNewToken(@NonNull String token) {
        super.onNewToken(token);
        PushNotificationsPlugin.onNewToken(token);
    }

    @Override
    public void onMessageReceived(@NonNull RemoteMessage remoteMessage) {
        super.onMessageReceived(remoteMessage);

        // An encrypted Web Push: UnifiedPushService gets it as well, decrypted.
        if (remoteMessage.getRawData() != null) {
            WebPushTest.sawPriority(remoteMessage.getOriginalPriority());
            PushLog.log(this, "fcm web push: priority " + priorityName(remoteMessage.getPriority())
                + " (sent as " + priorityName(remoteMessage.getOriginalPriority()) + "), ttl "
                + remoteMessage.getTtl() + "s");
            return;
        }

        try {
            PushNotificationsPlugin.sendRemoteMessage(remoteMessage);
        } catch (Throwable ignored) {}

        // Priority as sent vs as delivered: FCM downgrades high-priority
        // messages that keep ending without a visible notification, and a
        // downgraded one waits for the phone to wake. The delay shows it.
        try {
            long sent = remoteMessage.getSentTime();
            PushLog.log(this, "fcm received: priority " + priorityName(remoteMessage.getPriority())
                + " (sent as " + priorityName(remoteMessage.getOriginalPriority()) + ")"
                + (sent > 0 ? ", " + (System.currentTimeMillis() - sent) + "ms after sending" : "")
                + (remoteMessage.getNotification() != null ? ", has notification block" : ""));
        } catch (Throwable ignored) {}

        // A message carrying its own notification block is shown elsewhere.
        if (remoteMessage.getNotification() != null) return;

        Map<String, String> data = remoteMessage.getData();
        handleMatrixPush(this, data.get("room_id"), data.get("event_id"), data.get("unread"),
            accountField(data.get(PUSH_TAG_KEY), data.get(ACCOUNT_KEY)));
    }

    /**
     * Turn one Matrix push (event_id_only: just ids and the unread count) into
     * a notification, a cleared notification, or an incoming call. Shared by
     * both transports: FCM (onMessageReceived above) and UnifiedPush
     * (UnifiedPushService). Blocking: it makes several homeserver requests,
     * so it must run off the main thread.
     *
     * `accountField` is how the push names its account (accountField():
     * a push tag, a legacy user id, or null from a pusher that has not
     * re-registered since pushes were tagged: the active account then).
     */
    private static String priorityName(int p) {
        switch (p) {
            case RemoteMessage.PRIORITY_HIGH: return "high";
            case RemoteMessage.PRIORITY_NORMAL: return "normal";
            default: return "unknown";
        }
    }

    static void handleMatrixPush(Context ctx, String roomId, String eventId, String unreadStr,
            String accountField) {
        handleMatrixPush(ctx, roomId, eventId, unreadStr, accountField, false);
    }

    /**
     * `backfill`: a second try at a push whose event could not be fetched
     * the first time (PushBackfillWorker). It only ever upgrades the
     * placeholder line in place, quietly: it posts nothing when the event is
     * still unreadable, and never rings a call that is long over.
     */
    static void handleMatrixPush(Context ctx, String roomId, String eventId, String unreadStr,
            String accountField, boolean backfill) {
        // From here on, a user id (or an unmatched tag, which resolves to no
        // session: generic text, never another account's).
        final String accountId = accountIdOf(ctx, accountField);
        final long startedAt = System.currentTimeMillis();
        final String tag = (backfill ? "backfill room " : "push room ") + PushLog.shortId(roomId)
            + " event " + PushLog.shortId(eventId) + ": ";
        PushLog.log(ctx, tag + "start, unread " + unreadStr
            + (accountId != null ? ", names an account" : ", no account named"));
        // unread == 0 is a "clear" push: the room was read somewhere, so take
        // its notification DOWN rather than merely declining to post a new one.
        if (unreadStr != null) {
            try {
                if (Integer.parseInt(unreadStr) == 0) {
                    if (roomId != null) {
                        // Must match showNotification()'s id scheme exactly, or
                        // we cancel nothing.
                        SessionRecord cleared = sessionForAccount(ctx, accountId);
                        cancelRoomNotification(ctx,
                            cleared != null ? cleared.userId : null, roomId);
                        PushLog.log(ctx, tag + "clear push (room read), notification removed");
                    } else {
                        // Badge-only push from a receipt change (no room): every
                        // room of the account is read now. Cancel that account's
                        // message notifications and nothing else.
                        int removed = cancelReadAccountMessages(ctx, accountId);
                        PushLog.log(ctx, tag + "clear push (all rooms read), "
                            + removed + " message notification(s) removed");
                    }
                    return;
                }
            } catch (NumberFormatException ignored) {}
        }

        // A push naming no room is a badge refresh, never a message. tuwunel
        // sends one after every read receipt that moves (send_badge_notice),
        // carrying only the account-wide unread count. That total is rarely 0,
        // so the branch above almost never fires for it; it used to fall
        // through here and post the generic "You have a new message" for a
        // room the user had just READ, while the read room's own notification
        // stayed up. Instead, ask the server which of the rooms still showing a
        // notification are read now, and take those down.
        if (roomId == null) {
            int removed = cancelReadRooms(ctx, accountId);
            PushLog.log(ctx, tag + "badge push (unread " + unreadStr + "), "
                + removed + " read room notification(s) removed");
            return;
        }

        // The account this push is for, resolved ONCE: every request, the
        // decryption and the notification's account stamp use this record.
        // Null for an account no longer on this device: the generic text,
        // unattributed.
        SessionRecord session = null;
        boolean sessionIsActive = false;
        try {
            SharedPreferences sessionPrefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            SessionRecord active = readSessionRecord(sessionPrefs);
            session = resolveSession(sessionPrefs, active, accountId);
            sessionIsActive = session != null && session == active;
        } catch (Throwable ignored) {}
        if (session == null) {
            PushLog.log(ctx, tag + "no signed-in session matches; generic notification");
        }
        // The app is open on this account: the user sees the message in the
        // app itself, so a notification would only duplicate it. Checked
        // here to skip the enrichment requests, and again before posting in
        // case the app came forward meanwhile. Another account's push still
        // notifies — the open app only syncs the active one.
        if (sessionIsActive && MainActivity.isInForeground()) {
            PushLog.log(ctx, tag + "skipped: app is open (resumed) on this account");
            return;
        }
        final String postedBy = session != null ? session.userId : null;

        // Defaults (used if enrichment fails).
        String title = DEFAULT_TITLE;
        String text = "You have a new message";
        // The message is a reply in a thread (said in the title, below).
        boolean threadReply = false;
        Bitmap largeIcon = null;
        // MSC4075 m.call.notify → render an incoming CALL, not a message.
        boolean isCall = false;
        String callerName = null;
        // The message's author and the room kind, for the conversation
        // notification (a per-person channel, shortcut and message history).
        String msgSenderId = null;
        String msgSenderName = null;
        Bitmap senderIcon = null;
        boolean msgDm = false;
        long msgTs = System.currentTimeMillis();
        String msgBody = null;
        Bitmap msgImage = null;
        // What the message replies to, as a line of its own.
        String msgQuote = null;
        long eventOriginTs = 0L;
        boolean eventFetched = false;
        String eventThreadRoot = null;

        try {
            SharedPreferences prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            // The whole credential tuple comes from the ONE record resolved
            // above. It used to be four independent reads, which was four
            // chances to pick up a torn set (see the record mirror below).
            // Null → no usable credentials.
            String hs = session != null ? session.homeserverUrl : null;
            Login login = session != null ? session.login() : null;
            String selfUserId = session != null ? session.userId : null;
            String selfDeviceId = session != null ? session.deviceId : null;

            // A push that woke the phone from Doze can beat the network's
            // validation: every request below would then fail, and the
            // notification would fall back to the generic text. Wait, bounded,
            // before the first request.
            if (session != null) {
                long waitStart = System.currentTimeMillis();
                boolean validated = waitForValidatedNetwork(ctx, NETWORK_WAIT_MS);
                long waited = System.currentTimeMillis() - waitStart;
                if (!validated) {
                    PushLog.log(ctx, tag + "network not validated after " + waited
                        + "ms, trying anyway");
                } else if (waited >= 500) {
                    PushLog.log(ctx, tag + "waited " + waited + "ms for a validated network");
                }
            }
            // An OAuth access token lives minutes (matrix.org: 5). Only the
            // running app refreshes it, so a push that arrives after the app
            // closed finds the mirrored one expired, and every request below
            // would fail with 401: the generic text, and every check that
            // fails open (quiet, read) letting it through. Refresh first.
            boolean refreshTried = false;
            if (session != null && PushTokens.needsRefresh(session.oauth,
                    session.accessTokenExpiresAt, System.currentTimeMillis())) {
                refreshTried = true;
                PushLog.log(ctx, tag + "access token expired, refreshing");
                SessionRecord fresh = refreshSession(ctx, tag, session);
                if (fresh != null) {
                    session = fresh;
                    login = fresh.login();
                }
            }
            Boolean readElsewhere = Boolean.FALSE;
            for (int attempt = 0; ; attempt++) {
                // Another device is demonstrably in use → stay quiet. Checked
                // before the enrichment fetches below so a suppressed push costs
                // one request instead of five. Never throws; false on any doubt.
                if (shouldStayQuiet(ctx, tag, hs, login, selfUserId, selfDeviceId)) return;
                // Already read on another client: when the phone wakes, FCM can
                // deliver pushes queued while it was off. Fails open (see
                // isRoomReadElsewhere). Runs before the event is known, so it also
                // applies to m.call.notify; see the note there.
                boolean checkRead = session != null && roomId != null;
                readElsewhere = checkRead
                    ? isRoomReadElsewhere(session, roomId, eventId, 0L, false, null)
                    : Boolean.FALSE;
                if (checkRead && readElsewhere == null && !lastRequestAuthFailed()) {
                    // The request itself failed (no answer at all): one retry.
                    pauseQuietly(RETRY_DELAY_MS);
                    readElsewhere = isRoomReadElsewhere(session, roomId, eventId, 0L, false, null);
                }
                // The token was refused (an expiry the record did not state,
                // or a token revoked meanwhile): refresh once and check again.
                if (checkRead && readElsewhere == null && lastRequestAuthFailed()
                        && !refreshTried && attempt == 0) {
                    refreshTried = true;
                    PushLog.log(ctx, tag + "access token refused ("
                        + lastRequestOutcome() + "), refreshing");
                    SessionRecord fresh = refreshSession(ctx, tag, session);
                    if (fresh != null) {
                        session = fresh;
                        login = fresh.login();
                        continue;
                    }
                }
                if (checkRead && readElsewhere == null) {
                    PushLog.log(ctx, tag + "read check failed (" + lastRequestOutcome()
                        + "), notifying");
                }
                break;
            }
            if (Boolean.TRUE.equals(readElsewhere)) {
                PushLog.log(ctx, tag + "skipped: room already read");
                // A backfill finds the room read meanwhile: the placeholder
                // it came to fix is stale, so take the notification down.
                if (backfill) cancelRoomNotification(ctx, postedBy, roomId);
                return;
            }
            // Device-global "hide message text in notifications" privacy setting,
            // mirrored by src/lib/nativeSession.ts. Capacitor Preferences stores
            // every value as a String, so compare rather than getBoolean() (which
            // would throw ClassCastException on a String-typed entry, and the
            // catch below would silently swallow ALL enrichment). Absent key →
            // "false" → bodies stay visible, today's behaviour.
            boolean hideBody = "true".equals(prefs.getString(KEY_HIDE_BODY, "false"));
            boolean ringEnabled = !"false".equals(prefs.getString(KEY_RING_ENABLED, "true"));

            // Same gate as before, one notch stricter: a non-null record
            // guarantees BOTH hs and token are present and well-formed (and
            // that they came from the same write), so no valid session can
            // lose enrichment here.
            if (session != null && roomId != null && eventId != null) {
                // Room display name.
                // (A DM overrides this with the other person's name below.)
                String roomName = fetchRoomName(hs, login, roomId);
                if (roomName != null) title = roomName;

                // The event itself → sender + body.
                String sender = "";
                // DM-ness, fetched at most once (the call gate and the avatar
                // fallback below both need it). Null until asked.
                Boolean direct = null;
                JSONObject event = fetchEvent(hs, login, roomId, eventId);
                if (event == null) {
                    // One retry: a request sent just after wake can still fail.
                    pauseQuietly(RETRY_DELAY_MS);
                    event = fetchEvent(hs, login, roomId, eventId);
                    PushLog.log(ctx, tag + "event fetch retry "
                        + (event != null ? "succeeded" : "failed (" + lastRequestOutcome() + ")"));
                }
                // An invite: the push names our own invite event, which an
                // invitee usually cannot fetch (only joined members see a
                // room under "shared" history). Either way the room's
                // stripped state says who invited us and to what.
                if (event == null || isOwnInvite(event, selfUserId)) {
                    InviteInfo invite = fetchInvite(hs, login, selfUserId, roomId);
                    if (invite != null) {
                        PushLog.log(ctx, tag + "invite"
                            + (invite.isSpace ? " to a space" : invite.isDirect ? " to a DM" : ""));
                        String[] inviteText = inviteNotification(invite);
                        Bitmap inviteIcon = inviteText[2] != null
                            ? fetchMxcThumbnail(hs, login, inviteText[2], 128) : null;
                        refreshSelfIcon(ctx, hs, login, selfUserId);
                        if (sessionIsActive && MainActivity.isInForeground()) {
                            PushLog.log(ctx, tag + "skipped: app came to the front during enrichment");
                            return;
                        }
                        showInviteNotification(ctx, inviteText[0], inviteText[1], roomId,
                            inviteIcon, postedBy);
                        return;
                    }
                }
                if (event != null && isRedacted(event)) {
                    // Deleted since it was sent: nothing to announce. A backfill
                    // also takes down the placeholder it came to fix.
                    PushLog.log(ctx, tag + "skipped: event already redacted");
                    if (backfill) {
                        dropRedactedFromRoom(ctx, postedBy, roomId,
                            java.util.Collections.singleton(eventId));
                    }
                    return;
                }
                if (event != null) {
                    eventFetched = true;
                    sender = event.optString("sender", "");
                    long originTs = event.optLong("origin_server_ts", 0L);
                    if (originTs > 0) {
                        msgTs = originTs;
                        eventOriginTs = originTs;
                    }
                    // Read before decryption replaces the content: a thread
                    // relation stays outside the encryption.
                    eventThreadRoot = PushReadCheck.threadRootOf(event.optJSONObject("content"));
                    threadReply = eventThreadRoot != null;
                    // The message it replies to; the relation is outside the
                    // encryption too.
                    String replyTo = hideBody ? null
                        : ReplyQuote.targetOf(event.optJSONObject("content"));
                    JSONObject quoted = replyTo != null
                        ? fetchEvent(hs, login, roomId, replyTo) : null;
                    if (quoted != null && isRedacted(quoted)) quoted = null;
                    boolean quotedEncrypted = quoted != null
                        && "m.room.encrypted".equals(quoted.optString("type", ""));
                    // This service holds no E2EE keys, so an encrypted
                    // message is still m.room.encrypted here. Ask the web
                    // layer to decrypt it when the app is running (see
                    // PushDecryptPlugin), otherwise decrypt it in a hidden
                    // WebView (HeadlessDecryptor). Failing both, keep the
                    // generic text.
                    if ("m.room.encrypted".equals(event.optString("type", ""))) {
                        // The running app only holds the ACTIVE account's
                        // keys; another account's store is free for the
                        // hidden decryptor even while the app is open.
                        boolean pageWasActive = sessionIsActive && PushDecryptPlugin.isPageActive();
                        PushDecryptPlugin.Result clear = sessionIsActive
                            ? PushDecryptPlugin.request(roomId, eventId, DECRYPT_TIMEOUT)
                            : null;
                        boolean fromPage = clear != null;
                        if (clear == null) {
                            clear = HeadlessDecryptor.decrypt(ctx, hs, login.accessToken,
                                selfUserId, selfDeviceId, roomId, event,
                                quotedEncrypted ? quoted : null,
                                HEADLESS_DECRYPT_TIMEOUT);
                        }
                        PushDecryptPlugin.Result clearQuoted = clear == null ? null
                            : !fromPage ? clear.quoted
                            : quotedEncrypted
                                ? PushDecryptPlugin.request(roomId, replyTo, QUOTE_DECRYPT_TIMEOUT)
                                : null;
                        if (clearQuoted != null) {
                            quoted.put("type", clearQuoted.type);
                            quoted.put("content", clearQuoted.content);
                        }
                        if (clear != null) {
                            event.put("type", clear.type);
                            event.put("content", clear.content);
                            PushLog.log(ctx, tag + "decrypted via "
                                + (fromPage ? "page" : "headless"));
                        } else {
                            PushLog.log(ctx, tag + "decryption failed (pageActive="
                                + pageWasActive + ")");
                        }
                        // A mentions-only room gets every encrypted message
                        // pushed (via the e2ee_mentions override), so notify
                        // only for a real mention of this user.
                        if (hasEncryptedMentionsRule(hs, login, roomId)) {
                            if (clear == null) {
                                PushLog.log(ctx, tag + "skipped: undecryptable message in a mentions-only room");
                                return;
                            }
                            String myName = fetchOwnRoomDisplayName(hs, login, roomId, selfUserId);
                            if (!isMentionOfUser(event.optJSONObject("content"), selfUserId, myName)) {
                                PushLog.log(ctx, tag + "skipped: not a mention in a mentions-only room");
                                return;
                            }
                        }
                    }
                    // Silent Zam events (call kick, sticker attachments) never notify.
                    String eventType = event.optString("type", "");
                    for (String silentType : CUSTOM_NOTIFY_SILENT_TYPES) {
                        if (silentType.equals(eventType)) return;
                    }
                    JSONObject content = event.optJSONObject("content");
                    // A custom event type (a widget's moves, say) is hidden in
                    // the timeline and notifies only when it mentions this user.
                    // Still-encrypted ones keep the generic text.
                    boolean customEvent = !event.has("state_key")
                        && isCustomNotifyType(event.optString("type", ""));
                    if (customEvent && !isMentionOfUser(content, selfUserId, "")) {
                        PushLog.log(ctx, tag + "skipped: custom event without a mention");
                        return;
                    }
                    // A hidden-history placeholder's "_" body is never shown: the
                    // generic "sent a message" text below is used. The marker must
                    // stay identical to HIDDEN_HISTORY_PLACEHOLDER_KEY in
                    // src/lib/utils/hiddenHistory.ts.
                    boolean hiddenPlaceholder =
                        content != null && content.optBoolean("moe.crafty.hidden_history", false);
                    String body = content != null && !hiddenPlaceholder
                        ? content.optString("body", "") : "";
                    String senderName = fetchSenderName(hs, login, roomId, sender);
                    if (senderName == null || senderName.isEmpty()) senderName = sender;

                    String name = senderName.trim();

                    // A DM is titled by the other person, and the sender is
                    // not repeated in the text: it would only say the same
                    // name twice. (A DM usually has no m.room.name, which is
                    // why the title used to stay "New message".)
                    if (direct == null) direct = isDirectRoom(hs, login, selfUserId, roomId);
                    final boolean dm = direct;
                    if (dm && !name.isEmpty()) title = name;
                    // Like the app's own notifications: a thread reply says so.
                    if (threadReply) title = title + " \u203a Thread";
                    msgSenderId = sender;
                    msgSenderName = name.isEmpty() ? sender : name;
                    msgDm = dm;

                    // Same rule as pushNotificationKind() (src/lib/utils) and
                    // buildNotification() in static/sw.js: an MSC4075 ring (the
                    // SDK's rtc.notification with notification_type "ring", or an
                    // older call-notify with a "ring"/absent notify_type) is an
                    // incoming CALL.
                    // The event TYPE decides (event_id_only pushes carry no
                    // tweak). The unstable type is what is actually stored/pushed;
                    // the stable one is accepted too.
                    String type = event.optString("type", "");
                    boolean isRtcNotification =
                        type.equals("org.matrix.msc4075.rtc.notification");
                    boolean isCallType = isRtcNotification
                        || type.equals("org.matrix.msc4075.call.notify")
                        || type.equals("m.call.notify");
                    boolean wantsRing;
                    if (isRtcNotification) {
                        // matrix-js-sdk 43's ring: notification_type, and it
                        // stops ringing at sender_ts + lifetime (capped at 2
                        // minutes), so a late push doesn't ring for a call
                        // that already gave up.
                        wantsRing = content != null
                            && "ring".equals(content.optString("notification_type", ""));
                        if (wantsRing && content.has("sender_ts") && content.has("lifetime")) {
                            long ends = content.optLong("sender_ts")
                                + Math.min(content.optLong("lifetime"), 120000L);
                            if (System.currentTimeMillis() > ends) wantsRing = false;
                        }
                    } else {
                        // Older call-notify: an absent notify_type means ring.
                        wantsRing = "ring".equals(content != null
                            ? content.optString("notify_type", "ring") : "ring");
                    }
                    //
                    // Only a DM rings like a phone call. A room or space call
                    // is join-on-demand (same rule as the in-app ringer in
                    // src/lib/stores/incomingCalls.svelte.ts), so it gets a
                    // plain message-style notification even if the sender's
                    // client asked for a ring.
                    if (isCallType && wantsRing && dm) {
                        if (ringEnabled) {
                            isCall = true;
                            callerName = name;
                        } else {
                            // Ringing turned off in settings: still say so,
                            // as a plain notification.
                            text = name.isEmpty() ? "Incoming call" : name + " is calling";
                        }
                    } else if (isCallType) {
                        text = name.isEmpty() || dm ? "A call started" : name + " started a call";
                    } else {
                        if (quoted != null) {
                            String quotedId = quoted.optString("sender", "");
                            String quotedName = quotedId.equals(selfUserId) ? "You"
                                : fetchSenderName(hs, login, roomId, quotedId);
                            msgQuote = ReplyQuote.line(
                                quotedName != null ? quotedName : quotedId,
                                ReplyQuote.textOf(quoted.optString("type", ""),
                                    quoted.optJSONObject("content")));
                        }
                        // Same comparisons as notificationBody() in
                        // src/lib/utils/notificationPrivacy.ts (and
                        // buildNotification() in static/sw.js): trim both sides so
                        // a whitespace-only body counts as absent, and drop the
                        // message text entirely when the privacy setting is on.
                        // The room name still becomes the title — only the
                        // message text is gated.
                        String preview = hideBody ? "" : body.trim();
                        // A picture (m.image, or a sticker) is shown in the
                        // notification itself; never when message text is hidden.
                        String msgtype = content != null ? content.optString("msgtype", "") : "";
                        boolean isImage = type.equals("m.sticker")
                            || (type.equals("m.room.message") && msgtype.equals("m.image"));
                        if (isImage && !hideBody && content != null) {
                            msgImage = fetchNotificationImage(ctx, hs, login, content);
                            // The body of an image is its file name unless a
                            // caption was given (then filename differs).
                            String fileName = content.optString("filename", "");
                            boolean caption = !fileName.isEmpty() && !fileName.equals(preview);
                            if (!caption) preview = "";
                            if (preview.isEmpty()) {
                                msgBody = SENT_IMAGE;
                                text = dm || name.isEmpty() ? SENT_IMAGE
                                    : name + " sent an image";
                            }
                        }
                        if (!preview.isEmpty()) {
                            msgBody = preview;
                            text = name.isEmpty() || dm ? preview : name + ": " + preview;
                        } else if (!name.isEmpty()) {
                            text = customEvent
                                ? (dm ? "Sent an update" : name + " sent an update")
                                : (dm ? "Sent a message" : name + " sent a message");
                        }
                    }
                }

                // Large icon: room avatar, or — for a DM with no room avatar —
                // the other member's (i.e. the sender's) avatar.
                String avatarMxc = fetchRoomAvatar(hs, login, roomId);
                if (avatarMxc == null && !sender.isEmpty()
                        && (direct != null ? direct : isDirectRoom(hs, login, selfUserId, roomId))) {
                    avatarMxc = fetchUserAvatar(hs, login, roomId, sender);
                }
                if (avatarMxc != null) {
                    largeIcon = fetchMxcThumbnail(hs, login, avatarMxc, 128);
                }
                // The sender's own avatar, for their line in the conversation.
                if (!sender.isEmpty()) {
                    String senderMxc = fetchUserAvatar(hs, login, roomId, sender);
                    if (senderMxc != null) {
                        senderIcon = fetchMxcThumbnail(hs, login, senderMxc, 128);
                    }
                }
                // The account's own avatar, for the "You" side of the
                // conversation (a reply typed into the notification).
                refreshSelfIcon(ctx, hs, login, selfUserId);
            }
        } catch (Throwable t) {
            // Any failure → fall back to the generic notification.
            PushLog.log(ctx, tag + "enrichment failed: " + t.getClass().getSimpleName());
        }
        PushLog.log(ctx, tag + "enriched in " + (System.currentTimeMillis() - startedAt) + "ms"
            + (msgSenderId != null ? "" : " (event not fetched)")
            + (msgBody != null || msgImage != null ? "" : ", no message text"));

        if (backfill && (isCall || msgSenderId == null)) {
            PushLog.log(ctx, tag + (isCall ? "a call, not upgraded" : "still unreadable, left as is"));
            return;
        }
        if (isCall) {
            // App already in front: the in-app ringer shows the call (and
            // rings) itself — a second, notification ringtone would double up.
            if (MainActivity.isInForeground()) {
                PushLog.log(ctx, tag + "call skipped: app is open, in-app ringer has it");
                return;
            }
            PushLog.log(ctx, tag + "ringing call");
            // Account stamp: only attribute (deep-link + join) when we can
            // name the poster, mirroring showNotification()'s PRIV-02 guard.
            // Report it to the system call stack so it rings like a phone
            // call (Bluetooth / car / watch can answer, a cellular call can
            // interrupt it properly). Telecom then asks MatrixConnection to
            // post the ringing notification. Without Telecom, post it here.
            boolean viaTelecom = roomId != null
                && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && TelecomCalls.reportIncoming(ctx, roomId, callerName, postedBy, largeIcon);
            if (!viaTelecom) {
                IncomingCallNotification.show(ctx, callerName, roomId, postedBy, largeIcon);
            }
        } else {
            if (sessionIsActive && MainActivity.isInForeground()) {
                PushLog.log(ctx, tag + "skipped: app came to the front during enrichment");
                return;
            }
            // Read once more: enrichment (headless decryption above all) can
            // take seconds, and a message pushed while the user is reading on
            // another device is usually read by then. Only a definite read skips.
            if (session != null && Boolean.TRUE.equals(
                    isRoomReadElsewhere(session, roomId, eventId, eventOriginTs, eventFetched,
                        eventThreadRoot))) {
                PushLog.log(ctx, tag + "skipped: room read during enrichment");
                return;
            }
            showNotification(ctx, title, text, roomId, eventId, largeIcon, postedBy,
                msgSenderId, msgSenderName, senderIcon, msgDm, msgTs, msgBody, msgImage, msgQuote,
                backfill);
            // After posting, the same read and redaction check a badge push
            // runs, over every shown message notification of this account:
            // reads and deletions made elsewhere are picked up on each message
            // push, not only on badge pushes. Never throws.
            if (postedBy != null) {
                try {
                    int removed = cancelReadRooms(ctx, postedBy);
                    if (removed > 0) {
                        PushLog.log(ctx, tag + removed + " read room notification(s) removed after post");
                    }
                } catch (Throwable ignored) {}
            }
        }
    }

    // ── Session record ──────────────────────────────────────────────────────

    /**
     * What a request is made with. The user id picks the proxy's circuits
     * (ZamProxy.open), so requests take this instead of a bare token.
     */
    static final class Login {
        final String accessToken;
        final String userId;

        Login(String accessToken, String userId) {
            this.accessToken = accessToken;
            this.userId = userId;
        }
    }

    /**
     * The mirrored web session: homeserver, token and identity as ONE value.
     *
     * Hand-written mirror of parseNativeSession() in
     * src/lib/utils/nativeSessionRecord.ts (static/sw.js carries the third
     * copy, as parseSessionRecord) — Java cannot import TypeScript, so keep all
     * three in step. They were four independent SharedPreferences entries
     * before: a torn write could pair one account's bearer token with another
     * account's homeserver, and this service would then send A's token to B
     * (external audit SEC-01).
     *
     * There is deliberately NO fallback to the old per-key entries. Reading
     * them is the bug being fixed; an install that has not opened the app since
     * updating simply falls back to the generic notification until it does,
     * which is the safe direction.
     */
    static final class SessionRecord {
        Login login() {
            return new Login(accessToken, userId);
        }

        final String homeserverUrl;
        final String accessToken;
        final String userId;
        final String deviceId; // may be null — the reader then never suppresses
        // An OAuth session: its access token expires and must be refreshed
        // (refreshSession). False for password and legacy-SSO sessions.
        final boolean oauth;
        // Epoch ms the access token stops working; 0 when unknown.
        final long accessTokenExpiresAt;
        // Whether this account uses MSC4186 sliding sync.
        final boolean slidingSync;

        SessionRecord(String hs, String token, String user, String device) {
            this(hs, token, user, device, false, 0L, false);
        }

        SessionRecord(String hs, String token, String user, String device,
                boolean oauth, long accessTokenExpiresAt) {
            this(hs, token, user, device, oauth, accessTokenExpiresAt, false);
        }

        SessionRecord(String hs, String token, String user, String device,
                boolean oauth, long accessTokenExpiresAt, boolean slidingSync) {
            this.homeserverUrl = hs;
            this.accessToken = token;
            this.userId = user;
            this.deviceId = device;
            this.oauth = oauth;
            this.accessTokenExpiresAt = accessTokenExpiresAt;
            this.slidingSync = slidingSync;
        }

        SessionRecord withToken(String token, long expiresAt) {
            return new SessionRecord(homeserverUrl, token, userId, deviceId, oauth, expiresAt,
                slidingSync);
        }
    }

    /**
     * Mirrors nonBlankString(): a String with at least one non-whitespace
     * character, returned UNTRIMMED (the token in particular is used verbatim).
     * Anything that is not a String — a number, a nested object, absent,
     * JSONObject.NULL — is "not present".
     */
    private static String nonBlankString(Object value) {
        if (!(value instanceof String)) return null;
        String s = (String) value;
        return s.trim().isEmpty() ? null : s;
    }

    /**
     * Mirrors validHomeserverUrl(): trim BEFORE certifying and keep the TRIMMED
     * value. Every request below is built by concatenation (hs + "/_matrix/…"),
     * so surrounding padding would become a malformed request against a
     * wrong-looking host.
     *
     * http:// is accepted as well as https:// — a LAN homeserver works on
     * native today, and this record only mirrors whatever the account already
     * uses. static/sw.js layers an https-only check on top: that restriction is
     * the WORKER's alone and is deliberately NOT copied here.
     *
     * This is a scheme-prefix test, not a WHATWG URL parse, so as well as being
     * STRICTER in the one place noted inline below it is also LAXER in three
     * known ways. All three are rejected by the new URL() the TS/JS copies use
     * and accepted here:
     *   - a space inside the host   — "https://ho st.com"
     *   - an out-of-range port      — "https://hs.com:99999"
     *   - a percent-encoded host    — "https://%2F"
     * Unreachable today: serializeNativeSession() in
     * src/lib/utils/nativeSessionRecord.ts is the ONLY producer of this record
     * and it runs the same value through new URL() before storing it, so none
     * of those shapes can be at rest for this method to read. Harmless if that
     * ever changed: a bogus host just fails DNS, every fetch below throws, and
     * the service falls back to the generic notification. Deliberately NOT
     * validated here — the extra parsing would be dead code guarding a hole the
     * writer already closes.
     */
    private static String validHomeserverUrl(Object value) {
        String raw = nonBlankString(value);
        if (raw == null) return null;
        String url = raw.trim();
        // new URL() in the TS/JS copies is case-insensitive about the scheme,
        // so "HTTPS://hs" parses there and must parse here too. Locale.ROOT so
        // no device locale can reinterpret these ASCII letters.
        String lower = url.toLowerCase(java.util.Locale.ROOT);
        int hostStart;
        if (lower.startsWith("https://")) hostStart = 8;
        else if (lower.startsWith("http://")) hostStart = 7;
        // Relative ("/_matrix") or bare ("matrix.example.org"): we would have
        // no idea which server the token belongs to. Refuse the whole record.
        else return null;
        // The one place this method is STRICTER than the TS/JS copies, and it
        // does NOT mirror new URL() — it deliberately diverges from it, in the
        // safe direction. Verified empirically: new URL("https://") DOES throw,
        // but new URL("https:///_matrix") SUCCEEDS, with "_matrix" as the host,
        // so the WHATWG parser accepts an empty authority that this test
        // refuses. Every request below is hs + "/_matrix/…", so accepting it
        // would concatenate a bearer token into a hostless URL; refusing it
        // costs at most the enrichment (fall back to the generic notification).
        // A future maintainer "resyncing" the copies must NOT loosen this.
        if (url.length() <= hostStart) return null;
        char first = url.charAt(hostStart);
        if (first == '/' || first == '?' || first == '#') return null;
        return url;
    }

    /** Mirrors validUserId(): a Matrix user id, cheaply. */
    private static String validUserId(Object value) {
        String id = nonBlankString(value);
        if (id == null || !id.startsWith("@") || id.length() < 2) return null;
        return id;
    }

    /**
     * Strict parse of the stored record — anything unexpected yields null, i.e.
     * "this device has no credentials", which the caller must treat as "contact
     * no homeserver", never as "use what's there". Never throws.
     */
    static SessionRecord readSessionRecord(SharedPreferences prefs) {
        String raw;
        try {
            // getString throws ClassCastException if anything ever stored a
            // non-String under the key; a corrupt store must not kill the
            // notification.
            raw = prefs.getString(KEY_SESSION, null);
        } catch (Exception e) {
            return null;
        }
        return parseSessionRecord(raw);
    }

    /**
     * The session for the account a push names: the active record when the
     * push names it (or names nothing), else that account's entry in the
     * all-accounts map. Null when the account is not on this device.
     * Mirror of parseNativeAccount() in nativeSessionRecord.ts. Never throws.
     */
    static SessionRecord resolveSession(SharedPreferences prefs, SessionRecord active,
            String accountId) {
        if (accountId == null || accountId.isEmpty()) {
            // A push that names no account (a pusher from before pushes named
            // one) is the active account's only when it is the only account:
            // with several, crediting it to whichever is active would put
            // another account's message under it. Unattributed instead.
            return accountCount(prefs) > 1 ? null : active;
        }
        if (active != null && accountId.equals(active.userId)) return active;
        try {
            String raw = prefs.getString(KEY_SESSION_ACCOUNTS, null);
            if (raw == null) return null;
            Object entry = new JSONObject(raw).opt(accountId);
            if (!(entry instanceof String)) return null;
            SessionRecord record = parseSessionRecord((String) entry);
            // Filed under the wrong user id means a corrupt map, not a match.
            return record != null && accountId.equals(record.userId) ? record : null;
        } catch (Exception e) {
            return null;
        }
    }

    /** How many accounts are signed in on this device (the all-accounts map). */
    static int accountCount(SharedPreferences prefs) {
        try {
            String raw = prefs.getString(KEY_SESSION_ACCOUNTS, null);
            return raw == null ? 0 : new JSONObject(raw).length();
        } catch (Exception e) {
            return 0;
        }
    }

    /**
     * What a push names its account by: the push tag when present (marked with
     * TAG_PREFIX so it can never be taken for a user id), else the legacy user
     * id, else null.
     */
    static final String TAG_PREFIX = "tag:";

    static String accountField(String tag, String legacyUserId) {
        if (tag != null && !tag.isEmpty()) return TAG_PREFIX + tag;
        return legacyUserId != null && !legacyUserId.isEmpty() ? legacyUserId : null;
    }

    /**
     * The user id an accountField() value names. A tag is looked up in the
     * all-accounts map; one no account holds is returned as is, so it matches
     * no session. Never throws.
     */
    static String accountIdOf(Context ctx, String field) {
        if (field == null || !field.startsWith(TAG_PREFIX)) return field;
        String tag = field.substring(TAG_PREFIX.length());
        try {
            String raw = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .getString(KEY_SESSION_ACCOUNTS, null);
            if (raw == null) return field;
            JSONObject map = new JSONObject(raw);
            java.util.Iterator<String> keys = map.keys();
            while (keys.hasNext()) {
                String userId = keys.next();
                Object entry = map.opt(userId);
                if (!(entry instanceof String)) continue;
                Object entryTag = new JSONObject((String) entry).opt("pushTag");
                if (tag.equals(entryTag)) return userId;
            }
        } catch (Exception ignored) {}
        return field;
    }

    /**
     * What a room's notification is keyed by for the account it was posted
     * under: "@user|!room", or the bare room id when the account is unknown.
     * Its hashCode() is the notification id, so two accounts in one room get
     * separate notifications. src/lib/utils/nativeNotificationId.ts mirrors
     * this for the web layer, which takes read rooms' notifications down.
     */
    static String notificationKey(String userId, String roomId) {
        return userId == null || userId.isEmpty() ? roomId : userId + "|" + roomId;
    }

    static int notificationId(String userId, String roomId) {
        return notificationKey(userId, roomId).hashCode();
    }

    /**
     * Take down an account's notification for a room, and the room-only id
     * notifications posted before ids were per account used.
     */
    static void cancelRoomNotification(Context ctx, String userId, String roomId) {
        if (roomId == null) return;
        try {
            NotificationManagerCompat nm = NotificationManagerCompat.from(ctx);
            nm.cancel(notificationId(userId, roomId));
            nm.cancel(roomId.hashCode());
        } catch (Throwable ignored) {}
    }

    /**
     * A notification reply that could not be sent (MessageActionReceiver):
     * replaces the room's notification, which also ends the reply spinner.
     * Tapping it opens the room with the text back in the composer, unless
     * the running page already put it there (draftKept).
     */
    static void showReplyNotSent(Context ctx, String userId, String roomId, String eventId,
            String text, boolean draftKept) {
        if (roomId == null || userId == null) return;
        createChannel(ctx);
        Intent intent = new Intent(ctx, MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        TrustedIntent.stamp(ctx, intent);
        intent.putExtra("room_id", roomId);
        intent.putExtra("user_id", userId);
        if (eventId != null && !eventId.isEmpty()) intent.putExtra("event_id", eventId);
        intent.putExtra("reply_draft", true);
        if (!draftKept && text != null) intent.putExtra("reply_text", text);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pending = PendingIntent.getActivity(ctx,
            (notificationKey(userId, roomId) + ":unsent").hashCode(), intent, flags);
        String body = "\u201c" + (text != null ? text : "") + "\u201d\nTap to open it in Zam.";
        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setContentTitle("Reply not sent")
            .setSubText(accountSubText(ctx, userId))
            .setContentText("Tap to open it in Zam.")
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setContentIntent(pending);
        try {
            NotificationManagerCompat.from(ctx).notify(notificationId(userId, roomId),
                builder.build());
        } catch (SecurityException ignored) {
            // Notifications turned off since: nothing to show it on.
        }
    }

    /** Whether event content is a reply in a thread (an m.thread relation). */
    static boolean isThreadReply(JSONObject content) {
        JSONObject rel = content != null ? content.optJSONObject("m.relates_to") : null;
        return rel != null && "m.thread".equals(rel.optString("rel_type", ""))
            && !rel.optString("event_id", "").isEmpty();
    }

    /** Strict parse of one stored record string; see readSessionRecord. */
    static SessionRecord parseSessionRecord(String raw) {
        if (raw == null || raw.trim().isEmpty()) return null;
        try {
            // Throws unless the whole string is one JSON OBJECT — an array or
            // a bare primitive lands in the catch below, like the TS/JS copies'
            // Array.isArray()/typeof guards.
            JSONObject o = new JSONObject(raw);
            // Strict, like the TS/JS copies: the opt* coercions would happily
            // turn "1" (or 1.5) into a 1, while those copies compare with ===
            // against the number 1 — so test the runtime type AND the exact
            // value. NaN fails the comparison and is refused too.
            Object version = o.opt("v");
            if (!(version instanceof Number)) return null;
            if (((Number) version).doubleValue() != (double) SESSION_VERSION) return null;

            String hs = validHomeserverUrl(o.opt("homeserverUrl"));
            String token = nonBlankString(o.opt("accessToken"));
            String user = validUserId(o.opt("userId"));
            // All or nothing. A half-filled record is exactly the failure the
            // single-key record exists to make unrepresentable.
            if (hs == null || token == null || user == null) return null;

            // deviceId is optional by design (no device id → this service
            // simply never suppresses), but a WRONG type means the record is
            // corrupt, not partial. A JSON null arrives as the JSONObject.NULL
            // singleton, NOT as a Java null, so it needs its own test — and it
            // must resolve to "absent", not to "corrupt".
            Object rawDevice = o.opt("deviceId");
            String deviceId = null;
            if (rawDevice instanceof String) {
                deviceId = nonBlankString(rawDevice);
            } else if (rawDevice != null && rawDevice != JSONObject.NULL) {
                return null;
            }

            // Trailing-slash strip: exactly once, at the one point the URL
            // enters this service, because every request below is
            // hs + "/_matrix/…" and "https://hs/" would double the slash. No
            // TS/JS counterpart — those copies do not build URLs this way.
            // Cannot eat the host: a hostless URL was refused above.
            // The OAuth fields are optional and never fail the record (as in
            // oauthFields() in nativeSessionRecord.ts): a malformed expiry is
            // "unknown", and a 401 still triggers the refresh.
            boolean oauth = o.opt("oauth") instanceof JSONObject;
            Object rawExpiry = o.opt("accessTokenExpiresAt");
            long expiresAt = rawExpiry instanceof Number
                    && Double.isFinite(((Number) rawExpiry).doubleValue())
                    && ((Number) rawExpiry).doubleValue() > 0
                ? ((Number) rawExpiry).longValue() : 0L;
            boolean slidingSync = Boolean.TRUE.equals(o.opt("slidingSync"));
            return new SessionRecord(hs.replaceAll("/+$", ""), token, user, deviceId,
                oauth, expiresAt, slidingSync);
        } catch (Exception e) {
            return null; // not JSON, not an object, or anything unexpected
        }
    }

    // ── Access-token refresh ────────────────────────────────────────────────

    /** One refresh at a time: FCM and UnifiedPush pushes run on their own threads. */
    private static final Object REFRESH_LOCK = new Object();
    /** The hidden page's refresh: WebView start plus two bounded requests. */
    private static final long REFRESH_TIMEOUT_MS = 10000L;
    /** How long to wait for a running app to re-mirror a token it refreshed. */
    private static final long LIVE_APP_REFRESH_WAIT_MS = 3000L;

    /**
     * The session again with an access token that works, or null when none
     * could be had. An OAuth session only: the others do not expire.
     *
     * The refresh token is never mirrored natively (see NativeSessionRecord in
     * nativeSessionRecord.ts): it rotates, and two holders refreshing would
     * leave one with a dead one. So the hidden push page does the refresh,
     * from the app's own registry, and only while no app page runs
     * (HeadlessDecryptor.refreshToken). When the app runs, it is the one to
     * refresh; its new token reaches this record through syncNativeSession,
     * which is waited for briefly.
     */
    private static SessionRecord refreshSession(Context ctx, String tag, SessionRecord session) {
        if (session == null || !session.oauth) return null;
        synchronized (REFRESH_LOCK) {
            // Another push, or the app, may have refreshed while this one waited.
            SessionRecord current = reloadSession(ctx, session.userId);
            if (current != null && !current.accessToken.equals(session.accessToken)
                    && !PushTokens.needsRefresh(true, current.accessTokenExpiresAt,
                        System.currentTimeMillis())) {
                PushLog.log(ctx, tag + "access token was refreshed meanwhile");
                return current;
            }
            long started = System.currentTimeMillis();
            HeadlessDecryptor.Token fresh = HeadlessDecryptor.refreshToken(ctx,
                session.userId, session.accessToken, REFRESH_TIMEOUT_MS);
            if (fresh != null) {
                storeRefreshedToken(ctx, session.userId, fresh.accessToken, fresh.expiresAt);
                PushLog.log(ctx, tag + "access token refreshed in "
                    + (System.currentTimeMillis() - started) + "ms");
                return session.withToken(fresh.accessToken, fresh.expiresAt);
            }
            if (MainActivity.bridgeStarted()) {
                long deadline = System.currentTimeMillis() + LIVE_APP_REFRESH_WAIT_MS;
                while (System.currentTimeMillis() < deadline) {
                    pauseQuietly(500L);
                    SessionRecord again = reloadSession(ctx, session.userId);
                    if (again != null && !again.accessToken.equals(session.accessToken)) {
                        PushLog.log(ctx, tag + "access token refreshed by the running app");
                        return again;
                    }
                }
            }
            PushLog.log(ctx, tag + "access token expired and could not be refreshed"
                + " (logcat tag PushDecrypt says why)");
            return null;
        }
    }

    /**
     * The session, refreshed first when its token is known to be expired;
     * the session as it was when the refresh fails (its requests then fail as
     * before). For the native surfaces that call the homeserver outside a
     * push: the badge-push cleanup and the notification actions.
     */
    static SessionRecord withUsableToken(Context ctx, String tag, SessionRecord session) {
        if (session == null || !PushTokens.needsRefresh(session.oauth,
                session.accessTokenExpiresAt, System.currentTimeMillis())) return session;
        SessionRecord fresh = refreshSession(ctx, tag, session);
        return fresh != null ? fresh : session;
    }

    /**
     * A working access token for an account whose `refused` one the server no
     * longer accepts, or null when there is none (not an OAuth session, signed
     * out, or the refresh failed). Blocking: off the main thread only.
     */
    static String tokenAfterRefusal(Context ctx, String userId, String refused) {
        if (userId == null || userId.isEmpty()) return null;
        SessionRecord session = reloadSession(ctx, userId);
        if (session == null || !session.oauth) return null;
        if (!session.accessToken.equals(refused)
                && !PushTokens.needsRefresh(true, session.accessTokenExpiresAt,
                    System.currentTimeMillis())) return session.accessToken;
        SessionRecord fresh = refreshSession(ctx, "prefetch: ", session);
        return fresh != null ? fresh.accessToken : null;
    }

    /** The stored session for this user, read afresh. Null when gone. */
    private static SessionRecord reloadSession(Context ctx, String userId) {
        try {
            SharedPreferences prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            return resolveSession(prefs, readSessionRecord(prefs), userId);
        } catch (Throwable t) {
            return null;
        }
    }

    /**
     * Write a refreshed access token into this user's stored records (the
     * active one when it is theirs, and their all-accounts entry), so the
     * next push starts with it. The app's own registry already has it: the
     * page wrote it there, and the app re-mirrors from that on its next start.
     */
    private static void storeRefreshedToken(Context ctx, String userId, String token,
            long expiresAt) {
        try {
            SharedPreferences prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            SharedPreferences.Editor edit = prefs.edit();
            String active = PushTokens.withAccessToken(prefs.getString(KEY_SESSION, null),
                userId, token, expiresAt);
            if (active != null) edit.putString(KEY_SESSION, active);
            String map = PushTokens.withAccountAccessToken(
                prefs.getString(KEY_SESSION_ACCOUNTS, null), userId, token, expiresAt);
            if (map != null) edit.putString(KEY_SESSION_ACCOUNTS, map);
            edit.commit();
        } catch (Throwable ignored) {}
    }

    // ── Active-session suppression ──────────────────────────────────────────

    /**
     * Hand-written mirror of parseActiveSession() + shouldSuppressForActiveDevice()
     * in src/lib/utils/activeSession.ts (static/sw.js carries the third copy) —
     * Java cannot import TypeScript, so keep all three in step.
     *
     * Returns false (i.e. NOTIFY) on every ambiguity: missing session, failed
     * or non-200 request, malformed JSON, wrong types, our own device, the
     * feature switched off, or a clock too far in the future. A suppression
     * bug must never eat a notification.
     *
     * Blocking, like the enrichment fetches around it — onMessageReceived
     * already runs on a Firebase background thread, and httpGet is bounded by
     * the 5s connect/read timeouts.
     */
    private static boolean shouldStayQuiet(Context ctx, String tag, String hs, Login login,
            String userId, String deviceId) {
        boolean quiet = shouldStayQuiet(hs, login, userId, deviceId);
        if (quiet) {
            PushLog.log(ctx, tag + "skipped: another device is active ("
                + lastQuietDetail + ")");
        }
        return quiet;
    }

    // Why the last shouldStayQuiet() said yes, for the push log only. Pushes
    // are handled one at a time on Firebase's thread; a stale value from a
    // UnifiedPush push racing it would only mislabel one log line.
    private static volatile String lastQuietDetail = "";

    private static boolean shouldStayQuiet(String hs, Login login, String userId, String deviceId) {
        if (hs == null || login == null || userId == null || deviceId == null) return false;
        if (userId.isEmpty() || deviceId.isEmpty()) return false;
        try {
            String url = hs + "/_matrix/client/v3/user/" + enc(userId)
                + "/account_data/" + enc(ACTIVE_SESSION_KEY);
            String body = httpGet(url, login);
            if (body == null) return false; // no blob, or the request failed
            JSONObject blob = new JSONObject(body);

            // Strict parse: mirrors parseActiveSession()'s typeof checks. The
            // opt*/get* coercions would happily turn a number into a string
            // (or a string into a long), which TypeScript rejects — so test
            // the runtime types instead.
            Object rawDevice = blob.opt("deviceId");
            Object rawTs = blob.opt("ts");
            Object rawGrace = blob.opt("graceMs");
            if (!(rawDevice instanceof String)) return false;
            if (!(rawTs instanceof Number)) return false;
            if (!(rawGrace instanceof Number)) return false;

            String otherDevice = (String) rawDevice;
            if (otherDevice.isEmpty()) return false;
            if (otherDevice.equals(deviceId)) return false; // our own heartbeat

            // Mirrors parseActiveSession()'s Number.isFinite() rejection. A
            // JSON NaN/Infinity reaches us as a Double and longValue() coerces
            // it (NaN → 0, ±Infinity → the saturated Long bounds) instead of
            // failing, so the fail-open outcome would depend on which guard
            // below happens to catch it. Reject up front, like the TS/JS copies.
            // Double.isFinite is API 24+; minSdk is 24 (android/variables.gradle).
            if (!Double.isFinite(((Number) rawTs).doubleValue())) return false;
            if (!Double.isFinite(((Number) rawGrace).doubleValue())) return false;

            long ts = ((Number) rawTs).longValue();
            long graceMs = ((Number) rawGrace).longValue();
            if (graceMs <= 0) return false; // feature off

            long now = System.currentTimeMillis();
            // A negative ts is nonsense everywhere, but only this copy can be
            // hurt by it: a JSON number like -1e300 parses as a Double and
            // longValue() saturates to Long.MIN_VALUE, so `now - ts` OVERFLOWS
            // to a large negative number, slips under the grace comparison and
            // silently drops the notification. The TS and JS copies use IEEE
            // doubles, cannot overflow, and would notify — match them.
            if (ts < 0) return false;
            if (ts > now + MAX_FUTURE_SKEW_MS) return false; // broken clock
            lastQuietDetail = "device " + otherDevice + " heartbeat " + (now - ts)
                + "ms ago, grace " + Math.min(graceMs, MAX_GRACE_MS) + "ms";
            return now - ts < Math.min(graceMs, MAX_GRACE_MS);
        } catch (Exception e) {
            return false; // anything unexpected (network, parse) → notify
        }
    }

    /**
     * Waits until the active network has internet access AND is validated, for
     * at most maxMs. True at once when it already is; false when the time runs
     * out or the check cannot be made (the push then goes ahead, as before).
     * Polls every 500 ms. Blocking, so it runs on the push's worker thread
     * (never the main thread, see handleMatrixPush). Never throws.
     */
    private static boolean waitForValidatedNetwork(Context ctx, long maxMs) {
        try {
            // getActiveNetwork() and getNetworkCapabilities() need API 23;
            // minSdk is 24 (android/variables.gradle), so this is defensive only.
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true;
            ConnectivityManager cm = ctx.getSystemService(ConnectivityManager.class);
            if (cm == null) return true;
            long deadline = System.currentTimeMillis() + maxMs;
            while (true) {
                if (isNetworkValidated(cm)) return true;
                long left = deadline - System.currentTimeMillis();
                if (left <= 0) return false;
                Thread.sleep(Math.min(500L, left));
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        } catch (Throwable t) {
            return true; // the check itself failed: do not hold the push back
        }
    }

    private static boolean isNetworkValidated(ConnectivityManager cm) {
        Network network = cm.getActiveNetwork();
        if (network == null) return false;
        NetworkCapabilities caps = cm.getNetworkCapabilities(network);
        return caps != null
            && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
    }

    /** Sleeps for ms. An interrupt ends the pause early and is re-asserted. Never throws. */
    private static void pauseQuietly(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    // ── Homeserver queries ──────────────────────────────────────────────────

    // ── Read-state check ────────────────────────────────────────────────────

    /** Title used when the room name was not fetched; compared, never shown as a sender. */
    private static final String DEFAULT_TITLE = "New message";

    /**
     * conn_id of the one-shot read check. The web app's SDK sends no conn_id
     * at all, so this cannot share server-side connection state with it.
     */
    private static final String PUSH_CHECK_CONN_ID = "zam-push-check";

    /**
     * Whether the server reports this event/room already read elsewhere,
     * respecting the account's sync transport (classic /v3/sync vs sliding sync
     * receipts + timeline).
     *
     * Three outcomes, so the caller can retry a failed request:
     *   TRUE  - confirmed read elsewhere.
     *   FALSE - answered, but unread or unknown.
     *   null  - the request itself failed (error, timeout, no body).
     */
    private static Boolean isRoomReadElsewhere(SessionRecord session, String roomId,
            String eventId, long eventTs, boolean threadKnown, String threadRoot) {
        String json = fetchReadCheck(session, java.util.Collections.singleton(roomId));
        if (json == null) return null;
        if (!session.slidingSync) {
            Integer unread = PushReadCheck.syncV3RoomUnread(json, roomId);
            return unread != null && unread == 0;
        }
        return Boolean.TRUE.equals(PushReadCheck.slidingSyncEventRead(
            json, roomId, session.userId, eventId, eventTs, threadKnown, threadRoot));
    }

    /**
     * One-shot read check over the account's sync transport. Null when the
     * HTTP request itself failed.
     */
    private static String fetchReadCheck(SessionRecord session,
            java.util.Collection<String> roomIds) {
        if (session == null || roomIds == null || roomIds.isEmpty()) return null;
        if (!session.slidingSync) {
            String filter = PushReadCheck.syncV3FilterJson(roomIds);
            return httpGet(session.homeserverUrl
                + "/_matrix/client/v3/sync?timeout=0&set_presence=offline&filter="
                + enc(filter), session.login());
        }
        String body = PushReadCheck.slidingSyncRequestJson(PUSH_CHECK_CONN_ID, roomIds);
        return httpPostJson(session.homeserverUrl
            + "/_matrix/client/unstable/org.matrix.simplified_msc3575/sync?timeout=0",
            session.login(), body);
    }

    private static JSONObject fetchEvent(String hs, Login login, String roomId, String eventId) {
        String url = hs + "/_matrix/client/v3/rooms/" + enc(roomId) + "/event/" + enc(eventId);
        String json = httpGet(url, login);
        if (json == null) return null;
        try {
            return new JSONObject(json);
        } catch (Exception e) {
            return null;
        }
    }

    private static String fetchRoomName(String hs, Login login, String roomId) {
        String url = hs + "/_matrix/client/v3/rooms/" + enc(roomId)
            + "/state/m.room.name/";
        String json = httpGet(url, login);
        if (json == null) return null;
        try {
            String name = new JSONObject(json).optString("name", "");
            return name.isEmpty() ? null : name;
        } catch (Exception e) {
            return null;
        }
    }

    private static String fetchRoomAvatar(String hs, Login login, String roomId) {
        String url = hs + "/_matrix/client/v3/rooms/" + enc(roomId)
            + "/state/m.room.avatar/";
        String json = httpGet(url, login);
        if (json == null) return null;
        try {
            String mxc = new JSONObject(json).optString("url", "");
            return mxc.startsWith("mxc://") ? mxc : null;
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * Whether a room is a DM — the same source the in-app ringer uses
     * (getDirectRoomIds(): the account's m.direct data), so a call rings on
     * this device exactly when it would ring in the app. Only when m.direct
     * cannot be read at all does it fall back to "at most two joined
     * members", so a lookup failure still lets a real DM ring.
     */
    private static boolean isDirectRoom(String hs, Login login, String userId, String roomId) {
        if (userId != null) {
            String direct = httpGet(hs + "/_matrix/client/v3/user/" + enc(userId)
                + "/account_data/m.direct", login);
            if (direct != null) {
                try {
                    JSONObject byUser = new JSONObject(direct);
                    java.util.Iterator<String> keys = byUser.keys();
                    while (keys.hasNext()) {
                        org.json.JSONArray rooms = byUser.optJSONArray(keys.next());
                        if (rooms == null) continue;
                        for (int n = 0; n < rooms.length(); n++) {
                            if (roomId.equals(rooms.optString(n))) return true;
                        }
                    }
                    return false;
                } catch (Exception ignored) {
                    // Malformed: fall through to the member count.
                }
            }
        }
        String url = hs + "/_matrix/client/v3/rooms/" + enc(roomId) + "/joined_members";
        String json = httpGet(url, login);
        if (json == null) return false;
        try {
            JSONObject joined = new JSONObject(json).optJSONObject("joined");
            return joined != null && joined.length() <= 2;
        } catch (Exception e) {
            return false;
        }
    }

    // ── Invites ─────────────────────────────────────────────────────────────

    /** What an invite's stripped state says. Mirror of parseInviteState() in static/sw.js. */
    static final class InviteInfo {
        String inviterId = "";
        String inviterName = "";
        String inviterAvatar = "";
        String roomName = "";
        String roomAvatar = "";
        boolean isSpace;
        boolean isDirect;
    }

    private static boolean isOwnInvite(JSONObject event, String selfUserId) {
        if (selfUserId == null || !"m.room.member".equals(event.optString("type", ""))) {
            return false;
        }
        JSONObject c = event.optJSONObject("content");
        return selfUserId.equals(event.optString("state_key", ""))
            && c != null && "invite".equals(c.optString("membership", ""));
    }

    /**
     * The room's pending invite for this account, from a one-room /sync: an
     * invitee cannot read the room's events or state, but sync hands out the
     * invite's stripped state. timeout=0 and set_presence=offline so this
     * neither waits nor marks the account online; next_batch is discarded, so
     * the app's own sync (and its to-device queue) is untouched. Null when
     * the room holds no pending invite for us.
     */
    private static InviteInfo fetchInvite(String hs, Login login, String selfUserId,
            String roomId) {
        if (selfUserId == null) return null;
        try {
            JSONObject none = new JSONObject().put("not_types", new JSONArray().put("*"));
            JSONObject room = new JSONObject()
                .put("rooms", new JSONArray().put(roomId))
                .put("timeline", new JSONObject().put("limit", 0)
                    .put("not_types", new JSONArray().put("*")))
                .put("state", none)
                .put("ephemeral", none)
                .put("account_data", none)
                .put("include_leave", false);
            JSONObject filter = new JSONObject()
                .put("room", room)
                .put("presence", none)
                .put("account_data", none);
            String json = httpGet(hs + "/_matrix/client/v3/sync?timeout=0&set_presence=offline"
                + "&filter=" + enc(filter.toString()), login);
            if (json == null) return null;
            JSONObject rooms = new JSONObject(json).optJSONObject("rooms");
            JSONObject invites = rooms != null ? rooms.optJSONObject("invite") : null;
            JSONObject invited = invites != null ? invites.optJSONObject(roomId) : null;
            JSONObject state = invited != null ? invited.optJSONObject("invite_state") : null;
            JSONArray events = state != null ? state.optJSONArray("events") : null;
            InviteInfo info = parseInviteState(events, selfUserId);
            // Stripped state may lack the inviter's member event: their profile.
            if (info != null && !info.inviterId.isEmpty()
                    && (info.inviterName.isEmpty() || info.inviterAvatar.isEmpty())) {
                String profile = httpGet(hs + "/_matrix/client/v3/profile/"
                    + enc(info.inviterId), login);
                if (profile != null) {
                    JSONObject p = new JSONObject(profile);
                    if (info.inviterName.isEmpty()) {
                        info.inviterName = p.optString("displayname", "").trim();
                    }
                    if (info.inviterAvatar.isEmpty()) {
                        info.inviterAvatar = p.optString("avatar_url", "").trim();
                    }
                }
            }
            return info;
        } catch (Exception e) {
            return null;
        }
    }

    private static InviteInfo parseInviteState(JSONArray events, String selfUserId) {
        if (events == null) return null;
        JSONObject invite = null;
        String alias = "";
        InviteInfo info = new InviteInfo();
        java.util.Map<String, JSONObject> members = new java.util.HashMap<>();
        for (int i = 0; i < events.length(); i++) {
            JSONObject e = events.optJSONObject(i);
            if (e == null) continue;
            JSONObject c = e.optJSONObject("content");
            if (c == null) c = new JSONObject();
            String type = e.optString("type", "");
            if ("m.room.member".equals(type) && e.has("state_key")) {
                String key = e.optString("state_key", "");
                members.put(key, c);
                if (key.equals(selfUserId) && "invite".equals(c.optString("membership", ""))) {
                    invite = e;
                }
            } else if ("m.room.create".equals(type)) {
                info.isSpace = "m.space".equals(c.optString("type", ""));
            } else if ("m.room.name".equals(type)) {
                info.roomName = c.optString("name", "").trim();
            } else if ("m.room.canonical_alias".equals(type)) {
                alias = c.optString("alias", "").trim();
            } else if ("m.room.avatar".equals(type)) {
                info.roomAvatar = c.optString("url", "").trim();
            }
        }
        if (invite == null) return null;
        if (info.roomName.isEmpty()) info.roomName = alias;
        info.inviterId = invite.optString("sender", "").trim();
        JSONObject inviter = members.get(info.inviterId);
        if (inviter != null) {
            info.inviterName = inviter.optString("displayname", "").trim();
            info.inviterAvatar = inviter.optString("avatar_url", "").trim();
        }
        JSONObject own = invite.optJSONObject("content");
        info.isDirect = own != null && own.optBoolean("is_direct", false);
        return info;
    }

    /**
     * { title, text, avatar mxc or null } for an invite. A DM is the
     * inviter's; a space or a named room is the room's, with the inviter in
     * the text. Mirror of inviteNotificationText() in static/sw.js.
     */
    private static String[] inviteNotification(InviteInfo info) {
        String who = !info.inviterName.isEmpty() ? info.inviterName
            : !info.inviterId.isEmpty() ? info.inviterId : "Someone";
        String title;
        String text;
        String avatar;
        if (info.isSpace) {
            title = !info.roomName.isEmpty() ? info.roomName : "Space invite";
            text = who + " invited you to join this space";
            avatar = !info.roomAvatar.isEmpty() ? info.roomAvatar : info.inviterAvatar;
        } else if (info.isDirect || info.roomName.isEmpty()) {
            title = who;
            text = info.isDirect ? "Invited you to a direct chat" : "Invited you to a room";
            avatar = !info.inviterAvatar.isEmpty() ? info.inviterAvatar : info.roomAvatar;
        } else {
            title = info.roomName;
            text = who + " invited you to join this room";
            avatar = !info.roomAvatar.isEmpty() ? info.roomAvatar : info.inviterAvatar;
        }
        return new String[] { title, text, avatar.startsWith("mxc://") ? avatar : null };
    }

    /**
     * An invite: a plain notification on the shared channel, with Accept and
     * Decline instead of Reply and Mark-as-read (neither works in a room not
     * yet joined). Same id as the
     * room's message notification, so joining (a clear push) takes it down.
     */
    private static void showInviteNotification(Context ctx, String title, String text,
            String roomId, Bitmap icon, String postedBy) {
        createChannel(ctx);
        Intent intent = new Intent(ctx, MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        TrustedIntent.stamp(ctx, intent);
        // Same attribution guard as showNotification() (audit PRIV-02).
        if (postedBy != null && !postedBy.isEmpty()) {
            intent.putExtra("room_id", roomId);
            intent.putExtra("user_id", postedBy);
        }
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        final String key = notificationKey(postedBy, roomId);
        PendingIntent pending = PendingIntent.getActivity(ctx, key.hashCode(), intent, flags);
        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
            .setCategory(NotificationCompat.CATEGORY_SOCIAL)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setSubText(accountSubText(ctx, postedBy))
            .setContentIntent(pending);
        if (icon != null) builder.setLargeIcon(withAccountBadge(ctx, icon, postedBy));
        // Accept / Decline, only when attributable (same guard as the tap).
        if (postedBy != null && !postedBy.isEmpty()) {
            Intent accept = new Intent(ctx, MainActivity.class);
            accept.setAction(MessageActionReceiver.ACTION_ACCEPT_INVITE);
            accept.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            TrustedIntent.stamp(ctx, accept);
            accept.putExtra("room_id", roomId);
            accept.putExtra("user_id", postedBy);
            builder.addAction(0, "Accept", PendingIntent.getActivity(
                ctx, (key + ":accept").hashCode(), accept, flags));

            Intent decline = new Intent(ctx, MessageActionReceiver.class);
            decline.setAction(MessageActionReceiver.ACTION_DECLINE_INVITE);
            TrustedIntent.stamp(ctx, decline);
            decline.putExtra("room_id", roomId);
            decline.putExtra("user_id", postedBy);
            builder.addAction(0, "Decline", PendingIntent.getBroadcast(
                ctx, (key + ":decline").hashCode(), decline, flags));
        }
        try {
            NotificationManagerCompat.from(ctx).notify(key.hashCode(), builder.build());
            PushLog.log(ctx, "posted invite for room " + PushLog.shortId(roomId)
                + describeDelivery(ctx, CHANNEL_ID));
        } catch (SecurityException e) {
            PushLog.log(ctx, "post refused (no notification permission) for room "
                + PushLog.shortId(roomId));
        }
    }

    // ── The account's own avatar ────────────────────────────────────────────
    // The "You" Person's icon, kept as a PNG per account in the cache folder.
    // Its profile avatar is re-read at most every SELF_ICON_TTL_MS, so pushes
    // do not each pay for the request.

    private static final long SELF_ICON_TTL_MS = 6L * 60 * 60 * 1000;
    private static final String SELF_ICON_PREFS = "self_avatar";

    private static java.io.File selfIconFile(Context ctx, String userId) {
        java.io.File dir = new java.io.File(ctx.getCacheDir(), "self_avatar");
        return new java.io.File(dir, Integer.toHexString(userId.hashCode()) + ".png");
    }

    /**
     * With several accounts signed in, the account a notification is for (its
     * user id), for the notification's header. Null with one account: then
     * there is nothing to tell apart.
     */
    static String accountSubText(Context ctx, String userId) {
        if (userId == null || userId.isEmpty()) return null;
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        return accountCount(prefs) > 1 ? userId : null;
    }

    /**
     * With several accounts signed in, `base` with the account's own avatar
     * as a small badge in its bottom corner, so which account a conversation
     * is on shows at a glance. `base` unchanged with one account, or when the
     * account's avatar is not cached yet.
     */
    static Bitmap withAccountBadge(Context ctx, Bitmap base, String userId) {
        if (base == null || accountSubText(ctx, userId) == null) return base;
        Bitmap self = cachedSelfIcon(ctx, userId);
        if (self == null) return base;
        try {
            int size = Math.max(base.getWidth(), base.getHeight());
            Bitmap out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
            android.graphics.Canvas canvas = new android.graphics.Canvas(out);
            android.graphics.Paint paint = new android.graphics.Paint(
                android.graphics.Paint.ANTI_ALIAS_FLAG
                    | android.graphics.Paint.FILTER_BITMAP_FLAG);
            canvas.drawBitmap(base, null,
                new android.graphics.Rect(0, 0, size, size), paint);
            float badge = size * 0.42f;
            float ring = size * 0.04f;
            float cx = size - badge / 2f;
            float cy = size - badge / 2f;
            // Punch a ring around the badge so it reads on any picture.
            android.graphics.Paint clear = new android.graphics.Paint(
                android.graphics.Paint.ANTI_ALIAS_FLAG);
            clear.setXfermode(new android.graphics.PorterDuffXfermode(
                android.graphics.PorterDuff.Mode.CLEAR));
            canvas.drawCircle(cx, cy, badge / 2f + ring, clear);
            canvas.drawBitmap(self, null, new android.graphics.RectF(
                cx - badge / 2f, cy - badge / 2f, cx + badge / 2f, cy + badge / 2f), paint);
            return out;
        } catch (Throwable t) {
            return base;
        }
    }

    /** The cached own avatar for this account, or null. Never touches the network. */
    static Bitmap cachedSelfIcon(Context ctx, String userId) {
        if (userId == null || userId.isEmpty()) return null;
        try {
            java.io.File f = selfIconFile(ctx, userId);
            return f.isFile() ? BitmapFactory.decodeFile(f.getAbsolutePath()) : null;
        } catch (Throwable t) {
            return null;
        }
    }

    /**
     * Re-read the account's profile avatar when the cached copy is older than
     * SELF_ICON_TTL_MS: the image is fetched again only when its mxc changed.
     * No avatar removes the cached one. Failures keep what is cached.
     */
    private static void refreshSelfIcon(Context ctx, String hs, Login login, String userId) {
        if (userId == null || userId.isEmpty()) return;
        try {
            SharedPreferences prefs =
                ctx.getSharedPreferences(SELF_ICON_PREFS, Context.MODE_PRIVATE);
            long checked = prefs.getLong(userId + "|checked", 0L);
            long now = System.currentTimeMillis();
            java.io.File f = selfIconFile(ctx, userId);
            String knownMxc = prefs.getString(userId + "|mxc", "");
            if (now - checked < SELF_ICON_TTL_MS && now >= checked
                    && (knownMxc.isEmpty() || f.isFile())) return;
            String json = httpGet(hs + "/_matrix/client/v3/profile/" + enc(userId)
                + "/avatar_url", login);
            String mxc = "";
            if (json != null) {
                mxc = new JSONObject(json).optString("avatar_url", "");
                if (!mxc.startsWith("mxc://")) mxc = "";
            } else if (!knownMxc.isEmpty()) {
                // 404 (no avatar) and network failures look the same here:
                // keep the cached one and try again next time.
                return;
            }
            if (mxc.isEmpty()) {
                f.delete();
            } else if (!mxc.equals(knownMxc) || !f.isFile()) {
                Bitmap bmp = fetchMxcThumbnail(hs, login, mxc, 128);
                if (bmp == null) return;
                java.io.File dir = f.getParentFile();
                if (dir != null) dir.mkdirs();
                java.io.File tmp = new java.io.File(f.getPath() + ".tmp");
                try (java.io.FileOutputStream out = new java.io.FileOutputStream(tmp)) {
                    bmp.compress(Bitmap.CompressFormat.PNG, 100, out);
                }
                if (!tmp.renameTo(f)) {
                    f.delete();
                    if (!tmp.renameTo(f)) return;
                }
            }
            prefs.edit().putString(userId + "|mxc", mxc).putLong(userId + "|checked", now).apply();
        } catch (Throwable ignored) {
            // The notification goes out with whatever is cached.
        }
    }

    /** A user's avatar: per-room member state first, then global profile. */
    private static String fetchUserAvatar(String hs, Login login, String roomId, String userId) {
        String memberUrl = hs + "/_matrix/client/v3/rooms/" + enc(roomId)
            + "/state/m.room.member/" + enc(userId);
        String json = httpGet(memberUrl, login);
        if (json != null) {
            try {
                String mxc = new JSONObject(json).optString("avatar_url", "");
                if (mxc.startsWith("mxc://")) return mxc;
            } catch (Exception ignored) {}
        }
        String profileUrl = hs + "/_matrix/client/v3/profile/" + enc(userId) + "/avatar_url";
        json = httpGet(profileUrl, login);
        if (json != null) {
            try {
                String mxc = new JSONObject(json).optString("avatar_url", "");
                if (mxc.startsWith("mxc://")) return mxc;
            } catch (Exception ignored) {}
        }
        return null;
    }

    private static String fetchSenderName(String hs, Login login, String roomId, String userId) {
        if (userId == null || userId.isEmpty()) return null;
        // Per-room display name (member state) first; fall back to global profile.
        String memberUrl = hs + "/_matrix/client/v3/rooms/" + enc(roomId)
            + "/state/m.room.member/" + enc(userId);
        String json = httpGet(memberUrl, login);
        if (json != null) {
            try {
                String n = new JSONObject(json).optString("displayname", "");
                if (!n.isEmpty()) return n;
            } catch (Exception ignored) {}
        }
        String profileUrl = hs + "/_matrix/client/v3/profile/" + enc(userId) + "/displayname";
        json = httpGet(profileUrl, login);
        if (json != null) {
            try {
                String n = new JSONObject(json).optString("displayname", "");
                if (!n.isEmpty()) return n;
            } catch (Exception ignored) {}
        }
        return null;
    }

    /** The user's own per-room display name from member state, or "" if none. */
    private static String fetchOwnRoomDisplayName(String hs, Login login, String roomId,
                                                  String userId) {
        if (userId == null || userId.isEmpty()) return "";
        String json = httpGet(hs + "/_matrix/client/v3/rooms/" + enc(roomId)
            + "/state/m.room.member/" + enc(userId), login);
        if (json == null) return "";
        try {
            Object name = new JSONObject(json).opt("displayname");
            return name instanceof String ? (String) name : "";
        } catch (Exception e) {
            return "";
        }
    }

    /** True when a room has an enabled "mentions only" override for encrypted events. */
    private static boolean hasEncryptedMentionsRule(String hs, Login login, String roomId) {
        String json = httpGet(hs + "/_matrix/client/v3/pushrules/global/override/"
            + enc(ENCRYPTED_MENTIONS_RULE_PREFIX + roomId), login);
        if (json == null) return false;
        try {
            return !Boolean.FALSE.equals(new JSONObject(json).opt("enabled"));
        } catch (Exception e) {
            return false;
        }
    }

    private static final String[] CUSTOM_NOTIFY_MESSAGE_TYPES = {
        "m.room.message", "m.sticker", "org.matrix.msc3381.poll.start", "m.poll.start",
        "moe.crafty.matrix.file_offer",
    };
    private static final String[] CUSTOM_NOTIFY_SILENT_TYPES = {
        "com.zam.call.kick",
        "moe.crafty.matrix.sticker_attachment",
    };
    private static final String[] CUSTOM_NOTIFY_RESERVED_PREFIXES = {
        "m.", "org.matrix.", "io.element.", "im.vector.",
    };

    /**
     * Mirror of isCustomNotifyType in src/lib/utils/customEventNotify.ts (and
     * the mirrored:customNotify region of static/sw.js): a namespaced room
     * event type that is neither a message type, a spec or well-known client
     * type, nor a silent Zam command.
     */
    static boolean isCustomNotifyType(String type) {
        if (type == null || type.isEmpty() || type.indexOf('.') < 0) return false;
        for (String t : CUSTOM_NOTIFY_MESSAGE_TYPES) if (t.equals(type)) return false;
        for (String t : CUSTOM_NOTIFY_SILENT_TYPES) if (t.equals(type)) return false;
        for (String p : CUSTOM_NOTIFY_RESERVED_PREFIXES) if (type.startsWith(p)) return false;
        return true;
    }

    /**
     * Mirror of isMentionOfUser in src/lib/utils/encryptedMentions.ts. Structured
     * m.mentions wins when present; otherwise the body is searched for the
     * display name, the user's localpart, or @room as whole words.
     */
    static boolean isMentionOfUser(JSONObject content, String userId, String displayName) {
        if (content == null) return false;
        Object mentions = content.opt("m.mentions");
        if (mentions instanceof JSONObject) {
            JSONObject m = (JSONObject) mentions;
            JSONArray ids = m.optJSONArray("user_ids");
            if (ids != null && userId != null) {
                for (int i = 0; i < ids.length(); i++) {
                    if (userId.equals(ids.opt(i))) return true;
                }
            }
            return Boolean.TRUE.equals(m.opt("room"));
        }
        Object rawBody = content.opt("body");
        if (!(rawBody instanceof String)) return false;
        String body = (String) rawBody;
        if (body.isEmpty()) return false;
        String localpart = "";
        if (userId != null && userId.startsWith("@")) {
            int colon = userId.indexOf(':');
            if (colon > 1) localpart = userId.substring(1, colon);
        }
        String[] words = { displayName != null ? displayName : "", localpart, "@room" };
        for (String word : words) {
            if (!word.isEmpty() && containsMentionWord(body, word)) return true;
        }
        return false;
    }

    private static boolean containsMentionWord(String body, String word) {
        return Pattern.compile("(^|\\W)" + Pattern.quote(word) + "(\\W|$)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE).matcher(body).find();
    }

    /** Stands in for the text of a picture sent without a caption. */
    private static final String SENT_IMAGE = "Sent an image";
    private static final int IMAGE_MAX_PX = 800;
    private static final int IMAGE_MAX_BYTES = 10 * 1024 * 1024;

    /**
     * The picture of an m.image / m.sticker, for the notification. A GIF comes
     * back as its first frame (a notification cannot animate). Null on any
     * failure, so the notification just says an image was sent.
     */
    private static Bitmap fetchNotificationImage(Context ctx, String hs, Login login,
            JSONObject content) {
        try {
            JSONObject file = content.optJSONObject("file");
            if (file != null) {
                // Encrypted: download the ciphertext, check it, decrypt it here.
                String mxc = file.optString("url", "");
                JSONObject key = file.optJSONObject("key");
                String iv = file.optString("iv", "");
                JSONObject hashes = file.optJSONObject("hashes");
                if (!mxc.startsWith("mxc://") || key == null || iv.isEmpty()) return null;
                byte[] cipher = downloadMxc(hs, login, mxc);
                if (cipher == null) return null;
                String want = hashes != null ? hashes.optString("sha256", "") : "";
                if (want.isEmpty()) return null;
                byte[] digest = java.security.MessageDigest.getInstance("SHA-256").digest(cipher);
                String got = android.util.Base64.encodeToString(digest,
                    android.util.Base64.NO_PADDING | android.util.Base64.NO_WRAP);
                if (!got.equals(want.replace("=", ""))) return null;
                byte[] k = android.util.Base64.decode(key.optString("k", ""),
                    android.util.Base64.URL_SAFE | android.util.Base64.NO_PADDING);
                byte[] ivBytes = android.util.Base64.decode(iv, android.util.Base64.DEFAULT);
                javax.crypto.Cipher aes = javax.crypto.Cipher.getInstance("AES/CTR/NoPadding");
                aes.init(javax.crypto.Cipher.DECRYPT_MODE,
                    new javax.crypto.spec.SecretKeySpec(k, "AES"),
                    new javax.crypto.spec.IvParameterSpec(ivBytes));
                return decodeScaled(aes.doFinal(cipher));
            }
            String mxc = content.optString("url", "");
            if (!mxc.startsWith("mxc://")) return null;
            // Plain: ask the server for a small still (animated=false).
            String rest = mxc.substring("mxc://".length());
            int slash = rest.indexOf('/');
            if (slash < 0) return null;
            String url = hs + "/_matrix/client/v1/media/thumbnail/"
                + enc(rest.substring(0, slash)) + "/" + enc(rest.substring(slash + 1))
                + "?width=" + IMAGE_MAX_PX + "&height=" + IMAGE_MAX_PX
                + "&method=scale&animated=false";
            byte[] data = httpGetBytes(url, login);
            Bitmap bmp = data != null ? decodeScaled(data) : null;
            if (bmp != null) return bmp;
            // No thumbnail (some servers): fall back to the file itself.
            byte[] full = downloadMxc(hs, login, mxc);
            return full != null ? decodeScaled(full) : null;
        } catch (Throwable t) {
            return null;
        }
    }

    private static byte[] downloadMxc(String hs, Login login, String mxc) {
        String rest = mxc.substring("mxc://".length());
        int slash = rest.indexOf('/');
        if (slash < 0) return null;
        return httpGetBytes(hs + "/_matrix/client/v1/media/download/"
            + enc(rest.substring(0, slash)) + "/" + enc(rest.substring(slash + 1)), login);
    }

    /** GET returning at most IMAGE_MAX_BYTES; null on error or when larger. */
    private static byte[] httpGetBytes(String urlStr, Login login) {
        HttpURLConnection conn = null;
        try {
            conn = ZamProxy.open(new URL(urlStr), login.userId);
            conn.setConnectTimeout(CONNECT_TIMEOUT);
            conn.setReadTimeout(READ_TIMEOUT);
            conn.setRequestProperty("Authorization", "Bearer " + login.accessToken);
            if (conn.getResponseCode() != 200) return null;
            if (conn.getContentLengthLong() > IMAGE_MAX_BYTES) return null;
            try (InputStream is = conn.getInputStream()) {
                return readCapped(is);
            }
        } catch (Exception e) {
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    /** The whole stream, or null when it is larger than IMAGE_MAX_BYTES. */
    private static byte[] readCapped(InputStream is) throws java.io.IOException {
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = is.read(buf)) != -1) {
            out.write(buf, 0, n);
            if (out.size() > IMAGE_MAX_BYTES) return null;
        }
        return out.toByteArray();
    }

    /** Decode to about IMAGE_MAX_PX on a side (first frame of a GIF; SVG is drawn). */
    private static Bitmap decodeScaled(byte[] data) {
        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(data, 0, data.length, bounds);
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) {
            return SvgBitmap.decode(data, IMAGE_MAX_PX);
        }
        int sample = 1;
        while (Math.max(bounds.outWidth, bounds.outHeight) / (sample * 2) >= IMAGE_MAX_PX) {
            sample *= 2;
        }
        BitmapFactory.Options opts = new BitmapFactory.Options();
        opts.inSampleSize = sample;
        return BitmapFactory.decodeByteArray(data, 0, data.length, opts);
    }

    private static java.io.File notificationImageDir(Context ctx) {
        return new java.io.File(ctx.getCacheDir(), "notif-images");
    }

    /** Delete pictures older than a day. Also run once per app start. */
    static void sweepNotificationImages(Context ctx) {
        java.io.File[] files = notificationImageDir(ctx).listFiles();
        if (files == null) return;
        long cutoff = System.currentTimeMillis() - 24L * 60 * 60 * 1000;
        for (java.io.File f : files) if (f.lastModified() < cutoff) f.delete();
    }

    /**
     * Write the picture where the system UI can read it: an app-private cache
     * file behind the FileProvider, granted to System UI for this URI only.
     * Files older than a day are removed on the way.
     */
    private static Uri saveNotificationImage(Context ctx, Bitmap bmp) {
        try {
            java.io.File dir = notificationImageDir(ctx);
            if (!dir.isDirectory() && !dir.mkdirs()) return null;
            sweepNotificationImages(ctx);
            // PNG: a JPEG turned transparent pictures black and smeared the
            // text and edges of small graphics such as game invites.
            java.io.File out = java.io.File.createTempFile("img", ".png", dir);
            try (java.io.FileOutputStream fos = new java.io.FileOutputStream(out)) {
                bmp.compress(Bitmap.CompressFormat.PNG, 100, fos);
            }
            Uri uri = androidx.core.content.FileProvider.getUriForFile(
                ctx, ctx.getPackageName() + ".fileprovider", out);
            ctx.grantUriPermission("com.android.systemui", uri,
                Intent.FLAG_GRANT_READ_URI_PERMISSION);
            return uri;
        } catch (Throwable t) {
            return null;
        }
    }

    /** Download an mxc:// thumbnail as a Bitmap (authenticated media endpoint). */
    private static Bitmap fetchMxcThumbnail(String hs, Login login, String mxc, int size) {
        // mxc://server/mediaId
        String rest = mxc.substring("mxc://".length());
        int slash = rest.indexOf('/');
        if (slash < 0) return null;
        String server = rest.substring(0, slash);
        String mediaId = rest.substring(slash + 1);
        String url = hs + "/_matrix/client/v1/media/thumbnail/" + enc(server) + "/"
            + enc(mediaId) + "?width=" + size + "&height=" + size + "&method=crop";
        HttpURLConnection conn = null;
        try {
            conn = ZamProxy.open(new URL(url), login.userId);
            conn.setConnectTimeout(CONNECT_TIMEOUT);
            conn.setReadTimeout(READ_TIMEOUT);
            conn.setRequestProperty("Authorization", "Bearer " + login.accessToken);
            int status = conn.getResponseCode();
            byte[] data = null;
            if (status == 200) {
                try (InputStream is = conn.getInputStream()) {
                    data = readCapped(is);
                }
            } else if (status >= 400 && status < 500) {
                // Some servers refuse to thumbnail an SVG.
                data = downloadMxc(hs, login, mxc);
            }
            return data != null ? circleCrop(decodeScaled(data), size) : null;
        } catch (Exception e) {
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    /**
     * Centre-crop to a square (never stretch, whatever the server returned) and
     * mask to a circle, the shape Android avatars use.
     */
    private static Bitmap circleCrop(Bitmap src, int size) {
        if (src == null) return null;
        int side = Math.min(src.getWidth(), src.getHeight());
        if (side <= 0) return null;
        int x = (src.getWidth() - side) / 2;
        int y = (src.getHeight() - side) / 2;
        Bitmap out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        android.graphics.Canvas canvas = new android.graphics.Canvas(out);
        android.graphics.Paint paint = new android.graphics.Paint(
            android.graphics.Paint.ANTI_ALIAS_FLAG | android.graphics.Paint.FILTER_BITMAP_FLAG);
        canvas.drawCircle(size / 2f, size / 2f, size / 2f, paint);
        paint.setXfermode(new android.graphics.PorterDuffXfermode(
            android.graphics.PorterDuff.Mode.SRC_IN));
        canvas.drawBitmap(src, new android.graphics.Rect(x, y, x + side, y + side),
            new android.graphics.Rect(0, 0, size, size), paint);
        return out;
    }

    // The outcome of this thread's last httpGet / httpPostJson, for the push
    // log and the expired-token check: the HTTP status, or -1 when no answer
    // came (network error, timeout). Pushes run one per thread (FCM's and
    // UnifiedPush's), so a ThreadLocal keeps them apart.
    private static final ThreadLocal<Integer> LAST_STATUS = new ThreadLocal<>();
    private static final ThreadLocal<String> LAST_ERRCODE = new ThreadLocal<>();

    private static void noteStatus(int status, HttpURLConnection conn) {
        LAST_STATUS.set(status);
        String errcode = null;
        if (status >= 400 && conn != null) {
            try (InputStream es = conn.getErrorStream()) {
                if (es != null) {
                    java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
                    byte[] buf = new byte[1024];
                    int n;
                    while ((n = es.read(buf)) != -1 && out.size() < 4096) out.write(buf, 0, n);
                    Object code = new JSONObject(out.toString("UTF-8")).opt("errcode");
                    if (code instanceof String) errcode = (String) code;
                }
            } catch (Throwable ignored) {}
        }
        LAST_ERRCODE.set(errcode);
    }

    /** Whether this thread's last request was refused for its access token. */
    private static boolean lastRequestAuthFailed() {
        Integer status = LAST_STATUS.get();
        return status != null && PushTokens.isAuthFailure(status, LAST_ERRCODE.get());
    }

    /** This thread's last request outcome for the log: "HTTP 401 M_UNKNOWN_TOKEN", "no answer". */
    private static String lastRequestOutcome() {
        Integer status = LAST_STATUS.get();
        if (status == null) return "not sent";
        if (status < 0) return "no answer";
        String errcode = LAST_ERRCODE.get();
        return "HTTP " + status + (errcode != null ? " " + errcode : "");
    }

    private static String httpGet(String urlStr, Login login) {
        HttpURLConnection conn = null;
        LAST_STATUS.set(-1);
        LAST_ERRCODE.set(null);
        try {
            conn = ZamProxy.open(new URL(urlStr), login.userId);
            conn.setConnectTimeout(CONNECT_TIMEOUT);
            conn.setReadTimeout(READ_TIMEOUT);
            conn.setRequestProperty("Authorization", "Bearer " + login.accessToken);
            int code = conn.getResponseCode();
            noteStatus(code, conn);
            if (code != 200) return null;
            try (InputStream is = conn.getInputStream()) {
                java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[4096];
                int n;
                while ((n = is.read(buf)) != -1) out.write(buf, 0, n);
                return out.toString("UTF-8");
            }
        } catch (Exception e) {
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    /** POST a JSON body. Response text on 200, else null. Same timeouts and auth as httpGet. */
    private static String httpPostJson(String urlStr, Login login, String json) {
        HttpURLConnection conn = null;
        LAST_STATUS.set(-1);
        LAST_ERRCODE.set(null);
        try {
            conn = ZamProxy.open(new URL(urlStr), login.userId);
            conn.setConnectTimeout(CONNECT_TIMEOUT);
            conn.setReadTimeout(READ_TIMEOUT);
            conn.setRequestMethod("POST");
            conn.setDoOutput(true);
            conn.setRequestProperty("Authorization", "Bearer " + login.accessToken);
            conn.setRequestProperty("Content-Type", "application/json");
            byte[] payload = json.getBytes("UTF-8");
            conn.setFixedLengthStreamingMode(payload.length);
            try (java.io.OutputStream os = conn.getOutputStream()) {
                os.write(payload);
            }
            int code = conn.getResponseCode();
            noteStatus(code, conn);
            if (code != 200) return null;
            try (InputStream is = conn.getInputStream()) {
                java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[4096];
                int n;
                while ((n = is.read(buf)) != -1) out.write(buf, 0, n);
                return out.toString("UTF-8");
            }
        } catch (Exception e) {
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    static String enc(String s) {
        try {
            return URLEncoder.encode(s, "UTF-8").replace("+", "%20");
        } catch (Exception e) {
            return Uri.encode(s);
        }
    }

    // ── Notification ──────────────────────────────────────────────────────────

    /**
     * Cancels this account's conversation notifications after a badge-only
     * clear push (every room read). Touches only notifications this service
     * posted in the message style with the account's stamp: showNotification()
     * sets the "You" Person's key to the account's user id, and the stamp is
     * only readable through that style. Message channels only, so calls,
     * invites and foreground-service notifications are never cancelled.
     * Returns the count cancelled; 0 when the account is not on this device.
     */
    private static int cancelReadAccountMessages(Context ctx, String accountId) {
        SessionRecord session = sessionForAccount(ctx, accountId);
        if (session == null) return 0;
        int cancelled = 0;
        try {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            if (nm == null) return 0;
            NotificationManagerCompat compat = NotificationManagerCompat.from(ctx);
            for (StatusBarNotification sbn : nm.getActiveNotifications()) {
                if (!isAccountMessage(sbn, session.userId)) continue;
                compat.cancel(sbn.getId());
                cancelled++;
            }
        } catch (Throwable ignored) {}
        return cancelled;
    }

    /**
     * After a badge push with a non-zero count: cancels this account's
     * conversation notifications whose room the server now reports read.
     * One request covers every room still showing, respecting the account's
     * sync transport. Returns the count cancelled.
     */
    private static int cancelReadRooms(Context ctx, String accountId) {
        SessionRecord session = sessionForAccount(ctx, accountId);
        if (session == null) return 0;
        int cancelled = 0;
        try {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            if (nm == null) return 0;
            java.util.Map<String, StatusBarNotification> sbnByRoom = new java.util.HashMap<>();
            java.util.Map<String, java.util.List<String>> eventsByRoom = new java.util.HashMap<>();
            java.util.Map<String, Long> latestTsByRoom = new java.util.HashMap<>();
            for (StatusBarNotification sbn : nm.getActiveNotifications()) {
                if (!isAccountMessage(sbn, session.userId)) continue;
                String room = notificationRoomId(sbn.getNotification());
                if (room == null || (notificationId(session.userId, room) != sbn.getId()
                        && room.hashCode() != sbn.getId())) continue;
                sbnByRoom.put(room, sbn);
                java.util.List<String> ids = new java.util.ArrayList<>();
                long latestTs = 0L;
                NotificationCompat.MessagingStyle style = NotificationCompat.MessagingStyle
                    .extractMessagingStyleFromNotification(sbn.getNotification());
                if (style != null) {
                    for (NotificationCompat.MessagingStyle.Message m : style.getMessages()) {
                        if (m.getTimestamp() > latestTs) latestTs = m.getTimestamp();
                        if (lineIsPlaceholder(m)) {
                            for (String pid : placeholderIds(m)) {
                                if (pid != null && !pid.isEmpty()) ids.add(pid);
                            }
                        } else {
                            String eid = lineEventId(m);
                            if (eid != null && !eid.isEmpty()) ids.add(eid);
                        }
                    }
                }
                eventsByRoom.put(room, ids);
                latestTsByRoom.put(room, latestTs);
            }
            if (sbnByRoom.isEmpty()) return 0;
            session = withUsableToken(ctx, "badge push: ", session);
            String json = fetchReadCheck(session, sbnByRoom.keySet());
            if (json == null) return 0;
            NotificationManagerCompat compat = NotificationManagerCompat.from(ctx);
            for (java.util.Map.Entry<String, StatusBarNotification> e : sbnByRoom.entrySet()) {
                String roomId = e.getKey();
                StatusBarNotification sbn = e.getValue();
                boolean read;
                if (!session.slidingSync) {
                    Integer unread = PushReadCheck.syncV3RoomUnread(json, roomId);
                    read = unread != null && unread == 0;
                } else {
                    long latestTs = latestTsByRoom.containsKey(roomId)
                        ? latestTsByRoom.get(roomId) : 0L;
                    read = PushReadCheck.slidingSyncNotificationRead(
                        json, roomId, session.userId, eventsByRoom.get(roomId), latestTs);
                }
                if (read) {
                    compat.cancel(sbn.getId());
                    cancelled++;
                    continue;
                }
                // Still unread: drop any line whose message was deleted since.
                // Cancelling a notification left with no lines counts as removed.
                int redaction = dropRedactedLines(ctx, sbn,
                    PushReadCheck.redactedEventIds(json, roomId));
                if (redaction == REDACTION_CANCELLED) cancelled++;
            }
        } catch (Throwable ignored) {}
        return cancelled;
    }

    /** dropRedactedLines outcome: no line matched, nothing changed. */
    private static final int REDACTION_NONE = 0;
    /** dropRedactedLines outcome: the notification was re-posted without the lines. */
    private static final int REDACTION_REPOSTED = 1;
    /** dropRedactedLines outcome: no line was left, so the notification was cancelled. */
    private static final int REDACTION_CANCELLED = 2;

    /**
     * Takes deleted messages out of one room's conversation notification. A
     * line is dropped when its event (or, for a collapsed placeholder, every
     * event it stands for) is in `redacted`. The notification is re-posted
     * silently with the lines that remain, or cancelled when none remain.
     * Never throws; REDACTION_NONE when no line matched.
     */
    private static int dropRedactedLines(Context ctx, StatusBarNotification sbn,
            java.util.Set<String> redacted) {
        if (sbn == null || redacted == null || redacted.isEmpty()) return REDACTION_NONE;
        try {
            android.app.Notification n = sbn.getNotification();
            NotificationCompat.MessagingStyle style =
                NotificationCompat.MessagingStyle.extractMessagingStyleFromNotification(n);
            if (style == null || style.getUser() == null) return REDACTION_NONE;
            java.util.List<NotificationCompat.MessagingStyle.Message> kept =
                new java.util.ArrayList<>();
            boolean matched = false;
            for (NotificationCompat.MessagingStyle.Message m : style.getMessages()) {
                if (!lineIsPlaceholder(m)) {
                    String eid = lineEventId(m);
                    if (eid != null && redacted.contains(eid)) matched = true;
                    else kept.add(m);
                    continue;
                }
                java.util.List<String> all = placeholderIds(m);
                java.util.List<String> left = new java.util.ArrayList<>();
                for (String id : all) {
                    if (!redacted.contains(id)) left.add(id);
                }
                if (left.size() == all.size()) {
                    kept.add(m);
                    continue;
                }
                matched = true;
                if (!left.isEmpty()) {
                    kept.add(placeholderLine(left, m.getTimestamp(),
                        m.getPerson() != null ? m.getPerson() : style.getUser()));
                }
            }
            if (!matched) return REDACTION_NONE;
            if (kept.isEmpty()) {
                NotificationManagerCompat.from(ctx).cancel(sbn.getId());
                PushLog.log(ctx, "redacted message(s) removed, notification cancelled");
                return REDACTION_CANCELLED;
            }
            NotificationCompat.MessagingStyle rebuilt =
                new NotificationCompat.MessagingStyle(style.getUser());
            rebuilt.setConversationTitle(style.getConversationTitle());
            rebuilt.setGroupConversation(style.isGroupConversation());
            for (NotificationCompat.MessagingStyle.Message m : kept) rebuilt.addMessage(m);
            // Same channel, intents, actions, icons and texts as the posted
            // notification; only the lines change. Silent, as a re-post.
            Bundle extras = n.extras != null ? n.extras : new Bundle();
            String channelId = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && n.getChannelId() != null ? n.getChannelId() : CHANNEL_ID;
            NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, channelId)
                .setSmallIcon(R.drawable.ic_stat_notify)
                .setContentTitle(extras.getCharSequence(NotificationCompat.EXTRA_TITLE))
                .setSubText(extras.getCharSequence(NotificationCompat.EXTRA_SUB_TEXT))
                .setContentIntent(n.contentIntent)
                .setDeleteIntent(n.deleteIntent)
                .setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                .setOnlyAlertOnce(true)
                .setStyle(rebuilt);
            Object largeIcon = extras.get(NotificationCompat.EXTRA_LARGE_ICON);
            if (largeIcon instanceof Bitmap) builder.setLargeIcon((Bitmap) largeIcon);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && n.getShortcutId() != null) {
                builder.setShortcutId(n.getShortcutId());
            }
            int actionCount = NotificationCompat.getActionCount(n);
            for (int i = 0; i < actionCount; i++) {
                NotificationCompat.Action action = NotificationCompat.getAction(n, i);
                if (action != null) builder.addAction(action);
            }
            // The room and account stamps, which cancelReadRooms and
            // pendingPlaceholders read back.
            Bundle stamp = new Bundle();
            String room = extras.getString(NOTIF_ROOM_ID);
            String account = extras.getString(NOTIF_ACCOUNT);
            if (room != null) stamp.putString(NOTIF_ROOM_ID, room);
            if (account != null) stamp.putString(NOTIF_ACCOUNT, account);
            builder.addExtras(stamp);
            NotificationManagerCompat.from(ctx).notify(sbn.getId(), builder.build());
            PushLog.log(ctx, "redacted message(s) removed from a room notification");
            return REDACTION_REPOSTED;
        } catch (Throwable ignored) {
            return REDACTION_NONE;
        }
    }

    /**
     * Drops redacted lines from the posted conversation notification of one
     * account's room, if it is showing. Never throws.
     */
    private static void dropRedactedFromRoom(Context ctx, String userId, String roomId,
            java.util.Set<String> redacted) {
        if (userId == null || roomId == null || redacted == null || redacted.isEmpty()) return;
        try {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            if (nm == null) return;
            int id = notificationId(userId, roomId);
            for (StatusBarNotification sbn : nm.getActiveNotifications()) {
                if (sbn.getId() == id && sbn.getTag() == null) {
                    dropRedactedLines(ctx, sbn, redacted);
                    return;
                }
            }
        } catch (Throwable ignored) {}
    }

    /** Whether an event fetched for a push has been redacted (deleted). */
    private static boolean isRedacted(JSONObject event) {
        JSONObject unsigned = event.optJSONObject("unsigned");
        return unsigned != null && unsigned.has("redacted_because");
    }

    /**
     * Tell the homeserver that its test push for a new pusher arrived (MSC4174);
     * it sends nothing to the pusher before. Blocking.
     */
    static void ackPusher(Context ctx, String userId, String appId, String token) {
        SessionRecord session = withUsableToken(ctx, "ack: ", sessionForAccount(ctx, userId));
        if (session == null || appId == null) return;
        String body;
        try {
            body = new JSONObject().put("app_id", appId).put("ack_token", token).toString();
        } catch (org.json.JSONException e) {
            return;
        }
        for (String path : new String[] {
                "unstable/org.matrix.msc4174/pushers/ack", "v3/pushers/ack" }) {
            String done = httpPostJson(session.homeserverUrl + "/_matrix/client/" + path,
                new Login(session.accessToken, session.userId), body);
            PushLog.log(ctx, "test push confirmed: " + lastRequestOutcome());
            if (done != null) return;
        }
    }

    /** The session of the account a push names, or null when it has none here. */
    private static SessionRecord sessionForAccount(Context ctx, String accountId) {
        SessionRecord session = null;
        try {
            SharedPreferences sessionPrefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            session = resolveSession(sessionPrefs, readSessionRecord(sessionPrefs), accountId);
        } catch (Throwable ignored) {}
        if (session == null || session.userId == null || session.userId.isEmpty()) return null;
        return session;
    }

    /**
     * Whether a posted notification is one of this service's conversation
     * notifications for this account: message category, a message channel,
     * and the "You" Person keyed to the account (showNotification() sets it).
     * Calls, invites and foreground-service notifications never match.
     */
    private static boolean isAccountMessage(StatusBarNotification sbn, String userId) {
        if (sbn.getTag() != null) return false;
        android.app.Notification n = sbn.getNotification();
        if (!NotificationCompat.CATEGORY_MESSAGE.equals(n.category)) return false;
        // Channels exist from API 26; minSdk is 24, where no channel check applies.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            String channel = n.getChannelId();
            if (channel == null || !(channel.equals(CHANNEL_ID)
                    || channel.startsWith(CHANNEL_ID + ":"))) return false;
        }
        NotificationCompat.MessagingStyle style =
            NotificationCompat.MessagingStyle.extractMessagingStyleFromNotification(n);
        return style != null && style.getUser() != null
            && userId.equals(style.getUser().getKey());
    }

    /**
     * The room a conversation notification is for: the NOTIF_ROOM_ID extra,
     * else (notifications posted before that stamp) its shortcut id, which
     * publishShortcut() sets to the room id. Null when neither is there.
     */
    private static String notificationRoomId(android.app.Notification n) {
        String room = n.extras != null ? n.extras.getString(NOTIF_ROOM_ID) : null;
        if (room == null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            room = n.getShortcutId();
            // notificationKey(): "@user|!room" when posted for an account.
            int bar = room != null ? room.lastIndexOf('|') : -1;
            if (bar >= 0) room = room.substring(bar + 1);
        }
        return room != null && room.startsWith("!") ? room : null;
    }

    /**
     * The name for a notification author with no sender name: the room name
     * when one was fetched, else the app's label. Never null.
     */
    private static String appLabel(Context ctx) {
        try {
            return ctx.getApplicationInfo().loadLabel(ctx.getPackageManager()).toString();
        } catch (Throwable t) {
            return ctx.getPackageName();
        }
    }

    /** The app icon as an author icon, so no letter avatar is drawn. Null if the app has none. */
    private static IconCompat appIcon(Context ctx) {
        int icon = ctx.getApplicationInfo().icon;
        return icon != 0 ? IconCompat.createWithResource(ctx, icon) : null;
    }

    /**
     * One line of a conversation notification, stamped with its event. The
     * extras travel with the line through the notification's own bundle
     * (androidx writes and reads them in Message.toBundle /
     * getMessageFromBundle), so the next push can find this event. A captioned
     * picture has two lines with the same event, a reply one more for its quote.
     */
    private static NotificationCompat.MessagingStyle.Message messageLine(
            CharSequence text, long ts, Person author, String eventId) {
        NotificationCompat.MessagingStyle.Message line =
            new NotificationCompat.MessagingStyle.Message(text, ts, author);
        Bundle extras = line.getExtras();
        if (eventId != null && extras != null) {
            extras.putString(LINE_EVENT_ID, eventId);
            extras.putBoolean(LINE_PLACEHOLDER, false);
        }
        return line;
    }

    /** The event id a MessagingStyle line was posted for (its extras), or null. */
    private static String lineEventId(NotificationCompat.MessagingStyle.Message m) {
        Bundle extras = m.getExtras();
        return extras != null ? extras.getString(LINE_EVENT_ID) : null;
    }

    /** Whether a MessagingStyle line is the generic placeholder (event not fetched). */
    private static boolean lineIsPlaceholder(NotificationCompat.MessagingStyle.Message m) {
        Bundle extras = m.getExtras();
        return extras != null && extras.getBoolean(LINE_PLACEHOLDER, false);
    }

    /** The event ids a placeholder line stands for (one, before lines were collapsed). */
    private static java.util.List<String> placeholderIds(
            NotificationCompat.MessagingStyle.Message m) {
        Bundle extras = m.getExtras();
        java.util.List<String> ids = PushTokens.idsFromJson(
            extras != null ? extras.getString(LINE_PLACEHOLDER_IDS) : null);
        if (ids.isEmpty() && lineEventId(m) != null) ids.add(lineEventId(m));
        return ids;
    }

    /**
     * Every event still showing as an unreadable placeholder, across the
     * posted conversation notifications: {account user id, room id, event id}.
     * Notifications posted before the account stamp existed are skipped.
     * Never throws.
     */
    static java.util.List<String[]> pendingPlaceholders(Context ctx) {
        java.util.List<String[]> out = new java.util.ArrayList<>();
        try {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            if (nm == null) return out;
            for (StatusBarNotification sbn : nm.getActiveNotifications()) {
                Bundle extras = sbn.getNotification().extras;
                String roomId = extras != null ? extras.getString(NOTIF_ROOM_ID) : null;
                String account = extras != null ? extras.getString(NOTIF_ACCOUNT) : null;
                if (roomId == null || account == null || sbn.getTag() != null) continue;
                NotificationCompat.MessagingStyle style = NotificationCompat.MessagingStyle
                    .extractMessagingStyleFromNotification(sbn.getNotification());
                if (style == null) continue;
                for (NotificationCompat.MessagingStyle.Message m : style.getMessages()) {
                    if (!lineIsPlaceholder(m)) continue;
                    for (String id : placeholderIds(m)) {
                        out.add(new String[] { account, roomId, id });
                    }
                }
            }
        } catch (Throwable ignored) {}
        return out;
    }

    /** Whether this event is still a placeholder in the account's room notification. */
    static boolean isPendingPlaceholder(Context ctx, String account, String roomId, String eventId) {
        for (String[] p : pendingPlaceholders(ctx)) {
            if (p[0].equals(account) && p[1].equals(roomId) && p[2].equals(eventId)) return true;
        }
        return false;
    }

    /** The one collapsed placeholder line for these unread, unreadable messages. */
    private static NotificationCompat.MessagingStyle.Message placeholderLine(
            java.util.List<String> ids, long ts, Person author) {
        NotificationCompat.MessagingStyle.Message line =
            new NotificationCompat.MessagingStyle.Message(
                PushTokens.placeholderText(ids.size()), ts, author);
        Bundle extras = line.getExtras();
        if (extras != null) {
            if (!ids.isEmpty()) extras.putString(LINE_EVENT_ID, ids.get(ids.size() - 1));
            extras.putBoolean(LINE_PLACEHOLDER, true);
            extras.putString(LINE_PLACEHOLDER_IDS, PushTokens.idsToJson(ids));
        }
        return line;
    }

    private static void showNotification(Context ctx, String title, String body, String roomId,
            String eventId, Bitmap largeIcon, String postedBy, String senderId,
            String senderName, Bitmap senderIcon, boolean dm, long ts, String msgBody,
            Bitmap msgImage, String msgQuote, boolean quiet) {
        createChannel(ctx);
        // One channel per conversation (Android 11+): the system lists it under
        // Conversations, where the user sets sound, priority and bubbles for
        // that person or room alone. Older Androids use the shared channel.
        String channelId = conversationChannel(ctx, roomId, title, postedBy);

        Intent intent = new Intent(ctx, MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        TrustedIntent.stamp(ctx, intent);

        // Stamp the account this was posted under so the web layer can refuse
        // to open it in a different session (audit PRIV-02), or switch to it.
        // With no identity (an account no longer on this device) we cannot
        // attribute the notification, so we deliberately do NOT attach a room
        // id: it still shows, but tapping it only opens the app instead of
        // deep-linking whoever is signed in now into a room from a session we
        // cannot name. `postedBy` is the account handleMatrixPush resolved
        // before enrichment, so an enrichment failure cannot drop the stamp.
        if (roomId != null && postedBy != null && !postedBy.isEmpty()) {
            intent.putExtra("room_id", roomId);
            intent.putExtra("user_id", postedBy);
            // The event this push named, so a tap jumps to the exact message and
            // not just the room. Only stamped alongside a routable room id.
            if (eventId != null && !eventId.isEmpty()) {
                intent.putExtra("event_id", eventId);
            }
        }

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        // One notification per account and room: two accounts in the same
        // room each get their own, and a tap opens the one it was posted for.
        final String key = roomId != null ? notificationKey(postedBy, roomId) : "";
        PendingIntent pending = PendingIntent.getActivity(
            ctx, roomId != null ? key.hashCode() : 0, intent, flags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, channelId)
            // Small (status-bar) icon: Android renders it from the alpha channel
            // only, so it must be a transparent-background silhouette. The
            // adaptive foreground layer is a white-on-transparent logo, unlike
            // ic_launcher (a near-opaque square that would show as a blob).
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setSubText(accountSubText(ctx, postedBy))
            .setContentIntent(pending);
        // A backfilled line replaces a "new message" the user was already
        // alerted for: update it without buzzing again.
        if (quiet) builder.setOnlyAlertOnce(true);

        // Quick-reply (RemoteInput) + mark-as-read actions, only when routable
        // (same guard as the content-intent stamp: an unattributable notification
        // must stay non-actionable too). The reply PendingIntent is FLAG_MUTABLE
        // (RemoteInput fills the intent on Android 12+; FLAG_IMMUTABLE breaks it).
        if (roomId != null && postedBy != null && !postedBy.isEmpty()) {
            RemoteInput remoteInput = new RemoteInput.Builder("key_text_reply")
                .setLabel("Reply")
                .build();

            // FLAG_MUTABLE is required for RemoteInput on Android 12+ (API 31).
            // On older versions, PendingIntents are mutable by default.
            int replyFlags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                replyFlags |= PendingIntent.FLAG_MUTABLE;
            }

            // Reply is sent in the background by MessageActionReceiver (the
            // running page if it holds this account's keys, else the hidden
            // push page), so the app does not open.
            Intent replyIntent = new Intent(ctx, MessageActionReceiver.class);
            replyIntent.setAction(MessageActionReceiver.ACTION_REPLY);
            TrustedIntent.stamp(ctx, replyIntent);
            replyIntent.putExtra("room_id", roomId);
            replyIntent.putExtra("user_id", postedBy);
            // One reply per posted notification (and the send's transaction
            // id): a repeated delivery of the same intent sends nothing twice.
            replyIntent.putExtra("reply_nonce",
                java.util.UUID.randomUUID().toString());
            if (eventId != null && !eventId.isEmpty()) {
                replyIntent.putExtra("event_id", eventId);
            }
            PendingIntent replyPending = PendingIntent.getBroadcast(
                ctx, (key + ":reply").hashCode(), replyIntent, replyFlags);

            NotificationCompat.Action replyAction = new NotificationCompat.Action.Builder(
                0, "Reply", replyPending)
                .addRemoteInput(remoteInput)
                .setAllowGeneratedReplies(false)
                .build();

            // Mark-as-read needs no UI and no crypto: MessageActionReceiver
            // sends the read marker itself, without opening the app.
            Intent markReadIntent = new Intent(ctx, MessageActionReceiver.class);
            markReadIntent.setAction(MessageActionReceiver.ACTION_MARK_READ);
            TrustedIntent.stamp(ctx, markReadIntent);
            markReadIntent.putExtra("room_id", roomId);
            markReadIntent.putExtra("user_id", postedBy);
            if (eventId != null && !eventId.isEmpty()) {
                markReadIntent.putExtra("event_id", eventId);
            }
            PendingIntent markReadPending = PendingIntent.getBroadcast(
                ctx, (key + ":markread").hashCode(), markReadIntent, flags);

            builder.addAction(replyAction);
            builder.addAction(0, "Mark as read", markReadPending);
        }

        if (largeIcon != null) builder.setLargeIcon(withAccountBadge(ctx, largeIcon, postedBy));

        int notificationId = roomId != null ? key.hashCode() : (int) System.currentTimeMillis();

        // Conversation style: every unread message from this room stays in the
        // one notification, each with its author. The messages already showing
        // are read back from the notification being replaced, so the history
        // survives this service being restarted between pushes.
        if (roomId != null && postedBy != null && !postedBy.isEmpty()) {
            try {
                Person.Builder meBuilder = new Person.Builder().setName("You").setKey(postedBy);
                // Without an icon Android draws a blank avatar beside a reply
                // typed into the notification. Read from the cache only: no
                // network here, so an unreadable push still gets it.
                Bitmap selfIcon = cachedSelfIcon(ctx, postedBy);
                if (selfIcon != null) meBuilder.setIcon(IconCompat.createWithBitmap(selfIcon));
                Person me = meBuilder.build();
                // No sender name (the event was not fetched): the room's name
                // when it was fetched, else the app's label. A bare
                // DEFAULT_TITLE would draw as a fake "N" avatar.
                String authorName = senderName != null && !senderName.isEmpty() ? senderName
                    : !DEFAULT_TITLE.equals(title) ? title : appLabel(ctx);
                Person.Builder author = new Person.Builder()
                    .setName(authorName)
                    .setKey(senderId != null && !senderId.isEmpty() ? senderId : roomId);
                // Never an icon-less author: Android letter-avatars the name.
                if (senderIcon != null) author.setIcon(IconCompat.createWithBitmap(senderIcon));
                else if (largeIcon != null && dm) author.setIcon(IconCompat.createWithBitmap(largeIcon));
                else author.setIcon(appIcon(ctx));
                Person authorPerson = author.build();

                NotificationCompat.MessagingStyle style = null;
                try {
                    NotificationManager nm = ctx.getSystemService(NotificationManager.class);
                    if (nm != null) {
                        for (StatusBarNotification sbn : nm.getActiveNotifications()) {
                            if (sbn.getId() == notificationId && sbn.getTag() == null) {
                                style = NotificationCompat.MessagingStyle
                                    .extractMessagingStyleFromNotification(sbn.getNotification());
                                break;
                            }
                        }
                    }
                } catch (Throwable ignored) {}
                if (style == null) style = new NotificationCompat.MessagingStyle(me);
                if (!dm) {
                    style.setConversationTitle(title);
                    style.setGroupConversation(true);
                } else {
                    style.setGroupConversation(false);
                }
                // Event-id dedupe. A push for an event already on the stack (a
                // re-delivery, or a later fetch after a placeholder was posted)
                // replaces its line instead of stacking another. A placeholder
                // (event not fetched, senderId null) never replaces a real line:
                // then this push posts nothing at all.
                boolean placeholder = senderId == null;
                java.util.List<NotificationCompat.MessagingStyle.Message> previous =
                    style.getMessages();
                if (eventId != null) {
                    for (NotificationCompat.MessagingStyle.Message m : previous) {
                        if (!eventId.equals(lineEventId(m)) || !placeholder) continue;
                        if (!lineIsPlaceholder(m)) {
                            PushLog.log(ctx, "event " + PushLog.shortId(eventId)
                                + " already shown, placeholder not posted");
                            return;
                        }
                    }
                }
                // Placeholders collapse into ONE line ("3 new messages"): a
                // run of pushes that could not be read used to stack a "You
                // have a new message" line per push, and alert for each.
                java.util.List<String> pendingIds = new java.util.ArrayList<>();
                NotificationCompat.MessagingStyle.Message oldPlaceholder = null;
                for (NotificationCompat.MessagingStyle.Message m : previous) {
                    if (!lineIsPlaceholder(m)) continue;
                    if (oldPlaceholder == null) oldPlaceholder = m;
                    for (String id : placeholderIds(m)) {
                        pendingIds = PushTokens.addPlaceholderId(pendingIds, id);
                    }
                }
                pendingIds = placeholder
                    ? PushTokens.addPlaceholderId(pendingIds, eventId)
                    : PushTokens.withoutPlaceholderId(pendingIds, eventId);
                // Already saying "new messages": a further unreadable one
                // updates the count without buzzing again.
                if (placeholder && oldPlaceholder != null) builder.setOnlyAlertOnce(true);
                if (placeholder) {
                    String count = PushTokens.placeholderText(pendingIds.size());
                    builder.setContentText(count)
                        .setStyle(new NotificationCompat.BigTextStyle().bigText(count));
                }
                // Rebuilt from the old style, minus the same event's line: the
                // title and group flags carry over as they were set above.
                NotificationCompat.MessagingStyle rebuilt =
                    new NotificationCompat.MessagingStyle(me);
                rebuilt.setConversationTitle(style.getConversationTitle());
                rebuilt.setGroupConversation(style.isGroupConversation());
                for (NotificationCompat.MessagingStyle.Message m : previous) {
                    if (lineIsPlaceholder(m)) {
                        // The collapsed line keeps its place while a real
                        // message arrives; a new placeholder moves it last.
                        if (m == oldPlaceholder && !placeholder && !pendingIds.isEmpty()) {
                            rebuilt.addMessage(placeholderLine(pendingIds, m.getTimestamp(),
                                m.getPerson() != null ? m.getPerson() : authorPerson));
                        }
                        continue;
                    }
                    if (eventId != null && eventId.equals(lineEventId(m))) continue;
                    rebuilt.addMessage(m);
                }
                if (placeholder) {
                    rebuilt.addMessage(placeholderLine(pendingIds, ts, authorPerson));
                } else {
                    // The message itself when there is one (the "sent a message"
                    // placeholder when its text is hidden).
                    CharSequence lineText = msgBody != null ? msgBody : body;
                    // Above the message, on a line of its own: the collapsed
                    // notification shows the last line, and a picture replaces
                    // the text of its line.
                    if (msgQuote != null) {
                        rebuilt.addMessage(messageLine(msgQuote, ts, authorPerson, eventId));
                    }
                    Uri imageUri = msgImage != null ? saveNotificationImage(ctx, msgImage) : null;
                    if (imageUri == null) {
                        rebuilt.addMessage(messageLine(lineText, ts, authorPerson, eventId));
                    } else {
                        // Android draws a line's picture INSTEAD of its text, so
                        // a caption gets a line of its own. It goes last: the
                        // collapsed notification shows the last line's text,
                        // beside a square crop of the picture.
                        rebuilt.addMessage(messageLine(SENT_IMAGE, ts, authorPerson, eventId)
                            .setData("image/png", imageUri));
                        if (!SENT_IMAGE.contentEquals(lineText)) {
                            rebuilt.addMessage(messageLine(lineText, ts, authorPerson, eventId));
                        }
                    }
                }
                style = rebuilt;
                // Keep the tray notification short: the newest 12.
                java.util.List<NotificationCompat.MessagingStyle.Message> all = style.getMessages();
                if (all.size() > 12) {
                    NotificationCompat.MessagingStyle trimmed =
                        new NotificationCompat.MessagingStyle(me);
                    trimmed.setConversationTitle(style.getConversationTitle());
                    trimmed.setGroupConversation(style.isGroupConversation());
                    for (NotificationCompat.MessagingStyle.Message m
                            : all.subList(all.size() - 12, all.size())) {
                        trimmed.addMessage(m);
                    }
                    style = trimmed;
                }
                builder.setStyle(style);
                builder.setCategory(NotificationCompat.CATEGORY_MESSAGE);
                // The room, readable from the posted notification, so a badge
                // push can ask which rooms are read now (cancelReadRooms).
                Bundle stamp = new Bundle();
                stamp.putString(NOTIF_ROOM_ID, roomId);
                stamp.putString(NOTIF_ACCOUNT, postedBy);
                builder.addExtras(stamp);
                // Lets the system treat it as a conversation: a per-person
                // entry in the share sheet and in notification settings.
                // The conversation picture Android 11+ draws: badged with
                // the account when several are signed in.
                builder.setShortcutId(publishShortcut(ctx, roomId, title,
                    withAccountBadge(ctx,
                        dm ? (senderIcon != null ? senderIcon : largeIcon) : largeIcon,
                        postedBy),
                    dm ? authorPerson : null, postedBy));
            } catch (Throwable ignored) {
                // Plain BigText notification already set above.
            }
        }

        try {
            NotificationManagerCompat.from(ctx).notify(notificationId, builder.build());
            PushLog.log(ctx, "posted room " + PushLog.shortId(roomId) + " event "
                + PushLog.shortId(eventId) + describeDelivery(ctx, channelId));
            // An unreadable event (a slow first request, a cold proxy
            // circuit) gets a second try shortly; a readable one means the
            // connection works now, so earlier unreadable ones are retried
            // straight away. Backfill posts themselves schedule nothing.
            if (!quiet && roomId != null && postedBy != null && !postedBy.isEmpty()) {
                if (senderId == null) PushBackfillWorker.scheduleRetry(ctx);
                else PushBackfillWorker.runNowIfPending(ctx);
            }
        } catch (SecurityException e) {
            PushLog.log(ctx, "post refused (no notification permission) for room "
                + PushLog.shortId(roomId));
        }
    }

    /**
     * What could still stop a posted notification from being seen: the app's
     * notifications switched off, the channel blocked or quietened, Do Not
     * Disturb. Empty when nothing is in the way.
     */
    private static String describeDelivery(Context ctx, String channelId) {
        StringBuilder sb = new StringBuilder();
        try {
            if (!NotificationManagerCompat.from(ctx).areNotificationsEnabled()) {
                sb.append(", BUT app notifications are off");
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationManager nm = ctx.getSystemService(NotificationManager.class);
                if (nm != null) {
                    NotificationChannel ch = nm.getNotificationChannel(channelId);
                    if (ch == null) sb.append(", channel missing");
                    else if (ch.getImportance() == NotificationManager.IMPORTANCE_NONE) {
                        sb.append(", BUT channel ").append(channelId.equals(CHANNEL_ID)
                            ? "(shared)" : "(conversation)").append(" is blocked");
                    } else if (ch.getImportance() < NotificationManager.IMPORTANCE_DEFAULT) {
                        sb.append(", channel importance ").append(ch.getImportance())
                            .append(" (silent)");
                    }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        int filter = nm.getCurrentInterruptionFilter();
                        if (filter > NotificationManager.INTERRUPTION_FILTER_ALL) {
                            sb.append(", system Do Not Disturb on (filter ")
                                .append(filter).append(")");
                        }
                    }
                }
            }
        } catch (Throwable ignored) {}
        return sb.toString();
    }

    /**
     * The per-conversation channel for an account's room, created on first use
     * (API 30+, where a channel can be tied to a conversation). Keyed like the
     * notification and its shortcut (notificationKey), so two accounts in one
     * room have their own settings, and the conversation id matches the
     * shortcut id as the system requires. Falls back to the shared channel on
     * older Androids or on any failure.
     */
    private static String conversationChannel(Context ctx, String roomId, String title,
            String postedBy) {
        if (roomId == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return CHANNEL_ID;
        try {
            NotificationManager manager = ctx.getSystemService(NotificationManager.class);
            if (manager == null) return CHANNEL_ID;
            String key = notificationKey(postedBy, roomId);
            String id = CHANNEL_ID + ":" + key;
            NotificationChannel existing = manager.getNotificationChannel(id);
            if (existing == null) {
                NotificationChannel channel = new NotificationChannel(
                    id, title, NotificationManager.IMPORTANCE_HIGH);
                channel.setConversationId(CHANNEL_ID, key);
                // Says which account it is in the system's channel settings.
                if (postedBy != null) channel.setDescription(postedBy);
                // Settings the user chose on the room's channel from before
                // channels were per account carry over.
                NotificationChannel legacy = key.equals(roomId)
                    ? null : manager.getNotificationChannel(CHANNEL_ID + ":" + roomId);
                if (legacy != null) copyChannelSettings(legacy, channel);
                manager.createNotificationChannel(channel);
            } else if (!title.contentEquals(existing.getName())) {
                // Renamed room / person: keep the label current. The user's own
                // settings on the channel are not touched by a rename.
                existing.setName(title);
                manager.createNotificationChannel(existing);
            }
            return id;
        } catch (Throwable t) {
            return CHANNEL_ID;
        }
    }

    /** The user-adjustable settings of a channel, onto a new one. */
    @androidx.annotation.RequiresApi(Build.VERSION_CODES.R)
    private static void copyChannelSettings(NotificationChannel from, NotificationChannel to) {
        to.setImportance(from.getImportance());
        to.setSound(from.getSound(), from.getAudioAttributes());
        to.enableVibration(from.shouldVibrate());
        if (from.getVibrationPattern() != null) to.setVibrationPattern(from.getVibrationPattern());
        to.enableLights(from.shouldShowLights());
        to.setLightColor(from.getLightColor());
        to.setShowBadge(from.canShowBadge());
        to.setLockscreenVisibility(from.getLockscreenVisibility());
        to.setBypassDnd(from.canBypassDnd());
    }

    /**
     * Publish a long-lived sharing shortcut for the conversation (one per room),
     * which the system needs to show it as a conversation and offers as a
     * direct-share target. Returns the shortcut id.
     */
    private static String publishShortcut(Context ctx, String roomId, String title,
            Bitmap icon, Person person, String postedBy) {
        String shortcutId = roomId;
        try {
            Intent open = new Intent(ctx, MainActivity.class);
            open.setAction(Intent.ACTION_VIEW);
            open.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            TrustedIntent.stamp(ctx, open);
            // Per account, like the notification: a room two accounts share
            // must not share one conversation entry (and its tap target).
            shortcutId = notificationKey(postedBy, roomId);
            open.putExtra("room_id", roomId);
            open.putExtra("user_id", postedBy);
            ShortcutInfoCompat.Builder sc = new ShortcutInfoCompat.Builder(ctx, shortcutId)
                .setShortLabel(title)
                .setLongLived(true)
                .setIntent(open)
                .setCategories(java.util.Collections.singleton(
                    "moe.crafty.matrix.category.CONVERSATION"));
            if (person != null) sc.setPerson(person);
            if (icon != null) sc.setIcon(IconCompat.createWithBitmap(icon));
            ShortcutManagerCompat.pushDynamicShortcut(ctx, sc.build());
        } catch (Throwable ignored) {}
        return shortcutId;
    }

    private static void createChannel(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = ctx.getSystemService(NotificationManager.class);
            if (manager == null) return;
            if (manager.getNotificationChannel(CHANNEL_ID) == null) {
                NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    CHANNEL_NAME,
                    NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription("New message notifications");
                manager.createNotificationChannel(channel);
            }
        }
    }
}
