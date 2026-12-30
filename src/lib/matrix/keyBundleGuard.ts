// Sharing encrypted history with people we invite (spec v1.19, MSC4268).
//
// matrix-js-sdk does the work, always on: `invite()` first sends the invitee's
// signed sessions the keys of the messages the room's history setting lets
// them read, and `joinRoom()` imports what the inviter sent. But both await it
// and pass its errors on, so a failed upload would stop the invite, and a
// failed download would report a join that worked as failed. The keys are an
// extra: here they may be late or fail without holding up either.

/** The parts of the SDK's crypto backend this wraps. */
export interface KeyBundleBackend {
    shareRoomHistoryWithUser?: (
        roomId: string,
        userId: string,
    ) => Promise<void>;
    maybeAcceptKeyBundle?: (
        roomId: string,
        inviter: string,
    ) => Promise<boolean>;
}

/** How long an invite or a join waits; after that it goes on in the background.
 *  An invitee takes keys that come up to a day after they joined. */
export const KEY_BUNDLE_WAIT_MS = 20_000;

/** When to try a failed download again. The SDK also does at the next start,
 *  for a day after the join. */
export const KEY_BUNDLE_RETRY_MS = [15_000, 120_000];

const GUARD_MARK = Symbol.for("zam.keyBundleGuard");

/** `work`, or `late` once it has taken KEY_BUNDLE_WAIT_MS. Never rejects if
 *  `work` doesn't. */
function atMost<T>(work: Promise<T>, late: T): Promise<T> {
    return new Promise((done) => {
        const timer = setTimeout(() => done(late), KEY_BUNDLE_WAIT_MS);
        void work.then((value) => {
            clearTimeout(timer);
            done(value);
        });
    });
}

/**
 * Keep the SDK's history sharing from failing or holding up invites and joins.
 * `isCurrent` says whether this backend is still the running one; retries stop
 * when it isn't. Idempotent.
 */
export function installKeyBundleGuard(
    backend: KeyBundleBackend | null,
    isCurrent: () => boolean,
): void {
    const share = backend?.shareRoomHistoryWithUser;
    const accept = backend?.maybeAcceptKeyBundle;
    if (!backend || !share || !accept) return;
    if ((share as unknown as Record<symbol, unknown>)[GUARD_MARK]) return;

    const guardedShare = (roomId: string, userId: string): Promise<void> =>
        atMost(
            (async () => {
                try {
                    await share.call(backend, roomId, userId);
                } catch (err) {
                    console.warn(
                        "[crypto] couldn't share the room's history with an invitee",
                        err,
                    );
                }
            })(),
            undefined,
        );
    Object.defineProperty(guardedShare, GUARD_MARK, { value: true });

    const tryAccept = async (
        roomId: string,
        inviter: string,
        attempt: number,
    ): Promise<boolean> => {
        try {
            return await accept.call(backend, roomId, inviter);
        } catch (err) {
            console.warn(
                "[crypto] couldn't get the history keys the inviter shared",
                err,
            );
            const wait = KEY_BUNDLE_RETRY_MS[attempt];
            if (wait !== undefined)
                setTimeout(() => {
                    if (isCurrent())
                        void tryAccept(roomId, inviter, attempt + 1);
                }, wait);
            return false;
        }
    };

    backend.shareRoomHistoryWithUser = guardedShare;
    backend.maybeAcceptKeyBundle = (roomId, inviter) =>
        atMost(tryAccept(roomId, inviter, 0), false);
}
