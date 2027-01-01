import { describe, expect, it } from "vitest";
import { encodeRecoveryKey } from "matrix-js-sdk/lib/crypto-api/recovery-key.js";
import { deriveRecoveryKeyFromPassphrase } from "matrix-js-sdk/lib/crypto-api/key-passphrase.js";
import encryptAESSecretStorageItem from "matrix-js-sdk/lib/utils/encryptAESSecretStorageItem.js";
import {
    buildWebPushPusherBody,
    classifyWebPushPayload,
    detectPlatform,
    extractWellKnownBaseUrl,
    normalizeRedirectUri,
    shouldGateBehindInstall,
} from "../../../apns-pwa/src/helpers";
import { unlockSecretStorage } from "../../../apns-pwa/src/ssss";
import type { MxFetchFn } from "../../../apns-pwa/src/types";

describe("apns-pwa helpers", () => {
    it("gates iOS Safari behind Home Screen install without throwing when Notification is undefined", () => {
        const p = detectPlatform(
            {
                userAgent:
                    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
                platform: "iPhone",
                maxTouchPoints: 5,
                standalone: false,
            },
            () => ({ matches: false }),
            { Notification: undefined, PushManager: undefined },
        );
        expect(p.isIos).toBe(true);
        expect(p.isStandalone).toBe(false);
        expect(p.isIosSafari).toBe(true);
        expect(p.supportsWebPush).toBe(false);
        expect(p.notificationPermission).toBe("unsupported");
        expect(shouldGateBehindInstall(p)).toBe(true);
    });

    it("detects non-Safari iOS browser and still gates behind install", () => {
        const p = detectPlatform(
            {
                userAgent:
                    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/123.0.0.0 Mobile/15E148 Safari/604.1",
                platform: "iPhone",
                maxTouchPoints: 5,
                standalone: false,
            },
            () => ({ matches: false }),
            { Notification: undefined, PushManager: undefined },
        );
        expect(p.isIos).toBe(true);
        expect(p.isIosSafari).toBe(false);
        expect(shouldGateBehindInstall(p)).toBe(true);
    });

    it("detects iPadOS MacIntel with touch points as iOS and unblocks once standalone", () => {
        const gated = detectPlatform(
            {
                userAgent:
                    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
                platform: "MacIntel",
                maxTouchPoints: 5,
                standalone: false,
            },
            () => ({ matches: false }),
            { Notification: undefined, PushManager: undefined },
        );
        expect(gated.isIos).toBe(true);
        expect(shouldGateBehindInstall(gated)).toBe(true);

        const installed = detectPlatform(
            {
                userAgent:
                    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
                platform: "iPhone",
                maxTouchPoints: 5,
                standalone: true,
                serviceWorker: {},
            },
            () => ({ matches: true }),
            { Notification: { permission: "default" }, PushManager: {} },
        );
        expect(installed.isIos).toBe(true);
        expect(installed.isStandalone).toBe(true);
        expect(installed.supportsWebPush).toBe(true);
        expect(installed.notificationPermission).toBe("default");
        expect(shouldGateBehindInstall(installed)).toBe(false);
    });

    it("does not gate desktop browsers", () => {
        const p = detectPlatform(
            {
                userAgent:
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36",
                platform: "Win32",
                maxTouchPoints: 0,
                serviceWorker: {},
            },
            () => ({ matches: false }),
            { Notification: { permission: "granted" }, PushManager: {} },
        );
        expect(p.isIos).toBe(false);
        expect(shouldGateBehindInstall(p)).toBe(false);
        expect(p.supportsWebPush).toBe(true);
    });

    it("extracts m.homeserver base_url from well-known JSON", () => {
        expect(
            extractWellKnownBaseUrl({
                "m.homeserver": { base_url: "https://matrix.example.com/" },
            }),
        ).toBe("https://matrix.example.com");
        expect(
            extractWellKnownBaseUrl({
                m: { homeserver: { base_url: "https://wrong.example.com" } },
            }),
        ).toBeNull();
        expect(
            extractWellKnownBaseUrl({
                "m.homeserver": { base_url: "ftp://invalid.example.com" },
            }),
        ).toBeNull();
    });

    it("normalizes OAuth redirect URI by stripping trailing index.html", () => {
        expect(
            normalizeRedirectUri(
                "https://zam.crafty.moe",
                "/apns_pwa/index.html",
            ),
        ).toBe("https://zam.crafty.moe/apns_pwa/");
        expect(
            normalizeRedirectUri("https://zam.crafty.moe", "/apns_pwa/"),
        ).toBe("https://zam.crafty.moe/apns_pwa/");
    });

    it("classifies Sygnal WebPush payloads for clear, badge, alert, and ignore", () => {
        expect(
            classifyWebPushPayload({
                zam_tag: "tag123",
                room_id: "!room:example.com",
                unread: 0,
            }),
        ).toMatchObject({
            kind: "clear",
            roomId: "!room:example.com",
            unread: 0,
            zamTag: "tag123",
        });

        expect(
            classifyWebPushPayload({
                zam_tag: "tag123",
                unread: 3,
            }),
        ).toMatchObject({
            kind: "badge",
            unread: 3,
            zamTag: "tag123",
        });

        expect(
            classifyWebPushPayload({
                notification: {
                    room_id: "!room:example.com",
                    counts: { unread: 0 },
                },
            }),
        ).toMatchObject({
            kind: "clear",
            roomId: "!room:example.com",
            unread: 0,
        });

        expect(
            classifyWebPushPayload({
                zam_tag: "tag123",
                room_id: "!room:example.com",
                event_id: "$ev1",
                unread: 1,
            }),
        ).toMatchObject({
            kind: "alert",
            roomId: "!room:example.com",
            eventId: "$ev1",
            unread: 1,
            zamTag: "tag123",
        });

        expect(classifyWebPushPayload({})).toMatchObject({ kind: "ignore" });
    });

    it("builds a Web Push pusher payload with events_only disabled", () => {
        const payload = buildWebPushPusherBody({
            p256dh: "p256dh_key",
            appId: "moe.crafty.matrix.webpush",
            deviceId: "DEV123",
            lang: "en-US",
            pushGatewayUrl: "https://sygnal.example.com/_matrix/push/v1/notify",
            endpoint: "https://web.push.apple.com/sub123",
            authKey: "auth_secret",
            pushTag: "tag_abc",
        });

        expect(payload).toEqual({
            pushkey: "p256dh_key",
            kind: "http",
            app_id: "moe.crafty.matrix.webpush",
            app_display_name: "Zam Push",
            device_display_name: "Zam Push (DEV123)",
            lang: "en-US",
            append: true,
            data: {
                url: "https://sygnal.example.com/_matrix/push/v1/notify",
                format: "event_id_only",
                events_only: false,
                endpoint: "https://web.push.apple.com/sub123",
                auth: "auth_secret",
                default_payload: { zam_tag: "tag_abc" },
            },
        });
    });
});

