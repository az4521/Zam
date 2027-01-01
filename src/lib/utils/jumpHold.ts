/** How long a jump keeps the target centred while the list settles. */
export const JUMP_HOLD_MS = 2000;
/** A jump ends once the target has not moved for this long. */
export const JUMP_QUIET_MS = 800;
/** A jump never holds longer than this, however much the list keeps moving. */
export const JUMP_HOLD_MAX_MS = 6000;

/** True when a jump hold should end: the hard cap passed, or the minimum hold
 *  passed and the target has been still for the quiet period. */
export function jumpHoldOver(
    now: number,
    startedAt: number,
    lastMovedAt: number,
): boolean {
    const elapsed = now - startedAt;
    if (elapsed >= JUMP_HOLD_MAX_MS) return true;
    return elapsed >= JUMP_HOLD_MS && now - lastMovedAt >= JUMP_QUIET_MS;
}

/** How far (px) the scroll position is from centring the target. The target
 *  top is in scrolled content coordinates; the wanted offset is clamped to the
 *  scrollable range. */
export function centreError({
    targetTop,
    targetHeight,
    scrollTop,
    clientHeight,
    scrollHeight,
}: {
    targetTop: number;
    targetHeight: number;
    scrollTop: number;
    clientHeight: number;
    scrollHeight: number;
}): number {
    const max = Math.max(0, scrollHeight - clientHeight);
    const wanted = Math.min(
        Math.max(0, targetTop + targetHeight / 2 - clientHeight / 2),
        max,
    );
    return Math.abs(wanted - scrollTop);
}

/** Waits for `target`, then gives `rest` up to `restMs` more before resolving.
 *  Used so a jump shows as soon as its target is ready, without waiting for
 *  the rest of the window to decrypt. */
export async function targetThenRest(
    target: Promise<unknown>,
    rest: Promise<unknown>,
    restMs: number,
): Promise<void> {
    await target;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        await Promise.race([
            rest,
            new Promise<void>((resolve) => {
                timer = setTimeout(resolve, restMs);
            }),
        ]);
    } finally {
        if (timer !== undefined) clearTimeout(timer);
    }
}

/** How far off centre (px) still counts as centred. */
const CENTRED_SLACK_PX = 4;

/** How far to scroll after a jump's target changed height with its top staying
 *  put (its image arriving after the hold). 0 unless it was centred before, so
 *  a view the user has since scrolled is left alone. */
export function regrowShift(o: {
    top: number;
    previousHeight: number;
    height: number;
    viewCentre: number;
}): number {
    const before = o.top + o.previousHeight / 2;
    if (Math.abs(before - o.viewCentre) > CENTRED_SLACK_PX) return 0;
    return (o.height - o.previousHeight) / 2;
}
