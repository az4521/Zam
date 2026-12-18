package moe.crafty.matrix;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

/** Runs on the development JVM (./gradlew :app:testDebugUnitTest). */
public class PendingNotificationTapTest {

    @Test
    public void setAssignsMonotonicIdsAndReplacesPreviousTap() {
        PendingNotificationTap slot = new PendingNotificationTap();
        PendingNotificationTap.Entry first = slot.set(
            "open", "!r1:hs", "@a:hs", "$e1", false, null, false, false, 1000L
        );
        PendingNotificationTap.Entry second = slot.set(
            "open", "!r2:hs", "@b:hs", "$e2", true, null, false, false, 2000L
        );
        assertEquals(1L, first.id);
        assertEquals(2L, second.id);
        assertFalse(slot.isPending(first.id, 2000L));
        assertTrue(slot.isPending(second.id, 2000L));
        assertEquals("!r2:hs", slot.peek(2000L).roomId);
    }

    @Test
    public void peekDoesNotConsumeAndExpiresAfterTtl() {
        PendingNotificationTap slot = new PendingNotificationTap();
        PendingNotificationTap.Entry entry = slot.set(
            "open", "!r:hs", "@b:hs", "$e", false, null, false, false, 1000L
        );
        assertNotNull(slot.peek(1000L + PendingNotificationTap.TTL_MS));
        assertTrue(slot.isPending(entry.id, 1000L + PendingNotificationTap.TTL_MS));
        assertNull(slot.peek(1000L + PendingNotificationTap.TTL_MS + 1L));
        assertFalse(slot.isPending(entry.id, 1000L + PendingNotificationTap.TTL_MS + 1L));
        assertNull(slot.peek(1000L));
    }

    @Test
    public void takeConsumesOnceWithNullOrMatchingId() {
        PendingNotificationTap slot = new PendingNotificationTap();
        slot.set("open", "!r1:hs", "@a:hs", null, false, null, false, false, 1000L);
        PendingNotificationTap.Entry first = slot.take(null, 2000L);
        assertNotNull(first);
        assertEquals("!r1:hs", first.roomId);
        assertNull(slot.take(null, 2000L));

        PendingNotificationTap.Entry second = slot.set(
            "reply", "!r2:hs", "@b:hs", "$e2", false, "hi", true, false, 3000L
        );
        assertTrue(slot.isPending(second.id, 3000L));
        PendingNotificationTap.Entry taken = slot.take(second.id, 4000L);
        assertNotNull(taken);
        assertEquals("reply", taken.action);
        assertEquals("hi", taken.replyText);
        assertTrue(taken.replyDraft);
        assertFalse(slot.isPending(second.id, 4000L));
        assertNull(slot.take(second.id, 4000L));
    }

    @Test
    public void takeWithWrongIdLeavesNewerTapUntouched() {
        PendingNotificationTap slot = new PendingNotificationTap();
        PendingNotificationTap.Entry first = slot.set(
            "open", "!r1:hs", "@a:hs", null, false, null, false, false, 1000L
        );
        PendingNotificationTap.Entry second = slot.set(
            "invite", "!r2:hs", "@b:hs", null, false, null, false, true, 2000L
        );
        assertNull(slot.take(first.id, 2500L));
        assertTrue(slot.isPending(second.id, 2500L));
        PendingNotificationTap.Entry taken = slot.take(second.id, 2500L);
        assertNotNull(taken);
        assertEquals(second.id, taken.id);
        assertTrue(taken.acceptInvite);
    }

    @Test
    public void clearRespectsExpectedId() {
        PendingNotificationTap slot = new PendingNotificationTap();
        PendingNotificationTap.Entry first = slot.set(
            "open", "!r1:hs", "@a:hs", null, false, null, false, false, 1000L
        );
        PendingNotificationTap.Entry second = slot.set(
            "open", "!r2:hs", "@b:hs", null, false, null, false, false, 2000L
        );
        slot.clear(first.id);
        assertTrue(slot.isPending(second.id, 2000L));
        slot.clear(second.id);
        assertNull(slot.peek(2000L));

        slot.set("markread", "!r3:hs", "@c:hs", "$e3", false, null, false, false, 3000L);
        slot.clear(null);
        assertNull(slot.peek(3000L));
    }
}
