import { beforeEach, describe, expect, it } from "vitest";
import { scopedKey } from "./scopedStorage";
import {
    ACTIVE_PRESET_KEY,
    LEGACY_THEME_KEY,
    THEME_BASE_KEY,
    THEME_PRESETS_KEY,
    THEME_TOMBSTONES_KEY,
    THEME_VARS_KEY,
    clearThemeCacheLocal,
} from "./themeStorage";

const ALICE = "@alice:example.org";
const BOB = "@bob:example.org";

const ALL_KEYS = [
    THEME_PRESETS_KEY,
    THEME_TOMBSTONES_KEY,
    ACTIVE_PRESET_KEY,
    LEGACY_THEME_KEY,
    THEME_BASE_KEY,
    THEME_VARS_KEY,
];

describe("themeStorage", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it("clearThemeCacheLocal removes all 6 scoped keys for the given user and leaves other accounts untouched", () => {
        for (const key of ALL_KEYS) {
            localStorage.setItem(scopedKey(key, ALICE), "alice-val");
            localStorage.setItem(scopedKey(key, BOB), "bob-val");
        }

        clearThemeCacheLocal(ALICE);

        for (const key of ALL_KEYS) {
            expect(localStorage.getItem(scopedKey(key, ALICE))).toBeNull();
            expect(localStorage.getItem(scopedKey(key, BOB))).toBe("bob-val");
        }
    });
});
