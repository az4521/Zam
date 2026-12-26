/**
 * The first message of a new DM, shown on the invite before it is accepted.
 *
 * Matrix gives an invitee nothing from the room's timeline until they join, so
 * the inviting Zam also sends the text to the invitee's sessions as an
 * Olm-encrypted to-device message, and theirs keeps it here until the invite
 * is answered.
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
    body: string;
    /** When this device received it. */
    at: number;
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
): { room_id: string; body: string } | null {
    const body = clipPreview(text);
    return body ? { room_id: roomId, body } : null;
}

export function parseInvitePreview(
    content: unknown,
): { roomId: string; body: string } | null {
    if (!content || typeof content !== "object") return null;
    const { room_id, body } = content as Record<string, unknown>;
    if (
        typeof room_id !== "string" ||
        !room_id.startsWith("!") ||
        room_id.length > 255 ||
        typeof body !== "string"
    )
        return null;
    // Cut before clipPreview walks it: the sender picks the length.
    const clipped = clipPreview(body.slice(0, MAX_PREVIEW_CHARS * 4));
    return clipped ? { roomId: room_id, body: clipped } : null;
}

/** `previews` with one added, and old or surplus ones dropped. */
export function addInvitePreview(
    previews: InvitePreviews,
    roomId: string,
    preview: InvitePreview,
): InvitePreviews {
    // The first message stands, and nobody can replace another sender's.
    if (Object.hasOwn(previews, roomId)) return previews;
    const perSender = new Map<string, number>();
    const kept = [...Object.entries(previews), [roomId, preview] as const]
        .filter(([, p]) => preview.at - p.at < MAX_AGE_MS)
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
    return p && inviter && p.sender === inviter ? p.body : null;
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
    roomId: string,
    preview: InvitePreview,
): Promise<InvitePreviews> {
    return update(userId, (p) => addInvitePreview(p, roomId, preview));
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
