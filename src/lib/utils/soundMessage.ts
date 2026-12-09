/**
 * A sound from a sound pack, sent into a room as an `m.audio` message. The
 * event is a plain audio file to other clients (the fallback); Zam reads the
 * `moe.crafty.sound` block to show it as a sound. Pure, so it is testable
 * without the Matrix client.
 */
import {
    isMxcUrl,
    normalizeSoundEmoji,
    normalizeSoundName,
    type Sound,
    type SoundInfo,
} from "$lib/utils/soundboard";

/** The key of the Zam block on an `m.audio` event. */
export const SOUND_MESSAGE_KEY = "moe.crafty.sound";

export interface SoundMessage {
    name: string;
    emoji?: string;
    mxcUrl: string;
    info: SoundInfo;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

function cleanInfo(raw: unknown): SoundInfo {
    const info: SoundInfo = {};
    if (!isRecord(raw)) return info;
    if (typeof raw.mimetype === "string") info.mimetype = raw.mimetype;
    if (typeof raw.size === "number" && Number.isFinite(raw.size))
        info.size = raw.size;
    if (typeof raw.duration === "number" && Number.isFinite(raw.duration))
        info.duration = raw.duration;
    return info;
}

/** The sound an `m.audio` message carries, or null when it is an ordinary
 *  audio file (no Zam block, no mxc URL, or no usable name). */
export function parseSoundMessage(content: unknown): SoundMessage | null {
    if (!isRecord(content) || content.msgtype !== "m.audio") return null;
    const block = content[SOUND_MESSAGE_KEY];
    if (!isRecord(block)) return null;
    if (typeof block.name !== "string") return null;
    const name = normalizeSoundName(block.name);
    if (!name) return null;
    if (!isMxcUrl(content.url)) return null;
    const emoji = normalizeSoundEmoji(block.emoji);
    return {
        name,
        ...(emoji ? { emoji } : {}),
        mxcUrl: content.url,
        info: cleanInfo(content.info),
    };
}

/** The content of the `m.audio` message that sends `sound`. `body` is the
 *  sound's name, so a client without Zam shows the name. */
export function soundMessageContent(sound: Sound): Record<string, unknown> {
    const info: SoundInfo = {};
    if (sound.info?.mimetype !== undefined) info.mimetype = sound.info.mimetype;
    if (sound.info?.size !== undefined) info.size = sound.info.size;
    if (sound.info?.duration !== undefined) info.duration = sound.info.duration;
    const emoji = normalizeSoundEmoji(sound.emoji);
    return {
        msgtype: "m.audio",
        body: sound.name,
        url: sound.mxcUrl,
        info,
        [SOUND_MESSAGE_KEY]: {
            name: sound.name,
            ...(emoji ? { emoji } : {}),
        },
        // Always present, as for stickers: a sound never carries intentional
        // mentions, so receivers skip the legacy body-scan push rules.
        "m.mentions": {},
    };
}
