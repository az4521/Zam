/**
 * The first message of a new DM, shown on the invite before it is accepted.
 *
 * Matrix gives an invitee nothing from the room's timeline until they join, so
 * the inviting Zam also sends the text to the invitee's sessions as an
 * Olm-encrypted to-device message, and theirs keeps it here until the invite
 * is answered. Deleting or editing the message sends another one, naming the
 * event, so the copy on the invite follows (applyInvitePreview).
 *
 * Anyone can send one, so a preview is plain text, length-limited, and shown
 * only on an invite from the same sender (invitePreviewFor).
 *
 * Kept in IndexedDB rather than localStorage: the push decryptor can be the one
 * to receive it (pushDecryptHeadless.ts), and it runs in the service worker,
 * which has no localStorage. That bundle imports this file, so it must not
 * import anything from the app.
 */
export const INVITE_PREVIEW_TYPE = "moe.crafty.zam.invite_preview";

export const MAX_PREVIEW_CHARS = 300;
export const MAX_PREVIEWS = 50;
/** So one stranger can't push out everyone else's. */
export const MAX_PREVIEWS_PER_SENDER = 5;
const MAX_AGE_MS = 90 * 24 * 60 * 60_000;

export interface InvitePreview {
    sender: string;
    /** Empty once the message was deleted. */
    body: string;
    /** When this device received it. */
    at: number;
    /** The message it copies. Absent on one sent by Zam 1.70.0. */
    eventId?: string;
    /** The sender's clock at the last change, to order edits. */
    ts?: number;
    /** The message was deleted. Kept, so a late copy can't bring it back. */
    deleted?: boolean;
}

/** What one to-device message says about a room's preview. */
export interface InvitePreviewUpdate {
    kind: "new" | "edit" | "delete";
    roomId: string;
    /** Empty for a deletion. */
    body: string;
    eventId?: string;
    ts: number;
}

/** Room id -> preview. */
export type InvitePreviews = Record<string, InvitePreview>;

/** The text as sent and stored: one trimmed line, cut at a whole character. */
export function clipPreview(text: string): string {
    const chars = [...text.replace(/\s+/g, " ").trim()];
    return chars.length > MAX_PREVIEW_CHARS
        ? chars.slice(0, MAX_PREVIEW_CHARS - 1).join("") + "…"
        : chars.join("");
}

/** The content to send, or null when there is no text to preview. */
export function buildInvitePreview(
    roomId: string,
    text: string,
    eventId: string,
    ts: number,
    edit = false,
): Record<string, unknown> | null {
    const body = clipPreview(text);
    if (!body) return null;
    return {
        room_id: roomId,
        body,
        event_id: eventId,
        ts,
        ...(edit ? { edit: true } : {}),
    };
}

/** The content that takes a preview back. It has no `body`, so 1.70.0, which
 *  can't act on it, ignores it. */
export function buildInvitePreviewDeletion(
    roomId: string,
    eventId: string,
    ts: number,
): Record<string, unknown> {
    return { room_id: roomId, event_id: eventId, ts, deleted: true };
}

function validId(id: unknown, sigil: string): id is string {
    return typeof id === "string" && id.startsWith(sigil) && id.length <= 255;
}

export function parseInvitePreview(
    content: unknown,
): InvitePreviewUpdate | null {
    if (!content || typeof content !== "object") return null;
    const c = content as Record<string, unknown>;
    if (!validId(c.room_id, "!")) return null;
    const roomId = c.room_id;
    const eventId = validId(c.event_id, "$") ? c.event_id : undefined;
    const ts = typeof c.ts === "number" && Number.isFinite(c.ts) ? c.ts : 0;
    if (c.deleted === true)
        return eventId
            ? { kind: "delete", roomId, body: "", eventId, ts }
            : null;
    if (typeof c.body !== "string") return null;
    // Cut before clipPreview walks it: the sender picks the length.
    const body = clipPreview(c.body.slice(0, MAX_PREVIEW_CHARS * 4));
    if (!body || (c.edit === true && !eventId)) return null;
    return {
        kind: c.edit === true ? "edit" : "new",
        roomId,
        body,
        ...(eventId ? { eventId } : {}),
        ts,
    };
}

