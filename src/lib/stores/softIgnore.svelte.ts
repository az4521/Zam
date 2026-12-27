// Soft-ignored users (MSC4584, utils/softIgnore.ts), and the one answer the UI
// needs about a sender: whether to collapse what they wrote, and why.
import {
    fetchSoftIgnoreContent,
    getSoftIgnoreContent,
    onAccountData,
    onSyncPrepared,
    setSoftIgnoreContent,
    syncSoftIgnorePushRules,
} from "$lib/matrix/client";
import { t } from "$lib/i18n";
import { auth } from "$lib/stores/auth.svelte";
import { ignoredUsersState } from "$lib/stores/ignoredUsers.svelte";
import { shouldHideMessage } from "$lib/utils/ignoredUsers";
import {
    SOFT_IGNORE_TYPE,
    expiryTimerDelay,
    ignoreExpiresAt,
    isUserSoftIgnored,
    nextIgnoreExpiry,
    parseSoftIgnore,
    withExpiredIgnores,
    withSoftIgnoreEnabled,
    withUserIgnored,
    withUserIgnoredUntil,
    withoutIgnoredRoom,
    withoutIgnoredServer,
} from "$lib/utils/softIgnore";

let content = $state.raw<unknown>(undefined);
const config = $derived(parseSoftIgnore(content));

export function softIgnoreConfig() {
    return config;
}

export function isUserIgnored(userId: string): boolean {
    return userId !== auth.userId && isUserSoftIgnored(config, userId);
}

/**
 * When `userId`'s temporary ignore ends (epoch ms), or null when it is
 * indefinite or they are not ignored. Reactive.
 */
export function ignoreUntil(userId: string): number | null {
    return ignoreExpiresAt(content, userId);
}

// One timer for the nearest end time, re-armed on every change to the config
// (and on each sync, resume and start). Retried after a failed write.
const RETRY_MS = 60_000;
let expiryTimer: ReturnType<typeof setTimeout> | undefined;

function armExpiry(at?: number): void {
    clearTimeout(expiryTimer);
    expiryTimer = undefined;
    const due = at ?? nextIgnoreExpiry(content);
    if (due === null || due === undefined) return;
    expiryTimer = setTimeout(
        () => {
            expiryTimer = undefined;
            void sweepExpired();
        },
        expiryTimerDelay(due, Date.now()),
    );
}

/**
 * Remove every temporary ignore that has ended. Writes only when one has, so
 * it is cheap to call often, and removing an entry another device already
 * removed is a no-op. The push rules follow the config as it does for any
 * other change.
 */
export async function expireTempIgnores(): Promise<void> {
    // No account data yet: nothing to expire, and no fetch to make.
    if (content === undefined) return;
    if (withExpiredIgnores(content, Date.now()) === content) return;
    await change((c) => withExpiredIgnores(c, Date.now()));
    void syncSoftIgnorePushRules();
}

async function sweepExpired(): Promise<void> {
    if (content === undefined) return;
    const due = nextIgnoreExpiry(content);
    if (due !== null && due > Date.now()) {
        armExpiry(due);
        return;
    }
    try {
        await expireTempIgnores();
    } catch (e) {
        console.warn("[soft ignore] couldn't end a temporary ignore", e);
        armExpiry(Date.now() + RETRY_MS);
    }
}

/** Why `senderId`'s messages are collapsed, or null when they aren't. */
export function hiddenSender(
    senderId: string | null | undefined,
): "blocked" | "ignored" | null {
    if (shouldHideMessage(senderId, ignoredUsersState.userIds, auth.userId))
        return "blocked";
    return senderId && isUserIgnored(senderId) ? "ignored" : null;
}

/** What stands in for a hidden sender's text, or null to show the text. */
export function hiddenSenderText(
    senderId: string | null | undefined,
): string | null {
    const why = hiddenSender(senderId);
    if (!why) return null;
    return why === "blocked"
        ? t("messageArea.messageFromABlockedUser")
        : t("ignoredUsers.messageFrom");
}

// Each change edits the content the one before it left, so quick edits in a
// row can't undo each other.
let writes: Promise<unknown> = Promise.resolve();

function change(edit: (current: unknown) => unknown): Promise<void> {
    const run = writes.then(async () => {
        const previous = content ?? (await fetchSoftIgnoreContent());
        const next = edit(previous);
        // An edit that changes nothing (same object back) writes nothing.
        if (next === previous) return;
        content = next;
        armExpiry();
        try {
            await setSoftIgnoreContent(next as Record<string, unknown>);
        } catch (e) {
            if (content === next) {
                content = previous;
                armExpiry();
            }
            throw e;
        }
    });
    writes = run.catch(() => {});
    return run;
}

/**
 * Ignore someone, or stop. With `until` (epoch ms) the ignore ends then;
 * without it, it lasts until turned off. Shown at once, undone if the server
 * refuses.
 */
export function setUserIgnored(
    userId: string,
    ignored: boolean,
    until?: number,
): Promise<void> {
    return change((c) =>
        ignored && until !== undefined
            ? withUserIgnoredUntil(c, userId, until)
            : withUserIgnored(c, userId, ignored),
    );
}

export function setSoftIgnoreEnabled(enabled: boolean): Promise<void> {
    return change((c) => withSoftIgnoreEnabled(c, enabled));
}

export function unignoreRoom(roomId: string): Promise<void> {
    return change((c) => withoutIgnoredRoom(c, roomId));
}

export function unignoreServer(server: string): Promise<void> {
    return change((c) => withoutIgnoredServer(c, server));
}

/**
 * Follow the account data. `onChange` runs whenever the rooms and invites it
 * hides may have changed. Returns a cleanup function.
 */
export function initSoftIgnore(onChange: () => void): () => void {
    const load = () => {
        content = getSoftIgnoreContent();
        armExpiry();
    };
    load();
    // Account data may already be here (the store is set up after the first
    // sync), so check at start too.
    void sweepExpired();
    const apply = () => {
        load();
        onChange();
        // Another client may have made the change, so the rules follow it here.
        void syncSoftIgnorePushRules();
        // Ends anything that ran out while Zam was closed or asleep.
        void sweepExpired();
    };
    const unsubSync = onSyncPrepared(apply);
    const unsubAccount = onAccountData((type) => {
        if (type === SOFT_IGNORE_TYPE) apply();
    });
    // A timer does not fire during sleep, so check again when the page is back.
    const onResume = () => {
        if (
            typeof document === "undefined" ||
            document.visibilityState === "visible"
        )
            void sweepExpired();
    };
    const hasDocument = typeof document !== "undefined";
    if (hasDocument) document.addEventListener("visibilitychange", onResume);
    if (typeof window !== "undefined")
        window.addEventListener("focus", onResume);
    // The first sweep runs on the first sync, once account data has arrived.
    return () => {
        unsubSync();
        unsubAccount();
        clearTimeout(expiryTimer);
        expiryTimer = undefined;
        if (hasDocument)
            document.removeEventListener("visibilitychange", onResume);
        if (typeof window !== "undefined")
            window.removeEventListener("focus", onResume);
    };
}
