/**
 * Notifications for custom room events: event types the timeline does not
 * render (a widget's game moves, say) that still mention someone through
 * `m.mentions`. They stay hidden in the timeline, but a mention of this user
 * notifies like any message.
 *
 * The rule: a custom type notifies only when the push rules HIGHLIGHT it
 * (`.m.rule.is_user_mention`, a room mention, a keyword). A plain `notify`
 * (a room set to "all messages") is not enough: such events are machine
 * traffic, and their senders opt in to notifying through `m.mentions`.
 *
 * `static/sw.js` (region `mirrored:customNotify`) and
 * `MatrixMessagingService.java` carry a hand-written copy of
 * `isCustomNotifyType`; a test runs the service worker's copy against the
 * same table. Keep the three in step.
 */
import { t } from "$lib/i18n";
import { isPollStartEventType } from "./pollContent";
import { isFileOfferEventType } from "./fileTransfer";
import { isSilentZamEvent } from "./silentZamEvents";

/** Event types that notify as messages (the push rules' `notify` decides). */
export function isMessageNotifyType(type: string): boolean {
    return (
        type === "m.room.message" ||
        type === "m.sticker" ||
        isPollStartEventType(type) ||
        isFileOfferEventType(type)
    );
}

/**
 * Namespaces of spec and well-known client types: never "custom". Their
 * events (reactions, calls, receipts, layouts, ...) have their own handling
 * or none.
 */
const RESERVED_PREFIXES = ["m.", "org.matrix.", "io.element.", "im.vector."];

/**
 * A custom room event type: namespaced, not a message type, not a spec or
 * well-known client type, and not one of Zam's silent commands. State events
 * are the caller's to exclude (the type alone cannot tell).
 */
export function isCustomNotifyType(type: string): boolean {
    if (!type || !type.includes(".")) return false;
    if (isMessageNotifyType(type)) return false;
    if (isSilentZamEvent(type)) return false;
    return !RESERVED_PREFIXES.some((p) => type.startsWith(p));
}

export interface CustomNotifyInput {
    /** Falsy when the SDK gave us an event with no id: never notify then. */
    eventId: string | null | undefined;
    /** This event already went through the notification path once. */
    alreadyNotified: boolean;
    /** A fresh tail append (or a recovered gap event), not a mid-timeline insert. */
    isLiveAppend: boolean;
    isOwnEvent: boolean;
    /** A state event: never a notification of its own. */
    isState: boolean;
    /** The push `highlight` tweak, evaluated on the cleartext event. */
    highlight: boolean;
}

/** Whether a custom-type event raises a notification (see the module note). */
export function shouldNotifyCustomEvent(input: CustomNotifyInput): boolean {
    if (!input.eventId) return false;
    if (input.alreadyNotified) return false;
    if (!input.isLiveAppend) return false;
    if (input.isOwnEvent) return false;
    if (input.isState) return false;
    return input.highlight;
}

/** What a body-less custom event says after the sender's name. */
export function customEventSuffix(): string {
    return t("notificationPrivacy.sentAnUpdate");
}
