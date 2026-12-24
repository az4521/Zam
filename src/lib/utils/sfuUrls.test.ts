import { describe, expect, it } from "vitest";
import {
    ownLivekitMembership,
    pickOwnLivekitTransport,
    sameSfuUrl,
    urlOnlySfu,
    withSfuUrls,
} from "./voiceCall";

const service = "https://jwt.example.org";
const url = "wss://sfu.example.org";
const wellKnown = [{ type: "livekit", livekit_service_url: service }];

describe("the SFU's own URL beside its lk-jwt-service", () => {
    it("is added from the homeserver's list and named in our membership", () => {
        const foci = withSfuUrls(wellKnown, [
            { type: "m.livekit", url, livekit_service_url: `${service}/` },
        ]);
        const target = pickOwnLivekitTransport(foci, "!r");
        expect(target).toEqual({
            serviceUrl: service,
            alias: "!r",
            sfuUrl: url,
        });
        expect(ownLivekitMembership(target!)).toEqual({
            type: "livekit",
            url,
            livekit_service_url: service,
            livekit_alias: "!r",
        });
    });

    it("is not taken from another service, or an insecure URL", () => {
        const other = "https://other.example.org";
        for (const t of [
            { type: "livekit", url, livekit_service_url: other },
            {
                type: "livekit",
                url: "ws://sfu.example.org",
                livekit_service_url: service,
            },
            { type: "livekit", url },
            { type: "something", url, livekit_service_url: service },
        ])
            expect(withSfuUrls(wellKnown, [t])).toEqual(wellKnown);
    });

    it("leaves the membership as it was without one", () => {
        const target = pickOwnLivekitTransport(wellKnown, "!r")!;
        expect(ownLivekitMembership(target)).toEqual({
            type: "livekit",
            livekit_service_url: service,
            livekit_alias: "!r",
        });
    });

    it("finds an SFU offered by URL alone", () => {
        expect(urlOnlySfu([{ type: "livekit", url }])).toBe(url);
        expect(
            urlOnlySfu([
                { type: "livekit", url, livekit_service_url: service },
            ]),
        ).toBeNull();
        expect(urlOnlySfu([])).toBeNull();
        expect(sameSfuUrl(url, "https://sfu.example.org/")).toBe(true);
        expect(sameSfuUrl(url, "wss://b.example.org")).toBe(false);
    });
});
