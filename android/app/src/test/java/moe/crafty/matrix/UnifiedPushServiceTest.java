package moe.crafty.matrix;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertTrue;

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
}
