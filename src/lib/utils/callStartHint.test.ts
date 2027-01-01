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
            "m=video 9 UDP/TLS/RTP/SAVPF 96",
            ...lines,
        ]),
        "",
    ].join("\r\n");
}
/** One H.264 payload, with a start hint when given. */
function h264(payload: number, profile: string, kbps?: number): string[] {
    const hint = kbps === undefined ? "" : `;x-google-start-bitrate=${kbps}`;
    return [
        `a=rtpmap:${payload} H264/90000`,
        `a=fmtp:${payload} packetization-mode=1;profile-level-id=${profile}${hint}`,
    ];
}
const RTX = ["a=rtpmap:109 rtx/90000", "a=fmtp:109 apt=108"];

describe("copyStartHints", () => {
    it("adds the low hint to the H.264 payloads the server picked", () => {
        // What Chromium offers and LiveKit 1.14 answers.
        const offer = sdp([
            ...h264(102, "42001f", 200),
            ...h264(108, "42e01f"),
            ...RTX,
            ...h264(114, "4d001f"),
        ]);
        expect(
            copyStartHints(
                offer,
                sdp([...h264(108, "42e01f"), ...RTX, ...h264(114, "42e01f")]),
            ),
        ).toBe(
            sdp([
                ...h264(108, "42e01f", 200),
                ...RTX,
                ...h264(114, "42e01f", 200),
            ]),
        );
    });

    it("adds it under the same payload number too", () => {
        expect(
            copyStartHints(
                sdp(h264(108, "42e01f", 200)),
                sdp(h264(108, "42e01f")),
            ),
        ).toBe(sdp(h264(108, "42e01f", 200)));
    });

    it("does not copy a hint at or above WebRTC's own start", () => {
        const answer = sdp(h264(108, "42e01f"));
        for (const kbps of [300, 1000])
            expect(copyStartHints(sdp(h264(108, "42e01f", kbps)), answer)).toBe(
                answer,
            );
    });

    it("keeps a hint the answer already has", () => {
        const answer = sdp(h264(108, "42e01f", 250));
        expect(copyStartHints(sdp(h264(108, "42e01f", 200)), answer)).toBe(
            answer,
        );
    });

    it("leaves audio and other codecs alone", () => {
        const answer = sdp(h264(108, "42e01f"));
        const vp8 = [
            "a=rtpmap:96 VP8/90000",
            "a=fmtp:96 x-google-start-bitrate=200",
        ];
        expect(
            copyStartHints(
                sdp([...vp8, ...h264(108, "42e01f")]).replace(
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
                sdp(h264(102, "42001f", 200), h264(102, "42001f")),
                sdp(h264(108, "42e01f"), h264(108, "42e01f")),
            ),
        ).toBe(sdp(h264(108, "42e01f", 200), h264(108, "42e01f")));
    });
});
