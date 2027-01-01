// A message must not go out in plain text because its room has not loaded yet.
//
// matrix-js-sdk sends an event for a room it does not know as it is, without an
// error ("If the room is unknown, we cannot encrypt for it"). For a moment
// after every start that is every room, and a reply from a notification is sent
// right then.

import type { ClientEvent, MatrixClient, Room } from "matrix-js-sdk";
import { waitForRoomArrival } from "$lib/utils/roomArrival";
import { t } from "$lib/i18n";

const ROOM_EVENT = "Room" as ClientEvent.Room;
const ROOM_WAIT_MS = 20_000;
// Never encrypted, in any room (the SDK's shouldEncryptEventForRoom).
const PLAIN_TYPES = ["m.reaction", "m.room.redaction"];

interface SentEvent {
    getType(): string;
    getRoomId(): string | undefined;
    isEncrypted(): boolean;
}
type Encrypt = (
    event: SentEvent,
    room?: Room,
    updatePendingStatus?: boolean,
) => Promise<void>;

async function roomOnceLoaded(
    client: MatrixClient,
    roomId: string,
    waitMs: number,
): Promise<Room | null> {
    const handle = waitForRoomArrival<Room>(roomId, client.getRoom(roomId));
    if (handle.settled()) return handle.result;
    const onRoom = (room: Room) => handle.onRoomArrived(room.roomId, room);
    const timer = setTimeout(() => handle.onTimeout(), waitMs);
    client.on(ROOM_EVENT, onRoom);
    try {
        return await handle.result;
    } finally {
        clearTimeout(timer);
        client.off(ROOM_EVENT, onRoom);
    }
}

/** Only the server's word that there is no such state counts as a no. */
async function serverSaysUnencrypted(
    client: MatrixClient,
    roomId: string,
): Promise<boolean> {
    try {
        await client.getStateEvent(roomId, "m.room.encryption", "");
        return false;
    } catch (err) {
        return (err as { errcode?: string })?.errcode === "M_NOT_FOUND";
    }
}

/**
 * Wrap the step every event passes through on its way out. An event for a room
 * that is not there yet waits for it, and is then encrypted if the room is.
 * When the room does not come, the send fails, unless the server says the room
 * is not encrypted. Returns the client, so it can wrap createClient().
 */
export function guardUnknownRooms(
    client: MatrixClient,
    waitMs = ROOM_WAIT_MS,
): MatrixClient {
    const internals = client as unknown as { encryptEventIfNeeded: Encrypt };
    const encrypt = internals.encryptEventIfNeeded.bind(client);
    internals.encryptEventIfNeeded = async (event, room, updateStatus) => {
        const roomId = event.getRoomId();
        if (
            room ||
            !roomId ||
            event.isEncrypted() ||
            PLAIN_TYPES.includes(event.getType())
        )
            return encrypt(event, room, updateStatus);
        const loaded = await roomOnceLoaded(client, roomId, waitMs);
        // Not one of that room's pending events: it was made without the room.
        if (loaded) return encrypt(event, loaded, false);
        if (!(await serverSaysUnencrypted(client, roomId)))
            throw new Error(t("client.unknownRoom"));
    };
    return client;
}
