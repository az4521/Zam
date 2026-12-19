package moe.crafty.matrix;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

import java.util.Arrays;
import java.util.Collections;

/** Runs on the development JVM (./gradlew :app:testDebugUnitTest). */
public class PushReadCheckTest {

    private static final String ME = "@alice:example.org";
    private static final String BOB = "@bob:example.org";
    private static final String ROOM = "!room:example.org";

    private static JSONObject ev(String id, String sender, String type, long ts, String threadRoot)
            throws Exception {
        JSONObject content = new JSONObject();
        if (threadRoot != null) {
            content.put("m.relates_to", new JSONObject()
                .put("rel_type", "m.thread")
                .put("event_id", threadRoot));
        }
        return new JSONObject()
            .put("event_id", id)
            .put("sender", sender)
            .put("type", type)
            .put("origin_server_ts", ts)
            .put("content", content);
    }

    private static String slidingResponse(String roomId, Integer notif, Integer hl,
            JSONArray timeline, JSONObject receiptContent) throws Exception {
        JSONObject room = new JSONObject();
        if (notif != null) room.put("notification_count", notif);
        if (hl != null) room.put("highlight_count", hl);
        if (timeline != null) room.put("timeline", timeline);

        JSONObject root = new JSONObject()
            .put("rooms", new JSONObject().put(roomId, room));
        if (receiptContent != null) {
            root.put("extensions", new JSONObject().put("receipts",
                new JSONObject().put("rooms", new JSONObject().put(roomId,
                    new JSONObject().put("type", "m.receipt")
                        .put("content", receiptContent)))));
        }
        return root.toString();
    }

    private static JSONObject receiptContent(String eventId, String receiptType, String userId,
            String threadId) throws Exception {
        JSONObject entry = new JSONObject().put("ts", 1000L);
        if (threadId != null) entry.put("thread_id", threadId);
        return new JSONObject().put(eventId, new JSONObject().put(receiptType,
            new JSONObject().put(userId, entry)));
    }

    @Test
    public void syncV3FilterJsonBuildsRoomScopedFilter() throws Exception {
        JSONObject filter = new JSONObject(PushReadCheck.syncV3FilterJson(
            Arrays.asList("!a:x", "!b:x")));
        JSONObject room = filter.getJSONObject("room");
        assertEquals(2, room.getJSONArray("rooms").length());
        assertEquals(PushReadCheck.SLIDING_TIMELINE_LIMIT,
            room.getJSONObject("timeline").getInt("limit"));
        assertTrue(room.getJSONObject("state").getBoolean("lazy_load_members"));
        assertFalse(room.getBoolean("include_leave"));
    }

    @Test
    public void syncV3RoomUnreadReadsJoinedCounts() throws Exception {
        String zero = new JSONObject().put("rooms", new JSONObject().put("join",
            new JSONObject().put(ROOM, new JSONObject().put("unread_notifications",
                new JSONObject().put("notification_count", 0).put("highlight_count", 0)))))
            .toString();
        assertEquals(Integer.valueOf(0), PushReadCheck.syncV3RoomUnread(zero, ROOM));

        String notif = new JSONObject().put("rooms", new JSONObject().put("join",
            new JSONObject().put(ROOM, new JSONObject().put("unread_notifications",
                new JSONObject().put("notification_count", 3).put("highlight_count", 1)))))
            .toString();
        assertEquals(Integer.valueOf(3), PushReadCheck.syncV3RoomUnread(notif, ROOM));

        String hl = new JSONObject().put("rooms", new JSONObject().put("join",
            new JSONObject().put(ROOM, new JSONObject().put("unread_notifications",
                new JSONObject().put("notification_count", 1).put("highlight_count", 2)))))
            .toString();
        assertEquals(Integer.valueOf(2), PushReadCheck.syncV3RoomUnread(hl, ROOM));

        String invite = new JSONObject().put("rooms", new JSONObject().put("invite",
            new JSONObject().put(ROOM, new JSONObject()))).toString();
        assertNull(PushReadCheck.syncV3RoomUnread(invite, ROOM));
        assertNull(PushReadCheck.syncV3RoomUnread("not json", ROOM));
        assertNull(PushReadCheck.syncV3RoomUnread(null, ROOM));
    }

