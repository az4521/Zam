import { describe, expect, it } from "vitest";
import { parseAppearanceDefaults } from "./appearanceDefaults";
import { parseRuntimeConfig } from "./runtimeConfig";

describe("parseAppearanceDefaults", () => {
    it("is empty for anything that is not an object", () => {
        for (const raw of [undefined, null, "dark", 1, ["dark"], {}])
            expect(parseAppearanceDefaults(raw)).toEqual({});
    });

    it("reads every documented key", () => {
        expect(
            parseAppearanceDefaults({
                theme: " light ",
                language: "de",
                right_align_own_messages: true,
                bubble_all_messages: true,
                floating_message_box: true,
                highlight_mentions: false,
                show_name_colors: false,
                keep_room_list_open: true,
                room_list_style: "classic",
                room_picture_size: "small",
                split_home_dms: true,
                hide_empty_home: true,
                open_overview_on_click: true,
                interface_scale: 110,
                message_text_scale: 120,
                message_font: "inter",
                time_format: "24h",
                date_format: "custom",
                custom_date_pattern: "d MMM yyyy",
                always_absolute_dates: true,
                reduce_motion: true,
            }),
        ).toEqual({
            theme: "light",
            language: "de",
            rightAlignOwnBubbles: true,
            bubbleAllMessages: true,
            floatingComposer: true,
            highlightMentions: false,
            showNameColours: false,
            keepSidebarOpen: true,
            roomListStyle: "classic",
            roomPictureSize: "small",
            splitHomeDms: true,
            hideEmptyHome: true,
            spaceClickOverview: true,
            interfaceScale: 110,
            messageTextScale: 120,
            messageFont: "inter",
            timeClock: "24h",
            dateStyle: "custom",
            customDatePattern: "d MMM yyyy",
            alwaysAbsolute: true,
            reduceMotion: true,
        });
    });

    it("drops only the malformed values", () => {
        expect(
            parseAppearanceDefaults({
                theme: 3,
                bubble_all_messages: "true",
                room_list_style: "grid",
                message_font: "custom",
                interface_scale: "110",
                time_format: "24h",
            }),
        ).toEqual({ timeClock: "24h" });
    });

    it("is left out of the config when nothing in it is valid", () => {
        expect(parseRuntimeConfig({ appearance: { theme: 3 } })).toEqual({});
        expect(
            parseRuntimeConfig({ appearance: { reduce_motion: true } }),
        ).toEqual({ appearance: { reduceMotion: true } });
    });
});
