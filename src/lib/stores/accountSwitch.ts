// Switching the active account: shared by the account switcher and by a
// notification tapped for an account that isn't the active one.

import { leaveVoiceCall } from "$lib/matrix/client";
import { settleTokenRefreshes } from "$lib/inactiveAccountTokens";
import { switchActive } from "$lib/stores/accounts.svelte";
import { clearAllNotificationSurfaces } from "$lib/utils/notificationSurfaces";

let switchTarget: string | null = null;

export function isAccountSwitchInProgress(): boolean {
    return switchTarget !== null;
}

/** Test-only reset for the in-progress switch guard. */
export function resetAccountSwitchForTests(): void {
    switchTarget = null;
}

export async function switchToAccount(userId: string): Promise<void> {
    if (switchTarget === userId) return;
    switchTarget = userId;
    // Commit the target account synchronously before any await so a concurrent
    // reload (e.g. backgroundRelease) or process kill cannot boot the old one.
    switchActive(userId);
    // The account we are leaving must not keep notifications on screen —
    // after the reload they would be sitting above a different account's
    // session with a deep link to a room it may not even be in. Before the
    // bounded leave below, so a hung leave cannot leave them up for three
    // seconds and then across the reload.
    clearAllNotificationSurfaces();
    // A hard reload would strand our MatrixRTC membership as a ghost
    // participant (up to 4h — no MSC4140 on continuwuity). Leave first,
    // bounded so a hung leave can't block the switch.
    const left = Promise.race([
        // Swallowed deliberately: leaveVoiceCall fans out to component
        // subscriber callbacks and can re-throw a previous leave's
        // rejection. A rejection here would skip the reload, stranding the
        // switch — with the notification latch above already set, so the
        // session continues with popups dead and no error anywhere. A failed
        // leave is worth a ghost participant.
        leaveVoiceCall().catch(() => {}),
        new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
    // A token refresh cut off by the reload could sign that account out.
    await Promise.all([
        left,
        settleTokenRefreshes({ maxMs: 5000, leave: true }),
    ]);
    if (switchTarget !== userId) return;
    // Full reload: the session-restore path boots the account with
    // clean stores (no cross-account state survives).
    window.location.replace("/");
}
