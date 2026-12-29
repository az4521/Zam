// Notifications for the accounts signed in here that are NOT the active one,
// while the app is open (desktop, and browsers without web push: there the
// service worker covers them). Only the active account runs a client, so each
// other account polls the server's own notification list instead. Where the
// desktop app gets pushes, they are shown as they arrive: sooner, and also when
// the server's list lacks the message. The two share the list of shown events.
//
// Deliberately not /sync: a sync for another account's device would consume
// its to-device messages (room keys among them), which its own session then
// never receives, and messages it should read stop decrypting. GET
// /notifications touches nothing; the decryptor below fetches pending room
// keys without acknowledging them, as the push decryptors do.

import { accountFetch } from "$lib/accountFetch";
import { refreshInactiveAccount } from "$lib/inactiveAccountTokens";
import { decryptHeadless } from "$lib/pushDecryptHeadless";
import {
    isLoudNotification,
    parsePushedEvent,
    pickNewNotifications,
    type ServerNotification,
} from "$lib/utils/accountNotifications";
import {
    createBoundedIdSet,
    isTooOldToAlert,
    type BoundedIdSet,
} from "$lib/utils/notifyDecrypted";
import type { StoredAccount } from "$lib/utils/accounts";
import { isCustomNotifyType } from "$lib/utils/customEventNotify";
import { isMentionOfUser } from "$lib/utils/encryptedMentions";
import { quotedText, replyTargetId } from "$lib/utils/replyQuote";
import { quoteLabels } from "$lib/utils/quoteLabels";

export interface AccountNotice {
    /** The account it belongs to: tapping it switches to this account. */
    userId: string;
    roomId: string;
    eventId: string;
    /** Room name, or the sender's for a nameless room. */
    title: string;
    sender: string;
    /** Message text; empty when it could not be read (still encrypted). */
    body: string;
    loud: boolean;
    /** What it replies to; `sender` is null for the account itself. */
    quote?: { sender: string | null; text: string };
    /** A custom event type (a widget's update), not a message. */
    custom?: boolean;
}

export interface InactiveAccountNotifierOptions {
    accounts: () => readonly StoredAccount[];
    activeUserId: () => string | null;
    post: (notice: AccountNotice) => void;
    /** Subscribe to the pushes that reach the running app, as JSON. */
    onPush?: (cb: (message: string) => void) => () => void;
    /** Between two polls of one account. */
    intervalMs?: number;
}

const POLL_INTERVAL_MS = 30_000;
const MAX_BACKOFF_MS = 5 * 60_000;
const REQUEST_TIMEOUT_MS = 15_000;
const ROOM_NAME_TTL_MS = 10 * 60_000;

interface AccountState {
    /** The sign-in this state belongs to: a new one starts over. */
    deviceId: string;
    /** The token of the last poll; it changes with every OAuth refresh. */
    token: string;
    cursor: number | null;
    shown: BoundedIdSet;
    nextAt: number;
    failures: number;
    /** The server refused the token for good; wait for a new one. */
    rejected: boolean;
    busy: boolean;
}

