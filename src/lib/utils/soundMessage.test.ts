import { describe, expect, it } from "vitest";
import {
    SOUND_MESSAGE_KEY,
    parseSoundMessage,
    soundMessageContent,
} from "./soundMessage";

const MXC = "mxc://example.org/abc123";

function soundContent(over: Record<string, unknown> = {}) {
    return {
        msgtype: "m.audio",
        body: "airhorn",
        url: MXC,
        info: { mimetype: "audio/ogg", size: 1234, duration: 1500 },
        [SOUND_MESSAGE_KEY]: { name: "airhorn", emoji: "📯" },
        ...over,
    };
}

describe("parseSoundMessage", () => {
    it("reads a valid sound message", () => {
        expect(parseSoundMessage(soundContent())).toEqual({
            name: "airhorn",
            emoji: "📯",
            mxcUrl: MXC,
            info: { mimetype: "audio/ogg", size: 1234, duration: 1500 },
        });
    });

    it("returns null when the url is missing", () => {
        const content = soundContent();
        delete (content as Record<string, unknown>).url;
        expect(parseSoundMessage(content)).toBeNull();
    });

    it("returns null when the name is not a string", () => {
        expect(
            parseSoundMessage(
                soundContent({ [SOUND_MESSAGE_KEY]: { name: 7 } }),
            ),
        ).toBeNull();
    });

    it("returns null for a url that is not mxc", () => {
        expect(
            parseSoundMessage(soundContent({ url: "https://example.org/a" })),
        ).toBeNull();
    });

    it("omits the emoji when it is absent", () => {
        const parsed = parseSoundMessage(
            soundContent({ [SOUND_MESSAGE_KEY]: { name: "airhorn" } }),
        );
        expect(parsed).not.toBeNull();
        expect(parsed).not.toHaveProperty("emoji");
        expect(parsed?.name).toBe("airhorn");
    });

    it("returns null for an ordinary audio file", () => {
        expect(
            parseSoundMessage({ msgtype: "m.audio", body: "x.ogg", url: MXC }),
        ).toBeNull();
    });

    it("returns null for a non-audio message", () => {
        expect(
            parseSoundMessage(soundContent({ msgtype: "m.text" })),
        ).toBeNull();
    });
});

describe("soundMessageContent", () => {
    it("builds an m.audio that parses back to the same sound", () => {
        const content = soundMessageContent({
            name: "airhorn",
            mxcUrl: MXC,
            emoji: "📯",
            info: { mimetype: "audio/ogg", size: 9, duration: 2000 },
        });
        expect(content["m.mentions"]).toEqual({});
        expect(parseSoundMessage(content)).toEqual({
            name: "airhorn",
            emoji: "📯",
            mxcUrl: MXC,
            info: { mimetype: "audio/ogg", size: 9, duration: 2000 },
        });
    });

    it("leaves out emoji and info the sound does not have", () => {
        const content = soundMessageContent({ name: "boop", mxcUrl: MXC });
        expect(content.info).toEqual({});
        expect(content[SOUND_MESSAGE_KEY]).toEqual({ name: "boop" });
    });
});
