package moe.crafty.matrix;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.json.JSONObject;
import org.junit.Test;

import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class UnifiedPushServiceTest {

    private static final String ME = "@me:example.org";
    private static final String ALT = "@alt:example.org";

    @Test
    public void accountsAreStoredApart() {
        assertEquals("endpoint", UnifiedPushService.key("endpoint", UnifiedPushService.SHARED_INSTANCE));
        assertNotEquals(UnifiedPushService.key("endpoint", ME), UnifiedPushService.key("endpoint", ALT));
    }

    @Test
    public void readsTheAccountAndCountOfAFlatPush() throws Exception {
        JSONObject flat = new JSONObject(
            "{\"room_id\":\"!r\",\"event_id\":\"$e\",\"unread\":2,\"zam_tag\":\"0123456789abcdef\"}");
        assertEquals("tag:0123456789abcdef", UnifiedPushService.accountOf(flat));
        assertEquals("2", UnifiedPushService.unreadOf(flat, true));
        JSONObject nested = new JSONObject("{\"counts\":{\"unread\":0},\"devices\":[{\"data\":"
            + "{\"default_payload\":{\"zam_tag\":\"0123456789abcdef\"}}}]}");
        assertEquals("tag:0123456789abcdef", UnifiedPushService.accountOf(nested));
        assertEquals("0", UnifiedPushService.unreadOf(nested, false));
    }

    @Test
    public void aFlatCountOfZeroDoesNotHideAMessage() throws Exception {
        JSONObject n = new JSONObject("{\"unread\":0}");
        assertNull(UnifiedPushService.unreadOf(n, true));
        assertEquals("0", UnifiedPushService.unreadOf(n, false));
    }

    @Test
    public void theSharedOneStaysUntilEveryAccountHasMoved() {
        Set<String> signedIn = new HashSet<>(List.of(ME, ALT));
        Map<String, Object> stored = new HashMap<>();
        stored.put("endpoint", "https://p.example/shared");
        assertFalse(UnifiedPushService.allMoved(Collections.emptySet(), stored));
        assertFalse(UnifiedPushService.allMoved(signedIn, stored));
        stored.put(UnifiedPushService.key("endpoint", ME), "https://p.example/me");
        assertFalse(UnifiedPushService.allMoved(signedIn, stored));
        stored.put(UnifiedPushService.key("endpoint", ALT), "https://p.example/alt");
        assertTrue(UnifiedPushService.allMoved(signedIn, stored));
    }

    @Test
    public void asksGoogleForNoGateway() {
        assertEquals(UnifiedPushService.FALLBACK_GATEWAY,
            UnifiedPushService.discoverGateway("https://fcm.googleapis.com/fcm/send/a:b", ME));
        assertFalse(UnifiedPushService.isFcm("https://fcm.googleapis.com.example.org/x"));
    }

    @Test
    public void onlyAnUrgentTestPushIsGoodEnough() {
        assertEquals("ok", WebPushTest.verdict(1));
        assertEquals("slow", WebPushTest.verdict(2));
        // Firebase never said.
        assertEquals("slow", WebPushTest.verdict(-1));
    }

    @Test
    public void testPushesAreToldFromMessages() {
        assertFalse(WebPushTest.arrived(null));
        assertTrue(WebPushTest.arrived("nobody waits for this one"));
    }

    @Test
    public void testPushRefusedByGoogle() {
        assertTrue(WebPushTest.refused("{\"rejected\": [\"KEY\"]}"));
        assertFalse(WebPushTest.refused("{\"rejected\": []}"));
        assertFalse(WebPushTest.refused("not json"));
    }
}
