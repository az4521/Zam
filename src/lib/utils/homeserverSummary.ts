// Pure row builder for the "Your homeserver" footer on the Home landing screen.
// The caller gathers the probe results (all of them may be null/failed); this
// module only decides what each row shows. No SDK imports.
import { t } from "$lib/i18n";
import { specAtLeast } from "$lib/utils/serverCapabilities";

export type Support = "yes" | "no" | "unknown";

export interface ServerSoftware {
    name: string;
    version: string;
}

export interface CallingProbe {
    rtcFoci: boolean;
    delayedEvents: boolean;
}

export interface HomeserverSummaryInput {
    /** The homeserver base URL, scheme included. */
    url: string;
    /** From the federation /version endpoint, or null when unreadable. */
    software: ServerSoftware | null;
    /** From /versions; null when the request failed. */
    spec: {
        versions: string[];
        unstableFeatures: Record<string, boolean>;
    } | null;
    /** From probeCallingSupport(); null when the probe could not run. */
    calling: CallingProbe | null;
    /** Whether a recent sliding sync probe succeeded on this account. */
    slidingKnownSupported: boolean;
    /** Whether the active account signed in through native OAuth. */
    isOAuth: boolean;
}

export type SummaryRowKey =
    "url" | "software" | "rtc" | "delayed" | "sliding" | "media" | "signin";

export interface SummaryRow {
    key: SummaryRowKey;
    label: string;
    kind: "value" | "check";
    value?: string;
    support?: Support;
}

/** Strip the scheme and any trailing slashes: "https://hs.example/" -> "hs.example". */
export function formatHomeserverUrl(url: string): string {
    return url
        .trim()
        .replace(/^[a-z][a-z0-9+.-]*:\/\//i, "")
        .replace(/\/+$/, "");
}

/** "Tuwunel 1.4.2"; the version is dropped when empty; null without a name. */
export function formatServerSoftware(
    software: ServerSoftware | null,
): string | null {
    if (!software) return null;
    const name = software.name.trim();
    if (!name) return null;
    const version = software.version.trim();
    return version ? `${name} ${version}` : name;
}

/** Whether the server speaks authenticated media (spec v1.11 or MSC3916). */
export function supportsAuthenticatedMedia(
    spec: NonNullable<HomeserverSummaryInput["spec"]>,
): boolean {
    return (
        specAtLeast(spec.versions, "v1.11") ||
        spec.unstableFeatures["org.matrix.msc3916.stable"] === true
    );
}

/**
 * Sliding sync is only proven by a successful probe (the app's own signal) or
 * by the server advertising the MSC4186 flag. An absent flag is not evidence of
 * absence, so without either signal the answer is "unknown", not "no".
 */
export function slidingSyncSupport(
    input: Pick<HomeserverSummaryInput, "spec" | "slidingKnownSupported">,
): Support {
    if (input.slidingKnownSupported) return "yes";
    if (
        input.spec?.unstableFeatures["org.matrix.simplified_msc3575"] === true
    ) {
        return "yes";
    }
    return "unknown";
}

function yesNo(ok: boolean | null | undefined): Support {
    return ok === null || ok === undefined ? "unknown" : ok ? "yes" : "no";
}

/** Build the footer rows, in display order. Never throws. */
export function buildHomeserverSummary(
    input: HomeserverSummaryInput,
): SummaryRow[] {
    const spec = input.spec;
    const softwareText = formatServerSoftware(input.software);
    return [
        {
            key: "url",
            label: t("homeLanding.homeserver.url"),
            kind: "value",
            value: formatHomeserverUrl(input.url),
        },
        {
            key: "software",
            label: t("homeLanding.homeserver.software"),
            kind: "value",
            value: softwareText ?? t("serverSettings.unknown"),
        },
        {
            key: "rtc",
            label: t("homeLanding.homeserver.liveKitCalling"),
            kind: "check",
            support: yesNo(input.calling?.rtcFoci),
        },
        {
            key: "delayed",
            label: t("homeLanding.homeserver.delayedEvents"),
            kind: "check",
            support: yesNo(input.calling?.delayedEvents),
        },
        {
            key: "sliding",
            label: t("homeLanding.homeserver.slidingSync"),
            kind: "check",
            support: slidingSyncSupport(input),
        },
        {
            key: "media",
            label: t("homeLanding.homeserver.authenticatedMedia"),
            kind: "check",
            support: spec ? yesNo(supportsAuthenticatedMedia(spec)) : "unknown",
        },
        {
            key: "signin",
            label: t("homeLanding.homeserver.signIn"),
            kind: "value",
            value: input.isOAuth
                ? t("homeLanding.homeserver.signInOAuth")
                : t("homeLanding.homeserver.signInPassword"),
        },
    ];
}