/** `previews` after one received update, with old or surplus ones dropped. */
export function applyInvitePreview(
    previews: InvitePreviews,
    sender: string,
    update: InvitePreviewUpdate,
    now: number,
): InvitePreviews {
    const { kind, roomId, body, eventId, ts } = update;
    const current = Object.hasOwn(previews, roomId)
        ? previews[roomId]
        : undefined;
    // Nobody can touch another sender's.
    if (current && current.sender !== sender) return previews;
    if (kind === "delete") {
        // A copy from 1.70.0 doesn't say which message it is. Hiding one too
        // many is the safe mistake.
        if (current?.eventId && current.eventId !== eventId) return previews;
        return add(previews, roomId, {
            sender,
            body: "",
            at: current?.at ?? now,
            eventId,
            ts,
            deleted: true,
        });
    }
    if (kind === "edit") {
        if (
            !current ||
            current.deleted ||
            current.eventId !== eventId ||
            ts < (current.ts ?? 0)
        )
            return previews;
        return add(previews, roomId, { ...current, body, ts });
    }
    // The first message stands. A deletion that overtook its own message does
    // too, but one for some other message leaves room for the real preview.
    if (current && !(current.deleted && current.eventId !== eventId))
        return previews;
    return add(previews, roomId, {
        sender,
        body,
        at: now,
        ...(eventId ? { eventId } : {}),
        ts,
    });
}

function add(
    previews: InvitePreviews,
    roomId: string,
    preview: InvitePreview,
): InvitePreviews {
    const newest = Math.max(
        preview.at,
        ...Object.values(previews).map((p) => p.at),
    );
    const perSender = new Map<string, number>();
    const kept = Object.entries({ ...previews, [roomId]: preview })
        .filter(([, p]) => newest - p.at < MAX_AGE_MS)
        .sort(([, a], [, b]) => b.at - a.at)
        .filter(([, p]) => {
            const n = (perSender.get(p.sender) ?? 0) + 1;
            perSender.set(p.sender, n);
            return n <= MAX_PREVIEWS_PER_SENDER;
        })
        .slice(0, MAX_PREVIEWS);
    return Object.fromEntries(kept);
}

/** The preview for an invite, only if the inviter is who sent it. */
export function invitePreviewFor(
    previews: InvitePreviews,
    roomId: string,
    inviter: string | null,
): string | null {
    const p = Object.hasOwn(previews, roomId) ? previews[roomId] : undefined;
    return p && inviter && p.sender === inviter && !p.deleted ? p.body : null;
}

const DB_NAME = "zam-invite-previews";
const STORE = "previews";

function openDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
            req.result.createObjectStore(STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

/**
 * Change one account's previews in a single transaction, so the app and the
 * push decryptor can't overwrite each other. Resolves with the result.
 */
async function update(
    userId: string,
    change: (current: InvitePreviews) => InvitePreviews | null,
): Promise<InvitePreviews> {
    const db = await openDb();
    try {
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE, "readwrite");
            const store = tx.objectStore(STORE);
            let result: InvitePreviews = {};
            const get = store.get(userId);
            get.onsuccess = () => {
                const next = change((get.result as InvitePreviews) ?? {});
                if (next) store.put(next, userId);
                else store.delete(userId);
                result = next ?? {};
            };
            tx.oncomplete = () => resolve(result);
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
        });
    } finally {
        db.close();
    }
}

export function loadInvitePreviews(userId: string): Promise<InvitePreviews> {
    return update(userId, (p) => p);
}

export function storeInvitePreview(
    userId: string,
    sender: string,
    preview: InvitePreviewUpdate,
): Promise<InvitePreviews> {
    return update(userId, (p) =>
        applyInvitePreview(p, sender, preview, Date.now()),
    );
}

export function removeInvitePreview(
    userId: string,
    roomId: string,
): Promise<InvitePreviews> {
    return update(userId, (p) => {
        const { [roomId]: _gone, ...rest } = p;
        return rest;
    });
}

/** Message text must not outlive the account's session here. Never throws. */
export async function clearInvitePreviews(userId: string): Promise<void> {
    try {
        await update(userId, () => null);
    } catch (e) {
        console.warn("[invite-preview] couldn't clear", e);
    }
}
