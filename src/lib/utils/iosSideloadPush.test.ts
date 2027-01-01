/**
 * Comprehensive test suite for iOS sideload push helpers.
 * Strictly no em dashes.
 */

import { beforeEach, describe, it, expect } from "vitest";
import { buildWebPushPusherBody } from "../../../apns-pwa/src/helpers";
import { getPwaPushTags, refreshPwaPushTags } from "$lib/iosSideloadPush";
import {
    validateBarkUrl,
    validateNtfyUrl,
    validateNtfyToken,
    parseIosSideloadPushConfig,
    iosSideloadAppId,
    buildIosSideloadPusherData,
    parseZamDeepLinkUrl,
    resolveZamDeepLink,
    buildPushPwaSetupUrl,
    isDefaultRelayAllowedHost,
    findZamPushPwaDevice,
    zamPushPwaTags,
    DEFAULT_RELAY_ALLOWED_HOSTS,
    IOS_BARK_APP_ID,
    IOS_NTFY_APP_ID,
    IOS_PUSH_PWA_URL,
    type IosSideloadPushConfig,
} from "./iosSideloadPush";
import { newPushTag } from "./pushTag";

describe("iosSideloadPush validation and parsing", () => {
    it("validates Bark URLs correctly", () => {
        expect(validateBarkUrl("https://api.day.app/abcdef")).toEqual({
            ok: true,
            url: "https://api.day.app/abcdef",
        });
        expect(validateBarkUrl("  https://api.day.app/abcdef/  ")).toEqual({
            ok: true,
            url: "https://api.day.app/abcdef",
        });
        // Bare origin should be rejected (no segment after path)
        expect(validateBarkUrl("https://api.day.app/")).toEqual({
            ok: false,
            errorKey: "iosPushInvalidBarkUrl",
        });
        expect(validateBarkUrl("http://api.day.app/abcdef")).toEqual({
            ok: false,
            errorKey: "iosPushInvalidBarkUrl",
        });
        expect(validateBarkUrl("not-a-url")).toEqual({
            ok: false,
            errorKey: "iosPushInvalidBarkUrl",
        });
    });

    it("validates ntfy URLs correctly", () => {
        expect(validateNtfyUrl("https://ntfy.sh/my_matrix_topic")).toEqual({
            ok: true,
            url: "https://ntfy.sh/my_matrix_topic",
        });
        expect(validateNtfyUrl("  https://ntfy.sh/topic/  ")).toEqual({
            ok: true,
            url: "https://ntfy.sh/topic",
        });
        expect(validateNtfyUrl("https://ntfy.sh/")).toEqual({
            ok: false,
            errorKey: "iosPushInvalidNtfyUrl",
        });
        expect(validateNtfyUrl("http://ntfy.sh/topic")).toEqual({
            ok: false,
            errorKey: "iosPushInvalidNtfyUrl",
        });
    });

    it("validates ntfy tokens correctly", () => {
        expect(validateNtfyToken("tk_abcdef123")).toEqual({
            ok: true,
            token: "tk_abcdef123",
        });
        expect(validateNtfyToken("  tk_abc  ")).toEqual({
            ok: true,
            token: "tk_abc",
        });
        expect(validateNtfyToken("tk_abc\nmalicious")).toEqual({
            ok: false,
            errorKey: "iosPushInvalidNtfyToken",
        });
        expect(validateNtfyToken("tk_abc\rmalicious")).toEqual({
            ok: false,
            errorKey: "iosPushInvalidNtfyToken",
        });
    });

    it("parses sideload push config defensively", () => {
        const parsed = parseIosSideloadPushConfig({
            mode: "bark",
            barkUrl: "https://api.day.app/key",
            sendUnencryptedThroughGateway: true,
        });
        expect(parsed.mode).toBe("bark");
        expect(parsed.barkUrl).toBe("https://api.day.app/key");
        expect(parsed.sendUnencryptedThroughGateway).toBe(true);

        const fallback = parseIosSideloadPushConfig(null);
        expect(fallback.mode).toBe("off");
        expect(fallback.sendUnencryptedThroughGateway).toBe(false);
    });

    it("returns correct app IDs for modes", () => {
        expect(iosSideloadAppId("bark")).toBe(IOS_BARK_APP_ID);
        expect(iosSideloadAppId("ntfy")).toBe(IOS_NTFY_APP_ID);
        expect(iosSideloadAppId("pwa")).toBeNull();
        expect(iosSideloadAppId("off")).toBeNull();
    });

    it("builds ios sideload pusher data correctly", () => {
        const config: IosSideloadPushConfig = {
            mode: "bark",
            barkUrl: "https://api.day.app/key",
            ntfyUrl: "",
            ntfyToken: "",
            sendUnencryptedThroughGateway: false,
        };
        const dataDefault = buildIosSideloadPusherData(
            config,
            "https://gateway.example",
            "tag123",
        );
        expect(dataDefault.url).toBe("https://gateway.example");
        expect(dataDefault.format).toBe("event_id_only");
        expect(dataDefault.zam_relay_mode).toBe("bark");

        const configUnencrypted: IosSideloadPushConfig = {
            ...config,
            sendUnencryptedThroughGateway: true,
        };
        const dataUnencrypted = buildIosSideloadPusherData(
            configUnencrypted,
            "https://gateway.example",
            "tag123",
        );
        expect(dataUnencrypted.format).toBeUndefined();

        const configNtfy: IosSideloadPushConfig = {
            mode: "ntfy",
            barkUrl: "",
            ntfyUrl: "https://ntfy.sh/topic",
            ntfyToken: "tk_secret",
            sendUnencryptedThroughGateway: false,
        };
        const dataNtfy = buildIosSideloadPusherData(
            configNtfy,
            "https://gateway.example",
            null,
        );
        expect(dataNtfy.zam_relay_mode).toBe("ntfy");
        expect(dataNtfy.ntfy_token).toBe("tk_secret");
    });

    it("parses Zam deep link URLs correctly", () => {
        const tag = newPushTag();
        const link1 = `moe.crafty.matrix://open?room=!room1:example.com&event=$evt1&tag=${tag}&account=@alice:example.com&call=true`;
        const parsed1 = parseZamDeepLinkUrl(link1);
        expect(parsed1).toEqual({
            roomId: "!room1:example.com",
            eventId: "$evt1",
            pushTag: tag,
            userId: "@alice:example.com",
            joinCall: true,
        });

        const link2 = "moe.crafty.matrix:/open?room=!room2:example.com";
        const parsed2 = parseZamDeepLinkUrl(link2);
        expect(parsed2).toEqual({
            roomId: "!room2:example.com",
            joinCall: false,
        });

        // Ignore OAuth/SSO
        expect(
            parseZamDeepLinkUrl("moe.crafty.matrix://oauth?code=xyz"),
        ).toBeNull();
        expect(
            parseZamDeepLinkUrl(
                "moe.crafty.matrix://open?room=!room1:example.com&code=xyz",
            ),
        ).toBeNull();
    });

    it("builds push PWA setup URL correctly", () => {
        expect(buildPushPwaSetupUrl(null, null)).toBe(IOS_PUSH_PWA_URL);
        expect(
            buildPushPwaSetupUrl(
                "https://matrix.example.com/",
                "@alice:example.com",
            ),
        ).toBe(
            `${IOS_PUSH_PWA_URL}#homeserver=${encodeURIComponent("https://matrix.example.com")}&user=${encodeURIComponent("@alice:example.com")}`,
        );
        expect(buildPushPwaSetupUrl("https://matrix.example.com", null)).toBe(
            `${IOS_PUSH_PWA_URL}#homeserver=${encodeURIComponent("https://matrix.example.com")}`,
        );
        expect(buildPushPwaSetupUrl(null, "@alice:example.com")).toBe(
            `${IOS_PUSH_PWA_URL}#user=${encodeURIComponent("@alice:example.com")}`,
        );
        expect(buildPushPwaSetupUrl("not-a-url", "   ")).toBe(IOS_PUSH_PWA_URL);
    });

    it("checks default relay allowed hosts", () => {
        for (const host of DEFAULT_RELAY_ALLOWED_HOSTS) {
            expect(isDefaultRelayAllowedHost(`https://${host}/abc`)).toBe(true);
            expect(
                isDefaultRelayAllowedHost(`https://${host.toUpperCase()}/abc`),
            ).toBe(true);
        }
        expect(isDefaultRelayAllowedHost("https://bark.example.org/key")).toBe(
            false,
        );
        expect(
            isDefaultRelayAllowedHost("https://ntfy.selfhosted.local/topic"),
        ).toBe(false);
        expect(isDefaultRelayAllowedHost("not-a-url")).toBe(false);
        expect(isDefaultRelayAllowedHost("")).toBe(false);
    });

    it("finds the Zam Push PWA device from pushers", () => {
        expect(findZamPushPwaDevice([])).toBeNull();
        expect(
            findZamPushPwaDevice([
                null,
                { device_display_name: "Other app" },
                { device_display_name: "Zam Push ( )" },
                { device_display_name: "Zam Push (PWA123)" },
            ]),
        ).toEqual({
            deviceId: "PWA123",
            displayName: "Zam Push (PWA123)",
        });
    });
});

