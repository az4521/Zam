import { describe, it, expect } from "vitest";
import { baselineH264Answer } from "./h264Profile";

const sdp = (lines: string[]) => lines.join("\r\n") + "\r\n";

describe("baselineH264Answer", () => {
    it("declares Baseline on the video H.264 formats", () => {
        const answer = sdp([
            "v=0",
            "m=audio 9 UDP/TLS/RTP/SAVPF 111",
            "a=fmtp:111 minptime=10;useinbandfec=1",
            "m=video 9 UDP/TLS/RTP/SAVPF 102",
            "a=rtpmap:102 H264/90000",
            "a=fmtp:102 level-asymmetry-allowed=1;packetization-mode=1;profile-level-id=42e01f",
        ]);
        expect(baselineH264Answer(answer)).toBe(
            answer.replace(
                "profile-level-id=42e01f",
                "profile-level-id=42001f",
            ),
        );
    });

    it("leaves other profiles and sections alone", () => {
        const answer = sdp([
            "m=audio 9 UDP/TLS/RTP/SAVPF 111",
            "a=fmtp:111 profile-level-id=42e01f",
            "m=video 9 UDP/TLS/RTP/SAVPF 102",
            "a=fmtp:102 profile-level-id=640c1f",
        ]);
        expect(baselineH264Answer(answer)).toBe(answer);
    });

    // LiveKit 1.13.11's answer for a camera next to a share (Chrome 159).
    it("keeps the first definition of a payload number given twice", () => {
        const h264 = (pt: number, mode: number, profile: string) =>
            `a=fmtp:${pt} level-asymmetry-allowed=1;packetization-mode=${mode};profile-level-id=${profile}`;
        const first = [
            "m=video 9 UDP/TLS/RTP/SAVPF 108 114",
            "a=mid:2",
            "a=rtpmap:108 H264/90000",
            "a=rtpmap:114 H264/90000",
        ];
        const answer = sdp([
            "v=0",
            ...first,
            h264(108, 1, "42e01f"),
            h264(114, 0, "42e01f"),
            "m=video 9 UDP/TLS/RTP/SAVPF 108 114 114 108 96 115 109 109 115",
            "a=mid:3",
            "a=rtpmap:108 H264/90000",
            "a=rtpmap:114 H264/90000",
            "a=rtpmap:114 H264/90000",
            "a=rtpmap:108 H264/90000",
            "a=rtpmap:96 VP8/90000",
            h264(108, 1, "42e01f"),
            h264(114, 0, "42e01f"),
            h264(114, 1, "4d001f"),
            h264(108, 0, "4d001f"),
            "a=rtcp-fb:108 nack",
            "a=rtcp-fb:108 nack pli",
            "a=rtcp-fb:108 nack",
            "a=rid:q recv",
            "a=rid:h recv",
        ]);
        expect(baselineH264Answer(answer)).toBe(
            sdp([
                "v=0",
                ...first,
                h264(108, 1, "42001f"),
                h264(114, 0, "42001f"),
                "m=video 9 UDP/TLS/RTP/SAVPF 108 114 96 115 109",
                "a=mid:3",
                "a=rtpmap:108 H264/90000",
                "a=rtpmap:114 H264/90000",
                "a=rtpmap:96 VP8/90000",
                h264(108, 1, "42001f"),
                h264(114, 0, "42001f"),
                "a=rtcp-fb:108 nack",
                "a=rtcp-fb:108 nack pli",
                "a=rid:q recv",
                "a=rid:h recv",
            ]),
        );
    });
});
