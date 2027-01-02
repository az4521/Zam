/**
 * What a link preview's picture shows before its own pixels are there: in the
 * card, and in the viewer that opens from it.
 */

import { safeDimension } from "./mediaDimensions";
import { isNetworkImageUrl } from "./offscreenImage";

/**
 * The viewer's stand-ins while `full` loads, best first: the picture the card
 * already shows, then the tiny copy kept on this device. `dims` is the size the
 * preview declares; without one the viewer cannot lay a stand-in out. Never
 * pass a learned size here: it is the thumbnail's, and the viewer would not
 * draw the picture any larger.
 */
export function previewViewerProps(p: {
    shown: string | null;
    full: string;
    kept: string | null;
    width?: number;
    height?: number;
}): { placeholders: string[]; dims: { w: number; h: number } | null } {
    const placeholders: string[] = [];
    if (p.shown && p.shown !== p.full) placeholders.push(p.shown);
    if (p.kept) placeholders.push(p.kept);
    const w = safeDimension(p.width);
    const h = safeDimension(p.height);
    return {
        placeholders,
        dims: w !== null && h !== null ? { w, h } : null,
    };
}

/**
 * Whether the card's image stays hidden for now. A local one (a blob) is
 * there all at once and fades in over its stand-in; one the browser loads from
 * the network shows from its first bytes.
 */
export function fadesIn(
    src: string | null | undefined,
    loaded: boolean,
): boolean {
    return !loaded && !isNetworkImageUrl(src);
}
