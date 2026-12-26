// Sending and receiving the first message of a DM ahead of its invite being
// accepted. See utils/invitePreview.ts for why and for the limits.

import { ClientEvent, RoomEvent } from "matrix-js-sdk";
import type { MatrixClient, Room } from "matrix-js-sdk";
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
    loadInvitePreviews,
    parseInvitePreview,
    removeInvitePreview,
    storeInvitePreview,
    type InvitePreviews,
} from "$lib/utils/invitePreview";

/**
 * Send `text` to every session of `userId` that our encryption settings allow,
 * as the preview of our invite to `roomId`. Best-effort: the message itself is
 * in the room either way. Never throws.
 */
export async function sendInvitePreview(
    roomId: string,
    userId: string,
    text: string,
): Promise<void> {
    try {
        const client = matrixClient;
        const crypto = client?.getCrypto();
        const ownUserId = client?.getUserId();
        const content = buildInvitePreview(roomId, text);
        if (!client || !crypto || !ownUserId || !content) return;
        // Already in the room (an existing DM was reused): nothing to preview.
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
        publish(
            storeInvitePreview(ownUserId, parsed.roomId, {
                sender,
                body: parsed.body,
                at: Date.now(),
            }),
        );
    };

    // Accepted, ignored or withdrawn, here or on another session.
    const onMembership = (room: Room, membership: string) => {
        if (membership === "invite" || !hasInvitePreview(room.roomId)) return;
        publish(removeInvitePreview(ownUserId, room.roomId));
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
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
        attached = false;
        document.removeEventListener("visibilitychange", onVisibility);
        client.off(RoomEvent.MyMembership as never, onMembership as never);
        client.off(
            ClientEvent.ReceivedToDeviceMessage as never,
            onToDevice as never,
        );
    };
}
