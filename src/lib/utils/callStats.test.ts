import { describe, expect, it } from "vitest";
import {
    classifyPath,
    pathIsTcp,
    summarizeAudioIn,
    summarizeTransport,
    rttTone,
    lossTone,
    summarizeRtpStreams,
    codecLabel,
    opusFeatures,
    availableOutgoingBitrate,
    localRouteKey,
    outgoingAudioRtt,
    outgoingVideoLoss,
    diagnoseVideo,
    type RawStat,
    type RtpStreamSummary,
    type VideoTrackDebug,
} from "./callStats";

function chromiumReport(opts: {
    protocol?: string;
    candidateType?: string;
    relayProtocol?: string;
    bytesSent?: number;
    bytesReceived?: number;
    packetsReceived?: number;
    packetsLost?: number;
}): RawStat[] {
    return [
        {
            id: "T01",
            type: "transport",
            selectedCandidatePairId: "CP1",
        },
        {
            id: "CP1",
            type: "candidate-pair",
            localCandidateId: "L1",
            remoteCandidateId: "R1",
            state: "succeeded",
            currentRoundTripTime: 0.042,
            availableOutgoingBitrate: 1_500_000,
            bytesSent: opts.bytesSent ?? 1000,
            bytesReceived: opts.bytesReceived ?? 2000,
        },
        // A losing pair that must not be picked.
        {
            id: "CP2",
            type: "candidate-pair",
            localCandidateId: "L2",
            remoteCandidateId: "R1",
            state: "failed",
            currentRoundTripTime: 9,
        },
        {
            id: "L1",
            type: "local-candidate",
            protocol: opts.protocol ?? "udp",
            candidateType: opts.candidateType ?? "srflx",
            relayProtocol: opts.relayProtocol,
        },
        { id: "L2", type: "local-candidate", protocol: "tcp" },
        {
            id: "R1",
            type: "remote-candidate",
            address: "203.0.113.5",
            port: 7882,
            candidateType: "host",
        },
        {
            id: "IA",
            type: "inbound-rtp",
            kind: "audio",
            packetsReceived: opts.packetsReceived ?? 500,
            packetsLost: opts.packetsLost ?? 5,
            jitter: 0.012,
            jitterBufferDelay: 40,
            jitterBufferEmittedCount: 1000,
            concealedSamples: 480,
            totalSamplesReceived: 48000,
        },
        {
            id: "IV",
            type: "inbound-rtp",
            kind: "video",
            packetsReceived: 9999,
            packetsLost: 999,
        },
        {
            id: "RIA",
            type: "remote-inbound-rtp",
            kind: "audio",
            roundTripTime: 0.05,
            fractionLost: 0.01,
        },
    ];
}

describe("outgoingVideoLoss", () => {
    it("takes the worst video loss the far end reports", () => {
        expect(
            outgoingVideoLoss([
                {
                    id: "a",
                    type: "remote-inbound-rtp",
                    kind: "audio",
                    fractionLost: 0.5,
                },
                {
                    id: "b",
                    type: "remote-inbound-rtp",
                    kind: "video",
                    fractionLost: 0.02,
                },
                {
                    id: "c",
                    type: "remote-inbound-rtp",
                    kind: "video",
                    fractionLost: 0.1,
                },
            ]),
        ).toBe(0.1);
        expect(outgoingVideoLoss([])).toBeNull();
    });
});

describe("classifyPath", () => {
    it.each([
        [{ protocol: "udp", candidateType: "host" }, "udp"],
        [{ protocol: "tcp", candidateType: "host" }, "tcp"],
        [
            { protocol: "udp", candidateType: "relay", relayProtocol: "udp" },
            "relay-udp",
        ],
        [
            { protocol: "udp", candidateType: "relay", relayProtocol: "tls" },
            "relay-tls",
        ],
        [
            { protocol: "udp", candidateType: "relay", relayProtocol: "tcp" },
            "relay-tcp",
        ],
        [{ protocol: "udp", candidateType: "relay" }, "unknown"],
    ])("%o -> %s", (fields, expected) => {
        expect(
            classifyPath({ id: "L", type: "local-candidate", ...fields }),
        ).toBe(expected);
    });

    it("is unknown with no candidate", () => {
        expect(classifyPath(null)).toBe("unknown");
    });
});

