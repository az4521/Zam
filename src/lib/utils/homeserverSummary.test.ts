import { describe, it, expect } from "vitest";
import { t } from "$lib/i18n";
import {
    buildHomeserverSummary,
    formatHomeserverUrl,
    formatServerSoftware,
    slidingSyncSupport,
    supportsAuthenticatedMedia,
    type HomeserverSummaryInput,
} from "./homeserverSummary";

const BASE: HomeserverSummaryInput = {
    url: "https://matrix.example.org/",
    software: { name: "Tuwunel", version: "1.4.2" },
    spec: { versions: ["v1.11"], unstableFeatures: {} },
    calling: { rtcFoci: true, delayedEvents: false },
    slidingKnownSupported: false,
    isOAuth: true,
};

function row(input: HomeserverSummaryInput, key: string) {
    const r = buildHomeserverSummary(input).find((x) => x.key === key);
    if (!r) throw new Error(`no row ${key}`);
    return r;
}

describe("formatHomeserverUrl", () => {
    it("drops the scheme and trailing slashes", () => {
        expect(formatHomeserverUrl("https://hs.example/")).toBe("hs.example");
        expect(formatHomeserverUrl("http://10.0.0.2:8008//")).toBe(
            "10.0.0.2:8008",
        );
        expect(formatHomeserverUrl("  https://a.b  ")).toBe("a.b");
    });
});

describe("formatServerSoftware", () => {
    it("joins name and version", () => {
        expect(
            formatServerSoftware({ name: "Synapse", version: "1.120.0" }),
        ).toBe("Synapse 1.120.0");
    });
    it("drops an empty version", () => {
        expect(formatServerSoftware({ name: "Conduit", version: "" })).toBe(
            "Conduit",
        );
    });
    it("returns null without software or a name", () => {
        expect(formatServerSoftware(null)).toBeNull();
        expect(formatServerSoftware({ name: " ", version: "1" })).toBeNull();
    });
});

describe("slidingSyncSupport", () => {
    it("trusts a successful probe stamp", () => {
        expect(
            slidingSyncSupport({ spec: null, slidingKnownSupported: true }),
        ).toBe("yes");
    });
    it("accepts the advertised MSC4186 flag", () => {
        expect(
            slidingSyncSupport({
                spec: {
                    versions: [],
                    unstableFeatures: { "org.matrix.simplified_msc3575": true },
                },
                slidingKnownSupported: false,
            }),
        ).toBe("yes");
    });
    it("never reports no: an absent flag is unknown", () => {
        expect(
            slidingSyncSupport({
                spec: { versions: [], unstableFeatures: {} },
                slidingKnownSupported: false,
            }),
        ).toBe("unknown");
    });
});

describe("supportsAuthenticatedMedia", () => {
    it("accepts spec v1.11 or newer", () => {
        expect(
            supportsAuthenticatedMedia({
                versions: ["v1.12"],
                unstableFeatures: {},
            }),
        ).toBe(true);
        expect(
            supportsAuthenticatedMedia({
                versions: ["v1.10"],
                unstableFeatures: {},
            }),
        ).toBe(false);
    });
    it("accepts the MSC3916 stable flag", () => {
        expect(
            supportsAuthenticatedMedia({
                versions: ["v1.4"],
                unstableFeatures: { "org.matrix.msc3916.stable": true },
            }),
        ).toBe(true);
    });
});

describe("buildHomeserverSummary", () => {
    it("lists the rows in display order", () => {
        expect(buildHomeserverSummary(BASE).map((r) => r.key)).toEqual([
            "url",
            "software",
            "rtc",
            "delayed",
            "sliding",
            "media",
            "signin",
        ]);
    });

    it("formats the URL and software as values", () => {
        expect(row(BASE, "url")).toMatchObject({
            kind: "value",
            value: "matrix.example.org",
        });
        expect(row(BASE, "software")).toMatchObject({
            kind: "value",
            value: "Tuwunel 1.4.2",
        });
    });

    it("shows software as unknown when the federation probe failed", () => {
        const r = row({ ...BASE, software: null }, "software");
        expect(r.kind).toBe("value");
        expect(r.value).toBe(t("serverSettings.unknown"));
    });

    it("maps calling probes to yes/no", () => {
        expect(row(BASE, "rtc")).toMatchObject({
            kind: "check",
            support: "yes",
        });
        expect(row(BASE, "delayed")).toMatchObject({
            kind: "check",
            support: "no",
        });
    });

    it("maps a failed calling probe to unknown", () => {
        expect(row({ ...BASE, calling: null }, "rtc").support).toBe("unknown");
        expect(row({ ...BASE, calling: null }, "delayed").support).toBe(
            "unknown",
        );
    });

    it("marks everything spec-based unknown when /versions failed", () => {
        expect(row({ ...BASE, spec: null }, "media").support).toBe("unknown");
    });

    it("reports the sign-in method as a value", () => {
        expect(row(BASE, "signin").kind).toBe("value");
        expect(row(BASE, "signin").value).not.toBe(
            row({ ...BASE, isOAuth: false }, "signin").value,
        );
    });
});
