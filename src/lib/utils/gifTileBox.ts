/**
 * Sizes for a GIF picker tile's box, decided before its image arrives so the
 * tile never changes height when the bytes land.
 */
import { safeAspectRatio } from "$lib/utils/mediaDimensions";

/**
 * Height over width, used to balance tiles across columns. Matches the box
 * `tileAspectRatio` reserves, so the balance and the rendered heights agree.
 */
export function tileHeightRatio(width: number, height: number): number {
    return width > 0 && height > 0 ? height / width : 1;
}

/**
 * The `aspect-ratio` of a result tile: its reported dimensions, else the
 * dimensions an earlier load of the same preview taught us, else square.
 */
export function tileAspectRatio(
    width: unknown,
    height: unknown,
    learned: string | undefined,
): string {
    return safeAspectRatio(width, height, "") || learned || "1 / 1";
}
