export type Settled<T> =
    | { status: "ready"; value: T }
    | { status: "failed" }
    | { status: "timeout" };

/**
 * Waits for `p` for at most `ms`. Null and a rejection both count as failed.
 * Never rejects, also not when `p` does so after the limit.
 */
export function settleWithin<T>(
    p: Promise<T | null>,
    ms: number,
): Promise<Settled<T>> {
    return new Promise((resolve) => {
        const timer = setTimeout(() => resolve({ status: "timeout" }), ms);
        const settle = (result: Settled<T>) => {
            clearTimeout(timer);
            resolve(result);
        };
        p.then(
            (value) =>
                settle(
                    value === null
                        ? { status: "failed" }
                        : { status: "ready", value },
                ),
            () => settle({ status: "failed" }),
        );
    });
}