    @Test
    public void slidingSyncRequestJsonIncludesTimelineAndReceipts() throws Exception {
        JSONObject req = new JSONObject(PushReadCheck.slidingSyncRequestJson(
            "zam-push-check", Collections.singletonList(ROOM)));
        assertEquals("zam-push-check", req.getString("conn_id"));
        assertEquals(30, req.getJSONObject("room_subscriptions")
            .getJSONObject(ROOM).getInt("timeline_limit"));
        JSONObject receipts = req.getJSONObject("extensions").getJSONObject("receipts");
        assertTrue(receipts.getBoolean("enabled"));
        assertEquals(ROOM, receipts.getJSONArray("rooms").getString(0));
    }

    @Test
    public void slidingSyncPositiveCountsAreUnread() throws Exception {
        JSONArray tl = new JSONArray().put(ev("$e1", BOB, "m.room.message", 100, null));
        JSONObject rc = receiptContent("$e1", "m.read", ME, null);
        assertEquals(Boolean.FALSE, PushReadCheck.slidingSyncEventRead(
            slidingResponse(ROOM, 2, 0, tl, rc), ROOM, ME, "$e1", 100, true, null));
        assertEquals(Boolean.FALSE, PushReadCheck.slidingSyncEventRead(
            slidingResponse(ROOM, 0, 1, tl, rc), ROOM, ME, "$e1", 100, true, null));
    }

    @Test
    public void slidingSyncReceiptsWorkWithZeroOrOmittedCounts() throws Exception {
        JSONArray tl = new JSONArray()
            .put(ev("$e1", BOB, "m.room.message", 100, null))
            .put(ev("$e2", BOB, "m.room.message", 200, null))
            .put(ev("$e3", BOB, "m.room.message", 300, null));

        // m.read on $e2 marks $e1 and $e2 read, $e3 unread (works with dummy 0 or omitted counts).
        JSONObject rc = receiptContent("$e2", "m.read", ME, null);
        for (Integer count : Arrays.asList(0, null)) {
            String json = slidingResponse(ROOM, count, count, tl, rc);
            assertEquals(Boolean.TRUE, PushReadCheck.slidingSyncEventRead(
                json, ROOM, ME, "$e1", 100, true, null));
            assertEquals(Boolean.TRUE, PushReadCheck.slidingSyncEventRead(
                json, ROOM, ME, "$e2", 200, true, null));
            assertEquals(Boolean.FALSE, PushReadCheck.slidingSyncEventRead(
                json, ROOM, ME, "$e3", 300, true, null));
        }

        // m.read.private works identically.
        JSONObject priv = receiptContent("$e2", "m.read.private", ME, "main");
        String privJson = slidingResponse(ROOM, 0, 0, tl, priv);
        assertEquals(Boolean.TRUE, PushReadCheck.slidingSyncEventRead(
            privJson, ROOM, ME, "$e1", 100, true, null));
        assertEquals(Boolean.FALSE, PushReadCheck.slidingSyncEventRead(
            privJson, ROOM, ME, "$e3", 300, true, null));
    }

    @Test
    public void slidingSyncThreadsAreIsolatedUnlessUnthreaded() throws Exception {
        JSONArray tl = new JSONArray()
            .put(ev("$main1", BOB, "m.room.message", 100, null))
            .put(ev("$t1", BOB, "m.room.message", 200, "$root"))
            .put(ev("$main2", BOB, "m.room.message", 300, null));

        // Reading main2 with thread_id="main" does NOT mark thread $t1 read.
        String mainRead = slidingResponse(ROOM, 0, 0, tl,
            receiptContent("$main2", "m.read", ME, "main"));
        assertEquals(Boolean.TRUE, PushReadCheck.slidingSyncEventRead(
            mainRead, ROOM, ME, "$main1", 100, true, null));
        assertEquals(Boolean.FALSE, PushReadCheck.slidingSyncEventRead(
            mainRead, ROOM, ME, "$t1", 200, true, "$root"));

        // Reading $t1 with thread_id="$root" does NOT mark $main1 read.
        String threadRead = slidingResponse(ROOM, 0, 0, tl,
            receiptContent("$t1", "m.read", ME, "$root"));
        assertEquals(Boolean.FALSE, PushReadCheck.slidingSyncEventRead(
            threadRead, ROOM, ME, "$main1", 100, true, null));
        assertEquals(Boolean.TRUE, PushReadCheck.slidingSyncEventRead(
            threadRead, ROOM, ME, "$t1", 200, true, "$root"));

        // Unthreaded receipt (no thread_id) on $main2 covers both main and earlier thread events.
        String unthreaded = slidingResponse(ROOM, 0, 0, tl,
            receiptContent("$main2", "m.read", ME, null));
        assertEquals(Boolean.TRUE, PushReadCheck.slidingSyncEventRead(
            unthreaded, ROOM, ME, "$t1", 200, true, "$root"));
    }

