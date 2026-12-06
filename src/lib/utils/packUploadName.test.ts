import { describe, expect, it } from "vitest";
import {
    nameFromFileName,
    nameFromTyped,
    packNameProblem,
    shouldAutofill,
} from "./packUploadName";

describe("nameFromFileName (image)", () => {
    it("strips the extension", () => {
        expect(nameFromFileName("image", "partyparrot.gif")).toBe(
            "partyparrot",
        );
    });

    it("turns invalid runs into a single underscore", () => {
        expect(nameFromFileName("image", "my cool:emote (2).png")).toBe(
            "my_cool_emote_2",
        );
    });

    it("keeps the characters the grammar allows", () => {
        expect(nameFromFileName("image", "a.b+c-d_e.webp")).toBe("a.b+c-d_e");
    });

    it("trims leading and trailing underscores and dots", () => {
        expect(nameFromFileName("image", "__wave__.png")).toBe("wave");
        expect(nameFromFileName("image", "..hidden.png")).toBe("hidden");
    });

    it("keeps a name with no extension", () => {
        expect(nameFromFileName("image", "noext")).toBe("noext");
    });

    it("returns empty when nothing usable remains", () => {
        expect(nameFromFileName("image", "!!!.png")).toBe("");
    });
});

describe("nameFromFileName (sound)", () => {
    it("strips the extension and keeps the sound grammar", () => {
        expect(nameFromFileName("sound", "air horn.mp3")).toBe("air_horn");
    });

    it("drops characters outside the grammar", () => {
        expect(nameFromFileName("sound", "Air Horn (loud)!.ogg")).toBe(
            "Air_Horn_loud",
        );
    });

    it("keeps dashes and underscores", () => {
        expect(nameFromFileName("sound", "boom-clap_2.wav")).toBe(
            "boom-clap_2",
        );
    });

    it("returns empty for a name with no usable characters", () => {
        expect(nameFromFileName("sound", "ブイ.mp3")).toBe("");
    });
});

describe("nameFromTyped", () => {
    it("strips colons and spaces for an image", () => {
        expect(nameFromTyped("image", "  :wave: ")).toBe("wave");
    });

    it("applies the sound grammar to a typed sound name", () => {
        expect(nameFromTyped("sound", " Air Horn! ")).toBe("Air_Horn");
    });
});

describe("packNameProblem", () => {
    it("reports an empty name", () => {
        expect(packNameProblem("image", "  ", [])).toBe("empty");
        expect(packNameProblem("sound", "", [])).toBe("empty");
    });

    it("reports a name outside the image grammar", () => {
        expect(packNameProblem("image", "bad name", [])).toBe("invalid");
    });

    it("accepts a valid image shortcode", () => {
        expect(packNameProblem("image", ":wave.v2:", [])).toBeNull();
    });

    it("reports a name already in the pack", () => {
        expect(packNameProblem("image", "wave", ["wave"])).toBe("taken");
        expect(packNameProblem("sound", "Air Horn", ["Air_Horn"])).toBe(
            "taken",
        );
    });

    it("accepts a sound whose name is free", () => {
        expect(packNameProblem("sound", "Air Horn", ["Other"])).toBeNull();
    });
});

describe("shouldAutofill", () => {
    it("fills an empty field", () => {
        expect(shouldAutofill("", "")).toBe(true);
    });

    it("replaces the name the previous pick filled in", () => {
        expect(shouldAutofill("first", "first")).toBe(true);
    });

    it("keeps a name the user typed", () => {
        expect(shouldAutofill("mine", "first")).toBe(false);
    });
});
