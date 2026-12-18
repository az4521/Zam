// Mobile (Android native, iOS PWA, mobile standalone PWA): keep push
// decryption working while the app sits in the background.
//
// A push is decrypted by asking this page (pushDecrypt.ts) or, failing that,
// by the headless decryptor (pushDecryptHeadless.ts), which may only open the
// crypto store while no page holds its lock. When the OS freezes a
// backgrounded page, its JavaScript stops running so it can't decrypt pushes,
// yet it still holds the crypto store lock and shuts the headless decryptor
// out.
//
// So once hidden (immediately on iOS PWA, after a short delay on Android and
// mobile standalone PWAs), the page marks itself inactive, stops its client
// (closing its OlmMachine), and releases the store lock and app-page lock once
// the crypto engine is idle. Coming back re-acquires the app-page lock, syncs
// any tokens refreshed while backgrounded, and restarts crypto and sync in
// place (reloading with drafts saved if tokens rotated or restart fails).

import { Capacitor } from "@capacitor/core";
import {
    BLOCKER_RETRY_MS,
    backgroundReleaseDelayMs,
    releaseBlocker,
} from "$lib/utils/backgroundRelease";
import {
    hasSendsInFlight,
    releaseClientForBackground,
    restartAfterBackgroundRelease,
} from "$lib/matrix/client";
import { getClient } from "$lib/matrix/runtime";
import { logSync } from "$lib/matrix/syncLog";
import { setPushDecryptPageActive } from "$lib/pushDecrypt";
import { saveDraftsForReload } from "$lib/stores/composerDrafts.svelte";
import { voiceCallState } from "$lib/stores/voiceCall.svelte";
import { liveLocationState } from "$lib/stores/liveLocation.svelte";
import { hasOutboxItems } from "$lib/stores/outbox.svelte";
import { pageKeepAliveHolds } from "$lib/stores/pageKeepAlive";
import { isIosHomeScreenApp } from "$lib/webPush";
import { isAccountSwitchInProgress } from "$lib/stores/accountSwitch";

/** Start watching for the app going to the background. Returns the teardown. */
export function initBackgroundRelease(): () => void {
    const isAndroidNative =
        Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
    const isIosPwa = isIosHomeScreenApp();
    const isMobileStandalonePwa =
        !Capacitor.isNativePlatform() &&
        !isIosPwa &&
        typeof window !== "undefined" &&
        typeof navigator !== "undefined" &&
        navigator.maxTouchPoints > 0 &&
        !!window.matchMedia?.("(display-mode: standalone)").matches;

    const delay = backgroundReleaseDelayMs({
        isAndroidNative,
        isIosPwa,
        isMobileStandalonePwa,
    });
    if (delay === null) return () => {};

    let timer: ReturnType<typeof setTimeout> | null = null;
    // The release in progress or done; null while the page holds the store.
    let release: Promise<void> | null = null;
    // Coming back: restarting in place (or reloading). One at a time.
    let returning: Promise<void> | null = null;
    let lastBlockerReason: string | null = null;

    const clearTimer = () => {
        if (timer !== null) {
            clearTimeout(timer);
            timer = null;
        }
    };

    const tryRelease = (force = false) => {
        timer = null;
        if (release || returning) return;
        if (!force && document.visibilityState !== "hidden") return;
        if (!getClient()) return;
        const why = releaseBlocker({
            inCall:
                voiceCallState.roomId !== null ||
                voiceCallState.joinPendingRoomId !== null,
            sharingLiveLocation: liveLocationState.shares.size > 0,
            outboxPending: hasOutboxItems(),
            sendsInFlight: hasSendsInFlight(),
            keepAliveHolds: pageKeepAliveHolds(),
        });
        if (why) {
            // Re-check periodically while hidden so a transient blocker (such
            // as an outgoing send finishing) does not strand the lock forever.
            if (why !== lastBlockerReason) {
                lastBlockerReason = why;
                logSync(`background release skipped: ${why}`);
            }
            if (!force && document.visibilityState === "hidden") {
                timer = setTimeout(() => tryRelease(false), BLOCKER_RETRY_MS);
            }
            return;
        }
        lastBlockerReason = null;
        release = Promise.all([
            setPushDecryptPageActive(false),
            releaseClientForBackground(),
        ]).then(() => {});
    };

    const scheduleOrRelease = () => {
        if (release || returning || document.visibilityState !== "hidden") {
            return;
        }
        if (delay === 0) {
            clearTimer();
            tryRelease(false);
        } else if (timer === null) {
            timer = setTimeout(() => tryRelease(false), delay);
        }
    };

    const comeBack = async (released: Promise<void>) => {
        if (isAccountSwitchInProgress()) return;
        await released.catch(() => {});
        if (isAccountSwitchInProgress()) return;
        let restarted = false;
        try {
            restarted = await restartAfterBackgroundRelease();
        } catch (err) {
            logSync(`restart after the background release failed: ${err}`);
        }
        if (isAccountSwitchInProgress()) return;
        if (!restarted) {
            // The client is gone for good (or tokens rotated while away):
            // start over, as an account switch does. Drafts come back with it.
            saveDraftsForReload();
            window.location.reload();
            return;
        }
        await setPushDecryptPageActive(true);
    };

    const startComeBack = () => {
        lastBlockerReason = null;
        clearTimer();
        if (isAccountSwitchInProgress()) return;
        if (release && !returning) {
            const released = release;
            returning = comeBack(released).finally(() => {
                release = null;
                returning = null;
                // A quick visible->hidden transition while restarting must not
                // leave the hidden app holding the store lock.
                if (document.visibilityState === "hidden") {
                    scheduleOrRelease();
                }
            });
        }
    };

    const onVisibility = () => {
        if (document.visibilityState === "hidden") {
            scheduleOrRelease();
            return;
        }
        startComeBack();
    };

    const onPageHide = () => {
        clearTimer();
        tryRelease(true);
    };

    const onPageShow = () => {
        if (document.visibilityState === "visible") startComeBack();
    };

    document.addEventListener("visibilitychange", onVisibility);
    if (delay === 0) {
        window.addEventListener("pagehide", onPageHide);
        window.addEventListener("pageshow", onPageShow);
    }

    return () => {
        document.removeEventListener("visibilitychange", onVisibility);
        if (delay === 0) {
            window.removeEventListener("pagehide", onPageHide);
            window.removeEventListener("pageshow", onPageShow);
        }
        clearTimer();
    };
}
