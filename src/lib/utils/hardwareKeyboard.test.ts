import { describe, expect, it } from "vitest";
import { isHardwareKeyPress } from "./hardwareKeyboard";

describe("isHardwareKeyPress", () => {
    it.each(["Tab", "ArrowDown", "ControlLeft", "MetaRight", "F5", "F12"])(
        "accepts %s, which only a real keyboard sends",
        (code) => {
            expect(isHardwareKeyPress({ code, isTrusted: true })).toBe(true);
        },
    );

    it.each(["", "Unidentified", "Enter", "Backspace", "KeyA"])(
        "ignores %j, which an on-screen keyboard can send",
        (code) => {
            expect(isHardwareKeyPress({ code, isTrusted: true })).toBe(false);
        },
    );

    it("ignores key presses made by scripts", () => {
        expect(isHardwareKeyPress({ code: "Tab", isTrusted: false })).toBe(
            false,
        );
    });
});
