import {
    LEGACY_RECENT_EMOJI_TYPE,
    RECENT_EMOJI_TYPE,
    clearLegacyRecentEmoji,
    fetchPrivateAccountDataFromServer,
    getCustomEmojis,
    loadRecentEmoji,
    onAccountData,
    onLiveSyncDelivered,
    onSyncPrepared,
    persistRecentEmoji,
} from "$lib/matrix/client";
import {
    cleanRecentEntries,
    parseLegacyRecent,
    shownRecentEmoji,
    withLegacyRecent,
    withRecentUses,
    type RecentEmoji,
    type RecentEntry,
} from "$lib/utils/recentEmoji";

export type { RecentEmoji };

/** Quiet time before the list is written, so a burst of reactions is one
 *  account-data write rather than one per emoji. */
const WRITE_DELAY_MS = 2000;

class RecentEmojiState {
    items = $state.raw<RecentEmoji[]>([]);
}

export const recentEmojiState = new RecentEmojiState();

/** The account's list as last seen. */
let entries: RecentEntry[] = [];
/** What is left of Zam's old list (LEGACY_RECENT_EMOJI_TYPE). */
let legacy: RecentEmoji[] = [];
/** Uses not written yet, the latest last. They stay until a write succeeds. */
let pending: RecentEmoji[] = [];
let writeTimer: ReturnType<typeof setTimeout> | null = null;
/** Writes run one at a time, as each starts from the server's copy. */
let queue: Promise<void> = Promise.resolve();
/** Changes when the account does, so a late write is dropped. */
let session = 0;
/** Sync has delivered the account's data, so `entries` is no old cache. */
let live = false;

function customEmojiNames(): (mxc: string) => string | undefined {
    let names: Map<string, string> | null = null;
    return (mxc) => {
        names ??= new Map(
            getCustomEmojis().map((e) => [e.mxcUrl, e.shortcode]),
        );
        return names.get(mxc);
    };
}

function refresh(): void {
    recentEmojiState.items = shownRecentEmoji(
        withRecentUses(withLegacyRecent(entries, legacy), pending),
        customEmojiNames(),
    );
}

function loadFromAccount(): void {
    entries = cleanRecentEntries(loadRecentEmoji(RECENT_EMOJI_TYPE));
    legacy = parseLegacyRecent(loadRecentEmoji(LEGACY_RECENT_EMOJI_TYPE));
    refresh();
}

function clearTimer(): void {
    if (writeTimer !== null) clearTimeout(writeTimer);
    writeTimer = null;
}

/** Note that an emoji was just used: it moves to the front of the list. */
export function recordRecentEmoji(item: RecentEmoji): void {
    pending = [...pending, item];
    refresh();
    clearTimer();
    writeTimer = setTimeout(() => {
        writeTimer = null;
        void sync();
    }, WRITE_DELAY_MS);
}

/**
 * Adds the pending uses, and what Zam's old list still holds, to the list on
 * the server. It is read first: other devices and clients write it too, and a
 * stale copy would undo their uses. Nothing is written when it can't be read.
 */
function sync(): Promise<void> {
    const mine = session;
    queue = queue.then(async () => {
        if (mine !== session) return;
        try {
            const [content, old] = await Promise.all([
                fetchPrivateAccountDataFromServer(RECENT_EMOJI_TYPE),
                fetchPrivateAccountDataFromServer(LEGACY_RECENT_EMOJI_TYPE),
            ]);
            if (mine !== session) return;
            const uses = pending;
            const toMove = parseLegacyRecent(old);
            if (uses.length > 0 || toMove.length > 0) {
                const next = withRecentUses(
                    withLegacyRecent(cleanRecentEntries(content), toMove),
                    uses,
                );
                await persistRecentEmoji({
                    ...(content ?? {}),
                    recent_emoji: next,
                });
                if (mine !== session) return;
                entries = next;
                pending = pending.filter((item) => !uses.includes(item));
            }
            if (toMove.length > 0) {
                await clearLegacyRecentEmoji();
                if (mine !== session) return;
            }
            legacy = [];
            refresh();
        } catch (err) {
            // Not worth a toast: the list still works on this device, and the
            // next use writes it again.
            console.error("Failed to sync recently used emoji", err);
        }
    });
    return queue;
}

/** Writes what is pending at once, from the local copy: the page is going away
 *  and there is no time to ask the server first. Not before sync has delivered
 *  that copy, or it would replace the account's list with a few new uses. */
function flushNow(): void {
    if (writeTimer === null || !live) return;
    clearTimer();
    const mine = session;
    const uses = pending;
    const next = withRecentUses(entries, uses);
    persistRecentEmoji({
        ...(loadRecentEmoji(RECENT_EMOJI_TYPE) ?? {}),
        recent_emoji: next,
    })
        .then(() => {
            if (mine !== session) return;
            entries = next;
            pending = pending.filter((item) => !uses.includes(item));
            refresh();
        })
        .catch((err) => {
            console.error("Failed to sync recently used emoji", err);
        });
}

// Call once on app mount. Returns a cleanup function.
export function initRecentEmoji(): () => void {
    session++;
    pending = [];
    live = false;
    clearTimer();
    // Load now in case sync already completed, and again on PREPARED in case
    // this ran before the first sync finished.
    loadFromAccount();
    const unsubSync = onSyncPrepared(loadFromAccount);
    // Zam's old list moves over once the server can be asked. A device still
    // on an older Zam writes it again, which moves that too.
    const moveLegacy = () => {
        if (live && legacy.length > 0) void sync();
    };
    const unsubLive = onLiveSyncDelivered(() => {
        if (live) return;
        live = true;
        loadFromAccount();
        moveLegacy();
    });
    const unsubAccount = onAccountData((type) => {
        if (type !== RECENT_EMOJI_TYPE && type !== LEGACY_RECENT_EMOJI_TYPE)
            return;
        loadFromAccount();
        if (type === LEGACY_RECENT_EMOJI_TYPE) moveLegacy();
    });
    window.addEventListener("pagehide", flushNow);
    return () => {
        unsubSync();
        unsubLive();
        unsubAccount();
        window.removeEventListener("pagehide", flushNow);
        flushNow();
        clearTimer();
        session++;
    };
}
