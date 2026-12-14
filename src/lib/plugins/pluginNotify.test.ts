import { describe, expect, it } from "vitest";
import { NOTIFY_MAX_CHARS, pluginNotifyText } from "./pluginNotify";

describe("pluginNotifyText", () => {
    it("uses the body alone without a title", () => {
        expect(pluginNotifyText({ body: "Saved" })).toBe("Saved");
    });

    it("joins title and body", () => {
        expect(pluginNotifyText({ title: "Sync", body: "done" })).toBe(
            "Sync: done",
        );
    });

    it("falls back to the title when the body is blank", () => {
        expect(pluginNotifyText({ title: "Sync", body: "  " })).toBe("Sync");
    });

    it("shows nothing for empty or malformed input", () => {
        expect(pluginNotifyText({ body: "" })).toBeNull();
        expect(pluginNotifyText(null)).toBeNull();
        expect(pluginNotifyText("hi")).toBeNull();
        expect(pluginNotifyText({ body: 42 })).toBeNull();
    });

    it("caps very long text", () => {
        const text = pluginNotifyText({ body: "x".repeat(1000) });
        expect(text).toHaveLength(NOTIFY_MAX_CHARS);
        expect(text!.endsWith("...")).toBe(true);
    });
});
