// Renderer side of notifications while the desktop app is quit. The setting
// and the registration live in the Electron main process
// (electron/desktopPush.cjs), because a push can start Zam with no page to
// ask. Every function is safe to call on web and mobile, where it does nothing.

import type { PushAddress } from "$lib/utils/pushRoute";

export interface DesktopPushStatus {
    enabled: boolean;
    /** Whose endpoint this is, where each account has its own. */
    userId?: string | null;
    distributor: string | null;
    distributors: { name: string; label: string }[];
    endpoint: string | null;
    /** The Matrix gateway to pair with the endpoint; null for WNS, which goes
     *  through the project's own Sygnal. */
    gateway: string | null;
    /** The addresses of all accounts, where each has its own. */
    accounts?: PushAddress[];
    /** The open account's keys, as in its PushAddress. */
    p256dh?: string | null;
    auth?: string | null;
    vapid?: string | null;
    /** Why there is no endpoint: "NO_DISTRIBUTOR", "UNREGISTERED", "FAILED" or
     *  the distributor's own reason ("ACTION_REQUIRED", "NETWORK", ...). */
    error: string | null;
}

function bridge() {
    return typeof window !== "undefined" ? window.desktop?.push : undefined;
}

/** This platform has a push service Zam can use (Linux: UnifiedPush, Windows:
 *  WNS). */
export function hasDesktopPush(): boolean {
    return bridge()?.supported === true;
}

/** The service is Microsoft's (electron/windowsPush.cjs), not UnifiedPush. */
export function isWindowsPush(): boolean {
    return hasDesktopPush() && bridge()?.service === "wns";
}

export async function getDesktopPushStatus(): Promise<DesktopPushStatus | null> {
    return (await bridge()?.info()) ?? null;
}

/** `userId` is open: the status with its own endpoint, or for the whole app
 *  where the system gives only one. `accounts` are all that are signed in; the
 *  registrations of others are dropped. `vapids` has the server key to register
 *  each one for; one that is not in it keeps what it has. */
export async function openDesktopPushAccount(
    userId: string,
    accounts: string[],
    vapids: Record<string, string | null> = {},
): Promise<DesktopPushStatus | null> {
    const b = bridge();
    return (
        (await (b?.account
            ? b.account(userId, accounts, vapids)
            : b?.info())) ?? null
    );
}

/** The account signed out, or wants no notifications here. */
export function forgetDesktopPushAccount(userId: string): void {
    bridge()?.forget?.(userId);
}

/** An account is signed in and wants notifications: where push is on by default
 *  (Windows), the main process may now set it up. */
export function desktopPushSignedIn(): void {
    bridge()?.signedIn?.();
}

export async function setDesktopPushEnabled(
    enabled: boolean,
    distributor?: string,
): Promise<DesktopPushStatus | null> {
    return (await bridge()?.setEnabled(enabled, distributor)) ?? null;
}

/** Follow registration changes; returns an unsubscribe. */
export function onDesktopPushStatus(
    cb: (status: DesktopPushStatus) => void,
): () => void {
    return bridge()?.onStatus(cb) ?? (() => {});
}

/** The homeserver's test push for a new pusher arrived (MSC4174). Returns an
 *  unsubscribe. */
export function onDesktopPushAck(
    cb: (ack: { userId: string; appId: string; token: string }) => void,
): () => void {
    return bridge()?.onAck?.(cb) ?? (() => {});
}

/** A notification shown before the window existed was clicked: its room, as a
 *  deep-link hash (utils/deepLinkHash.ts). Returns an unsubscribe. */
export function onDesktopPushOpen(cb: (hash: string) => void): () => void {
    return bridge()?.onOpen(cb) ?? (() => {});
}

/** Pushes that arrive while Zam runs, as the gateway's JSON. Returns an
 *  unsubscribe. */
export function onDesktopPushMessage(
    cb: (message: string) => void,
): () => void {
    return bridge()?.onMessage?.(cb) ?? (() => {});
}

/** A reply typed into a notification that was shown before Zam opened. */
export interface DesktopPushReply {
    roomId: string;
    eventId?: string;
    userId: string;
    text: string;
    /** It did not go out: back into the composer with it, never sent. */
    unsent: boolean;
}

/** Replies from such notifications. Returns an unsubscribe. */
export function onDesktopPushReply(
    cb: (reply: DesktopPushReply) => void,
): () => void {
    return bridge()?.onReply?.(cb) ?? (() => {});
}
