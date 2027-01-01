// Sending an edit of one of your own messages: the inline editor
// (MessageItem) and the composer's `s/old/new/` (sedEdit.ts) both go through
// here, so the two produce identical replacement events.

import type { MatrixEvent, Room } from "matrix-js-sdk";
import {
    getCustomEmojis,
    getMentionGroups,
    getRoomMembers,
    sendEdit,
} from "$lib/matrix/client";
import {
    buildFormattedBody,
    emoticonsFromHtml,
    mentionsFromHtml,
} from "$lib/utils/messageBody";
import { replaceEmojiShortcodes } from "$lib/data/emojiShortcodes";
import {
    lastEditableOwnMessage,
    mediaEditBase,
} from "$lib/utils/editableMessage";
import { stripBodyFallback } from "$lib/utils/replyFallback";
import { displayContent } from "$lib/utils/displayContent";
import {
    convertInlineTimestampsInBody,
    restoreInlineTimestampTokens,
} from "$lib/utils/inlineTimestamp";
import { applySedCommand, type SedCommand } from "$lib/utils/sedEdit";
import { expandGroupMentions } from "$lib/utils/mentionGroups";
import { roomsState } from "$lib/stores/rooms.svelte";
import { enablePacksUsed } from "$lib/stores/packAutoEnable";
import { bumpReactionTick } from "$lib/stores/messages.svelte";

/**
 * The text an edit of `event` starts from: its current body, minus any reply
 * fallback, with each inline timestamp's UTC text put back as its `<t:N:S>`
 * token (from the formatted body's Zam <time> elements).
 */
export function editableBody(event: MatrixEvent): string {
    const content = displayContent(event);
    const raw = (content?.body as string | undefined) ?? "";
    const isReply =
        !!event.getOriginalContent()?.["m.relates_to"]?.["m.in_reply_to"];
    const plain = isReply ? stripBodyFallback(raw) : raw;
    return restoreInlineTimestampTokens(
        plain,
        content?.formatted_body as string | undefined,
    );
}

/**
 * Whether `text` is empty once trimmed, for an event that is not captioned
 * media: such an edit would leave nothing, so callers offer to delete instead.
 */
export function isEmptyEdit(event: MatrixEvent, text: string): boolean {
    return !text.trim() && !mediaEditBase(event.getContent());
}

/** Send `text` as the new content of `event`. Throws when the send fails. */
export async function sendMessageEdit(
    room: Room,
    event: MatrixEvent,
    text: string,
    mentions?: Map<string, string>,
): Promise<void> {
    // Custom emotes for this edit: the current packs, then the message's own,
    // which win on a shortcode clash (later entries overwrite), so an edit
    // never swaps an image and keeps one whose pack is gone. One the message
    // names with its pack (`:cat/my_pack:`) is found in the packs by that.
    const packEmotes = getCustomEmojis(room, roomsState.activeSpaceId);
    const oldBody = String(event.getContent().body ?? "");
    const editEmotes = [
        ...packEmotes,
        ...emoticonsFromHtml(
            event.getContent().formatted_body as string | undefined,
        ).filter(
            (own) =>
                !packEmotes.some(
                    (e) =>
                        e.token !== undefined &&
                        e.mxcUrl === own.mxcUrl &&
                        oldBody.includes(`:${e.token}:`),
                ),
        ),
    ];
    // Unicode `:shortcode:`s become emoji, as in the composer.
    const trimmed = replaceEmojiShortcodes(text.trim(), (code) =>
        editEmotes.some((e) => e.shortcode === code),
    );
    // Captioned media: the edit restates the media content, and an empty
    // caption just strips the caption (body falls back to the file name).
    const mediaBase = mediaEditBase(event.getContent());
    // Plain body: inline timestamp tokens read as their UTC text. The formatted
    // body below is built from `trimmed` and keeps them as <time> elements.
    const newBody =
        convertInlineTimestampsInBody(trimmed) ||
        String(mediaBase?.filename ?? "");
    // Same rich-body pipeline as the composer, so a typed :shortcode: becomes
    // the custom emote.
    // Mention pills: the ones already in the message's formatted_body (so they
    // survive a plain-text edit), merged with any the editor just inserted,
    // which win on a clash. Bare MXIDs typed in the body link to room members.
    const mentionMap = new Map(
        mentionsFromHtml(
            event.getContent().formatted_body as string | undefined,
        ),
    );
    for (const [token, userId] of mentions ?? []) mentionMap.set(token, userId);
    const built = trimmed
        ? buildFormattedBody(trimmed, {
              mentions: mentionMap,
              customEmojis: editEmotes,
              memberIds: new Set(getRoomMembers(room).map((m) => m.userId)),
          })
        : null;
    const formattedBody = built?.html ?? null;
    enablePacksUsed(
        formattedBody,
        room,
        event.getContent().formatted_body as string | undefined,
    );
    // Members of any "@handle" group in the new text (role pings), so the
    // edit notifies them as a fresh send would.
    const groupIds = trimmed
        ? expandGroupMentions(trimmed, getMentionGroups(room.roomId))
        : [];
    // Latest resolved mentions live on the post-replacement content (the SDK
    // folds m.new_content in), so this carries them forward through the edit
    // per the v1.7 mentions module.
    await sendEdit(
        room.roomId,
        event.getId() ?? "",
        newBody,
        formattedBody ?? undefined,
        event.getContent()["m.mentions"],
        mediaBase,
        built
            ? {
                  userIds: [
                      ...new Set([...built.mentionedUserIds, ...groupIds]),
                  ],
                  room: built.mentionsRoom,
              }
            : undefined,
    );
    bumpReactionTick();
}

export type SedEditResult = "edited" | "no-message" | "no-match" | "empty";

/** Apply `cmd` to your newest editable message in `events`. Throws when the send fails. */
export async function sedEditLastMessage(
    room: Room,
    events: MatrixEvent[],
    userId: string | null,
    cmd: SedCommand,
): Promise<SedEditResult> {
    const event = lastEditableOwnMessage(events, userId);
    if (!event) return "no-message";
    const next = applySedCommand(editableBody(event), cmd);
    if (next === null) return "no-match";
    if (isEmptyEdit(event, next)) return "empty";
    await sendMessageEdit(room, event, next);
    return "edited";
}