describe("apns-pwa 4S secret storage", () => {
    function buildMockAccountDataFetch(
        accountData: Record<string, unknown>,
    ): MxFetchFn {
        return async (path: string) => {
            const prefix = "/account_data/";
            const idx = path.indexOf(prefix);
            const type =
                idx >= 0
                    ? decodeURIComponent(path.slice(idx + prefix.length))
                    : "";
            if (Object.prototype.hasOwnProperty.call(accountData, type)) {
                return new Response(JSON.stringify(accountData[type]), {
                    status: 200,
                    headers: { "Content-Type": "application/json" },
                });
            }
            return new Response(JSON.stringify({ errcode: "M_NOT_FOUND" }), {
                status: 404,
            });
        };
    }

    it("unlocks cross-signing and backup secrets with a recovery key and rejects wrong keys", async () => {
        const rawKey = new Uint8Array(32);
        for (let i = 0; i < 32; i++) rawKey[i] = i + 1;
        const recoveryKey = encodeRecoveryKey(rawKey)!;
        const keyId = "key_test_1";
        const keyCheck = await encryptAESSecretStorageItem(
            "\0".repeat(32),
            rawKey,
            "",
        );

        const secrets = {
            "m.cross_signing.master": "bWFzdGVyX2tleV90ZXN0",
            "m.cross_signing.self_signing": "c2VsZl9zaWduaW5nX3Rlc3Q",
            "m.cross_signing.user_signing": "dXNlcl9zaWduaW5nX3Rlc3Q",
            "m.megolm_backup.v1": "YmFja3VwX2tleV90ZXN0",
        };

        const accountData: Record<string, unknown> = {
            "m.secret_storage.default_key": { key: keyId },
            [`m.secret_storage.key.${keyId}`]: {
                algorithm: "m.secret_storage.v1.aes-hmac-sha2",
                iv: keyCheck.iv,
                mac: keyCheck.mac,
            },
        };

        for (const [name, value] of Object.entries(secrets)) {
            accountData[name] = {
                encrypted: {
                    [keyId]: await encryptAESSecretStorageItem(
                        value,
                        rawKey,
                        name,
                    ),
                },
            };
        }

        const mxFetch = buildMockAccountDataFetch(accountData);
        const unlocked = await unlockSecretStorage(
            mxFetch,
            "@alice:example.com",
            { recoveryKey },
        );
        expect(unlocked).toEqual({
            masterKey: secrets["m.cross_signing.master"],
            selfSigningKey: secrets["m.cross_signing.self_signing"],
            userSigningKey: secrets["m.cross_signing.user_signing"],
            backupKey: secrets["m.megolm_backup.v1"],
        });

        const wrongRaw = new Uint8Array(32).fill(9);
        const wrongKey = encodeRecoveryKey(wrongRaw)!;
        await expect(
            unlockSecretStorage(mxFetch, "@alice:example.com", {
                recoveryKey: wrongKey,
            }),
        ).rejects.toThrow(/does not match/);
    });

    it("unlocks secrets with a PBKDF2 passphrase and rejects wrong passphrases", async () => {
        const salt = "test-salt-value-1234";
        const iterations = 1000;
        const passphrase = "correct horse battery staple";
        const derived = (await deriveRecoveryKeyFromPassphrase(
            passphrase,
            salt,
            iterations,
            256,
        )) as Uint8Array<ArrayBuffer>;
        const keyId = "key_pass_1";
        const keyCheck = await encryptAESSecretStorageItem(
            "\0".repeat(32),
            derived,
            "",
        );

        const accountData: Record<string, unknown> = {
            "m.secret_storage.default_key": { key: keyId },
            [`m.secret_storage.key.${keyId}`]: {
                algorithm: "m.secret_storage.v1.aes-hmac-sha2",
                iv: keyCheck.iv,
                mac: keyCheck.mac,
                passphrase: {
                    algorithm: "m.pbkdf2",
                    salt,
                    iterations,
                    bits: 256,
                },
            },
            "m.cross_signing.master": {
                encrypted: {
                    [keyId]: await encryptAESSecretStorageItem(
                        "bWFzdGVyX3Bhc3M",
                        derived,
                        "m.cross_signing.master",
                    ),
                },
            },
            "m.megolm_backup.v1": {
                encrypted: {
                    [keyId]: await encryptAESSecretStorageItem(
                        "YmFja3VwX3Bhc3M",
                        derived,
                        "m.megolm_backup.v1",
                    ),
                },
            },
        };

        const mxFetch = buildMockAccountDataFetch(accountData);
        const unlocked = await unlockSecretStorage(
            mxFetch,
            "@alice:example.com",
            { passphrase },
        );
        expect(unlocked.masterKey).toBe("bWFzdGVyX3Bhc3M");
        expect(unlocked.backupKey).toBe("YmFja3VwX3Bhc3M");

        await expect(
            unlockSecretStorage(mxFetch, "@alice:example.com", {
                passphrase: "wrong passphrase",
            }),
        ).rejects.toThrow(/does not match/);
    });
});
