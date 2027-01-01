// Decrypting push notifications.
//
// Pushes are event_id_only, and the two things that turn them into a visible
// notification (static/sw.js on the web, MatrixMessagingService.java on
// Android) fetch the event from the homeserver themselves. Neither holds the
// E2EE keys — those live in this page's crypto store — so an encrypted message
// used to arrive as plain "m.room.encrypted" and the notification could only
// say "<sender> sent a message".
//
// This module lets them ask a running page instead: given a room and event id,
// it decrypts the event with the live client and answers with the cleartext
// type and content. When no page is running (or the page released its store in
// the background) nobody answers and the headless decryptor takes over.

import { Capacitor, registerPlugin } from "@capacitor/core";
import type { PluginListenerHandle } from "@capacitor/core";
import {
    fetchSingleEvent,
    isBackgroundReleased,
    waitForEventDecryption,
} from "$lib/matrix/client";
import { getClient } from "$lib/matrix/runtime";
import { holdPageAlive } from "$lib/stores/pageKeepAlive";
import {
    parseNativeNotificationTap,
    type NativeNotificationTap,
} from "$lib/utils/nativeNotificationTap";

export interface DecryptedForPush {
    type: string;
    content: Record<string, unknown>;
}

/**
 * The cleartext of one event, or null when this page cannot provide it: no
 * client, a room this account is not in, or an event that will not decrypt.
 * Never throws. `mark`, when given, is told each stage as it completes (for
 * the Android timing log).
 */
export async function decryptForPush(
    roomId: unknown,
    eventId: unknown,
    mark: (stage: string) => void = () => {},
): Promise<DecryptedForPush | null> {
    if (typeof roomId !== "string" || typeof eventId !== "string") return null;
    try {
        if (isBackgroundReleased()) {
            mark("released");
            return null;
        }
        const client = getClient();
        const room = client?.getRoom(roomId);
        // Not in this room → the push belongs to some other session; say
        // nothing rather than decrypting on its behalf.
        if (!client || !room) {
            mark("no-room");
            return null;
        }
        let ev = room.findEventById(eventId) ?? null;
        if (ev) {
            await client.decryptEventIfNeeded(ev);
            mark("local");
        }
        if (
            !ev ||
            ev.isDecryptionFailure() ||
            ev.getType() === "m.room.encrypted"
        ) {
            ev = await fetchSingleEvent(roomId, eventId, {
                newestEdit: false,
            });
            mark("fetched");
        }
        if (
            !ev ||
            ev.isDecryptionFailure() ||
            ev.getType() === "m.room.encrypted"
        ) {
            ev = await waitForEventDecryption(roomId, eventId, ev, 1500);
            mark("waited");
        }
        if (!ev || ev.isDecryptionFailure()) {
            mark("undecryptable");
            return null;
        }
        const type = ev.getType();
        if (type === "m.room.encrypted") return null;
        return {
            type,
            content: (ev.getContent() ?? {}) as Record<string, unknown>,
        };
    } catch {
        return null;
    }
}

interface PushDecryptPlugin {
    setActive(options: { active: boolean }): Promise<void>;
    respond(options: {
        requestId: string;
        timings?: string;
        type?: string;
        content?: Record<string, unknown>;
    }): Promise<void>;
    respondReply?(options: {
        requestId: string;
        outcome: NotificationReplyOutcome;
    }): Promise<void>;
    addListener(
        eventName: "replyRequest",
        listenerFunc: (e: {
            requestId: string;
            roomId: string;
            userId: string;
            eventId?: string;
            text: string;
        }) => void,
    ): Promise<PluginListenerHandle>;
    addListener(
        eventName: "decryptRequest",
        listenerFunc: (e: {
            requestId: string;
            roomId: string;
            eventId: string;
        }) => void,
    ): Promise<PluginListenerHandle>;
    peekPendingTap?(): Promise<{ tap?: unknown }>;
    takePendingTap?(options?: { id?: string }): Promise<{ tap?: unknown }>;
    clearPendingTap?(options?: { id?: string }): Promise<void>;
    addListener(
        eventName: "notificationTap",
        listenerFunc: (e: unknown) => void,
    ): Promise<PluginListenerHandle>;
}

const PushDecrypt = registerPlugin<PushDecryptPlugin>("PushDecrypt");

function isAndroidWithPlugin(): boolean {
    return (
        Capacitor.isNativePlatform() &&
        Capacitor.getPlatform() === "android" &&
        Capacitor.isPluginAvailable("PushDecrypt")
    );
}

/**
 * Tell the native push service whether to ask this page at all. False once the
 * page let go of its crypto store in the background (backgroundRelease.ts):
 * waiting on it then only delays the hidden decryptor.
 */
export async function setPushDecryptPageActive(active: boolean): Promise<void> {
    if (!isAndroidWithPlugin()) return;
    try {
        await PushDecrypt.setActive({ active });
    } catch {
        /* an older native shell without setActive: it always asks */
    }
}

/**
 * What the page did with a reply typed into an Android notification: "sent",
 * "failed" (it tried; the native side tells the user), or "skipped" (not this
 * page's to send: another account, or the client is not up), which lets the
 * hidden push page send it instead.
 */
export type NotificationReplyOutcome = "sent" | "failed" | "skipped";

export interface PushResponderOptions {
    /** Send a notification reply without bringing the app forward. */
    onReply?: (req: {
        roomId: string;
        userId: string;
        eventId?: string;
        text: string;
    }) => Promise<NotificationReplyOutcome>;
}

/**
 * Answer decrypt requests from the service worker (a MessagePort reply to a
 * DECRYPT_FOR_PUSH message) and, on Android, from the native push service.
 * Returns the teardown.
 */
