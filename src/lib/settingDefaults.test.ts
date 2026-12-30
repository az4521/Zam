import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseRuntimeConfig } from "./runtimeConfig";
import { parseSettingDefaults } from "./settingDefaults";

describe("parseSettingDefaults", () => {
    it("is empty for anything that is not an object", () => {
        for (const raw of [undefined, null, true, "on", ["call_sounds"], {}])
            expect(parseSettingDefaults(raw)).toEqual({});
    });

    it("keeps the known on/off values only", () => {
        expect(
            parseSettingDefaults({
                hide_emoji_codes: true,
                ping_on_reply: false,
                call_sounds: "false",
                link_previews: null,
                encrypt_new_dms: false,
            }),
        ).toEqual({ hideEmojiCodes: true, replyPingDefault: false });
    });

    it("reads every documented key", () => {
        const section = readFileSync("SELF_HOSTING.md", "utf8")
            .split("### Other default settings")[1]
            .split("\n### ")[0];
        const keys = [...section.matchAll(/^\| `(\w+)`/gm)].map((m) => m[1]);
        const all = Object.fromEntries(keys.map((key) => [key, true]));
        expect(keys.length).toBeGreaterThan(0);
        expect(Object.keys(parseSettingDefaults(all))).toHaveLength(
            keys.length,
        );
    });

    it("is read from config.json", () => {
        expect(
            parseRuntimeConfig({ default_settings: { show_matrix_ids: true } }),
        ).toEqual({ settings: { showMatrixIds: true } });
        expect(parseRuntimeConfig({ default_settings: {} })).toEqual({});
    });
});