export function startInactiveAccountNotifier(
    opts: InactiveAccountNotifierOptions,
): () => void {
    const interval = opts.intervalMs ?? POLL_INTERVAL_MS;
    const states = new Map<string, AccountState>();
    const roomNames = new Map<string, { name: string | null; at: number }>();
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    // Sleep until the next account is due instead of ticking to ask. With
    // none due (no other account, or all refused) still wake every interval:
    // that is how an added account or a switch of the active one is noticed.
    const schedule = () => {
        clearTimeout(timer);
        if (stopped) return;
        const active = opts.activeUserId();
        let at = Date.now() + interval;
        for (const [userId, state] of states)
            if (userId !== active && !state.rejected && !state.busy)
                at = Math.min(at, state.nextAt);
        timer = setTimeout(tick, Math.max(0, at - Date.now()));
    };

    const tick = () => {
        if (stopped) return;
        const active = opts.activeUserId();
        const now = Date.now();
        const present = new Set<string>();
        for (const account of opts.accounts()) {
            present.add(account.userId);
            if (account.userId === active) continue;
            let state = states.get(account.userId);
            if (!state || state.deviceId !== account.deviceId) {
                state = {
                    deviceId: account.deviceId,
                    token: account.accessToken,
                    cursor: null,
                    shown: createBoundedIdSet(),
                    nextAt: now,
                    failures: 0,
                    rejected: false,
                    busy: false,
                };
                states.set(account.userId, state);
            } else if (state.token !== account.accessToken) {
                // Refreshed: same session, so the cursor stays. Starting over
                // would skip whatever arrived since the last poll.
                state.token = account.accessToken;
                if (state.rejected) {
                    state.rejected = false;
                    state.failures = 0;
                    state.nextAt = now;
                }
            }
            if (state.rejected || state.busy || state.nextAt > now) continue;
            state.busy = true;
            void poll(account, state).finally(() => {
                state.busy = false;
                schedule();
            });
        }
        // Signed out here: forget it.
        for (const userId of states.keys())
            if (!present.has(userId)) states.delete(userId);
        schedule();
    };

    /** GET as the account, with its token refreshed first if it has to be. */
    async function getRefreshed(
        account: StoredAccount,
        state: AccountState,
        path: string,
    ): Promise<{ account: StoredAccount; res: Response }> {
        const res = await get(account, path);
        if (res.status !== 401 || !account.oauth) return { account, res };
        const fresh = await refreshInactiveAccount(
            account.userId,
            account.accessToken,
        );
        if (fresh.accessToken === null) {
            if (fresh.refused) return { account, res };
            throw new Error("token refresh failed");
        }
        account = { ...account, accessToken: fresh.accessToken };
        state.token = fresh.accessToken;
        return { account, res: await get(account, path) };
    }

    async function pushed(message: string) {
        const push = parsePushedEvent(message);
        if (!push) return;
        const { roomId, eventId } = push;
        let account = opts
            .accounts()
            .find(
                (a) => a.pushTag === push.account || a.userId === push.account,
            );
        // The open account's messages come with its sync.
        if (!account || account.userId === opts.activeUserId()) return;
        // An account added since the last tick has no state yet.
        if (!states.has(account.userId)) tick();
        const state = states.get(account.userId);
        if (!state || state.shown.has(eventId)) return;

        let event: ServerNotification["event"] = { event_id: eventId };
        try {
            const got = await getRefreshed(
                account,
                state,
                `/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/event/${encodeURIComponent(eventId)}`,
            );
            account = got.account;
            if (got.res.status === 403 || got.res.status === 404) {
                // An invite: only the server's list has it.
                state.nextAt = Date.now();
                schedule();
                return;
            }
            if (!got.res.ok) throw new Error(`HTTP ${got.res.status}`);
            event = {
                ...((await got.res.json()) as ServerNotification["event"]),
                event_id: eventId,
            };
        } catch (err) {
            // Shown without its text, rather than not at all.
            console.warn("[notifications] could not read a push:", err);
        }
        if (event?.sender === account.userId) return;
        // A push server hands over what it kept while this device was away.
        if (isTooOldToAlert(event?.origin_server_ts as number, Date.now()))
            return;
        // The poll, or a second copy of the push, may have been quicker.
        if (state.shown.has(eventId)) return;
        state.shown.add(eventId);
        const notice = await describe(account, { room_id: roomId, event });
        if (stopped || opts.activeUserId() === account.userId) return;
        if (notice) opts.post({ ...notice, loud: push.loud });
    }

    async function poll(account: StoredAccount, state: AccountState) {
        try {
            const got = await getRefreshed(
                account,
                state,
                "/_matrix/client/v3/notifications?limit=20",
            );
            account = got.account;
            const { res } = got;
            if (res.status === 401) {
                state.rejected = true;
                return;
            }
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = (await res.json()) as {
                notifications?: ServerNotification[];
            };
            const list = Array.isArray(json.notifications)
                ? json.notifications
                : [];
            const { fresh, cursor } = pickNewNotifications(
                list,
                state.cursor,
                (id) => state.shown.has(id),
            );
            state.cursor = cursor;
            for (const n of fresh) {
                const id = n.event?.event_id as string;
                // A push may have shown it since the list was read.
                if (state.shown.has(id)) continue;
                state.shown.add(id);
                if (stopped || opts.activeUserId() === account.userId) return;
                const notice = await describe(account, n);
                if (stopped || opts.activeUserId() === account.userId) return;
                if (notice) opts.post(notice);
            }
            state.failures = 0;
            state.nextAt = Date.now() + interval;
        } catch (err) {
            // Once per outage. No account name: logs get shared.
            if (state.failures === 0)
                console.warn("[notifications] could not poll an account:", err);
            state.failures++;
            state.nextAt =
                Date.now() +
                Math.min(interval * 2 ** state.failures, MAX_BACKOFF_MS);
        }
    }

    async function describe(
        account: StoredAccount,
        n: ServerNotification,
    ): Promise<AccountNotice | null> {
        const roomId = n.room_id as string;
        const event = (n.event ?? {}) as Record<string, unknown>;
        const sender = typeof event.sender === "string" ? event.sender : "";
        let type = typeof event.type === "string" ? event.type : "";
        let content = (event.content ?? {}) as Record<string, unknown>;
        const replyTo = replyTargetId(content);
        let quoted = replyTo
            ? await getJson(
                  account,
                  `/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/event/${encodeURIComponent(replyTo)}`,
              )
            : null;
        if (
            (quoted?.unsigned as { redacted_because?: unknown } | undefined)
                ?.redacted_because
        )
            quoted = null;
        if (type === "m.room.encrypted" && account.deviceId) {
            const clear = await decryptHeadless({
                homeserverUrl: account.homeserverUrl,
                accessToken: account.accessToken,
                userId: account.userId,
                deviceId: account.deviceId,
                roomId,
                event: { ...event, room_id: roomId },
                ...(quoted ? { quoted } : {}),
                wasmUrl: new URL("/push-decrypt/crypto.wasm", location.href)
                    .href,
                fetchFn: accountFetch(account.userId),
            }).catch(() => null);
            if (clear) {
                type = clear.type;
                content = clear.content;
                if (clear.quoted) quoted = { ...quoted, ...clear.quoted };
            }
        }
        // A custom type (a widget's update) shows only when it mentions this
        // account: an encrypted room's events all reach the server's list.
        const custom = isCustomNotifyType(type);
        if (
            custom &&
            !isMentionOfUser({
                content,
                userId: account.userId,
                displayName: "",
            })
        )
            return null;
        const quotedSender =
            typeof quoted?.sender === "string" ? quoted.sender : "";
        const [senderName, roomName, quotedName] = await Promise.all([
            displayName(account, roomId, sender),
            roomNameOf(account, roomId),
            quotedSender === account.userId
                ? null
                : displayName(account, roomId, quotedSender),
        ]);
        const body =
            type !== "m.room.encrypted" && typeof content.body === "string"
                ? content.body
                : "";
        return {
            userId: account.userId,
            roomId,
            eventId: event.event_id as string,
            title: roomName ?? senderName ?? "New message",
            sender: senderName ?? sender,
            body,
            loud: isLoudNotification(n.actions),
            ...(quotedSender
                ? {
                      quote: {
                          sender: quotedName,
                          text: quotedText(
                              quoted?.type,
                              quoted?.content,
                              quoteLabels(),
                          ),
                      },
                  }
                : {}),
            ...(custom ? { custom } : {}),
        };
    }

    async function displayName(
        account: StoredAccount,
        roomId: string,
        sender: string,
    ): Promise<string | null> {
        if (!sender) return null;
        const member = await getJson(
            account,
            `/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/state/m.room.member/${encodeURIComponent(sender)}`,
        );
        const name = member?.displayname;
        return typeof name === "string" && name ? name : sender;
    }

    async function roomNameOf(
        account: StoredAccount,
        roomId: string,
    ): Promise<string | null> {
        const key = `${account.userId}\n${roomId}`;
        const cached = roomNames.get(key);
        if (cached && Date.now() - cached.at < ROOM_NAME_TTL_MS)
            return cached.name;
        const state = await getJson(
            account,
            `/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/state/m.room.name/`,
        );
        const name =
            typeof state?.name === "string" && state.name ? state.name : null;
        roomNames.set(key, { name, at: Date.now() });
        return name;
    }

    tick();
    const unsubscribe = opts.onPush?.((message) => void pushed(message));
    return () => {
        stopped = true;
        unsubscribe?.();
        clearTimeout(timer);
    };
}

function get(account: StoredAccount, path: string): Promise<Response> {
    const base = account.homeserverUrl.replace(/\/+$/, "");
    return accountFetch(account.userId)(base + path, {
        headers: { Authorization: `Bearer ${account.accessToken}` },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
}

async function getJson(
    account: StoredAccount,
    path: string,
): Promise<Record<string, unknown> | null> {
    try {
        const res = await get(account, path);
        return res.ok ? ((await res.json()) as Record<string, unknown>) : null;
    } catch {
        return null;
    }
}
