import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    fetchRuntimeConfig,
    loadRuntimeConfig,
    parseRuntimeConfig,
    runtimeConfig,
    setRuntimeConfig,
} from "./runtimeConfig";

const KEY =
    "BHDunEhVBbl-lVD3ICUfxPlIavtUGZtlMQ5fGCgkstZ-bzyINux5N_SNpoO5apHAaPNf5NSBzBIcTBWdZY1trwI";

function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
    });
}

describe("parseRuntimeConfig", () => {
    it("returns no overrides for a missing or malformed file", () => {
        expect(parseRuntimeConfig(undefined)).toEqual({});
        expect(parseRuntimeConfig(null)).toEqual({});
        expect(parseRuntimeConfig("x")).toEqual({});
        expect(parseRuntimeConfig([1])).toEqual({});
        expect(parseRuntimeConfig({})).toEqual({});
    });

    it("reads every documented key", () => {
        expect(
            parseRuntimeConfig({
                default_homeserver: "https://matrix.example.org/",
                disable_custom_homeserver: true,
                disable_registration: true,
                disable_federation: true,
                push_gateway_url:
                    "https://push.example.org/_matrix/push/v1/notify",
                webpush_vapid_public_key: KEY,
                webpush_app_id: "org.example.zam.webpush",
                update_check: false,
                klipy_api_key: "abc_123",
                tenor_api_key: "def-456",
            }),
        ).toEqual({
            defaultHomeserver: "https://matrix.example.org",
            disableCustomHomeserver: true,
            disableRegistration: true,
            disableFederation: true,
            pushGatewayUrl: "https://push.example.org/_matrix/push/v1/notify",
            webPushVapidPublicKey: KEY,
            webPushAppId: "org.example.zam.webpush",
            updateCheck: false,
            klipyApiKey: "abc_123",
            tenorApiKey: "def-456",
        });
    });

    it("turns Tenor off for null, false, empty or off", () => {
        for (const tenor_api_key of [null, false, "", "off"])
            expect(parseRuntimeConfig({ tenor_api_key })).toEqual({
                tenorApiKey: null,
            });
    });

    it("drops values of the wrong shape, keeping the default", () => {
        expect(
            parseRuntimeConfig({
                default_homeserver: "javascript:alert(1)",
                push_gateway_url: "not a url",
                webpush_vapid_public_key: "short",
                webpush_app_id: "has spaces",
                update_check: "no",
                klipy_api_key: "a/b",
                tenor_api_key: "a/b",
                unknown_key: 1,
            }),
        ).toEqual({});
    });

    it("locks the homeserver only when one is configured", () => {
        expect(parseRuntimeConfig({ disable_custom_homeserver: true })).toEqual(
            {},
        );
    });

    it("turns web push off for an empty or null key", () => {
        for (const off of ["", null, false]) {
            expect(
                parseRuntimeConfig({ webpush_vapid_public_key: off }),
            ).toEqual({ webPushVapidPublicKey: null });
        }
    });
});

describe("parseRuntimeConfig helper services", () => {
    it("reads service URLs and the shared key", () => {
        expect(
            parseRuntimeConfig({
                telegram_proxy_url: "https://svc.example/tg/",
                discord_refresh_url: "https://svc.example/discord-refresh",
                service_key: "s3cret!",
            }),
        ).toEqual({
            telegramProxyUrl: "https://svc.example/tg",
            discordRefreshUrl: "https://svc.example/discord-refresh",
            serviceKey: "s3cret!",
        });
    });

    it("turns a service off with off, an empty string or null", () => {
        for (const off of ["off", "OFF", "", null, false]) {
            expect(
                parseRuntimeConfig({
                    telegram_proxy_url: off,
                    discord_refresh_url: off,
                }),
            ).toEqual({ telegramProxyUrl: null, discordRefreshUrl: null });
        }
    });

    it("ignores a malformed service URL or key", () => {
        expect(
            parseRuntimeConfig({
                telegram_proxy_url: "ftp://x",
                service_key: "has space",
            }),
        ).toEqual({});
    });
});

describe("fetchRuntimeConfig", () => {
    it("returns the parsed body", async () => {
        const fetchFn = vi.fn(async () => jsonResponse({ a: 1 }));
        expect(await fetchRuntimeConfig(fetchFn as never)).toEqual({ a: 1 });
        expect(fetchFn).toHaveBeenCalledWith(
            "/config.json",
            expect.objectContaining({ cache: "no-cache" }),
        );
    });

    it("treats a missing file or an HTML fallback page as no overrides", async () => {
        expect(
            await fetchRuntimeConfig((async () =>
                jsonResponse({}, 404)) as never),
        ).toEqual({});
        expect(
            await fetchRuntimeConfig(
                (async () =>
                    new Response("<!doctype html>", { status: 200 })) as never,
            ),
        ).toEqual({});
    });

    it("returns undefined when the request fails", async () => {
        expect(
            await fetchRuntimeConfig((async () => {
                throw new TypeError("offline");
            }) as never),
        ).toBeUndefined();
    });
});

describe("loadRuntimeConfig", () => {
    beforeEach(() => {
        localStorage.clear();
        setRuntimeConfig({});
    });
    afterEach(() => setRuntimeConfig({}));

    it("waits for the file on a first visit and caches it", async () => {
        const fetchFn = async () =>
            jsonResponse({ default_homeserver: "https://hs.example" });
        await loadRuntimeConfig(fetchFn as never);
        expect(runtimeConfig().defaultHomeserver).toBe("https://hs.example");
        expect(localStorage.getItem("zam_runtime_config")).toContain(
            "hs.example",
        );
    });

    it("applies the cached copy at once and refreshes it for next time", async () => {
        localStorage.setItem(
            "zam_runtime_config",
            JSON.stringify({ default_homeserver: "https://old.example" }),
        );
        let resolve!: (r: Response) => void;
        const pending = new Promise<Response>((r) => (resolve = r));
        await loadRuntimeConfig((() => pending) as never);
        expect(runtimeConfig().defaultHomeserver).toBe("https://old.example");
        resolve(jsonResponse({ default_homeserver: "https://new.example" }));
        await vi.waitFor(() =>
            expect(localStorage.getItem("zam_runtime_config")).toContain(
                "new.example",
            ),
        );
        expect(runtimeConfig().defaultHomeserver).toBe("https://old.example");
    });

    it("keeps the cached copy when offline", async () => {
        localStorage.setItem(
            "zam_runtime_config",
            JSON.stringify({ update_check: false }),
        );
        await loadRuntimeConfig((async () => {
            throw new TypeError("offline");
        }) as never);
        await Promise.resolve();
        expect(runtimeConfig().updateCheck).toBe(false);
        expect(localStorage.getItem("zam_runtime_config")).toContain(
            "update_check",
        );
    });

    it("falls back to the defaults when offline with nothing cached", async () => {
        await loadRuntimeConfig((async () => {
            throw new TypeError("offline");
        }) as never);
        expect(runtimeConfig()).toEqual({});
        expect(localStorage.getItem("zam_runtime_config")).toBeNull();
    });
});