describe("zamPushPwaTags", () => {
    // What the PWA registers is what must be read back.
    const pwaPusher = (pushTag: string) =>
        buildWebPushPusherBody({
            p256dh: "key",
            appId: "moe.crafty.matrix.webpush",
            deviceId: "PWA123",
            pushGatewayUrl: "https://push.example.com/_matrix/push/v1/notify",
            endpoint: "https://web.push.example.com/x",
            authKey: "auth",
            pushTag,
        });
    const tag = "abcdefghijklmnopqrstuv";

    it("reads the tags of push PWAs only", () => {
        expect(
            zamPushPwaTags([
                null,
                pwaPusher(tag),
                pwaPusher(tag),
                pwaPusher("short"),
                { ...pwaPusher("z".repeat(22)), device_display_name: "Phone" },
                { device_display_name: "Zam Push (OLD)", data: null },
            ]),
        ).toEqual([tag]);
    });
});

describe("saved push PWA tags", () => {
    const tag = "abcdefghijklmnopqrstuv";
    const pushers = [
        {
            device_display_name: "Zam Push (PWA123)",
            data: { default_payload: { zam_tag: tag } },
        },
    ];
    const client = (getPushers: () => Promise<unknown>) =>
        ({ getUserId: () => "@a:x", getPushers }) as never;

    beforeEach(() => localStorage.clear());

    it("keeps them per account until the PWA is gone", async () => {
        await refreshPwaPushTags(client(() => Promise.resolve({ pushers })));
        expect(getPwaPushTags("@a:x")).toEqual([tag]);
        expect(getPwaPushTags("@b:x")).toEqual([]);
        await refreshPwaPushTags(client(() => Promise.reject(new Error("x"))));
        expect(getPwaPushTags("@a:x")).toEqual([tag]);
        await refreshPwaPushTags(
            client(() => Promise.resolve({ pushers: [] })),
        );
        expect(getPwaPushTags("@a:x")).toEqual([]);
    });
});