    @Test
    public void slidingSyncOwnReplyMarksEarlierReadUnlikeReaction() throws Exception {
        JSONArray tlReaction = new JSONArray()
            .put(ev("$e1", BOB, "m.room.message", 100, null))
            .put(ev("$r1", ME, "m.reaction", 200, null));
        assertEquals(Boolean.FALSE, PushReadCheck.slidingSyncEventRead(
            slidingResponse(ROOM, 0, 0, tlReaction, null),
            ROOM, ME, "$e1", 100, true, null));

        JSONArray tlMsg = new JSONArray()
            .put(ev("$e1", BOB, "m.room.message", 100, null))
            .put(ev("$t1", ME, "m.room.message", 150, "$root"))
            .put(ev("$m1", ME, "m.room.message", 200, null));
        String json = slidingResponse(ROOM, 0, 0, tlMsg, null);
        // Own main-timeline message marks earlier main message read.
        assertEquals(Boolean.TRUE, PushReadCheck.slidingSyncEventRead(
            json, ROOM, ME, "$e1", 100, true, null));
        // Own message in a different thread does not mark main-timeline message read.
        JSONArray tlOnlyThread = new JSONArray()
            .put(ev("$e1", BOB, "m.room.message", 100, null))
            .put(ev("$t1", ME, "m.room.message", 150, "$root"));
        assertEquals(Boolean.FALSE, PushReadCheck.slidingSyncEventRead(
            slidingResponse(ROOM, 0, 0, tlOnlyThread, null),
            ROOM, ME, "$e1", 100, true, null));
    }

    @Test
    public void slidingSyncOlderThanTailRequiresOlderTimestamp() throws Exception {
        JSONArray tl = new JSONArray()
            .put(ev("$newer1", BOB, "m.room.message", 500, null))
            .put(ev("$newer2", BOB, "m.room.message", 600, null));

        String json = slidingResponse(ROOM, 0, 0, tl,
            receiptContent("$newer2", "m.read", ME, "main"));

        // Older than oldestTs (200 < 500) and thread matches -> read.
        assertEquals(Boolean.TRUE, PushReadCheck.slidingSyncEventRead(
            json, ROOM, ME, "$old", 200, true, null));
        // Pre-enrichment (eventTs == 0) or newer (700 >= 500) -> NOT read.
        assertEquals(Boolean.FALSE, PushReadCheck.slidingSyncEventRead(
            json, ROOM, ME, "$unlisted", 0, false, null));
        assertEquals(Boolean.FALSE, PushReadCheck.slidingSyncEventRead(
            json, ROOM, ME, "$brandNew", 700, true, null));
        // Pre-enrichment without threadKnown requires unthreaded receipt when event is older.
        assertEquals(Boolean.FALSE, PushReadCheck.slidingSyncEventRead(
            json, ROOM, ME, "$oldUnknownThread", 200, false, null));
        String unthreaded = slidingResponse(ROOM, 0, 0, tl,
            receiptContent("$newer2", "m.read", ME, null));
        assertEquals(Boolean.TRUE, PushReadCheck.slidingSyncEventRead(
            unthreaded, ROOM, ME, "$oldUnknownThread", 200, false, null));
    }

    @Test
    public void slidingSyncNotificationReadChecksAllLinesAndLegacyFallback() throws Exception {
        JSONArray tl = new JSONArray()
            .put(ev("$e1", BOB, "m.room.message", 100, null))
            .put(ev("$e2", BOB, "m.room.message", 200, null));
        String partial = slidingResponse(ROOM, 0, 0, tl,
            receiptContent("$e1", "m.read", ME, "main"));
        assertFalse(PushReadCheck.slidingSyncNotificationRead(
            partial, ROOM, ME, Arrays.asList("$e1", "$e2"), 200));
        assertTrue(PushReadCheck.slidingSyncNotificationRead(
            partial, ROOM, ME, Collections.singletonList("$e1"), 100));

        // Legacy notification with no event ids checks the newest timeline event.
        assertFalse(PushReadCheck.slidingSyncNotificationRead(
            partial, ROOM, ME, Collections.emptyList(), 0));
        String allRead = slidingResponse(ROOM, 0, 0, tl,
            receiptContent("$e2", "m.read", ME, "main"));
        assertTrue(PushReadCheck.slidingSyncNotificationRead(
            allRead, ROOM, ME, Collections.emptyList(), 0));
    }

