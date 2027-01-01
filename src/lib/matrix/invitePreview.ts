// Sending and receiving the first message of a DM ahead of its invite being
// accepted. See utils/invitePreview.ts for why and for the limits.

import { ClientEvent, RoomEvent } from "matrix-js-sdk";
import type { MatrixClient, MatrixEvent, Room } from "matrix-js-sdk";
import { matrixClient } from "./runtime";
import { deviceAllowed, type ReceivedToDevice } from "./keyBackfill";
import { isUserBlocked } from "$lib/stores/ignoredUsers.svelte";
import {
    hasInvitePreview,
    setInvitePreviews,
} from "$lib/stores/invitePreviews.svelte";
import {
    INVITE_PREVIEW_TYPE,
    buildInvitePreview,
    buildInvitePreviewDeletion,
    loadInvitePreviews,
    parseInvitePreview,
    removeInvitePreview,
    storeInvitePreview,
    type InvitePreviews,
} from "$lib/utils/invitePreview";

// One send at a time, so a deletion can't reach their sessions before the
// message it takes back.
let queue: Promise<void> = Promise.resolve();

/** Send `content` to every session of `userId` our encryption settings allow. */
function sendToUser(
    client: MatrixClient,
    roomId: string,
    userId: string,
    content: Record<string, unknown>,
): Promise<void> {
    queue = queue.then(async () => {
        try {
            const crypto = client.getCrypto();
            const ownUserId = client.getUserId();
            if (!crypto || !ownUserId || matrixClient !== client) return;
            // Already in the room (an existing DM was reused, or they accepted
            // meanwhile): nothing to preview.
            const membership = client
                .getRoom(roomId)
                ?.getMember(userId)?.membership;
            if (membership && membership !== "invite") return;
            // We may share no room with them yet, so their sessions are fetched.
            const known = (await crypto.getUserDeviceInfo([userId], true)).get(
                userId,
            );
            const devices: { userId: string; deviceId: string }[] = [];
            for (const deviceId of known?.keys() ?? []) {
                const status = await crypto.getDeviceVerificationStatus(
                    userId,
                    deviceId,
                );
                if (deviceAllowed(crypto, ownUserId, status))
                    devices.push({ userId, deviceId });
            }
            if (devices.length === 0 || matrixClient !== client) return;
            const batch = await crypto.encryptToDeviceMessages(
                INVITE_PREVIEW_TYPE,
                devices,
                content,
            );
            if (batch.batch.length > 0) await client.queueToDevice(batch);
        } catch (e) {
            console.warn("[invite-preview] couldn't send", e);
        }
    });
    return queue;
}

/**
 * Send `text` to `userId`'s sessions as the preview of our invite to `roomId`,
 * once the message itself is sent and `sent` gives its event id. Best-effort:
 * the message is in the room either way. Never throws.
 */
export async function sendInvitePreview(
    roomId: string,
    userId: string,
    text: string,
    sent: Promise<string | undefined>,
): Promise<void> {
    const client = matrixClient;
    // A message that failed has shown its own error.
    const eventId = await sent.catch(() => undefined);
    if (!client || !eventId) return;
    const content = buildInvitePreview(roomId, text, eventId, Date.now());
    if (content) await sendToUser(client, roomId, userId, content);
}

/** Who a DM of ours is still waiting for: its one other member, if invited. */
function pendingInvitee(client: MatrixClient, roomId: string): string | null {
    const room = client.getRoom(roomId);
    const own = client.getUserId();
    if (!room || !own) return null;
    const invited = room.getMembersWithMembership("invite");
    if (invited.length !== 1) return null;
    const joined = room.getMembersWithMembership("join");
    return joined.every((m) => m.userId === own) ? invited[0].userId : null;
}

// Our deletions reach us twice: from deleteMessage, and back over sync.
const takenBack = new Set<string>();

/**
 * We deleted or edited (`text`) a message. While the DM it is in waits for the
 * other person, their invite may show a copy of it, so tell their sessions;
 * they ignore it if the message isn't the one they show. Never throws.
 */
