/**
 * Whether the device's active network connection is metered (Data Saver or
 * cellular). Used to pause background history crawling and automatic peer
 * index sync so large transfers wait for unmetered Wi-Fi.
 */
export interface NetworkInfoLike {
    connection?: {
        saveData?: boolean;
        type?: string;
    };
}

export function isMeteredConnection(
    nav: NetworkInfoLike | undefined = typeof navigator !== "undefined"
        ? (navigator as NetworkInfoLike)
        : undefined,
): boolean {
    const conn = nav?.connection;
    if (!conn) return false;
    return conn.saveData === true || conn.type === "cellular";
}

/**
 * Whether background index transfers should wait right now: only when the
 * user left "pause on metered connections" on and the connection is metered.
 */
export function shouldPauseForMetered(
    pauseOnMetered: boolean,
    nav?: NetworkInfoLike,
): boolean {
    return pauseOnMetered && isMeteredConnection(nav);
}