describe("resolveZamDeepLink", () => {
    const accounts = [{ userId: "@a:x", pushTag: "tag-a" }, { userId: "@b:x" }];

    it("joins a call with the tag of the account's push PWA", () => {
        const withPwa = [
            { userId: "@a:x", pushTag: "tag-a", pwaPushTags: ["pwa-a"] },
            { userId: "@b:x", pushTag: "tag-b", pwaPushTags: [] },
        ];
        const link = { pushTag: "pwa-a", joinCall: true };
        expect(
            resolveZamDeepLink({ ...link, userId: "@a:x" }, withPwa),
        ).toEqual({ userId: "@a:x", joinCall: true });
        expect(
            resolveZamDeepLink({ ...link, userId: "@b:x" }, withPwa),
        ).toEqual({ userId: "@b:x", joinCall: false });
    });

    it("joins a call only with the account's push tag", () => {
        expect(
            resolveZamDeepLink({ pushTag: "tag-a", joinCall: true }, accounts),
        ).toEqual({ userId: "@a:x", joinCall: true });
        for (const link of [
            { userId: "@a:x" },
            { userId: "@a:x", pushTag: "other" },
            { userId: "@b:x", pushTag: "tag-a" },
        ])
            expect(
                resolveZamDeepLink({ ...link, joinCall: true }, accounts),
            ).toEqual({ userId: link.userId, joinCall: false });
    });
});