export function startPushDecryptResponder(
    options: PushResponderOptions = {},
): () => void {
    const cleanups: (() => void)[] = [];

    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        const onMessage = (e: MessageEvent) => {
            const data = e.data as {
                type?: string;
                roomId?: unknown;
                eventId?: unknown;
            } | null;
            if (data?.type !== "DECRYPT_FOR_PUSH") return;
            const port = e.ports[0];
            if (!port) return;
            void decryptForPush(data.roomId, data.eventId).then((result) => {
                try {
                    port.postMessage(result);
                } catch {
                    /* the worker gave up on us */
                }
            });
        };
        navigator.serviceWorker.addEventListener("message", onMessage);
        cleanups.push(() =>
            navigator.serviceWorker.removeEventListener("message", onMessage),
        );
    }

    if (isAndroidWithPlugin()) {
        // A fresh page (the reload after a background release included)
        // answers again; the flag lives in the native process, not here.
        void setPushDecryptPageActive(true);
        let handle: PluginListenerHandle | null = null;
        let stopped = false;
        void PushDecrypt.addListener("decryptRequest", (req) => {
            // Stage names and offsets only (logged to logcat): never content.
            const start = performance.now();
            const marks: string[] = [];
            const mark = (stage: string) =>
                marks.push(
                    `${stage}=${Math.round(performance.now() - start)}ms`,
                );
            void decryptForPush(req.roomId, req.eventId, mark).then((result) =>
                PushDecrypt.respond({
                    requestId: req.requestId,
                    timings: marks.join(" "),
                    ...(result ?? {}),
                }).catch(() => {}),
            );
        })
            .then((h) => {
                if (stopped) void h.remove();
                else handle = h;
            })
            .catch(() => {});
        cleanups.push(() => {
            stopped = true;
            void handle?.remove();
        });

        const onReply = options.onReply;
        if (onReply) {
            let replyHandle: PluginListenerHandle | null = null;
            void PushDecrypt.addListener("replyRequest", (req) => {
                const answer = (outcome: NotificationReplyOutcome) =>
                    PushDecrypt.respondReply?.({
                        requestId: req.requestId,
                        outcome,
                    }).catch(() => {});
                if (isBackgroundReleased()) {
                    void answer("skipped");
                    return;
                }
                // The page must not let go of its store mid-send: the native
                // side would hand the same reply to the hidden page.
                const release = holdPageAlive();
                void onReply({
                    roomId: req.roomId,
                    userId: req.userId,
                    eventId: req.eventId || undefined,
                    text: req.text,
                })
                    .catch((): NotificationReplyOutcome => "failed")
                    .then(answer)
                    .finally(release);
            })
                .then((h) => {
                    if (stopped) void h.remove();
                    else replyHandle = h;
                })
                .catch(() => {});
            cleanups.push(() => void replyHandle?.remove());
        }
    }

    return () => {
        for (const c of cleanups) c();
    };
}

const TAP_BRIDGE_TIMEOUT_MS = 1500;

function markNativeTapBridgeActive(): void {
    if (typeof window !== "undefined") {
        (
            window as unknown as { __matrixNativeTapBridge?: boolean }
        ).__matrixNativeTapBridge = true;
    }
}

async function withTapTimeout<T>(promise: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        return await Promise.race([
            promise,
            new Promise<never>((_, reject) => {
                timer = setTimeout(
                    () => reject(new Error("native tap timeout")),
                    TAP_BRIDGE_TIMEOUT_MS,
                );
            }),
        ]);
    } finally {
        if (timer !== undefined) clearTimeout(timer);
    }
}

/**
 * Inspect the pending Android notification tap without consuming it.
 * Marks `__matrixNativeTapBridge` on success so MainActivity's legacy
 * evaluateJavascript fallback stays silent; older APKs without this method
 * fail here and keep using the legacy fallback.
 */
export async function peekPendingNativeTap(): Promise<NativeNotificationTap | null> {
    if (!isAndroidWithPlugin() || !PushDecrypt.peekPendingTap) return null;
    try {
        const res = await withTapTimeout(PushDecrypt.peekPendingTap());
        markNativeTapBridgeActive();
        return parseNativeNotificationTap(res?.tap);
    } catch {
        return null;
    }
}

/**
 * Atomically consume the pending Android notification tap (optionally matching `id`).
 */
export async function takePendingNativeTap(
    id?: string,
): Promise<NativeNotificationTap | null> {
    if (!isAndroidWithPlugin() || !PushDecrypt.takePendingTap) return null;
    try {
        const res = await withTapTimeout(
            PushDecrypt.takePendingTap(id ? { id } : {}),
        );
        markNativeTapBridgeActive();
        return parseNativeNotificationTap(res?.tap);
    } catch {
        return null;
    }
}

/**
 * Subscribe to live Android notification taps pushed while the WebView is running.
 * Claims each tap atomically via `takePendingNativeTap(tap.id)` before invoking
 * `handler`, guaranteeing at-most-once execution.
 */
export function onNativeNotificationTap(
    handler: (tap: NativeNotificationTap) => void,
    shouldHandle?: () => boolean,
): () => void {
    if (!isAndroidWithPlugin()) return () => {};
    let handle: PluginListenerHandle | null = null;
    let stopped = false;
    void PushDecrypt.addListener("notificationTap", (raw) => {
        if (stopped || (shouldHandle && !shouldHandle())) return;
        const parsed = parseNativeNotificationTap(raw);
        if (!parsed) return;
        void takePendingNativeTap(parsed.id).then((claimed) => {
            if (stopped || !claimed || (shouldHandle && !shouldHandle()))
                return;
            handler(claimed);
        });
    })
        .then((h) => {
            if (stopped) void h.remove();
            else handle = h;
        })
        .catch(() => {});
    return () => {
        stopped = true;
        void handle?.remove();
    };
}