describe("pathIsTcp", () => {
    it("flags every TCP-carried path", () => {
        expect(pathIsTcp("tcp")).toBe(true);
        expect(pathIsTcp("relay-tcp")).toBe(true);
        expect(pathIsTcp("relay-tls")).toBe(true);
        expect(pathIsTcp("udp")).toBe(false);
        expect(pathIsTcp("relay-udp")).toBe(false);
        expect(pathIsTcp("unknown")).toBe(false);
    });
});

describe("summarizeTransport", () => {
    it("reads the pair the transport selected", () => {
        const s = summarizeTransport(chromiumReport({}), 1000);
        expect(s.pairState).toBe("succeeded");
        expect(s.path).toBe("udp");
        expect(s.localCandidateType).toBe("srflx");
        expect(s.remoteCandidateType).toBe("host");
        expect(s.remoteAddress).toBe("203.0.113.5:7882");
        expect(s.iceRttMs).toBeCloseTo(42);
        expect(s.mediaRttMs).toBeCloseTo(50);
        expect(s.outgoingLoss).toBeCloseTo(0.01);
        expect(s.availableOutgoingKbps).toBe(1500);
        expect(s.sendKbps).toBeNull();
        expect(s.intervalAudioLoss).toBeNull();
    });

    it("reports a TCP path", () => {
        const s = summarizeTransport(
            chromiumReport({ protocol: "tcp", candidateType: "host" }),
            0,
        );
        expect(s.path).toBe("tcp");
    });

    it("computes interval rates against the previous summary", () => {
        const a = summarizeTransport(chromiumReport({}), 1000);
        const b = summarizeTransport(
            chromiumReport({
                bytesSent: 1000 + 12_500,
                bytesReceived: 2000 + 25_000,
                packetsReceived: 590,
                packetsLost: 15,
            }),
            2000,
            a,
        );
        expect(b.sendKbps).toBeCloseTo(100);
        expect(b.recvKbps).toBeCloseTo(200);
        // 90 received + 10 lost in the interval.
        expect(b.intervalAudioLoss).toBeCloseTo(0.1);
    });

    it("drops rates when a counter goes backwards (new transport)", () => {
        const a = summarizeTransport(
            chromiumReport({ bytesSent: 50_000 }),
            1000,
        );
        const b = summarizeTransport(
            chromiumReport({ bytesSent: 10 }),
            2000,
            a,
        );
        expect(b.sendKbps).toBeNull();
    });

    it("falls back to the Firefox selected flag and transport bytes", () => {
        const s = summarizeTransport(
            [
                {
                    id: "T",
                    type: "transport",
                    bytesSent: 77,
                    bytesReceived: 88,
                },
                {
                    id: "P",
                    type: "candidate-pair",
                    selected: true,
                    state: "succeeded",
                    localCandidateId: "L",
                    remoteCandidateId: "R",
                    bytesSent: 0,
                    bytesReceived: 0,
                },
                {
                    id: "L",
                    type: "local-candidate",
                    protocol: "udp",
                    candidateType: "relay",
                    relayProtocol: "tls",
                },
                { id: "R", type: "remote-candidate", ip: "198.51.100.1" },
            ],
            0,
        );
        expect(s.path).toBe("relay-tls");
        expect(s.remoteAddress).toBe("198.51.100.1");
        expect(s.bytesSent).toBe(77);
        expect(s.bytesReceived).toBe(88);
    });

    it("is empty but well-formed before ICE connects", () => {
        const s = summarizeTransport([], 0);
        expect(s.path).toBe("unknown");
        expect(s.pairState).toBeNull();
        expect(s.iceRttMs).toBeNull();
        expect(s.bytesSent).toBe(0);
    });
});

