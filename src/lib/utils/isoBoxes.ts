/**
 * A minimal reader for ISO-BMFF boxes (the container of MP4 and HEIF), for the
 * HEIF helpers. The bytes come from other people, so every size is checked
 * against the box that holds it.
 */

export interface IsoBox {
    type: string;
    /** Where the box's header starts. */
    start: number;
    /** Where its content starts. */
    body: number;
    end: number;
}

export function viewOf(bytes: Uint8Array): DataView {
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

export function fourcc(bytes: Uint8Array, at: number): string {
    return String.fromCharCode(...bytes.subarray(at, at + 4));
}

export function writeFourcc(bytes: Uint8Array, at: number, type: string): void {
    for (let i = 0; i < 4; i++) bytes[at + i] = type.charCodeAt(i);
}

/** The boxes between `from` and `to`, stopping at the first malformed one. */
export function boxesIn(bytes: Uint8Array, from: number, to: number): IsoBox[] {
    const view = viewOf(bytes);
    const out: IsoBox[] = [];
    let at = from;
    while (at + 8 <= to) {
        let size = view.getUint32(at);
        let header = 8;
        if (size === 1) {
            if (at + 16 > to) break;
            size = view.getUint32(at + 8) * 2 ** 32 + view.getUint32(at + 12);
            header = 16;
        } else if (size === 0) {
            size = to - at;
        }
        if (size < header || at + size > to) break;
        out.push({
            type: fourcc(bytes, at + 4),
            start: at,
            body: at + header,
            end: at + size,
        });
        at += size;
    }
    return out;
}

/** The first box at the end of `path`, starting inside `parent`. */
export function findBox(
    bytes: Uint8Array,
    parent: Pick<IsoBox, "body" | "end">,
    ...path: string[]
): IsoBox | null {
    let current: Pick<IsoBox, "body" | "end"> = parent;
    let found: IsoBox | null = null;
    for (const type of path) {
        found =
            boxesIn(bytes, current.body, current.end).find(
                (b) => b.type === type,
            ) ?? null;
        if (!found) return null;
        current = found;
    }
    return found;
}
