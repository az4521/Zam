/**
 * Scan layout of a progressive (SOF2) JPEG. Walks the marker segments without
 * decoding any entropy data, so it works on the output of jpegToProgressive
 * and on any other progressive file.
 */

export interface JpegScan {
    /** Offset just past this scan's entropy-coded data (the next marker's 0xFF). */
    end: number;
    /** Component ids (SOF ids) the scan codes. */
    componentIds: number[];
    ss: number;
    se: number;
    ah: number;
    al: number;
}

export interface ProgressiveLayout {
    width: number;
    height: number;
    componentIds: number[];
    scans: JpegScan[];
}

/** Parses the frame and every scan header. Returns null for anything that is not a well-formed SOF2 JPEG. */
export function progressiveLayout(bytes: Uint8Array): ProgressiveLayout | null {
    const len = bytes.length;
    if (len < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    let frameIds: number[] | null = null;
    let width = 0;
    let height = 0;
    const scans: JpegScan[] = [];
    let p = 2;
    while (p < len) {
        if (bytes[p] !== 0xff) return null;
        let q = p + 1;
        while (q < len && bytes[q] === 0xff) q++; // fill bytes
        if (q >= len) return null;
        const m = bytes[q];
        p = q + 1;
        if (m === 0xd9) break; // EOI
        if (m === 0x01 || m === 0xd8 || (m >= 0xd0 && m <= 0xd7)) continue;
        if (p + 2 > len) return null;
        const segLen = (bytes[p] << 8) | bytes[p + 1];
        if (segLen < 2 || p + segLen > len) return null;
        const body = p + 2;
        const segEnd = p + segLen;
        if (isSofMarker(m)) {
            if (m !== 0xc2 || frameIds) return null;
            frameIds = parseFrameIds(bytes, body, segEnd);
            if (!frameIds) return null;
            height = (bytes[body + 1] << 8) | bytes[body + 2];
            width = (bytes[body + 3] << 8) | bytes[body + 4];
        } else if (m === 0xda) {
            if (!frameIds) return null;
            const scan = parseScanHeader(bytes, body, segEnd, frameIds);
            if (!scan) return null;
            const end = skipEntropyData(bytes, segEnd);
            if (end < 0) return null;
            scan.end = end;
            scans.push(scan);
            p = end;
            continue;
        }
        p = segEnd;
    }
    if (!frameIds || scans.length === 0) return null;
    return { width, height, componentIds: frameIds, scans };
}

/** Byte offsets just past each scan's entropy-coded data in a progressive JPEG, or null. */
export function progressiveScanEnds(bytes: Uint8Array): number[] | null {
    const layout = progressiveLayout(bytes);
    return layout ? layout.scans.map((s) => s.end) : null;
}

/** Longest edge, in pixels, from which the DC scan alone (one pixel per 8x8
 *  block) is a good enough preview: it then has 480 or more to show. */
export const DC_ONLY_MIN_EDGE = 480 * 8;

/**
 * Where to cut a progressive JPEG for a preview: the largest usable scan end
 * <= maxBytes, else the smallest usable one <= limitBytes, else null. Usable
 * means the DC scan of every component and, unless the image is big enough
 * for DC alone (DC_ONLY_MIN_EDGE), an AC scan of the luma (first) component.
 */
export function choosePrefix(
    bytes: Uint8Array,
    maxBytes: number,
    limitBytes = maxBytes,
): { length: number; scanIndex: number } | null {
    const layout = progressiveLayout(bytes);
    if (!layout) return null;
    const { scans, componentIds, width, height } = layout;
    const luma = componentIds[0];
    const missingDc = new Set(componentIds);
    let detail = Math.max(width, height) >= DC_ONLY_MIN_EDGE;
    let best: { length: number; scanIndex: number } | null = null;
    for (let i = 0; i < scans.length; i++) {
        const { end, ss, componentIds: ids } = scans[i];
        if (end > maxBytes && (best || end > limitBytes)) break;
        if (ss === 0) for (const id of ids) missingDc.delete(id);
        else if (ids.includes(luma)) detail = true;
        if (missingDc.size === 0 && detail)
            best = { length: end, scanIndex: i };
    }
    return best;
}

/**
 * Whether the bytes so far hold a first version of every coefficient, so that
 * a decode of them is coarse but complete: no component and no frequency is
 * missing. Works on a file that is still arriving.
 *
 * Progressive: every component has had coefficients 0 to 63 in first scans
 * (`ah` 0) that are complete, which a scan is once a marker follows it.
 * Baseline: true from the first scan header on, as its rows are final when they
 * are drawn and the rest stays transparent.
 */
export function jpegFirstPassDone(bytes: Uint8Array): boolean {
    const len = bytes.length;
    if (len < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return false;
    let frameIds: number[] | null = null;
    let baseline = false;
    // Coefficients still without a first version, per component.
    const missing = new Map<number, Set<number>>();
    let p = 2;
    while (p < len) {
        if (bytes[p] !== 0xff) return false;
        while (p < len && bytes[p] === 0xff) p++; // the 0xFF and fill bytes
        if (p >= len) return false;
        const m = bytes[p++];
        if (m === 0xd9) return false; // EOI
        if (m === 0x01 || m === 0xd8 || (m >= 0xd0 && m <= 0xd7)) continue;
        if (m === 0xda && baseline) return true;
        if (p + 2 > len) return false;
        const segLen = (bytes[p] << 8) | bytes[p + 1];
        const body = p + 2;
        const segEnd = p + segLen;
        if (segLen < 2 || segEnd > len) return false;
        p = segEnd;
        if (isSofMarker(m)) {
            if (frameIds || m > 0xc2) return false;
            frameIds = parseFrameIds(bytes, body, segEnd);
            if (!frameIds) return false;
            baseline = m !== 0xc2;
            for (const id of frameIds)
                missing.set(id, new Set(Array(64).keys()));
        } else if (m === 0xda) {
            if (!frameIds) return false;
            const scan = parseScanHeader(bytes, body, segEnd, frameIds);
            if (!scan) return false;
            p = skipEntropyData(bytes, segEnd);
            if (p < 0) return false; // still arriving
            if (scan.ah !== 0) continue;
            for (const id of scan.componentIds) {
                const left = missing.get(id);
                for (let k = scan.ss; k <= scan.se; k++) left?.delete(k);
                if (left?.size === 0) missing.delete(id);
            }
            if (missing.size === 0) return true;
        }
    }
    return false;
}

function isSofMarker(m: number): boolean {
    return m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc;
}

function parseFrameIds(
    bytes: Uint8Array,
    body: number,
    segEnd: number,
): number[] | null {
    if (body + 6 > segEnd) return null;
    const nc = bytes[body + 5];
    if (nc < 1 || nc > 4 || segEnd - body !== 6 + 3 * nc) return null;
    const ids: number[] = [];
    for (let i = 0; i < nc; i++) ids.push(bytes[body + 6 + 3 * i]);
    return ids;
}

function parseScanHeader(
    bytes: Uint8Array,
    body: number,
    segEnd: number,
    frameIds: number[],
): JpegScan | null {
    if (body + 1 > segEnd) return null;
    const ns = bytes[body];
    if (ns < 1 || ns > 4 || segEnd - body !== 1 + 2 * ns + 3) return null;
    const componentIds: number[] = [];
    for (let i = 0; i < ns; i++) {
        const id = bytes[body + 1 + 2 * i];
        if (!frameIds.includes(id)) return null;
        componentIds.push(id);
    }
    const q = body + 1 + 2 * ns;
    const ss = bytes[q];
    const se = bytes[q + 1];
    const ah = bytes[q + 2] >> 4;
    const al = bytes[q + 2] & 15;
    if (ss > se || se > 63) return null;
    return { end: 0, componentIds, ss, se, ah, al };
}

/** Returns the offset of the first marker after the entropy data starting at start, or -1 if none. */
function skipEntropyData(bytes: Uint8Array, start: number): number {
    const len = bytes.length;
    let i = start;
    for (;;) {
        if (i >= len) return -1;
        if (bytes[i] !== 0xff) {
            i++;
            continue;
        }
        if (i + 1 >= len) return -1;
        const nx = bytes[i + 1];
        if (nx === 0 || (nx >= 0xd0 && nx <= 0xd7)) {
            i += 2;
            continue;
        }
        if (nx === 0xff) {
            i++;
            continue;
        }
        return i;
    }
}
