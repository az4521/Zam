import { describe, expect, it } from "vitest";
import { sharedProxyKey, telegramProxyConfig } from "./telegramProxy";
import { builtInRefreshServiceUrl } from "./discordAttachmentImport";

// config.json overrides for the import helper services (SELF_HOSTING.md).
const BUILD = {
    VITE_TG_PROXY_URL: "https://official.example/tg",
    VITE_TG_PROXY_KEY: "official-key",
    VITE_DISCORD_REFRESH_URL: "https://official.example/discord-refresh",
};

describe("helper services under config.json", () => {
    it("keeps the build settings when config.json says nothing", () => {
        expect(telegramProxyConfig(BUILD, {})).toEqual({
            baseUrl: "https://official.example/tg",
            key: "official-key",
        });
        expect(sharedProxyKey(BUILD, {})).toBe("official-key");
        expect(builtInRefreshServiceUrl(BUILD, {})).toBe(
            "https://official.example/discord-refresh",
        );
    });

    it("turns both services off", () => {
        const runtime = { telegramProxyUrl: null, discordRefreshUrl: null };
        expect(telegramProxyConfig(BUILD, runtime)).toBeNull();
        expect(builtInRefreshServiceUrl(BUILD, runtime)).toBeNull();
        expect(sharedProxyKey(BUILD, runtime)).toBe("");
    });

    it("uses the deployment's own services and key, never the build key", () => {
        const own = {
            telegramProxyUrl: "https://own.example/tg",
            discordRefreshUrl: "https://own.example/refresh",
        };
        expect(telegramProxyConfig(BUILD, own)).toEqual({
            baseUrl: "https://own.example/tg",
            key: "",
        });
        expect(sharedProxyKey(BUILD, own)).toBe("");
        expect(builtInRefreshServiceUrl(BUILD, own)).toBe(
            "https://own.example/refresh",
        );
        const keyed = { ...own, serviceKey: "own-key" };
        expect(telegramProxyConfig(BUILD, keyed)?.key).toBe("own-key");
        expect(sharedProxyKey(BUILD, keyed)).toBe("own-key");
    });
});
