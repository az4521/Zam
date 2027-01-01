import { describe, expect, it } from "vitest";
import { adjustedMaxbr, copyStartHints, startHintKbps } from "./callStartHint";

const hint = (
    share: boolean,
    phone: boolean,
    livekitKbps: number,
    measuredBps: number | null = null,
) => startHintKbps({ livekitKbps, share, phone, measuredBps });

describe("startHintKbps", () => {
    it("starts low on a phone that has measured nothing", () => {
        expect(hint(false, true, 1000)).toBe(200);
        expect(hint(true, true, 9000)).toBe(1000);
    });

    it("leaves LiveKit's hint on a desktop that has measured nothing", () => {
        expect(hint(false, false, 1000)).toBe(1000);
        expect(hint(true, false, 9000)).toBe(9000);
    });

    it("starts under a measured uplink, down to a floor", () => {
        expect(hint(false, false, 1000, 400_000)).toBe(320);
        expect(hint(true, false, 9000, 400_000)).toBe(320);
        expect(hint(false, false, 1000, 50_000)).toBe(100);
        expect(hint(true, false, 9000, 50_000)).toBe(300);
    });

    it("never goes above LiveKit's hint", () => {
        expect(hint(false, false, 1000, 50_000_000)).toBe(1000);
        expect(hint(true, false, 9000, 50_000_000)).toBe(9000);
        expect(hint(false, true, 150)).toBe(150);
        expect(hint(false, true, 80, 50_000)).toBe(80);
    });

    it("trusts a measurement over the phone default", () => {
        expect(hint(false, true, 1000, 5_000_000)).toBe(1000);
    });
});

describe("adjustedMaxbr", () => {
    it("passes the bitrate through when the hint stays LiveKit's", () => {
        const share = { maxbr: 10000, isScreenShare: true };
        expect(adjustedMaxbr(share, false, null)).toBe(10000);
        expect(adjustedMaxbr({ maxbr: 2310 }, false, null)).toBe(2310);
    });

    it("gives the bitrate LiveKit turns into the wanted hint", () => {
        const camera = adjustedMaxbr({ maxbr: 2310 }, true, null);
        expect(Math.round(camera * 0.9)).toBe(200);
        const share = adjustedMaxbr(
            { maxbr: 10000, isScreenShare: true },
            false,
            1_234_567,
        );
        expect(Math.round(share * 0.9)).toBe(988);
    });
});

/** A session with an audio section, then one video section per list. */
function sdp(...videos: string[][]): string {
    return [
        "v=0",
        "m=audio 9 UDP/TLS/RTP/SAVPF 111",
        "a=rtpmap:111 opus/48000/2",
        "a=fmtp:111 minptime=10",
        ...videos.flatMap((lines) => [
            "m=video 9 UDP/TLS/RTP/SAVPF 96 108",
            ...lines,
        ]),
        "",
    ].join("\r\n");
}
const H264 = "a=fmtp:108 packetization-mode=1;profile-level-id=42e01f";

describe("copyStartHints", () => {
    it("adds a low hint the answer left out", () => {
        expect(
            copyStartHints(
                sdp([`${H264};x-google-start-bitrate=200`]),
                sdp([H264]),
            ),
        ).toBe(sdp([`${H264};x-google-start-bitrate=200`]));
    });

    it("does not copy a hint at or above WebRTC's own start", () => {
        for (const kbps of [300, 1000])
            expect(
                copyStartHints(
                    sdp([`${H264};x-google-start-bitrate=${kbps}`]),
                    sdp([H264]),
                ),
            ).toBe(sdp([H264]));
    });

    it("keeps a hint the answer already has", () => {
        const answer = sdp([`${H264};x-google-start-bitrate=250`]);
        expect(
            copyStartHints(sdp([`${H264};x-google-start-bitrate=200`]), answer),
        ).toBe(answer);
    });

    it("leaves audio and payloads missing from the answer alone", () => {
        const answer = sdp(["a=fmtp:96 x=1"]);
        expect(
            copyStartHints(
                sdp([`${H264};x-google-start-bitrate=200`]).replace(
                    "minptime=10",
                    "minptime=10;x-google-start-bitrate=200",
                ),
                answer,
            ),
        ).toBe(answer);
    });

    it("keeps each video section to its own hints", () => {
        expect(
            copyStartHints(
                sdp([`${H264};x-google-start-bitrate=200`], [H264]),
                sdp([H264], [H264]),
            ),
        ).toBe(sdp([`${H264};x-google-start-bitrate=200`], [H264]));
    });
});
