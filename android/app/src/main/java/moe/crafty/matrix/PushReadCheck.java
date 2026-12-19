package moe.crafty.matrix;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/**
 * Pure parsing and request-building for the "already read elsewhere" check,
 * kept free of Android classes so it runs in JVM unit tests.
 *
 * Respects the account's sync transport:
 * - Regular sync (!slidingSync): room-scoped GET /_matrix/client/v3/sync
 *   reads `rooms.join[roomId].unread_notifications` (accurate on both Synapse
 *   and tuwunel).
 * - Sliding sync (slidingSync): POST simplified MSC4186 sync with
 *   `timeline_limit: 30` and `extensions.receipts`, checking tuwunel counts
 *   when non-zero and confirming read status via the user's own receipts +
 *   timeline (Synapse fills sliding-sync counts with dummy zeros).
 *
 * Hand-mirrored in static/sw.js (region mirrored:pushReadCheck) and
 * ios/App/NotificationService/NotificationService.swift.
 */
final class PushReadCheck {
    private PushReadCheck() {}

    /** Timeline tail requested in sliding-sync read checks. */
    static final int SLIDING_TIMELINE_LIMIT = 30;

    private static final class Receipt {
        final String eventId;
        final String scope; // null = unthreaded, "main" = main timeline, else thread root id

        Receipt(String eventId, String scope) {
            this.eventId = eventId;
            this.scope = scope;
        }
    }

