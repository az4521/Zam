import { describe, expect, it } from "vitest";
import { t } from "$lib/i18n";
import { roomLabel } from "./roomLabel";

describe("roomLabel", () => {
    it("shows one # in the message box when the room is a channel", () => {
        const placeholder = t("messageInput.message", {
            roomName: roomLabel("general", false),
        });

        expect(placeholder).toBe("Message #general");
    });

    it("shows no # in the message box when the room is a direct message", () => {
        const placeholder = t("messageInput.message", {
            roomName: roomLabel("Robin", true),
        });

        expect(placeholder).toBe("Message Robin");
    });
});
