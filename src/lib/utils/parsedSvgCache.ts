// Keeps recently shown SVG pictures parsed. The browser parses an SVG on the
// main thread, 20 ms or more per MB, and an animation embedded in one is easily
// several MB. It drops the parsed picture with the last <img> that shows it, so
// a timeline row scrolled away and back froze the page each time. Another
// <img> with the same URL, kept off the page, holds on to it; the browser does
// not run animations that are not shown, so it costs memory only.

import { onSessionTeardown } from "./sessionCleanup";

/** Pictures kept; the least recently shown goes first. */
export const PARSED_SVG_KEPT = 8;

const kept = new Map<string, HTMLImageElement>();

/** Call when an `<img>` showing an SVG has loaded, while it is on the page. */
export function keepParsedSvg(shown: HTMLImageElement): void {
    const url = shown.currentSrc || shown.src;
    if (!url) return;
    let img = kept.get(url);
    if (img) {
        kept.delete(url); // refresh LRU position
    } else {
        img = new Image();
        img.src = url;
    }
    kept.set(url, img);
    for (const oldest of kept.keys()) {
        if (kept.size <= PARSED_SVG_KEPT) break;
        kept.delete(oldest);
    }
}

/** URLs of the pictures kept, least recently shown first. */
export function keptParsedSvgs(): string[] {
    return [...kept.keys()];
}

onSessionTeardown(() => kept.clear());
