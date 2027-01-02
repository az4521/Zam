/**
 * Reads the blurhash that some apps (Element among them) put into an image
 * event: 20 to 30 characters that describe a blur of the picture, so a tile has
 * something to show before anything is downloaded (MSC2448). Zam never sends
 * one.
 *
 * The hash is untrusted text. What comes out is only ever the BMP data URI of
 * utils/mediaPreviewFormat.
 *
 * Format: https://github.com/woltapp/blurhash/blob/master/Algorithm.md
 */

import { safeDimension } from "./mediaDimensions";
import {
    PREVIEW_EDGE,
    encodeMediaPreview,
    mediaPreviewUrl,
    previewSize,
} from "./mediaPreviewFormat";

const ALPHABET =
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~";
const MIN_LENGTH = 6; // one component
const MAX_LENGTH = 166; // 9x9 components

/** The last pictures made, as the timeline asks for the same ones often. */
const made = new Map<string, string>();
const MAX_MADE = 200;

/** The hash's digits, or null when it is not a well-formed blurhash. */
function digitsOf(hash: string): number[] | null {
    const digits: number[] = [];
    for (const char of hash) {
        const digit = ALPHABET.indexOf(char);
        if (digit < 0) return null;
        digits.push(digit);
    }
    const [nx, ny] = components(digits[0]!);
    return digits.length === 4 + 2 * nx * ny ? digits : null;
}

/** How many waves the hash has across and down. */
function components(sizeDigit: number): [number, number] {
    return [(sizeDigit % 9) + 1, Math.floor(sizeDigit / 9) + 1];
}

function number83(digits: number[], from: number, to: number): number {
    let n = 0;
    for (let i = from; i < to; i++) n = n * 83 + digits[i]!;
    return n;
}

function toLinear(srgb: number): number {
    const v = srgb / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function toSrgb(linear: number): number {
    const v = Math.min(1, Math.max(0, linear));
    return Math.round(
        255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055),
    );
}

/** One colour part (0 to 18) of a wave, as -1 to 1 with its square's curve. */
function waveStrength(part: number): number {
    const v = (part - 9) / 9;
    return Math.sign(v) * v * v;
}

/** cos(pi * wave * pixel / size) for every wave and pixel of one direction. */
function cosines(waves: number, size: number): number[][] {
    return Array.from({ length: waves }, (_, wave) =>
        Array.from({ length: size }, (_, pixel) =>
            Math.cos((Math.PI * wave * pixel) / size),
        ),
    );
}

function decode(digits: number[], w: number, h: number): Uint8ClampedArray {
    const [nx, ny] = components(digits[0]!);
    const max = (digits[1]! + 1) / 166;
    const average = number83(digits, 2, 6);
    const colours = [
        [average >> 16, (average >> 8) & 255, average & 255].map(toLinear),
    ];
    for (let i = 6; i < digits.length; i += 2) {
        const v = number83(digits, i, i + 2);
        colours.push(
            [Math.floor(v / 361), Math.floor(v / 19) % 19, v % 19].map(
                (part) => waveStrength(part) * max,
            ),
        );
    }
    const across = cosines(nx, w);
    const down = cosines(ny, h);
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            let r = 0;
            let g = 0;
            let b = 0;
            for (let j = 0; j < ny; j++) {
                for (let i = 0; i < nx; i++) {
                    const weight = across[i]![x]! * down[j]![y]!;
                    const colour = colours[j * nx + i]!;
                    r += colour[0]! * weight;
                    g += colour[1]! * weight;
                    b += colour[2]! * weight;
                }
            }
            const o = (y * w + x) * 4;
            rgba[o] = toSrgb(r);
            rgba[o + 1] = toSrgb(g);
            rgba[o + 2] = toSrgb(b);
            rgba[o + 3] = 255;
        }
    }
    return rgba;
}

/**
 * A blurhash as a tiny BMP data URI in the shape of a `w`x`h` picture (square
 * when the size is missing or no number), or null when it is not a blurhash.
 */
export function blurhashPreviewUrl(
    hash: unknown,
    w?: unknown,
    h?: unknown,
): string | null {
    if (
        typeof hash !== "string" ||
        hash.length < MIN_LENGTH ||
        hash.length > MAX_LENGTH
    )
        return null;
    const fullW = typeof w === "number" ? safeDimension(w) : null;
    const fullH = typeof h === "number" ? safeDimension(h) : null;
    const size =
        fullW && fullH
            ? previewSize(fullW, fullH)
            : { w: PREVIEW_EDGE, h: PREVIEW_EDGE };
    const key = `${size.w}x${size.h}:${hash}`;
    const known = made.get(key);
    if (known) return known;
    const digits = digitsOf(hash);
    if (!digits) return null;
    const url = mediaPreviewUrl(
        encodeMediaPreview(decode(digits, size.w, size.h), size.w, size.h),
    );
    if (!url) return null;
    if (made.size >= MAX_MADE) made.delete(made.keys().next().value!);
    made.set(key, url);
    return url;
}

/** The blurhash in an event's `info` (untrusted), under either of its names. */
export function blurhashOf(info: unknown): string | null {
    const fields = info as Record<string, unknown> | null | undefined;
    const hash = fields?.["xyz.amorgan.blurhash"] ?? fields?.blurhash;
    return typeof hash === "string" ? hash : null;
}
