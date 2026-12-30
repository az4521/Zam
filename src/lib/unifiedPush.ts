// Renderer-side bridge to the UnifiedPush plugin (UnifiedPushPlugin.java +
// UnifiedPushService.java): FCM-free push on Android through a distributor
// app the user picks (ntfy, NextPush, Sunup, ...). push.ts decides whether this
// or FCM is used and registers the Matrix pusher; this module only talks to
// native. Each account registers for itself and gets its own endpoint, so a
// homeserver can't match two accounts by it. Every export is safe to call off Android: it no-ops or reports
// "unavailable".

import { Capacitor, registerPlugin } from "@capacitor/core";
import type { PluginListenerHandle } from "@capacitor/core";
import type { PushAddress, RelayTestResult } from "$lib/utils/pushRoute";

export interface UnifiedPushDistributor {
    packageName: string;
    label: string;
}

export interface UnifiedPushStatus {
    /** Installed distributors (this app excluded). */
    distributors: UnifiedPushDistributor[];
    /** The distributor we last registered with, if still installed. */
    savedDistributor: string | null;
    /** Same, but only once the distributor has acknowledged a registration. */
    ackDistributor: string | null;
    /** Latest endpoint the distributor gave the account asked about
     *  (persisted natively). */
    endpoint: string | null;
    /** The Matrix push gateway paired with `endpoint`. */
    gateway: string | null;
    /** The addresses of all accounts. Missing from an older app. */
    accounts?: PushAddress[];
    /** This build has a Firebase config and the device has Play services. */
    fcmAvailable: boolean;
    /** The distributor to name for Web Push through Google: this app itself.
     *  Null without Play services, missing from an older app. */
    fcmDistributor?: string | null;
}

export interface UnifiedPushEndpoint extends Omit<PushAddress, "userId"> {
    /** Whose. Missing from an app older than per-account registrations. */
    userId?: string;
}

interface UnifiedPushPlugin {
    getStatus(options: { userId?: string }): Promise<UnifiedPushStatus>;
    register(options: {
        distributor: string;
        userId: string;
        accounts: string[];
        vapids: Record<string, string | null>;
    }): Promise<{ distributor: string }>;
    /** One account's registration, or every one. */
    unregister(options: { userId?: string }): Promise<void>;
    testPush(options: {
        userId: string;
        url: string;
        nonce: string;
        body: object;
    }): Promise<{ result: RelayTestResult | "unsent" }>;
    addListener(
        eventName: "endpoint",
        listenerFunc: (e: UnifiedPushEndpoint) => void,
    ): Promise<PluginListenerHandle>;
    addListener(
        eventName: "unregistered",
        listenerFunc: (e?: { userId?: string }) => void,
    ): Promise<PluginListenerHandle>;
    addListener(
        eventName: "registrationFailed",
        listenerFunc: (e: { reason: string; userId?: string }) => void,
    ): Promise<PluginListenerHandle>;
}

const UnifiedPush = registerPlugin<UnifiedPushPlugin>("UnifiedPush");

/** True only on a native Android build, where the plugin is registered. */
export function unifiedPushSupported(): boolean {
    return (
        Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android"
    );
}

const EMPTY_STATUS: UnifiedPushStatus = {
    distributors: [],
    savedDistributor: null,
    ackDistributor: null,
    endpoint: null,
    gateway: null,
    fcmAvailable: false,
};

let lastStatus: UnifiedPushStatus | null = null;

/** The status as last read since the app started, for a page to show at once. */
export function lastUnifiedPushStatus(): UnifiedPushStatus | null {
    return lastStatus;
}

export async function getUnifiedPushStatus(
    userId?: string,
): Promise<UnifiedPushStatus> {
    if (!unifiedPushSupported()) return EMPTY_STATUS;
    try {
        const s = await UnifiedPush.getStatus(userId ? { userId } : {});
        lastStatus = {
            ...EMPTY_STATUS,
            ...s,
            distributors: s.distributors ?? [],
        };
        return lastStatus;
    } catch {
        return EMPTY_STATUS;
    }
}

/** Ask the distributor for an endpoint for each of `accounts`, all that are
 *  signed in, `userId` being the open one; others' registrations are dropped.
 *  They arrive via onUnifiedPushEvents. `vapids` has the server key to register
 *  each one for; one that is not in it keeps what it has. */