    /**
     * Filter JSON for a single-request, room-scoped GET /_matrix/client/v3/sync
     * read check.
     */
    static String syncV3FilterJson(Collection<String> roomIds) {
        try {
            JSONArray rooms = new JSONArray();
            if (roomIds != null) {
                for (String roomId : roomIds) {
                    if (roomId != null) rooms.put(roomId);
                }
            }
            JSONArray all = new JSONArray().put("*");
            JSONObject none = new JSONObject().put("not_types", all);
            JSONObject state = new JSONObject()
                .put("not_types", new JSONArray().put("*"))
                .put("lazy_load_members", true);
            JSONObject room = new JSONObject()
                .put("rooms", rooms)
                .put("timeline", new JSONObject().put("limit", SLIDING_TIMELINE_LIMIT))
                .put("state", state)
                .put("ephemeral", none)
                .put("account_data", none)
                .put("include_leave", false);
            return new JSONObject()
                .put("room", room)
                .put("presence", none)
                .put("account_data", none)
                .toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    /**
     * Unread count for `roomId` from a classic /_matrix/client/v3/sync
     * response: max(notification_count, highlight_count). Null when absent,
     * unparseable, or missing numeric counts (e.g. invited rooms or un-receipted
     * tuwunel rooms), so callers treat null as unknown and notify.
     */
    static Integer syncV3RoomUnread(String json, String roomId) {
        if (json == null || roomId == null) return null;
        try {
            JSONObject rooms = new JSONObject(json).optJSONObject("rooms");
            JSONObject joined = rooms != null ? rooms.optJSONObject("join") : null;
            JSONObject room = joined != null ? joined.optJSONObject(roomId) : null;
            if (room == null) return null;
            JSONObject unread = room.optJSONObject("unread_notifications");
            if (unread == null) return null;
            Object notifications = unread.opt("notification_count");
            Object highlights = unread.opt("highlight_count");
            if (!(notifications instanceof Number) || !(highlights instanceof Number)) return null;
            return Math.max(((Number) notifications).intValue(),
                ((Number) highlights).intValue());
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * Request body JSON for a simplified sliding sync read check with
     * `timeline_limit: 30` and the MSC3960 receipts extension enabled.
     */
    static String slidingSyncRequestJson(String connId, Collection<String> roomIds) {
        try {
            JSONObject subscriptions = new JSONObject();
            JSONArray receiptRooms = new JSONArray();
            if (roomIds != null) {
                for (String roomId : roomIds) {
                    if (roomId == null) continue;
                    subscriptions.put(roomId, new JSONObject()
                        .put("timeline_limit", SLIDING_TIMELINE_LIMIT)
                        .put("required_state", new JSONArray()));
                    receiptRooms.put(roomId);
                }
            }
            JSONObject receiptsExt = new JSONObject()
                .put("enabled", true)
                .put("rooms", receiptRooms);
            JSONObject extensions = new JSONObject().put("receipts", receiptsExt);
            return new JSONObject()
                .put("conn_id", connId)
                .put("room_subscriptions", subscriptions)
                .put("extensions", extensions)
                .toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    /** Thread root event id from an event's content (`m.relates_to`), or null. */
    static String threadRootOf(JSONObject content) {
        if (content == null) return null;
        JSONObject rel = content.optJSONObject("m.relates_to");
        if (rel == null || !"m.thread".equals(rel.opt("rel_type"))) return null;
        Object id = rel.opt("event_id");
        return id instanceof String && !((String) id).isEmpty() ? (String) id : null;
    }

    private static boolean receiptCovers(String scope, String targetThread) {
        if (scope == null) return true;
        if (targetThread == null) return "main".equals(scope);
        return targetThread.equals(scope);
    }

    private static List<Receipt> extractOwnReceipts(JSONObject root, String roomId,
            String selfUserId) {
        List<Receipt> out = new ArrayList<>();
        JSONObject ext = root.optJSONObject("extensions");
        JSONObject receipts = ext != null ? ext.optJSONObject("receipts") : null;
        JSONObject rooms = receipts != null ? receipts.optJSONObject("rooms") : null;
        JSONObject roomReceipt = rooms != null ? rooms.optJSONObject(roomId) : null;
        JSONObject content = roomReceipt != null ? roomReceipt.optJSONObject("content") : null;
        if (content == null) return out;
        Iterator<String> eventKeys = content.keys();
        while (eventKeys.hasNext()) {
            String receiptEventId = eventKeys.next();
            if (receiptEventId == null || receiptEventId.isEmpty()) continue;
            JSONObject byType = content.optJSONObject(receiptEventId);
            if (byType == null) continue;
            for (String type : new String[] { "m.read", "m.read.private" }) {
                JSONObject byUser = byType.optJSONObject(type);
                if (byUser == null) continue;
                JSONObject userEntry = byUser.optJSONObject(selfUserId);
                if (userEntry == null) continue;
                Object rawThread = userEntry.opt("thread_id");
                String scope = rawThread instanceof String && !((String) rawThread).isEmpty()
                    ? (String) rawThread : null;
                out.add(new Receipt(receiptEventId, scope));
            }
        }
        return out;
    }

    private static boolean hasPositiveCount(JSONObject room) {
        Object notifications = room.opt("notification_count");
        if (notifications instanceof Number && ((Number) notifications).intValue() > 0) {
            return true;
        }
        Object highlights = room.opt("highlight_count");
        return highlights instanceof Number && ((Number) highlights).intValue() > 0;
    }

    /**
     * Whether a sliding-sync response shows `eventId` already read by `selfUserId`.
     * Returns null when the response is unreadable or lacks `rooms[roomId]`,
     * Boolean.FALSE when unread or unknown, Boolean.TRUE only when confirmed read.
     */
    static Boolean slidingSyncEventRead(String json, String roomId, String selfUserId,
            String eventId, long eventTs, boolean threadKnown, String threadRoot) {
        if (json == null || roomId == null) return null;
        JSONObject root;
        try {
            root = new JSONObject(json);
        } catch (Exception e) {
            return null;
        }
        JSONObject rooms = root.optJSONObject("rooms");
        JSONObject room = rooms != null ? rooms.optJSONObject(roomId) : null;
        if (room == null) return null;

        if (hasPositiveCount(room)) return Boolean.FALSE;
        if (selfUserId == null || selfUserId.isEmpty()
                || eventId == null || eventId.isEmpty()) {
            return Boolean.FALSE;
        }

        List<Receipt> ownReceipts = extractOwnReceipts(root, roomId, selfUserId);

        JSONArray timeline = room.optJSONArray("timeline");
        int len = timeline != null ? timeline.length() : 0;
        Map<String, Integer> indexById = new HashMap<>();
        String[] threadRoots = new String[len];
        String[] senders = new String[len];
        String[] types = new String[len];
        long oldestTs = 0L;
        for (int i = 0; i < len; i++) {
            JSONObject ev = timeline.optJSONObject(i);
            if (ev == null) continue;
            if (i == 0) {
                long ts = ev.optLong("origin_server_ts", 0L);
                if (ts > 0) oldestTs = ts;
            }
            Object rawId = ev.opt("event_id");
            if (rawId instanceof String && !((String) rawId).isEmpty()) {
                indexById.put((String) rawId, i);
            }
            threadRoots[i] = threadRootOf(ev.optJSONObject("content"));
            Object rawSender = ev.opt("sender");
            senders[i] = rawSender instanceof String ? (String) rawSender : null;
            Object rawType = ev.opt("type");
            types[i] = rawType instanceof String ? (String) rawType : null;
        }

        Integer idx = indexById.get(eventId);
        boolean effectiveThreadKnown = threadKnown || idx != null;
        String effectiveThread = threadKnown ? threadRoot
            : (idx != null ? threadRoots[idx] : null);

        // Check 1: direct receipt match on eventId.
        for (Receipt r : ownReceipts) {
            if (eventId.equals(r.eventId)) {
                if (!effectiveThreadKnown || receiptCovers(r.scope, effectiveThread)) {
                    return Boolean.TRUE;
                }
            }
        }

        // Check 2: eventId is in the timeline tail.
        if (idx != null) {
            for (Receipt r : ownReceipts) {
                if (!receiptCovers(r.scope, effectiveThread)) continue;
                Integer rIdx = indexById.get(r.eventId);
                if (rIdx != null && rIdx >= idx) return Boolean.TRUE;
            }
            for (int j = idx + 1; j < len; j++) {
                if (selfUserId.equals(senders[j])
                        && !"m.reaction".equals(types[j])
                        && Objects.equals(threadRoots[j], effectiveThread)) {
                    return Boolean.TRUE;
                }
            }
            return Boolean.FALSE;
        }

        // Check 3: eventId scrolled past the 30-event tail (strictly older than oldestTs).
        if (eventTs > 0 && oldestTs > 0 && eventTs < oldestTs) {
            for (Receipt r : ownReceipts) {
                if (!indexById.containsKey(r.eventId)) continue;
                if (threadKnown) {
                    if (receiptCovers(r.scope, threadRoot)) return Boolean.TRUE;
                } else if (r.scope == null) {
                    return Boolean.TRUE;
                }
            }
        }

        return Boolean.FALSE;
    }

    /**
     * Whether a sliding-sync response shows an active room notification read
     * (all listed event ids read, or legacy fallback on the newest timeline event).
     */
    static boolean slidingSyncNotificationRead(String json, String roomId, String selfUserId,
            List<String> eventIds, long latestTs) {
        if (json == null || roomId == null || selfUserId == null || selfUserId.isEmpty()) {
            return false;
        }
        boolean checked = false;
        if (eventIds != null && !eventIds.isEmpty()) {
            for (String id : eventIds) {
                if (id == null || id.isEmpty()) continue;
                checked = true;
                if (!Boolean.TRUE.equals(slidingSyncEventRead(
                        json, roomId, selfUserId, id, latestTs, false, null))) {
                    return false;
                }
            }
            if (checked) return true;
        }

        JSONObject root;
        try {
            root = new JSONObject(json);
        } catch (Exception e) {
            return false;
        }
        JSONObject rooms = root.optJSONObject("rooms");
        JSONObject room = rooms != null ? rooms.optJSONObject(roomId) : null;
        if (room == null || hasPositiveCount(room)) return false;

        JSONArray timeline = room.optJSONArray("timeline");
        if (timeline == null || timeline.length() == 0) return false;
        JSONObject last = timeline.optJSONObject(timeline.length() - 1);
        if (last == null) return false;
        Object rawLastId = last.opt("event_id");
        if (!(rawLastId instanceof String) || ((String) rawLastId).isEmpty()) return false;
        String lastId = (String) rawLastId;
        String lastThread = threadRootOf(last.optJSONObject("content"));
        for (Receipt r : extractOwnReceipts(root, roomId, selfUserId)) {
            if (!lastId.equals(r.eventId)) continue;
            if (r.scope == null || (lastThread == null && "main".equals(r.scope))) {
                return true;
            }
        }
        return false;
    }

    /**
     * Event ids redacted (deleted) as far as a sync response's timeline shows:
     * every `redacts` target of an m.room.redaction event (top level, else
     * `content.redacts`), and every event carrying `unsigned.redacted_because`.
     * Reads `rooms[roomId].timeline` (sliding sync) or
     * `rooms.join[roomId].timeline.events` (classic sync). Never throws; an
     * empty set on bad input.
     */
    static Set<String> redactedEventIds(String json, String roomId) {
        Set<String> out = new LinkedHashSet<>();
        if (json == null || roomId == null) return out;
        try {
            JSONObject root = new JSONObject(json);
            JSONObject rooms = root.optJSONObject("rooms");
            if (rooms == null) return out;
            JSONArray events = null;
            JSONObject slidingRoom = rooms.optJSONObject(roomId);
            if (slidingRoom != null) events = slidingRoom.optJSONArray("timeline");
            if (events == null) {
                JSONObject joined = rooms.optJSONObject("join");
                JSONObject classicRoom = joined != null ? joined.optJSONObject(roomId) : null;
                JSONObject timeline = classicRoom != null
                    ? classicRoom.optJSONObject("timeline") : null;
                if (timeline != null) events = timeline.optJSONArray("events");
            }
            if (events == null) return out;
            for (int i = 0; i < events.length(); i++) {
                JSONObject ev = events.optJSONObject(i);
                if (ev == null) continue;
                if ("m.room.redaction".equals(ev.opt("type"))) {
                    String target = nonEmptyString(ev.opt("redacts"));
                    if (target == null) {
                        JSONObject content = ev.optJSONObject("content");
                        target = content != null ? nonEmptyString(content.opt("redacts")) : null;
                    }
                    if (target != null) out.add(target);
                }
                JSONObject unsigned = ev.optJSONObject("unsigned");
                if (unsigned != null && unsigned.has("redacted_because")) {
                    String id = nonEmptyString(ev.opt("event_id"));
                    if (id != null) out.add(id);
                }
            }
        } catch (Exception e) {
            return new LinkedHashSet<>();
        }
        return out;
    }

    private static String nonEmptyString(Object value) {
        return value instanceof String && !((String) value).isEmpty() ? (String) value : null;
    }
}
