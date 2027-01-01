// Searching the images of an emoji pack by name, in the pack settings.

import { normalizeImageShortcodeName } from "./packRename";

/** A pack's settings get a search field with more images than this. */
export const PACK_SEARCH_FROM = 12;

/** Case aside, and with spaces, dashes and underscores all the same: nobody
 *  remembers which of them a name has. */
function fold(name: string): string {
    return name.toLowerCase().replace(/[\s_-]+/g, " ");
}

/** Whether a name contains what was typed, which may have the colons of a
 *  shortcode. Everything matches an empty query. */
export function packNameMatcher(query: string): (name: string) => boolean {
    const wanted = fold(normalizeImageShortcodeName(query)).trim();
    return (name) => fold(name).includes(wanted);
}
