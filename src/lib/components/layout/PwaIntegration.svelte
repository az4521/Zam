<script lang="ts">
    import { untrack } from "svelte";
    import { attentionCount } from "$lib/stores/attention.svelte";
    import { voiceCallState } from "$lib/stores/voiceCall.svelte";
    import { syncAppBadge } from "$lib/utils/appBadge";
    import { badgeNavigator } from "$lib/nativeBadge";
    import { closeReadServiceWorkerNotifications } from "$lib/matrix/client";
    import {
        createWakeLockController,
        type WakeLockController,
    } from "$lib/utils/callWakeLock";

    // Holds the controller created below. Plain binding, read only inside untrack.
    let wake: WakeLockController | null = null;

    // Mount: create the wake lock controller first (effects run in declaration
    // order). Teardown (logout / unmount) releases the lock and clears the badge.
    $effect(() => {
        const controller = createWakeLockController();
        wake = controller;
        return () => {
            controller.dispose();
            wake = null;
            syncAppBadge(0, badgeNavigator());
        };
    });

    // Badge follows mentions and unread DMs.
    $effect(() => {
        const count = attentionCount();
        untrack(() => syncAppBadge(count, badgeNavigator()));
    });

    // The service worker sets the badge as well, from the notifications it
    // shows. While the app is in view its own count is the right one, so send
    // that again when the app comes back and whenever the worker set the badge.
    // Coming back also takes down notifications of chats read elsewhere.
    $effect(() => {
        const resync = () => {
            if (document.visibilityState !== "visible") return;
            syncAppBadge(attentionCount(), badgeNavigator(), true);
        };
        const onVisible = () => {
            if (document.visibilityState !== "visible") return;
            resync();
            closeReadServiceWorkerNotifications();
        };
        const onSwMessage = (e: MessageEvent) => {
            if (e.data?.type === "APP_BADGE_SET") resync();
        };
        const sw =
            "serviceWorker" in navigator ? navigator.serviceWorker : null;
        untrack(onVisible);
        document.addEventListener("visibilitychange", onVisible);
        sw?.addEventListener("message", onSwMessage);
        return () => {
            document.removeEventListener("visibilitychange", onVisible);
            sw?.removeEventListener("message", onSwMessage);
        };
    });

    // Keep the screen awake only for connected video calls.
    $effect(() => {
        // A brief reconnect keeps the lock, so the screen doesn't dim mid-call.
        const wanted =
            (voiceCallState.connState === "connected" ||
                voiceCallState.connState === "reconnecting") &&
            (voiceCallState.cameraOn || voiceCallState.videoTiles.length > 0);
        untrack(() => wake?.setWanted(wanted));
    });
</script>
