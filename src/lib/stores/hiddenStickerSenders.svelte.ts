// Senders whose dropped stickers are hidden for the active account. Stored
// per account through scopedStorage; the list is local only (it does not
// touch the Matrix ignore list, so their messages stay visible).

import { t } from "$lib/i18n";
import { auth } from "$lib/stores/auth.svelte";
import { showToast } from "$lib/stores/toasts.svelte";
import { readScoped, writeScoped } from "$lib/utils/scopedStorage";
import {
    addHiddenStickerSender,
    parseHiddenStickerSenders,
    removeHiddenStickerSender,
    serializeHiddenStickerSenders,
} from "$lib/utils/hiddenStickerSenders";

const STORAGE_KEY = "zam_hidden_sticker_senders";

const hiddenState = $state({ tick: 0 });

interface Cached {
    userId: string | null;
    ids: string[];
    set: ReadonlySet<string>;
}

let cache: Cached | null = null;

function entryFor(userId: string | null): Cached {
    if (!cache || cache.userId !== userId) {
        const ids = parseHiddenStickerSenders(readScoped(STORAGE_KEY, userId));
        cache = { userId, ids, set: new Set(ids) };
    }
    return cache;
}

/** Sender ids whose dropped stickers are hidden for the active account. Reads
 *  a tick, so a `$derived` calling this re-runs after a change. */
export function hiddenStickerSenderIds(): ReadonlySet<string> {
    void hiddenState.tick;
    return entryFor(auth.userId ?? null).set;
}

function write(userId: string | null, ids: string[]): void {
    writeScoped(STORAGE_KEY, userId, serializeHiddenStickerSenders(ids));
    cache = { userId, ids, set: new Set(ids) };
    hiddenState.tick++;
}

/** Shows the dropped stickers from `senderId` again for the active account. */
export function unhideStickerSender(senderId: string): void {
    const owner = auth.userId ?? null;
    write(owner, removeHiddenStickerSender(entryFor(owner).ids, senderId));
}

/** Hides every dropped sticker from `senderId`, with an undo toast. */
export function hideStickerSenderWithUndo(
    senderId: string,
    senderName: string,
): void {
    const owner = auth.userId ?? null;
    write(owner, addHiddenStickerSender(entryFor(owner).ids, senderId));
    showToast(t("stickerAttachment.senderHidden", { name: senderName }), {
        tone: "accent",
        action: {
            label: t("stickerAttachment.undo"),
            run: () =>
                write(
                    owner,
                    removeHiddenStickerSender(entryFor(owner).ids, senderId),
                ),
        },
    });
}
