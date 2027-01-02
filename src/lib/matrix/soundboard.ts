/**
 * Soundboard storage (MSC4577): sound packs shaped like the emoji packs but
 * holding audio. A room's (or space's) packs are state events keyed by pack
 * name, and soundboard_rooms lists room packs the user wants in every call.
 * A user's own pack lives in account data, a Zam extra like the user emote
 * pack. A call offers the user's pack, the packs enabled everywhere, then
 * those of its room and the spaces above it. Playback is in livekitCall.
 */
import { t } from "$lib/i18n";
import { EventTimeline, type MatrixClient, type Room } from "matrix-js-sdk";
import { matrixClient, ownedClientOrThrow } from "./runtime";
import type { ClientOwnership } from "$lib/utils/clientGeneration";
import { getParentSpaceIds } from "./client";
import { uploadToMediaRepo } from "./mediaUpload";
import { faststartMp4 } from "$lib/utils/mp4Faststart";
import { decodeSoundFile, processSoundFile } from "$lib/audio/soundEncode";
import { measureLoudness, normalizeGain } from "$lib/audio/soundLoudness";
import {
    isWorthNormalizing,
    replaceSoundEntries,
    type SoundFileReplacement,
} from "$lib/utils/soundVolume";
import {
    hasEmoteRoom,
    parseEmoteRooms,
    withEmoteRoom,
    type EmoteRoomsContent,
} from "$lib/utils/emotePacks";
import {
    ROOM_SOUNDBOARD_TYPE,
    SOUNDBOARD_ROOMS_TYPE,
    USER_SOUNDBOARD_TYPE,
    MAX_SOUND_SECONDS,
    isValidSoundName,
    normalizeSoundEmoji,
    normalizeSoundName,
    soundFileProblem,
    isMp4Audio,
    soundsFromContent,
    uniqueSoundName,
    withSound,
    withoutSound,
    type Sound,
    type SoundInfo,
    type SoundPack,
    type SoundPackContent,
} from "$lib/utils/soundboard";
import { renameSoundEntry } from "$lib/utils/packRename";
import {
    chosenJoinSound,
    copiedSoundName,
    withJoinSoundChoice,
    type HeardSound,
} from "$lib/utils/joinSound";

export const USER_SOUND_PACK_NAME = "My Sounds";

function requireClient() {
    if (!matrixClient) throw new Error(t("client.notLoggedIn"));
    return matrixClient;
}

function userContent(): SoundPackContent {
    return (
        (matrixClient?.getAccountData(USER_SOUNDBOARD_TYPE)?.getContent() as
            SoundPackContent | undefined) ?? {}
    );
}

export function getUserSounds(): Sound[] {
    return soundsFromContent(userContent());
}

function validatedName(name: string): string {
    const normalized = normalizeSoundName(name);
    if (!isValidSoundName(normalized)) throw new Error(t("soundboard.badName"));
    return normalized;
}

/** The emoji to store: none when absent or not allowed (see
 *  normalizeSoundEmoji), else the trimmed value. */
function validatedEmoji(emoji: string | undefined): string | undefined {
    return normalizeSoundEmoji(emoji);
}

export async function addUserSound(
    name: string,
    mxcUrl: string,
    info?: SoundInfo,
    body?: string,
    emoji?: string,
): Promise<string> {
    const client = requireClient();
    const normalized = validatedName(name);
    const sound = validatedEmoji(emoji);
    await client.setAccountData(
        USER_SOUNDBOARD_TYPE,
        withSound(
            userContent(),
            { name: normalized, mxcUrl, info, body, emoji: sound },
            USER_SOUND_PACK_NAME,
        ),
    );
    return normalized;
}

export async function removeUserSound(name: string): Promise<void> {
    const client = requireClient();
    await client.setAccountData(
        USER_SOUNDBOARD_TYPE,
        withoutSound(userContent(), name),
    );
}

function renameProblemMessage(problem: "missing" | "clash"): string {
    return problem === "clash"
        ? t("common.nameTaken")
        : t("soundboard.notFound");
}

/** Rename a sound in the user's own pack. Returns the new name. */
export async function renameUserSound(
    oldName: string,
    newName: string,
): Promise<string> {
    const client = requireClient();
    const normalized = validatedName(newName);
    const result = renameSoundEntry(userContent(), oldName, normalized);
    if (!result.ok) throw new Error(renameProblemMessage(result.problem));
    await client.setAccountData(USER_SOUNDBOARD_TYPE, result.content);
    return normalized;
}

