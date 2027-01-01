/**
 * How fast a camera or screen share starts sending.
 *
 * LiveKit writes `x-google-start-bitrate` into the offer, and WebRTC sends at
 * that rate before it knows the link: up to 1000 kbps for a camera, 90% of
 * its cap for a share. On an uplink slower than that the router's queue fills,
 * and the voice waits in it or is dropped with the video. Measured with a
 * camera at 400 kbps of upload: 29-32% of speech lost in the first 5 s at
 * 1000, about 2.5% at 200.
 *
 * So a phone starts low, and any device that measured its uplink a moment ago
 * (utils/uplinkMemory) starts under that. This only lowers the start: the
 * bitrate cap stays, and WebRTC climbs to it on its own.
 */

/** A phone's camera before anything is measured. It stays blurry for the
 *  first 15 to 30 s, which the voice is worth. */
export const PHONE_CAMERA_START_KBPS = 200;
export const PHONE_SHARE_START_KBPS = 1000;
export const MIN_CAMERA_START_KBPS = 100;
export const MIN_SHARE_START_KBPS = 300;
/** Share of the measured uplink to start at: the rest is for the voice. */
export const MEASURED_START_SHARE = 0.8;

/** LiveKit's own rules (applyVideoStartBitrate in its PCTransport.ts). */
const LIVEKIT_START_SHARE = 0.9;
const LIVEKIT_CAMERA_MAX_KBPS = 1000;

/** What WebRTC starts at without a hint. */
const WEBRTC_START_KBPS = 300;

/** The start hint for one publish, never above LiveKit's own. */
export function startHintKbps(o: {
    livekitKbps: number;
    share: boolean;
    phone: boolean;
    measuredBps: number | null;
}): number {
    if (o.measuredBps !== null) {
        const floor = o.share ? MIN_SHARE_START_KBPS : MIN_CAMERA_START_KBPS;
        const measured = Math.round(
            (o.measuredBps / 1000) * MEASURED_START_SHARE,
        );
        return Math.min(o.livekitKbps, Math.max(floor, measured));
    }
    if (!o.phone) return o.livekitKbps;
    return Math.min(
        o.livekitKbps,
        o.share ? PHONE_SHARE_START_KBPS : PHONE_CAMERA_START_KBPS,
    );
}

/** The `maxbr` (kbps) to hand LiveKit's setTrackCodecBitrate so that it writes
 *  our hint. It is used for the hint alone, never as a cap. */
export function adjustedMaxbr(
    info: { maxbr: number; isScreenShare?: boolean },
    phone: boolean,
    measuredBps: number | null,
): number {
    const share = info.isScreenShare === true;
    const target = Math.round(info.maxbr * LIVEKIT_START_SHARE);
    const livekitKbps = share
        ? target
        : Math.min(target, LIVEKIT_CAMERA_MAX_KBPS);
    const hint = startHintKbps({ livekitKbps, share, phone, measuredBps });
    return hint === livekitKbps ? info.maxbr : hint / LIVEKIT_START_SHARE;
}

const START_HINT = /x-google-start-bitrate=(\d+)/;

/** What one media section says per payload number: its codec and start hint. */
function sectionHints(
    section: string,
): Map<string, { codec: string; kbps: number | null }> {
    const out = new Map<string, { codec: string; kbps: number | null }>();
    for (const [, payload, codec] of section.matchAll(
        /^a=rtpmap:(\d+) ([^/\s]+)/gm,
    ))
        out.set(payload, { codec: codec.toUpperCase(), kbps: null });
    for (const [, payload, config] of section.matchAll(
        /^a=fmtp:(\d+) (.*)$/gm,
    )) {
        const entry = out.get(payload);
        const kbps = START_HINT.exec(config)?.[1];
        if (entry && kbps) entry.kbps = Number(kbps);
    }
    return out;
}

/**
 * Repeat the offer's low start hints in the answer, where WebRTC reads them.
 * LiveKit's server loses the one for H.264: the hint is on the first H.264
 * payload offered (profile 42001f), and the answer takes others (42e01f). So
 * this goes by codec, not by payload number. Hints at or above WebRTC's own
 * start are not copied: they would make H.264 start faster than it does
 * without one.
 */
export function copyStartHints(offer: string, answer: string): string {
    // The answer's media sections are in the offer's order (RFC 3264).
    const offered = offer.split(/^(?=m=)/m);
    return answer
        .split(/^(?=m=)/m)
        .map((section, i) => {
            if (!section.startsWith("m=video")) return section;
            const missing = new Map<string, number>();
            for (const { codec, kbps } of sectionHints(
                offered[i] ?? "",
            ).values())
                if (kbps !== null && kbps < WEBRTC_START_KBPS)
                    missing.set(codec, kbps);
            if (missing.size === 0) return section;
            const answered = sectionHints(section);
            for (const { codec, kbps } of answered.values())
                if (kbps !== null) missing.delete(codec);
            return section.replace(
                /^a=fmtp:(\d+) [^\r\n]*/gm,
                (line, payload: string) => {
                    const kbps = missing.get(
                        answered.get(payload)?.codec ?? "",
                    );
                    return kbps === undefined
                        ? line
                        : `${line};x-google-start-bitrate=${kbps}`;
                },
            );
        })
        .join("");
}