describe("summarizeAudioIn", () => {
    it("aggregates audio only", () => {
        const a = summarizeAudioIn(chromiumReport({}));
        expect(a.packetsReceived).toBe(500);
        expect(a.packetsLost).toBe(5);
        expect(a.jitterMs).toBeCloseTo(12);
        expect(a.jitterBufferMs).toBeCloseTo(40);
        expect(a.concealedSamples).toBe(480);
    });
});

describe("tones", () => {
    it("grades rtt and loss", () => {
        expect(rttTone(null)).toBe("ok");
        expect(rttTone(80)).toBe("ok");
        expect(rttTone(200)).toBe("warn");
        expect(rttTone(400)).toBe("bad");
        expect(lossTone(0.01)).toBe("ok");
        expect(lossTone(0.05)).toBe("warn");
        expect(lossTone(0.2)).toBe("bad");
    });
});

describe("summarizeRtpStreams", () => {
    const opus = {
        id: "C1",
        type: "codec",
        mimeType: "audio/opus",
        clockRate: 48000,
        channels: 2,
        sdpFmtpLine: "minptime=10;useinbandfec=1;usedtx=1",
    };
    const vp9 = {
        id: "C2",
        type: "codec",
        mimeType: "video/VP9",
        clockRate: 90000,
        sdpFmtpLine: "profile-id=0",
    };
    const sendReport = (n: number): RawStat[] => [
        opus,
        vp9,
        { id: "MS1", type: "media-source", trackIdentifier: "mic-track" },
        { id: "MS2", type: "media-source", trackIdentifier: "screen-track" },
        {
            id: "OA",
            type: "outbound-rtp",
            kind: "audio",
            codecId: "C1",
            mediaSourceId: "MS1",
            packetsSent: 50 * n,
            bytesSent: 4000 * n,
            headerBytesSent: 600 * n,
        },
        {
            id: "OV",
            type: "outbound-rtp",
            kind: "video",
            codecId: "C2",
            mediaSourceId: "MS2",
            bytesSent: 250_000 * n,
            retransmittedBytesSent: 2500 * n,
            targetBitrate: 2_500_000,
            frameWidth: 1920,
            frameHeight: 1080,
            framesPerSecond: 30,
            framesEncoded: 30 * n,
            totalEncodeTime: 0.15 * n,
            encoderImplementation: "libvpx",
            powerEfficientEncoder: false,
            qualityLimitationReason: "cpu",
        },
    ];
    const owners = {
        "mic-track": { source: "microphone" as const, identity: null },
        "screen-track": { source: "screen_share" as const, identity: null },
    };

    it("labels each sent stream by its track and codec", () => {
        const [audio, video] = summarizeRtpStreams(sendReport(1), 0, owners);
        expect(audio).toMatchObject({
            direction: "send",
            kind: "audio",
            source: "microphone",
            codec: { mimeType: "audio/opus", clockRate: 48000 },
        });
        expect(video).toMatchObject({
            source: "screen_share",
            width: 1920,
            height: 1080,
            implementation: "libvpx",
            hardware: false,
            qualityLimitation: "cpu",
            targetKbps: 2500,
        });
    });

    it("reads bitrate, packet duration and encode time over an interval", () => {
        const first = summarizeRtpStreams(sendReport(1), 1000, owners);
        const [audio, video] = summarizeRtpStreams(
            sendReport(2),
            2000,
            owners,
            first,
        );
        // 4600 bytes in 1 s, 50 packets in 1 s.
        expect(audio.kbps).toBeCloseTo(36.8);
        expect(audio.packetMs).toBeCloseTo(20);
        expect(video.kbps).toBeCloseTo(2000);
        expect(video.retransmitShare).toBeCloseTo(0.01);
        expect(video.frameTimeMs).toBeCloseTo(5);
    });

    it("names received streams after their participant", () => {
        const [s] = summarizeRtpStreams(
            [
                opus,
                {
                    id: "IA",
                    type: "inbound-rtp",
                    kind: "audio",
                    codecId: "C1",
                    trackIdentifier: "remote-mic",
                    packetsReceived: 10,
                    bytesReceived: 900,
                    packetsLost: 1,
                    jitter: 0.012,
                },
            ],
            0,
            { "remote-mic": { source: "microphone", identity: "@a:s:DEV" } },
        );
        expect(s).toMatchObject({
            direction: "receive",
            identity: "@a:s:DEV",
            packetsLost: 1,
        });
        expect(s.jitterMs).toBeCloseTo(12);
    });

    it("skips non-RTP stats and unknown kinds", () => {
        expect(
            summarizeRtpStreams(
                [opus, { id: "X", type: "outbound-rtp", kind: "data" }],
                0,
            ),
        ).toEqual([]);
    });
});