function roomPackFrom(
    room: Room,
    stateKey: string,
    content: SoundPackContent,
    inherited: boolean,
): SoundPack {
    return {
        id: `${room.roomId}:${stateKey}`,
        name: content.pack?.display_name || stateKey || room.name,
        roomId: room.roomId,
        stateKey,
        sourceName: room.name || room.roomId,
        inherited,
        editable: !inherited && canEditRoomSounds(room),
        global: isSoundPackGlobal(room.roomId, stateKey),
        sounds: soundsFromContent(content),
    };
}

function soundboardRoomsContent(): EmoteRoomsContent | undefined {
    return matrixClient?.getAccountData(SOUNDBOARD_ROOMS_TYPE)?.getContent();
}

/** Whether the user enabled this room pack for every call. */
export function isSoundPackGlobal(roomId: string, stateKey: string): boolean {
    return hasEmoteRoom(soundboardRoomsContent(), roomId, stateKey);
}

/** Enable or disable a room's pack for every call (soundboard_rooms). */
export async function setSoundPackGlobal(
    roomId: string,
    stateKey: string,
    enabled: boolean,
): Promise<void> {
    await requireClient().setAccountData(
        SOUNDBOARD_ROOMS_TYPE,
        withEmoteRoom(soundboardRoomsContent(), roomId, stateKey, enabled),
    );
}

/** Packs enabled for every call that we can still read (joined rooms). */
function getGlobalSoundPacks(): SoundPack[] {
    if (!matrixClient) return [];
    return parseEmoteRooms(soundboardRoomsContent()).flatMap((ref) => {
        const room = matrixClient!.getRoom(ref.roomId);
        if (!room || room.getMyMembership() !== "join") return [];
        return getRoomSoundPacks(room).filter(
            (pack) => pack.stateKey === ref.stateKey,
        );
    });
}

/** Whether we may send the pack event in this room. Unknown state counts as
 *  yes: the server decides. */
export function canEditRoomSounds(room: Room): boolean {
    const me = matrixClient?.getUserId();
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    if (!me || !state) return true;
    return state.maySendStateEvent(ROOM_SOUNDBOARD_TYPE, me);
}

/** Packs stored in this one room (empty packs included, so they can be
 *  filled from the editor). */
export function getRoomSoundPacks(room: Room, inherited = false): SoundPack[] {
    const state = room.getLiveTimeline().getState(EventTimeline.FORWARDS);
    return (state?.getStateEvents(ROOM_SOUNDBOARD_TYPE) ?? []).flatMap(
        (event) => {
            const content = event.getContent() as SoundPackContent;
            // A deleted pack is `{}`.
            if (!content.pack && !content.sounds) return [];
            return [
                roomPackFrom(
                    room,
                    event.getStateKey() ?? "",
                    content,
                    inherited,
                ),
            ];
        },
    );
}

/** Packs usable in a call in `room`: the user's own, those enabled for every
 *  call, the room's, then those of the spaces above it (MSC4577's order, after
 *  the user's own). A pack is listed once, where it first appears. Empty
 *  packs are left out. */
export function getAvailableSoundPacks(room: Room | null): SoundPack[] {
    const packs: SoundPack[] = [];
    const own = getUserSounds();
    if (own.length > 0)
        packs.push({
            id: "user",
            name: USER_SOUND_PACK_NAME,
            editable: true,
            sounds: own,
        });
    packs.push(...getGlobalSoundPacks());
    if (room && matrixClient) {
        packs.push(...getRoomSoundPacks(room));
        for (const spaceId of getParentSpaceIds(room.roomId)) {
            const space = matrixClient.getRoom(spaceId);
            if (space) packs.push(...getRoomSoundPacks(space, true));
        }
    }
    const seen = new Set<string>();
    return packs.filter((pack) => {
        if (pack.sounds.length === 0 || seen.has(pack.id)) return false;
        seen.add(pack.id);
        return true;
    });
}

/** Every pack to manage for a room in its settings: its own and inherited. */
export function getManageableSoundPacks(room: Room): SoundPack[] {
    const packs = getRoomSoundPacks(room);
    for (const spaceId of getParentSpaceIds(room.roomId)) {
        const space = matrixClient?.getRoom(spaceId);
        if (space) packs.push(...getRoomSoundPacks(space, true));
    }
    return packs;
}