    @Test
    public void unreadableResponsesReturnNullOrFalseSafely() {
        assertNull(PushReadCheck.slidingSyncEventRead(null, ROOM, ME, "$1", 0, false, null));
        assertNull(PushReadCheck.slidingSyncEventRead("bad", ROOM, ME, "$1", 0, false, null));
        assertNull(PushReadCheck.slidingSyncEventRead("{}", ROOM, ME, "$1", 0, false, null));
        assertFalse(PushReadCheck.slidingSyncNotificationRead("{}", ROOM, ME, null, 0));
    }

    @Test
    public void redactedEventIdsReadsSlidingTimeline() throws Exception {
        JSONArray timeline = new JSONArray()
            .put(new JSONObject().put("event_id", "$a").put("type", "m.room.message"))
            .put(new JSONObject().put("event_id", "$r1").put("type", "m.room.redaction")
                .put("redacts", "$b"))
            .put(new JSONObject().put("event_id", "$r2").put("type", "m.room.redaction")
                .put("content", new JSONObject().put("redacts", "$c")))
            .put(new JSONObject().put("event_id", "$d").put("type", "m.room.message")
                .put("unsigned", new JSONObject().put("redacted_because",
                    new JSONObject().put("event_id", "$r3"))))
            .put(new JSONObject().put("event_id", "$e").put("type", "m.room.message")
                .put("unsigned", new JSONObject().put("age", 5)));
        String json = new JSONObject().put("rooms",
            new JSONObject().put(ROOM, new JSONObject().put("timeline", timeline)))
            .toString();
        assertEquals(new java.util.HashSet<>(Arrays.asList("$b", "$c", "$d")),
            new java.util.HashSet<>(PushReadCheck.redactedEventIds(json, ROOM)));
        assertEquals(3, PushReadCheck.redactedEventIds(json, ROOM).size());
    }

    @Test
    public void redactedEventIdsReadsClassicTimeline() throws Exception {
        JSONArray events = new JSONArray()
            .put(new JSONObject().put("event_id", "$r").put("type", "m.room.redaction")
                .put("redacts", "$x"))
            .put(new JSONObject().put("event_id", "$y").put("type", "m.room.message")
                .put("unsigned", new JSONObject().put("redacted_because",
                    new JSONObject().put("event_id", "$r2"))));
        String json = new JSONObject().put("rooms", new JSONObject().put("join",
            new JSONObject().put(ROOM, new JSONObject().put("timeline",
                new JSONObject().put("events", events)))))
            .toString();
        assertEquals(Arrays.asList("$x", "$y"),
            new java.util.ArrayList<>(PushReadCheck.redactedEventIds(json, ROOM)));
    }

    @Test
    public void redactedEventIdsEmptyForMissingRoomOrGarbage() {
        String other = "{\"rooms\":{\"!other:x\":{\"timeline\":[{\"event_id\":\"$a\","
            + "\"type\":\"m.room.redaction\",\"redacts\":\"$b\"}]}}}";
        assertTrue(PushReadCheck.redactedEventIds(other, ROOM).isEmpty());
        assertTrue(PushReadCheck.redactedEventIds(null, ROOM).isEmpty());
        assertTrue(PushReadCheck.redactedEventIds("bad", ROOM).isEmpty());
        assertTrue(PushReadCheck.redactedEventIds("{}", ROOM).isEmpty());
        assertTrue(PushReadCheck.redactedEventIds("{\"rooms\":[]}", ROOM).isEmpty());
        assertTrue(PushReadCheck.redactedEventIds("{\"rooms\":{\"" + ROOM
            + "\":{\"timeline\":[{\"type\":\"m.room.redaction\",\"redacts\":\"\"}]}}}", ROOM)
            .isEmpty());
        assertTrue(PushReadCheck.redactedEventIds(
            "{\"rooms\":{\"" + ROOM + "\":{\"timeline\":[\"junk\", 3]}}}", null).isEmpty());
    }
}