describe("codecLabel / opusFeatures", () => {
    it("describes Opus by rate and the stereo flag, not SDP channels", () => {
        expect(
            codecLabel({
                mimeType: "audio/opus",
                clockRate: 48000,
                channels: 2,
                fmtp: "useinbandfec=1",
            }),
        ).toBe("opus 48 kHz mono");
        expect(
            codecLabel({
                mimeType: "audio/opus",
                clockRate: 48000,
                channels: 2,
                fmtp: "stereo=1;useinbandfec=1",
            }),
        ).toBe("opus 48 kHz stereo");
    });

    it("adds the video profile", () => {
        expect(
            codecLabel({
                mimeType: "video/H264",
                clockRate: 90000,
                channels: null,
                fmtp: "level-asymmetry-allowed=1;packetization-mode=1;profile-level-id=42e01f",
            }),
        ).toBe("H264 42e01f");
        expect(codecLabel(null)).toBe("-");
    });

    it("lists the Opus options that are on", () => {
        expect(
            opusFeatures(
                "minptime=10;useinbandfec=1;usedtx=1;maxaveragebitrate=64000",
            ),
        ).toEqual(["FEC", "DTX", "minptime 10 ms", "max 64 kbit/s"]);
        expect(opusFeatures("useinbandfec=0")).toEqual([]);
    });
});

describe("serverOfferedNoUdp", () => {
    const report = (protocols: (string | undefined)[]): RawStat[] =>
        protocols.map((protocol, i) => ({
            id: `R${i}`,
            type: "remote-candidate",
            protocol,
        }));

    it("flags an SFU that offers only TCP candidates", () => {
        expect(
            summarizeTransport(report(["tcp", "tcp"]), 0).serverOfferedNoUdp,
        ).toBe(true);
    });

    it("ignores peer-reflexive UDP candidates learned from checks", () => {
        const stats: RawStat[] = [
            ...report(["tcp"]),
            {
                id: "P",
                type: "remote-candidate",
                protocol: "udp",
                candidateType: "prflx",
            },
        ];
        expect(summarizeTransport(stats, 0).serverOfferedNoUdp).toBe(true);
    });

    it("does not flag when the SFU still offers UDP", () => {
        expect(
            summarizeTransport(report(["udp", "tcp"]), 0).serverOfferedNoUdp,
        ).toBe(false);
    });

    it("does not guess without protocols or candidates", () => {
        expect(
            summarizeTransport(report([undefined]), 0).serverOfferedNoUdp,
        ).toBe(false);
        expect(summarizeTransport([], 0).serverOfferedNoUdp).toBe(false);
    });
});

describe("availableOutgoingBitrate", () => {
    it("reads the selected pair's upload estimate", () => {
        expect(availableOutgoingBitrate(chromiumReport({}))).toBe(1_500_000);
    });

    it("is null without a selected pair or an estimate", () => {
        expect(availableOutgoingBitrate([])).toBeNull();
        expect(
            availableOutgoingBitrate([
                { id: "T", type: "transport", selectedCandidatePairId: "P" },
                { id: "P", type: "candidate-pair", state: "succeeded" },
            ]),
        ).toBeNull();
    });
});

