// Icons for the message actions, from lucide like the rest of the app. Shared
// by the hover bar, the desktop "more" popup and the touch actions sheet so the
// same action always shows the same icon.
import {
    Code,
    Copy,
    Eraser,
    Flag,
    Forward,
    History,
    Link,
    MessageSquareDot,
    MessageSquareText,
    Pencil,
    Pin,
    Reply,
    Smile,
    Trash2,
    Users,
} from "lucide-svelte";
import type { MessageActionKey } from "$lib/utils/messageActionsMenu";

export type ActionIcon = typeof Pin;

export const MESSAGE_ACTION_ICONS: Record<MessageActionKey, ActionIcon> = {
    react: Smile,
    reply: Reply,
    thread: MessageSquareText,
    forward: Forward,
    edit: Pencil,
    "copy-text": Copy,
    pin: Pin,
    "copy-link": Link,
    "view-reactions": Users,
    "mark-unread": MessageSquareDot,
    "view-edit-history": History,
    "view-source": Code,
    report: Flag,
    redact: Eraser,
    delete: Trash2,
};
