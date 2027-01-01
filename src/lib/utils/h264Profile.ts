/** LiveKit's server answers a video offer with H.264 profile-level-id
 *  42e01f (Constrained Baseline). The sender uses the answer's format, and
 *  Chromium's GPU encoders (Media Foundation, VA-API) are only offered 42001f
 *  (Baseline) and 4d001f (Main): asked for 42e01f the encoder factory finds
 *  no hardware match and uses OpenH264 in software. Same bitstream either way
 *  (the two differ in one constraint flag), so declare 42001f in the answer
 *  before it is applied and the stream is encoded on the GPU. */
const CONSTRAINED_BASELINE = "profile-level-id=42e01f";
const BASELINE = "profile-level-id=42001f";

/** `lines` (one video section) with each payload number defined once, by its
 *  first definition. */
function firstPayloadDefinitions(lines: string[]): string[] {
    const seen = new Set<string>();
    return lines.flatMap((line, i) => {
        if (i === 0) {
            const [media, port, proto, ...payloads] = line.split(" ");
            return [[media, port, proto, ...new Set(payloads)].join(" ")];
        }
        const key =
            /^a=(?:rtpmap|fmtp):\d+/.exec(line)?.[0] ??
            (line.startsWith("a=rtcp-fb:") ? line : null);
        if (key === null) return [line];
        if (seen.has(key)) return [];
        seen.add(key);
        return [line];
    });
}

/** `sdp` with the H.264 profile in its video sections changed from 42e01f
 *  to 42001f. Audio and the other video codecs are left as they are.
 *
 *  Chrome then offers a second video (a camera next to a share) with new
 *  payload numbers for 42e01f, and LiveKit's answer to that gives one number
 *  to two formats: 108 and 114 as Baseline, then again as Main with the
 *  packetization modes swapped. Chrome took the later ones and sent on 114,
 *  the server expected 108, and no viewer got the video. The first
 *  definitions are the ones the server receives on, so only those stay. */
export function baselineH264Answer(sdp: string): string {
    if (!sdp.includes(CONSTRAINED_BASELINE)) return sdp;
    const sections: string[][] = [[]];
    for (const line of sdp.split("\r\n")) {
        if (line.startsWith("m=")) sections.push([]);
        sections[sections.length - 1].push(line);
    }
    return sections
        .flatMap((lines) =>
            lines[0]?.startsWith("m=video")
                ? firstPayloadDefinitions(lines).map((line) =>
                      line.startsWith("a=fmtp:")
                          ? line.replace(CONSTRAINED_BASELINE, BASELINE)
                          : line,
                  )
                : lines,
        )
        .join("\r\n");
}
