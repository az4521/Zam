import { describe, expect, it } from "vitest";
import {
    createJitsiJwt,
    jitsiConferenceUrl,
    jitsiJwtPayload,
    jitsiMeetingUrl,
    jitsiNeedsJwt,
    signJwtHs256,
} from "./jitsiWidget";
import { buildWidgetUrl, parseWidgetState } from "./widgets";

const data = { domain: "meet.example.org", conferenceId: "AbC123" };
const ctx = {
    userId: "@alice:example.org",
    displayName: 'Alice "Al" B',
    avatarUrl: "",
    roomId: "!room:example.org",
    deviceId: "DEV1",
    baseUrl: "https://matrix.example.org",
    theme: "dark" as const,
    language: "en",
    clientId: "moe.crafty.zam",
};

function decodePart(part: string): Record<string, unknown> {
    const b64 = part.replaceAll("-", "+").replaceAll("_", "/");
    return JSON.parse(atob(b64));
}

describe("jitsiConferenceUrl", () => {
    it("names the meeting page from domain and conference id", () => {
        expect(jitsiConferenceUrl({ type: "jitsi", data })?.href).toBe(
            "https://meet.example.org/AbC123",
        );
    });

    it("accepts a port and encodes the conference id", () => {
        const u = jitsiConferenceUrl({
            type: "jitsi",
            data: { domain: "j.example:8443", conferenceId: "a b/c" },
        });
        expect(u?.href).toBe("https://j.example:8443/a%20b%2Fc");
    });

    it("is null for other types and unusable data", () => {
        expect(jitsiConferenceUrl({ type: "m.custom", data })).toBeNull();
        expect(jitsiConferenceUrl({ data })).toBeNull();
        expect(jitsiConferenceUrl({ type: "jitsi", data: {} })).toBeNull();
        expect(
            jitsiConferenceUrl({
                type: "jitsi",
                data: { domain: 5, conferenceId: "x" },
            }),
        ).toBeNull();
    });

    it("refuses a domain that is not a bare host", () => {
        for (const domain of [
            "https://meet.example.org",
            "meet.example.org/path",
            "user@meet.example.org",
            "meet.example.org?x=1",
            "evil.example#@meet.example.org",
            " ",
        ]) {
            expect(
                jitsiConferenceUrl({
                    type: "jitsi",
                    data: { domain, conferenceId: "x" },
                }),
            ).toBeNull();
        }
    });
});

describe("jitsiMeetingUrl", () => {
    it("puts the display name in the fragment as JSON", () => {
        const url = new URL(
            jitsiMeetingUrl({ type: "jitsi", data }, ctx.displayName) ?? "",
        );
        expect(url.origin + url.pathname).toBe(
            "https://meet.example.org/AbC123",
        );
        const hash = new URLSearchParams(url.hash.slice(1));
        expect(JSON.parse(hash.get("userInfo.displayName") ?? "")).toBe(
            ctx.displayName,
        );
    });

    it("starts audio-only when the widget asks", () => {
        const url = jitsiMeetingUrl(
            { type: "jitsi", data: { ...data, isAudioOnly: true } },
            "A",
        );
        expect(url).toContain("config.startAudioOnly=true");
    });

    it("adds the login token as the jwt query parameter", () => {
        const url = new URL(
            jitsiMeetingUrl({ type: "jitsi", data }, "A", "a.b.c") ?? "",
        );
        expect(url.searchParams.get("jwt")).toBe("a.b.c");
    });

    it("is null for a non-Jitsi widget", () => {
        expect(jitsiMeetingUrl({ type: "m.custom", data }, "A")).toBeNull();
    });
});

describe("jitsiNeedsJwt", () => {
    it("is true only for openidtoken-jwt Jitsi widgets", () => {
        const auth = { ...data, auth: "openidtoken-jwt" };
        expect(jitsiNeedsJwt({ type: "jitsi", data: auth })).toBe(true);
        expect(jitsiNeedsJwt({ type: "jitsi", data })).toBe(false);
        expect(jitsiNeedsJwt({ type: "m.custom", data: auth })).toBe(false);
        expect(
            jitsiNeedsJwt({
                type: "jitsi",
                data: { auth: "openidtoken-jwt" },
            }),
        ).toBe(false);
    });
});

describe("jitsi JWT", () => {
    const input = {
        domain: "meet.example.org",
        roomId: "!room:example.org",
        displayName: "Alice",
        openId: { access_token: "tok", matrix_server_name: "example.org" },
    };

    it("carries the claims Prosody's Matrix verification reads", () => {
        expect(jitsiJwtPayload(input)).toEqual({
            iss: "meet.example.org",
            sub: "meet.example.org",
            aud: "https://meet.example.org",
            room: "*",
            context: {
                matrix: {
                    token: "tok",
                    room_id: "!room:example.org",
                    server_name: "example.org",
                },
                user: { avatar: "", name: "Alice" },
            },
        });
    });

    it("is a three-part HS256 token whose payload round-trips", async () => {
        const jwt = await createJitsiJwt(input);
        const [header, payload, signature] = jwt.split(".");
        expect(decodePart(header)).toEqual({ alg: "HS256", typ: "JWT" });
        expect(decodePart(payload)).toEqual(jitsiJwtPayload(input));
        expect(signature).toMatch(/^[A-Za-z0-9_-]{43}$/);
        expect(jwt).not.toMatch(/[+/=]/);
    });

    it("matches a known HS256 vector", async () => {
        // RFC 7515 style check, computed independently with Node's HMAC.
        const { createHmac } = await import("node:crypto");
        const jwt = await signJwtHs256({ a: 1 }, "secret");
        const [h, p, s] = jwt.split(".");
        const expected = createHmac("sha256", "secret")
            .update(`${h}.${p}`)
            .digest("base64url");
        expect(s).toBe(expected);
    });
});

describe("Jitsi widgets in state and url building", () => {
    const element =
        "https://app.element.io/jitsi.html#conferenceDomain=$domain";

    it("parses a Jitsi widget to its meeting page, not Element's wrapper", () => {
        const w = parseWidgetState(
            "im.vector.modular.widgets",
            "jitsi_x",
            { type: "jitsi", url: element, name: "Jitsi", data },
            "@a:example.org",
        );
        expect(w?.url).toBe("https://meet.example.org/AbC123");
        expect(w?.name).toBe("Jitsi");
    });

    it("keeps the url of a Jitsi widget with unusable data", () => {
        const w = parseWidgetState(
            "m.widget",
            "j",
            { type: "jitsi", url: "https://j.example/x", data: {} },
            "@a:example.org",
        );
        expect(w?.url).toBe("https://j.example/x");
    });

    it("builds the meeting url, with or without a login token", () => {
        const w = parseWidgetState(
            "m.widget",
            "j",
            { type: "jitsi", url: element, data },
            "@a:example.org",
        );
        const plain = new URL(buildWidgetUrl(w!, ctx, "https://zam.example/"));
        expect(plain.host).toBe("meet.example.org");
        expect(plain.searchParams.has("widgetId")).toBe(false);
        expect(plain.searchParams.has("jwt")).toBe(false);
        const authed = new URL(
            buildWidgetUrl(w!, ctx, "https://zam.example/", "x.y.z"),
        );
        expect(authed.searchParams.get("jwt")).toBe("x.y.z");
    });
});
