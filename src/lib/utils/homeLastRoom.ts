/**
 * Storage keys for the room each part of Home last had open. The last-room map
 * is keyed by space id; Home gets a sentinel key. With Home split into Rooms and
 * Direct messages, each section keeps its own remembered room so the two never
 * overwrite each other. With the split off, Home has the single original key.
 */

export const HOME_KEY = "__home__";
export const HOME_DMS_KEY = "__home_dms__";

/** The last-room map key for Home, or for a space when `spaceId` is set. */
export function homeLastRoomKey(
    spaceId: string | null,
    splitOn: boolean,
    section: "rooms" | "dms" | "outside",
): string {
    if (spaceId !== null) return spaceId;
    // The # section has its own memory whether or not the DMs are split off.
    if (section === "outside") return HOME_KEY + ":outside";
    return splitOn && section === "dms" ? HOME_DMS_KEY : HOME_KEY;
}
