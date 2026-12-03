// Presence mapping helpers (Matrix spec §14.6 Presence). Kept SDK-free —
// client.ts and the presence store feed in raw strings from matrix-js-sdk
// User objects / m.presence events; components consume the mapped values.
import { t } from "$lib/i18n";

/** The three presence states the spec allows a user to have. */
export type PresenceState = "online" | "unavailable" | "offline";

/**
 * A presence as shown or sent: the spec states plus MSC3026 "busy", which is
 * what Do Not Disturb advertises on servers that support it. Not a choice of
 * its own in the presence picker, so settings keep PresenceState.
 */
export type SeenPresence = PresenceState | "busy";

/**
 * Wire spellings of MSC3026 busy. tuwunel (ruma, snake_case) uses plain
 * "busy"; Synapse uses the unstable "org.matrix.msc3026.busy". Both
 * advertise `org.matrix.msc3026.busy_presence` in /versions.
 */
export const BUSY_PRESENCE_VALUES = [
    "busy",
    "org.matrix.msc3026.busy",
] as const;
export const BUSY_PRESENCE_FEATURE = "org.matrix.msc3026.busy_presence";

/** Discord-style status-dot categories the theme has colors for. */
export type PresenceDot = "online" | "idle" | "dnd" | "offline";

const PRESENCE_STATES: readonly PresenceState[] = [
    "online",
    "unavailable",
    "offline",
];

export function isPresenceState(value: unknown): value is PresenceState {
    return PRESENCE_STATES.includes(value as PresenceState);
}

/**
 * Normalize a raw presence string (from a User object or m.presence event)
 * for rendering. MSC3026 busy, in either spelling, becomes "busy"; other
 * unknown values degrade to "offline" rather than leaking unstyled states
 * into the UI.
 */
export function normalizePresence(value: unknown): SeenPresence {
    if ((BUSY_PRESENCE_VALUES as readonly unknown[]).includes(value))
        return "busy";
    return isPresenceState(value) ? value : "offline";
}

/**
 * How long a device may sit without input before it advertises "unavailable"
 * instead of "online". Matches tuwunel's default presence_idle_timeout_s.
 */
export const AUTO_AWAY_MS = 300_000;

/**
 * What this device should advertise. Only a chosen "online" is automatic;
 * a chosen away or invisible is the user's call and stays as it is. The
 * server combines devices and shows the highest state, so an idle desktop
 * going away never hides a phone that is in use.
 */
export function advertisedPresence(
    chosen: SeenPresence,
    idleMs: number,
): SeenPresence {
    if (chosen !== "online") return chosen;
    return idleMs >= AUTO_AWAY_MS ? "unavailable" : "online";
}

/**
 * Whether the user's invisible choice should also hide read receipts and
 * typing. Invisible only means something where the server has presence: on one
 * without (the options are hidden there), a leftover choice must not silently
 * change what is sent.
 */
export function activityHidden(
    chosen: PresenceState,
    presenceUnsupported: boolean,
): boolean {
    return chosen === "offline" && !presenceUnsupported;
}

/**
 * Reads the server's answer to "what is my presence" after we advertised
 * `advertised`. A server with presence off (matrix.org) answers offline to
 * everything, so offline after a non-offline advertisement means unsupported;
 * any other answer means supported. Null (unknown): we advertised offline
 * ourselves, or the request failed.
 */
export function presenceProbeVerdict(
    advertised: SeenPresence,
    seen: string | null,
): boolean | null {
    if (advertised === "offline" || seen === null) return null;
    return normalizePresence(seen) !== "offline";
}

/** Matrix "unavailable" renders as Discord-style idle (orange), busy as
 *  Do Not Disturb (red). */
export function presenceDot(state: SeenPresence): PresenceDot {
    if (state === "unavailable") return "idle";
    if (state === "busy") return "dnd";
    return state;
}

/**
 * Tailwind class per dot. Spelled out literally (not interpolated) so the
 * class scanner sees each one and emits it into the build.
 */
export function presenceDotClass(dot: PresenceDot): string {
    switch (dot) {
        case "online":
            return "bg-zam-online";
        case "idle":
            return "bg-zam-idle";
        case "dnd":
            return "bg-zam-dnd";
        case "offline":
            return "bg-zam-offline";
    }
}

export function presenceLabel(state: SeenPresence): string {
    switch (state) {
        case "busy":
            return t("presence.doNotDisturb");
        case "online":
            return t("presence.online");
        case "unavailable":
            return t("presence.away");
        case "offline":
            return t("presence.offline");
    }
}

/** Choices for the own-presence dropdown in Settings → Account. */
export const OWN_PRESENCE_OPTIONS: ReadonlyArray<{
    value: PresenceState;
    label: string;
    description: string;
}> = [
    {
        value: "online",
        label: t("presence.online"),
        description: t("presence.seenAsOnlineWhileTheApp"),
    },
    {
        value: "unavailable",
        label: t("presence.away"),
        description: t("presence.shownAsIdleToOtherUsers"),
    },
    {
        value: "offline",
        label: t("presence.invisible"),
        description: t("presence.appearOfflineToOtherUsers"),
    },
];

/**
 * Whether Do Not Disturb is in effect. It is one of the statuses, like
 * Discord's: it only applies while the chosen presence is online. Away and
 * invisible replace it, so a leftover flag under either shows nothing.
 */
export function dndInEffect(
    chosen: PresenceState,
    doNotDisturb: boolean,
): boolean {
    return doNotDisturb && chosen === "online";
}

/**
 * The state this account shows for itself (own dot and status menu): Do Not
 * Disturb while it is in effect, whether or not the server takes busy, else
 * the chosen state. Others see the server's version of it (see chosenPresence).
 */
export function ownIndicatorPresence(
    chosen: PresenceState,
    doNotDisturb: boolean,
): SeenPresence {
    return dndInEffect(chosen, doNotDisturb) ? "busy" : chosen;
}

/**
 * The state to send to the server: MSC3026 busy for Do Not Disturb, or idle
 * ("unavailable") on a server without busy. Anything else is sent as chosen.
 */
export function chosenPresence(
    chosen: PresenceState,
    doNotDisturb: boolean,
    busySupported: boolean,
): SeenPresence {
    if (!dndInEffect(chosen, doNotDisturb)) return chosen;
    return busySupported ? "busy" : "unavailable";
}

/**
 * The secondary line under a person's name: their status text when they have
 * one, else their presence label.
 */
export function presenceSubtitle(
    state: SeenPresence,
    statusMsg?: string,
): string {
    const text = statusMsg?.trim();
    return text ? text : presenceLabel(state);
}
