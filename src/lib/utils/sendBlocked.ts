/**
 * The SDK's per-room send gate (see pendingSendGate.ts) refuses a new send
 * while an earlier echo in the room is NOT_SENT, rejecting with a bare
 * "Event blocked by other events not yet sent". That text says nothing about
 * which message is in the way or what to do, so the gate wrapper in
 * client.ts marks the blocked echo with a SendBlockedError and shows its own
 * explanation with a "Retry all" action; error toasts carrying the SDK text
 * are dropped (toasts.svelte.ts). SDK-free so it can be unit-tested.
 */

/** The SDK's rejection text (matrix-js-sdk client.ts sendCompleteEvent). */
export const SDK_SEND_BLOCKED_MESSAGE =
    "Event blocked by other events not yet sent";

/** Set as `event.error` on an echo the gate held back, so its failed row can
 *  say it is waiting on an earlier message rather than "Failed to send". */
export class SendBlockedError extends Error {
    constructor(message = SDK_SEND_BLOCKED_MESSAGE) {
        super(message);
        this.name = "SendBlockedError";
    }
}

/** True when `err` (or an error message string) is the gate's refusal. */
export function isSendBlocked(err: unknown): boolean {
    if (err instanceof SendBlockedError) return true;
    if (typeof err === "string") return err === SDK_SEND_BLOCKED_MESSAGE;
    return err instanceof Error && err.message === SDK_SEND_BLOCKED_MESSAGE;
}

export interface RetryableEcho {
    status: string | null;
    error?: unknown;
}

/**
 * The failed echoes "Retry all" resends, oldest first (the SDK keeps pending
 * events in send order). `skip` drops echoes a retry can never get through,
 * i.e. policy refusals, which no longer hold the room anyway.
 */
export function echoesToRetry<E extends RetryableEcho>(
    pending: readonly E[],
    notSent: string,
    skip: (event: E) => boolean,
): E[] {
    return pending.filter((e) => e.status === notSent && !skip(e));
}