async function fetchPackContent(
    roomId: string,
    stateKey: string,
): Promise<SoundPackContent> {
    try {
        return (await requireClient().getStateEvent(
            roomId,
            ROOM_SOUNDBOARD_TYPE,
            stateKey,
        )) as SoundPackContent;
    } catch (err) {
        const e = err as { errcode?: string; httpStatus?: number };
        if (e?.errcode === "M_NOT_FOUND" || e?.httpStatus === 404) return {};
        // Guessing "empty" would let an edit wipe the real pack.
        throw err;
    }
}

async function updateRoomSoundPack(
    room: Room,
    stateKey: string,
    edit: (current: SoundPackContent) => SoundPackContent,
): Promise<void> {
    const client = requireClient();
    if (!canEditRoomSounds(room)) throw new Error(t("soundboard.noPermission"));
    const next = edit(await fetchPackContent(room.roomId, stateKey));
    await client.sendStateEvent(
        room.roomId,
        ROOM_SOUNDBOARD_TYPE as never,
        next as never,
        stateKey,
    );
}

export async function addRoomSound(
    room: Room,
    stateKey: string,
    name: string,
    mxcUrl: string,
    packName: string,
    info?: SoundInfo,
    body?: string,
    emoji?: string,
): Promise<string> {
    const normalized = validatedName(name);
    const sound = validatedEmoji(emoji);
    await updateRoomSoundPack(room, stateKey, (current) =>
        withSound(
            current,
            { name: normalized, mxcUrl, info, body, emoji: sound },
            packName,
        ),
    );
    return normalized;
}

export async function removeRoomSound(
    room: Room,
    stateKey: string,
    name: string,
): Promise<void> {
    await updateRoomSoundPack(room, stateKey, (current) =>
        withoutSound(current, name),
    );
}

/** Rename a sound in a room pack. Returns the new name. */
export async function renameRoomSound(
    room: Room,
    stateKey: string,
    oldName: string,
    newName: string,
): Promise<string> {
    const normalized = validatedName(newName);
    await updateRoomSoundPack(room, stateKey, (current) => {
        const result = renameSoundEntry(current, oldName, normalized);
        if (!result.ok) throw new Error(renameProblemMessage(result.problem));
        return result.content;
    });
    return normalized;
}

/** Delete a whole room pack (an empty event removes it). */
export async function deleteRoomSoundPack(
    room: Room,
    stateKey: string,
): Promise<void> {
    await updateRoomSoundPack(room, stateKey, () => ({}));
}

/** Copy sounds into the user's pack by reference (no re-upload). Names that
 *  collide get a numeric suffix, and a sound already present (same mxc) is
 *  skipped. Returns the names added. */
export async function importSoundsToUserPack(
    sounds: Sound[],
): Promise<string[]> {
    const client = requireClient();
    let content = userContent();
    const taken = new Set(Object.keys(content.sounds ?? {}));
    const have = new Set(getUserSounds().map((s) => s.mxcUrl));
    const added: string[] = [];
    for (const sound of sounds) {
        if (have.has(sound.mxcUrl)) continue;
        const name = uniqueSoundName(taken, sound.name);
        taken.add(name);
        have.add(sound.mxcUrl);
        content = withSound(content, { ...sound, name }, USER_SOUND_PACK_NAME);
        added.push(name);
    }
    if (added.length > 0)
        await client.setAccountData(USER_SOUNDBOARD_TYPE, content);
    return added;
}

/** The user's own sound others hear when they join a call, or null for the
 *  default (also when the chosen sound was removed). */
export function getJoinSound(): Sound | null {
    return chosenJoinSound(userContent());
}

/** Choose the join sound (a shortcode in the user's pack), or null for the
 *  default. Read when we join a call. */
export async function setJoinSound(name: string | null): Promise<void> {
    await requireClient().setAccountData(
        USER_SOUNDBOARD_TYPE,
        withJoinSoundChoice(userContent(), name),
    );
}

/** Whether the user's pack already holds this media. */
export function hasUserSound(mxcUrl: string): boolean {
    return getUserSounds().some((s) => s.mxcUrl === mxcUrl);
}

/** Copy a sound someone played in a call into the user's pack. Returns the
 *  name it was stored under, or null when the pack already had it. */
export async function addHeardSoundToUserPack(
    heard: HeardSound,
): Promise<string | null> {
    const [added] = await importSoundsToUserPack([
        {
            name: copiedSoundName(heard.name),
            mxcUrl: heard.mxcUrl,
            ...(heard.emoji ? { emoji: heard.emoji } : {}),
        },
    ]);
    return added ?? null;
}

