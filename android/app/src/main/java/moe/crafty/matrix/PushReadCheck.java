package moe.crafty.matrix;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Pure parsing for the "already read elsewhere" check, kept free of Android
 * classes so it runs in JVM unit tests.
 *
 * Synapse (matrix.org) fills notification_count / highlight_count in simplified
 * sliding sync with dummy zeros (synapse/handlers/sliding_sync/__init__.py: "These
 * are just dummy values"), so a 0 there proves nothing. GET /notifications is
 * answered with a per-event `read` flag computed from the user's receipts by
 * both Synapse and tuwunel, so a room only counts as read when that agrees.
 *
 * Hand-mirrored by notificationsSayRead() in static/sw.js and
 * notificationsSayRead in ios/App/NotificationService/NotificationService.swift.
 */
final class PushReadCheck {
    private PushReadCheck() {}

    /** Page size of the /notifications request: the pushed event is near the top. */
    static final int NOTIFICATIONS_LIMIT = 50;

    /**
     * Whether a /notifications page shows the room read.
     *
     * With an event id: that entry's `read` flag, or null when the page does not
     * list it (an older entry of the room says nothing about a newer event).
     * Without one: FALSE when any of the room's entries is unread, TRUE when all
     * are read. Null (unknown) when the body is unreadable or nothing in the page
     * belongs to the room, so the caller notifies.
     */
    static Boolean notificationsSayRead(String json, String roomId, String eventId) {
        if (json == null || roomId == null) return null;
        JSONArray list;
        try {
            list = new JSONObject(json).optJSONArray("notifications");
        } catch (Exception e) {
            return null;
        }
        if (list == null) return null;
        boolean sawRoom = false;
        boolean allRead = true;
        for (int i = 0; i < list.length(); i++) {
            JSONObject entry = list.optJSONObject(i);
            if (entry == null || !roomId.equals(entry.optString("room_id", null))) continue;
            Object read = entry.opt("read");
            if (!(read instanceof Boolean)) continue;
            JSONObject event = entry.optJSONObject("event");
            if (eventId != null && event != null
                    && eventId.equals(event.optString("event_id", null))) {
                return (Boolean) read;
            }
            if (eventId != null) continue;
            sawRoom = true;
            if (!((Boolean) read)) allRead = false;
        }
        if (!sawRoom) return null;
        return allRead;
    }
}