export async function updateInvitePreview(
    roomId: string,
    eventId: string,
    text: string | null,
): Promise<void> {
    const client = matrixClient;
    const userId = client && pendingInvitee(client, roomId);
    if (!client || !userId) return;
    const edit =
        text === null
            ? null
            : buildInvitePreview(roomId, text, eventId, Date.now(), true);
    if (!edit) {
        if (takenBack.has(eventId)) return;
        takenBack.add(eventId);
    }
    await sendToUser(
        client,
        roomId,
        userId,
        edit ?? buildInvitePreviewDeletion(roomId, eventId, Date.now()),
    );
}

/** Receive previews on `client`. Returns the teardown. */
export function attachInvitePreviews(client: MatrixClient): () => void {
    const ownUserId = client.getUserId();
    if (!ownUserId) return () => {};
    let attached = true;

    const publish = (work: Promise<InvitePreviews>): void => {
        work.then(
            (previews) => {
                if (attached) setInvitePreviews(previews);
            },
            (e) => console.warn("[invite-preview] storage failed", e),
        );
    };

    const onToDevice = ({ message, encryptionInfo }: ReceivedToDevice) => {
        // Cleartext carries no proof of who sent it.
        if (message.type !== INVITE_PREVIEW_TYPE || !encryptionInfo) return;
        const { sender } = encryptionInfo;
        const parsed = parseInvitePreview(message.content);
        if (!parsed || sender === ownUserId || isUserBlocked(sender)) return;
        const membership = client.getRoom(parsed.roomId)?.getMyMembership();
        if (membership === "join" || membership === "ban") return;
        publish(storeInvitePreview(ownUserId, sender, parsed));
    };

    // Accepted, ignored or withdrawn, here or on another session.
    const onMembership = (room: Room, membership: string) => {
        if (membership === "invite" || !hasInvitePreview(room.roomId)) return;
        publish(removeInvitePreview(ownUserId, room.roomId));
    };

    // Deletions and edits we made in another client: that client doesn't know
    // about previews. Our local echoes have a status, and are handled where
    // they are sent (deleteMessage, sendEdit).
    const onRedaction = (event: MatrixEvent, room: Room) => {
        const target = event.getAssociatedId();
        if (event.status || !target) return;
        const author = room.findEventById(target)?.getSender();
        if (author === ownUserId)
            void updateInvitePreview(room.roomId, target, null);
    };
    const onTimeline = async (
        event: MatrixEvent,
        room: Room | undefined,
        toStart: boolean | undefined,
        _removed: boolean,
        data: { liveEvent?: boolean } | undefined,
    ) => {
        if (
            !room ||
            toStart ||
            !data?.liveEvent ||
            event.status ||
            event.getSender() !== ownUserId ||
            event.getWireContent()["m.relates_to"]?.rel_type !== "m.replace" ||
            !pendingInvitee(client, room.roomId)
        )
            return;
        await client.decryptEventIfNeeded(event).catch(() => {});
        const target = event.getWireContent()["m.relates_to"]?.event_id;
        const body = event.getContent()["m.new_content"]?.body;
        if (attached && target && typeof body === "string")
            void updateInvitePreview(room.roomId, target, body);
    };

    // The push decryptor may have stored one while this page was away.
    const reload = () => publish(loadInvitePreviews(ownUserId));
    const onVisibility = () => {
        if (document.visibilityState === "visible") reload();
    };

    setInvitePreviews({});
    reload();
    client.on(
        ClientEvent.ReceivedToDeviceMessage as never,
        onToDevice as never,
    );
    client.on(RoomEvent.MyMembership as never, onMembership as never);
    client.on(RoomEvent.Redaction as never, onRedaction as never);
    client.on(RoomEvent.Timeline as never, onTimeline as never);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
        attached = false;
        document.removeEventListener("visibilitychange", onVisibility);
        client.off(RoomEvent.Timeline as never, onTimeline as never);
        client.off(RoomEvent.Redaction as never, onRedaction as never);
        client.off(RoomEvent.MyMembership as never, onMembership as never);
        client.off(
            ClientEvent.ReceivedToDeviceMessage as never,
            onToDevice as never,
        );
    };
}
