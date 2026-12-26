import {
    invitePreviewFor,
    type InvitePreviews,
} from "$lib/utils/invitePreview";

let previews = $state.raw<InvitePreviews>({});

/** Set by matrix/invitePreview.ts, for the account that is signed in. */
export function setInvitePreviews(next: InvitePreviews): void {
    previews = next;
}

/** The first message behind a DM invite, when the inviter's Zam sent it. */
export function getInvitePreview(
    roomId: string,
    inviter: string | null,
): string | null {
    return invitePreviewFor(previews, roomId, inviter);
}

export function hasInvitePreview(roomId: string): boolean {
    return Object.hasOwn(previews, roomId);
}
