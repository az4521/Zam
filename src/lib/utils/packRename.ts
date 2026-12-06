// Pure renaming for pack entries: an image or sound keyed by its shortcode in
// a pack's content. Renaming moves the entry to the new key in place (so the
// order of the other entries is kept), and leaves every other field alone
// except a few that name the entry itself. Kept free of the Matrix client so
// it is unit-testable.

import { JOIN_SOUND_CHOICE_KEY } from "./joinSound";
import type { SoundPackContent } from "./soundboard";

export type RenameProblem = "missing" | "clash";

export type RenameResult<T> =
    { ok: true; content: T } | { ok: false; problem: RenameProblem };

function isRecord(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

/** An image shortcode as typed: trimmed, without surrounding colons. */
export function normalizeImageShortcodeName(name: string): string {
    return name.trim().replace(/^:+|:+$/g, "");
}

/** Move `from` to `to` in a record, keeping the order of the other keys. The
 *  entry itself is passed through `retitle`. */
function renameRecordKey<V>(
    record: Record<string, V>,
    from: string,
    to: string,
    retitle: (value: V) => V,
): RenameResult<Record<string, V>> {
    if (!Object.prototype.hasOwnProperty.call(record, from))
        return { ok: false, problem: "missing" };
    if (from === to) return { ok: true, content: { ...record } };
    if (Object.prototype.hasOwnProperty.call(record, to))
        return { ok: false, problem: "clash" };
    const next: Record<string, V> = {};
    for (const [key, value] of Object.entries(record)) {
        if (key === from) next[to] = retitle(value);
        else next[key] = value;
    }
    return { ok: true, content: next };
}

/**
 * Rename an emoji or sticker in a pack's content (the `images` map). The
 * entry's `body` follows the rename only when it equalled the old name, since
 * a body is free text (a description) otherwise. `newName` is normalised the
 * same way a typed shortcode is; its grammar is checked by the caller.
 */
export function renameImagePackEntry<T extends { images?: unknown }>(
    content: T,
    oldName: string,
    newName: string,
): RenameResult<T> {
    const from = oldName;
    const to = normalizeImageShortcodeName(newName);
    const images = isRecord(content.images) ? content.images : {};
    const result = renameRecordKey(images, from, to, (value) => {
        if (!isRecord(value) || value.body !== from) return value;
        return { ...value, body: to };
    });
    if (!result.ok) return result;
    return { ok: true, content: { ...content, images: result.content } };
}

/**
 * Rename a sound in a sound pack's content (the `sounds` map). Its `body` is a
 * description and is kept. The user's join-sound choice follows the rename
 * when it named this sound.
 */
export function renameSoundEntry(
    content: SoundPackContent,
    oldName: string,
    newName: string,
): RenameResult<SoundPackContent> {
    const to = newName.trim();
    const sounds = isRecord(content.sounds) ? content.sounds : {};
    const result = renameRecordKey(sounds, oldName, to, (value) => value);
    if (!result.ok) return result;
    const next: SoundPackContent = {
        ...content,
        sounds: result.content as NonNullable<SoundPackContent["sounds"]>,
    };
    if (content[JOIN_SOUND_CHOICE_KEY] === oldName)
        next[JOIN_SOUND_CHOICE_KEY] = to;
    return { ok: true, content: next };
}
