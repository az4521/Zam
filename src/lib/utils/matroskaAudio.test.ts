import { describe, expect, it } from "vitest";
import { audioSendMimetype, isMatroskaAudio } from "./matroskaAudio";

describe("isMatroskaAudio", () => {
    it("goes by the mimetype or the name", () => {
        expect(isMatroskaAudio("audio/x-matroska", "a")).toBe(true);
        expect(isMatroskaAudio("Audio/Matroska; codecs=opus", null)).toBe(true);
        expect(isMatroskaAudio("application/octet-stream", "a.MKA")).toBe(true);
        expect(isMatroskaAudio("video/x-matroska", "a.mkv")).toBe(false);
        expect(isMatroskaAudio(undefined, undefined)).toBe(false);
    });
});

describe("audioSendMimetype", () => {
    it("types a .mka the browser left untyped or called a video", () => {
        for (const type of ["", "application/octet-stream", "video/x-matroska"])
            expect(audioSendMimetype(type, "a.mka")).toBe("audio/x-matroska");
        expect(audioSendMimetype("audio/matroska", "a.mka")).toBe(
            "audio/matroska",
        );
    });

    it("still types MIDI and leaves the rest alone", () => {
        expect(audioSendMimetype("", "a.mid")).toBe("audio/midi");
        expect(audioSendMimetype("video/x-matroska", "a.mkv")).toBe(
            "video/x-matroska",
        );
        expect(audioSendMimetype("", "a.bin")).toBe("");
    });
});
