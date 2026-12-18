package moe.crafty.matrix;

/**
 * Pure thread-safe single-slot store for a pending Android notification tap.
 *
 * MainActivity stores the tap here before the WebView or JS hooks may be ready,
 * so a cold start, process-kill recreate, or background-release reload can read
 * or claim it without racing a timed evaluateJavascript call.
 *
 * Kept free of Android framework imports so it runs under :app:testDebugUnitTest.
 */
final class PendingNotificationTap {

    /** Matches PENDING_ROUTE_TTL_MS in pendingNotificationRoute.ts (10 minutes). */
    static final long TTL_MS = 10L * 60L * 1000L;

    static final class Entry {
        final long id;
        final String action;
        final String roomId;
        final String userId;
        final String eventId;
        final boolean joinCall;
        final String replyText;
        final boolean replyDraft;
        final boolean acceptInvite;
        final long createdAtMs;

        Entry(
            long id,
            String action,
            String roomId,
            String userId,
            String eventId,
            boolean joinCall,
            String replyText,
            boolean replyDraft,
            boolean acceptInvite,
            long createdAtMs
        ) {
            this.id = id;
            this.action = action;
            this.roomId = roomId;
            this.userId = userId;
            this.eventId = eventId;
            this.joinCall = joinCall;
            this.replyText = replyText;
            this.replyDraft = replyDraft;
            this.acceptInvite = acceptInvite;
            this.createdAtMs = createdAtMs;
        }
    }

    private long nextId = 1L;
    private Entry current = null;

    private static boolean isExpired(Entry entry, long nowMs) {
        return nowMs - entry.createdAtMs > TTL_MS || entry.createdAtMs > nowMs + TTL_MS;
    }

    synchronized Entry set(
        String action,
        String roomId,
        String userId,
        String eventId,
        boolean joinCall,
        String replyText,
        boolean replyDraft,
        boolean acceptInvite,
        long nowMs
    ) {
        long id = nextId++;
        current = new Entry(
            id,
            action,
            roomId,
            userId,
            eventId,
            joinCall,
            replyText,
            replyDraft,
            acceptInvite,
            nowMs
        );
        return current;
    }

    synchronized Entry peek(long nowMs) {
        if (current == null) return null;
        if (isExpired(current, nowMs)) {
            current = null;
            return null;
        }
        return current;
    }

    synchronized Entry take(Long expectedId, long nowMs) {
        if (current == null) return null;
        if (isExpired(current, nowMs)) {
            current = null;
            return null;
        }
        if (expectedId != null && current.id != expectedId.longValue()) {
            return null;
        }
        Entry out = current;
        current = null;
        return out;
    }

    synchronized boolean isPending(long id, long nowMs) {
        if (current == null) return false;
        if (isExpired(current, nowMs)) {
            current = null;
            return false;
        }
        return current.id == id;
    }

    synchronized void clear(Long expectedId) {
        if (current == null) return;
        if (expectedId == null || current.id == expectedId.longValue()) {
            current = null;
        }
    }
}
