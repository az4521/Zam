/**
 * matrix-js-sdk's per-room send gate, minus policy refusals.
 *
 * With detached pending events, `Room.addPendingEvent` marks every new local
 * echo NOT_SENT ("Event blocked by other events not yet sent") while any
 * earlier echo in the room is NOT_SENT. That keeps order when a failure is
 * transient and a retry will go through. An event the room's policy server
 * refused never will, so one refused image blocked every later message in the
 * room until the user found and deleted it.
 *
 * `passGateWith` runs the SDK's addPendingEvent with such refused echoes
 * briefly set aside (their status field written directly, no event emitted,
 * restored in `finally`), so they keep their failed row with Retry/Delete but
 * no longer hold the room. SDK-free so it can be unit-tested.
 */

export interface GatedEvent {
    status: string | null;
    error?: unknown;
}

export function passGateWith<T>(
    pending: readonly GatedEvent[],
    /** Echoes that must not block later sends (policy refusals). */
    lets: (event: GatedEvent) => boolean,
    notSent: string,
    /** A status the gate ignores, held only for the duration of `run`. */
    asideStatus: string,
    run: () => T,
): T {
    const aside = pending.filter((e) => e.status === notSent && lets(e));
    for (const e of aside) e.status = asideStatus;
    try {
        return run();
    } finally {
        for (const e of aside) {
            if (e.status === asideStatus) e.status = notSent;
        }
    }
}

/** The slice of the SDK Room that the gate wrapper uses. */
interface PendingRoom<E> {
    getPendingEvents(): E[];
}

/**
 * Wrap the SDK's `Room.prototype.addPendingEvent` so `lets` echoes do not
 * block it (see passGateWith). `getPendingEvents` throws unless pending events
 * are detached, which is also the only mode that has the gate.
 */
export function gateLetting<E extends GatedEvent, A extends unknown[], R>(
    original: (this: PendingRoom<E>, ...args: A) => R,
    lets: (event: GatedEvent) => boolean,
    notSent: string,
    asideStatus: string,
): (this: PendingRoom<E>, ...args: A) => R {
    return function (this: PendingRoom<E>, ...args: A): R {
        let pending: E[] = [];
        try {
            pending = this.getPendingEvents();
        } catch {
            // Not detached: no gate to pass.
        }
        return passGateWith(pending, lets, notSent, asideStatus, () =>
            original.apply(this, args),
        );
    };
}