export async function registerUnifiedPush(
    distributor: string,
    userId: string,
    accounts: string[],
    vapids: Record<string, string | null> = {},
): Promise<void> {
    await UnifiedPush.register({ distributor, userId, accounts, vapids });
}

/** Drop `userId`'s registration, or without one all of them. */
export async function unregisterUnifiedPush(userId?: string): Promise<void> {
    if (!unifiedPushSupported()) return;
    await UnifiedPush.unregister(userId ? { userId } : {}).catch(() => {});
}

/** Send this device a push with `body`, which has `nonce` in it, through the
 *  relay at `url`. "unsent": the relay could not be asked. Takes up to a minute. */
export async function testRelayPush(options: {
    userId: string;
    url: string;
    nonce: string;
    body: object;
}): Promise<RelayTestResult | "unsent"> {
    return (await UnifiedPush.testPush(options)).result;
}

export interface UnifiedPushHandlers {
    onEndpoint: (e: UnifiedPushEndpoint) => void;
    /** Another signed-in account's address came or changed. */
    onOtherEndpoint: (e: UnifiedPushEndpoint) => void;
    onUnregistered: () => void;
    onFailed: (reason: string) => void;
}

/** Subscribe to `userId`'s native endpoint changes; returns an unsubscribe function. */
export async function onUnifiedPushEvents(
    userId: string,
    handlers: UnifiedPushHandlers,
): Promise<() => Promise<void>> {
    const ours = (e?: { userId?: string }) => !e?.userId || e.userId === userId;
    const handles = await Promise.all([
        UnifiedPush.addListener("endpoint", (e) => {
            if (ours(e)) handlers.onEndpoint(e);
            else handlers.onOtherEndpoint(e);
        }),
        UnifiedPush.addListener("unregistered", (e) => {
            if (ours(e)) handlers.onUnregistered();
        }),
        UnifiedPush.addListener("registrationFailed", (e) => {
            if (ours(e)) handlers.onFailed(e.reason);
        }),
    ]);
    return async () => {
        await Promise.all(handles.map((h) => h.remove()));
    };
}

// ── Provider preference (device-local) ─────────────────────────────────────

/**
 * Which transport this device uses for push:
 *   "auto"        UnifiedPush if a distributor was chosen before, or if FCM
 *                 can't work here and exactly one distributor is installed;
 *                 otherwise FCM.
 *   "fcm"         always FCM (Google).
 *   "up:<pkg>"    UnifiedPush through that distributor.
 */
export type PushProviderPref = "auto" | "fcm" | `up:${string}`;

const PREF_KEY = "pushProvider";

export function getPushProviderPref(): PushProviderPref {
    try {
        const v = localStorage.getItem(PREF_KEY);
        if (v === "fcm" || (v && v.startsWith("up:") && v.length > 3))
            return v as PushProviderPref;
    } catch {
        /* storage unavailable */
    }
    return "auto";
}

export function setPushProviderPref(pref: PushProviderPref): void {
    try {
        if (pref === "auto") localStorage.removeItem(PREF_KEY);
        else localStorage.setItem(PREF_KEY, pref);
    } catch {
        /* storage unavailable */
    }
}

export type ResolvedPushProvider =
    | { kind: "fcm" }
    | { kind: "unifiedpush"; distributor: string }
    | { kind: "none" };

/**
 * Pure: pick the transport from the preference and what's installed.
 * Kept SDK-free so it can be unit-tested.
 */
export function resolvePushProvider(
    pref: PushProviderPref,
    status: Pick<
        UnifiedPushStatus,
        "distributors" | "savedDistributor" | "fcmAvailable"
    >,
    fcmConfigured: boolean,
): ResolvedPushProvider {
    const installed = status.distributors.map((d) => d.packageName);
    const fcm: ResolvedPushProvider =
        fcmConfigured && status.fcmAvailable
            ? { kind: "fcm" }
            : { kind: "none" };

    if (pref === "fcm") return fcm;
    if (pref.startsWith("up:")) {
        const pkg = pref.slice(3);
        // The chosen distributor was uninstalled: fall back like "auto".
        if (installed.includes(pkg))
            return { kind: "unifiedpush", distributor: pkg };
    }
    if (status.savedDistributor && installed.includes(status.savedDistributor))
        return { kind: "unifiedpush", distributor: status.savedDistributor };
    if (fcm.kind === "fcm") return fcm;
    if (installed.length === 1)
        return { kind: "unifiedpush", distributor: installed[0] };
    return { kind: "none" };
}