/** Clip length in seconds, or null when the browser cannot read the file. */
export function audioDuration(file: File): Promise<number | null> {
    return new Promise((resolve) => {
        const url = URL.createObjectURL(file);
        const audio = new Audio();
        const done = (value: number | null) => {
            URL.revokeObjectURL(url);
            audio.src = "";
            resolve(value);
        };
        audio.preload = "metadata";
        audio.onloadedmetadata = () =>
            done(Number.isFinite(audio.duration) ? audio.duration : null);
        audio.onerror = () => done(null);
        audio.src = url;
    });
}

/** Check a file against the sound limits and upload it. Throws a message fit
 *  for the user. */
export async function uploadSoundFile(
    file: File,
): Promise<{ mxcUrl: string; info: SoundInfo }> {
    const client = requireClient();
    const problem = soundFileProblem(file);
    if (problem === "notAudio") throw new Error(t("soundboard.notAudio"));
    if (problem === "tooBig") throw new Error(t("soundboard.tooBig"));
    const duration = await audioDuration(file);
    if (duration === null) throw new Error(t("soundboard.unreadable"));
    if (duration > MAX_SOUND_SECONDS)
        throw new Error(
            t("soundboard.tooLong", { seconds: MAX_SOUND_SECONDS }),
        );
    // Listeners stream a clip while it downloads, which an MP4 with its index
    // at the end cannot do: move the index to the front, as for chat videos.
    const upload = isMp4Audio(file) ? await faststartMp4(file) : file;
    const { content_uri } = await uploadToMediaRepo(client, upload, {
        name: upload.name,
    });
    return {
        mxcUrl: content_uri,
        info: {
            mimetype: upload.type,
            size: upload.size,
            // AudioInfo: milliseconds.
            duration: Math.round(duration * 1000),
        },
    };
}

/** Re-encode a sound at `gain` for upload, named for its shortcode. Throws a
 *  message fit for the user when the sound cannot be decoded or encoded. */
export async function encodeSoundForUpload(
    source: Blob,
    shortcode: string,
    gain: number,
): Promise<File> {
    try {
        const { blob, mimetype } = await processSoundFile(source, gain);
        const ext = mimetype === "audio/ogg" ? "ogg" : "wav";
        return new File([blob], `${shortcode}.${ext}`, { type: mimetype });
    } catch (err) {
        if (err instanceof RangeError) throw new Error(t("soundboard.tooBig"));
        throw new Error(t("soundboard.unreadable"));
    }
}

/** A volume-normalized copy of a pack sound, ready to upload, or null when the
 *  sound is already within 1 dB of the target or cannot be decoded. */
export async function normalizedSoundFile(
    source: Blob,
    shortcode: string,
): Promise<File | null> {
    let buffer: AudioBuffer;
    try {
        buffer = await decodeSoundFile(source);
    } catch {
        return null;
    }
    const gain = normalizeGain(measureLoudness(buffer));
    if (!isWorthNormalizing(gain)) return null;
    return encodeSoundForUpload(source, shortcode, gain);
}

/** Point sounds of one pack at their normalized copies in a single write.
 *  Only entries still holding the URL the copy was made from change, and the
 *  pack is re-read just before the write so concurrent edits survive. Returns
 *  the names changed. A room pack is `room` plus `stateKey`; the user's pack
 *  has neither. */
export async function replaceSoundFiles(
    owner: ClientOwnership<MatrixClient>,
    room: Room | undefined,
    stateKey: string | undefined,
    replacements: ReadonlyMap<string, SoundFileReplacement>,
): Promise<string[]> {
    if (replacements.size === 0) return [];
    if (room && stateKey !== undefined) {
        if (!canEditRoomSounds(room))
            throw new Error(t("soundboard.noPermission"));
        const current = await fetchPackContent(room.roomId, stateKey);
        const client = ownedClientOrThrow(owner);
        const result = replaceSoundEntries(current, replacements);
        if (result.applied.length > 0)
            await client.sendStateEvent(
                room.roomId,
                ROOM_SOUNDBOARD_TYPE as never,
                result.content as never,
                stateKey,
            );
        return result.applied;
    }
    const client = ownedClientOrThrow(owner);
    const result = replaceSoundEntries(userContent(), replacements);
    if (result.applied.length > 0)
        await client.setAccountData(USER_SOUNDBOARD_TYPE, result.content);
    return result.applied;
}
