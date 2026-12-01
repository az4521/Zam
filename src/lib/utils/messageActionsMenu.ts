// Pure model for the full message-actions menu: the mobile bottom sheet
// (opened by the "⋯" button or a long-press) and the desktop right-click menu.
//
// Both list EVERY action the message offers, with its full name, so nobody has
// to decode the action bar's icons. Which rows appear, in what order, and how
// they label lives here so it can be tested without a DOM; MessageItem supplies
// the gating flags and each surface renders the result.
import { t } from "$lib/i18n";

/** Every action the menu can offer. */
export type MessageActionKey =
    | "react"
    | "reply"
    | "thread"
    | "forward"
    | "edit"
    | "copy-text"
    | "pin"
    | "copy-link"
    | "view-reactions"
    | "mark-unread"
    | "view-edit-history"
    | "view-source"
    | "report"
    | "redact"
    | "delete";

export interface MessageActionContext {
    /** Reactions apply (a sent, non-failed event). */
    canReact: boolean;
    /** Replying applies (every message the action bar is shown on). */
    canReply: boolean;
    /** Own message that can be edited in place. */
    canEdit: boolean;
    /**
     * The thread action this message offers: "reply" starts a thread on it,
     * "open" opens the thread it belongs to, null when threads don't apply.
     */
    thread: "reply" | "open" | null;
    /** A message or sticker that can be forwarded. */
    canForward: boolean;
    /** The message has body text worth copying. */
    canCopyText: boolean;
    /** The viewer may pin/unpin in this room. */
    canPin: boolean;
    /** The message is currently pinned (flips the pin row's label). */
    isPinned: boolean;
    /** A sent event with a shareable permalink (a real `$`-id, not a failure). */
    hasLink: boolean;
    /** The message has reactions to look through. */
    canViewReactions?: boolean;
    /** A sent main-timeline message the room can be marked unread from. */
    canMarkUnread?: boolean;
    /** The message has been edited, so its edit history can be listed. */
    canViewEditHistory?: boolean;
    /** The event's JSON can be inspected (every message the menu is shown on). */
    canViewSource: boolean;
    /** Someone else's non-failed message — reportable. */
    canReport: boolean;
    /** Someone else's non-failed message the viewer has redact power over. */
    canRedact: boolean;
    /** Own message — deletable by the sender. */
    canDelete: boolean;
}

export interface MessageActionRow {
    key: MessageActionKey;
    label: string;
    /** Destructive — rendered in the danger colour. */
    danger?: boolean;
    /**
     * Needs an in-sheet "are you sure?" step before it runs. Only `delete`
     * uses this on the sheet: unlike `redact`, deleting your own message has no
     * follow-up dialog of its own, so the confirmation lives in the sheet.
     */
    confirm?: boolean;
}

/**
 * Build the menu rows for one message. The everyday actions come first in the
 * action bar's order (react, reply, thread, forward, edit), then copy, pin and
 * inspection, with the destructive rows last. `delete` and `redact` never both
 * appear — delete is own-message only, redact is other-message only.
 */
export function messageActionsMenu(
    ctx: MessageActionContext,
): MessageActionRow[] {
    const rows: MessageActionRow[] = [];
    if (ctx.canReact)
        rows.push({ key: "react", label: t("messageItem.addReaction") });
    if (ctx.canReply)
        rows.push({ key: "reply", label: t("messageItem.reply") });
    if (ctx.thread)
        rows.push({
            key: "thread",
            label:
                ctx.thread === "open"
                    ? t("messageItem.openThread")
                    : t("messageItem.replyInThread"),
        });
    if (ctx.canForward)
        rows.push({ key: "forward", label: t("messageItem.forwardMessage") });
    if (ctx.canEdit)
        rows.push({ key: "edit", label: t("messageItem.editMessage") });
    if (ctx.canCopyText)
        rows.push({
            key: "copy-text",
            label: t("messageActionsMenu.copyText"),
        });
    if (ctx.canPin)
        rows.push({
            key: "pin",
            label: ctx.isPinned
                ? t("messageActionsMenu.unpin")
                : t("messageActionsMenu.pin"),
        });
    if (ctx.hasLink)
        rows.push({
            key: "copy-link",
            label: t("messageActionsMenu.copyLink"),
        });
    if (ctx.canViewReactions)
        rows.push({
            key: "view-reactions",
            label: t("messageActionsMenu.viewReactions"),
        });
    if (ctx.canMarkUnread)
        rows.push({
            key: "mark-unread",
            label: t("messageActionsMenu.markUnread"),
        });
    if (ctx.canViewEditHistory)
        rows.push({
            key: "view-edit-history",
            label: t("messageActionsMenu.viewEditHistory"),
        });
    if (ctx.canViewSource)
        rows.push({ key: "view-source", label: t("messageItem.viewSource") });
    if (ctx.canReport)
        rows.push({ key: "report", label: t("messageActionsMenu.report") });
    if (ctx.canRedact)
        rows.push({ key: "redact", label: t("common.remove"), danger: true });
    if (ctx.canDelete)
        rows.push({
            key: "delete",
            label: t("common.delete"),
            danger: true,
            confirm: true,
        });
    return rows;
}

// Solid glyphs matching the desktop toolbar buttons, so the touch sheet and
// the desktop "more" menu read as the same controls in a different layout.
export const MESSAGE_ACTION_ICONS: Record<MessageActionKey, string> = {
    react: "M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zM8.5 8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM15.5 8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM6.89 13.5h10.22c-.8 2.04-2.78 3.5-5.11 3.5s-4.31-1.46-5.11-3.5z",
    reply: "M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z",
    forward: "M14 9V5l7 7-7 7v-4.1c-5 0-8.5 1.6-11 5.1 1-5 4-10 11-11z",
    "copy-text":
        "M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z",
    thread: "M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM8 14H6v-2h2v2zm0-3H6V9h2v2zm0-3H6V6h2v2zm7 6h-5v-2h5v2zm3-3h-8V9h8v2zm0-3h-8V6h8v2z",
    edit: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z",
    pin: "M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z",
    "copy-link":
        "M3.9 12a3.1 3.1 0 0 1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12zM8 13h8v-2H8v2zm9-6h-4v1.9h4a3.1 3.1 0 0 1 0 6.2h-4V17h4a5 5 0 0 0 0-10z",
    "mark-unread":
        "M20 6.54V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h10.1A5 5 0 0 0 20 6.54zM19 1a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
    "view-edit-history":
        "M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z",
    "view-source":
        "M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z",
    "view-reactions":
        "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c-2.33 0-4.31-1.46-5.11-3.5h10.22c-.8 2.04-2.78 3.5-5.11 3.5z",
    report: "M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6z",
    redact: "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z",
    delete: "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z",
};
