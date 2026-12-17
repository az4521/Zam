package moe.crafty.matrix;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

/** Runs on the development JVM (./gradlew :app:testDebugUnitTest). */
public class PushReadCheckTest {

    private static String entry(String room, String event, Object read) {
        return "{\"room_id\":\"" + room + "\",\"event\":{\"event_id\":\"" + event
            + "\"},\"read\":" + read + ",\"actions\":[\"notify\"],\"ts\":1}";
    }

    private static String page(String... entries) {
        return "{\"notifications\":[" + String.join(",", entries) + "]}";
    }

    @Test
    public void eventEntryDecides() {
        String json = page(entry("!a", "$new", false), entry("!a", "$old", true));
        assertEquals(Boolean.FALSE, PushReadCheck.notificationsSayRead(json, "!a", "$new"));
        assertEquals(Boolean.TRUE, PushReadCheck.notificationsSayRead(json, "!a", "$old"));
    }

    @Test
    public void unlistedEventIsUnknownEvenWhenTheRoomsOlderEntriesAreRead() {
        String json = page(entry("!a", "$old", true));
        assertNull(PushReadCheck.notificationsSayRead(json, "!a", "$new"));
    }

    @Test
    public void roomLevelWithoutAnEvent() {
        assertEquals(Boolean.TRUE, PushReadCheck.notificationsSayRead(
            page(entry("!a", "$1", true), entry("!b", "$2", false)), "!a", null));
        assertEquals(Boolean.FALSE, PushReadCheck.notificationsSayRead(
            page(entry("!a", "$1", true), entry("!a", "$2", false)), "!a", null));
        assertNull(PushReadCheck.notificationsSayRead(page(entry("!b", "$2", true)), "!a", null));
    }

    @Test
    public void unreadableBodiesAreUnknown() {
        assertNull(PushReadCheck.notificationsSayRead(null, "!a", "$1"));
        assertNull(PushReadCheck.notificationsSayRead("not json", "!a", "$1"));
        assertNull(PushReadCheck.notificationsSayRead("{}", "!a", "$1"));
        assertNull(PushReadCheck.notificationsSayRead(page(entry("!a", "$1", "\"yes\"")), "!a", "$1"));
    }
}