describe("outgoingAudioRtt", () => {
    const report = (kind: string, roundTripTime?: number) => ({
        id: kind,
        type: "remote-inbound-rtp",
        kind,
        roundTripTime,
    });

    it("reads the audio's round trip, not a stopped camera's last one", () => {
        expect(
            outgoingAudioRtt([report("audio", 0.04), report("video", 0.6)]),
        ).toBe(40);
    });

    it("is null without an audio report", () => {
        expect(
            outgoingAudioRtt([report("audio"), report("video", 0.6)]),
        ).toBeNull();
    });
});

describe("localRouteKey", () => {
    const report = (local: Record<string, unknown>): RawStat[] => [
        { id: "T", type: "transport", selectedCandidatePairId: "P" },
        { id: "P", type: "candidate-pair", localCandidateId: "L" },
        { id: "L", type: "local-candidate", ...local },
    ];

    it("names the local end of the selected pair", () => {
        expect(
            localRouteKey(
                report({ candidateType: "host", address: "192.0.2.1" }),
            ),
        ).toBe("host|192.0.2.1");
        expect(
            localRouteKey(report({ candidateType: "host", ip: "192.0.2.1" })),
        ).toBe("host|192.0.2.1");
    });

    it("works without an address (hidden by the browser)", () => {
        expect(localRouteKey(report({ candidateType: "prflx" }))).toBe(
            "prflx|",
        );
    });

    it("is null without a selected pair", () => {
        expect(localRouteKey([])).toBeNull();
    });
});

describe("diagnoseVideo", () => {
    const remote: VideoTrackDebug = {
        identity: "@a:x:D",
        source: "screen_share",
        subscribed: true,
        muted: false,
        enabled: true,
        streamPaused: false,
        trackState: "live",
        trackMuted: false,
        captureWidth: null,
        captureHeight: null,
        captureFps: null,
        displaySurface: null,
        elements: 1,
        elementFrames: 100,
        elementWidth: 1920,
        elementHeight: 1080,
        decryptErrors: 0,
    };
    const local: VideoTrackDebug = { ...remote, identity: null };
    const stream = (packets: number, frames: number) =>
        ({ id: "S", packets, frames }) as RtpStreamSummary;
    const status = (
        t: VideoTrackDebug,
        now: RtpStreamSummary | null,
        before: RtpStreamSummary | null,
        prevFrames: number | null = 50,
    ) => diagnoseVideo(t, now, before, prevFrames).status;

    it("plays when frames arrive, decode and get painted", () => {
        expect(status(remote, stream(20, 10), stream(10, 5))).toBe("playing");
    });

    it("names the first broken link from the sender to the screen", () => {
        expect(status({ ...remote, subscribed: false }, null, null)).toBe(
            "notSubscribed",
        );
        expect(status({ ...remote, streamPaused: true }, null, null)).toBe(
            "pausedByServer",
        );
        expect(status(remote, stream(10, 5), stream(10, 5))).toBe("noPackets");
        expect(status(remote, stream(20, 5), stream(10, 5))).toBe("cantDecode");
        expect(
            status({ ...remote, elements: 0 }, stream(20, 9), stream(10, 5)),
        ).toBe("notShown");
        expect(status(remote, stream(20, 9), stream(10, 5), 100)).toBe(
            "notPainting",
        );
    });

    it("blames decryption when packets don't decode and decryption failed", () => {
        expect(
            status(
                { ...remote, decryptErrors: 3 },
                stream(20, 5),
                stream(10, 5),
            ),
        ).toBe("cantDecrypt");
    });

    it("tells a stalled or ended capture apart on our own video", () => {
        expect(status({ ...local, trackState: "ended" }, null, null)).toBe(
            "captureEnded",
        );
        expect(status(local, stream(20, 5), stream(10, 5))).toBe(
            "captureStalled",
        );
        expect(status(local, stream(20, 9), stream(10, 5))).toBe("sending");
    });
});
