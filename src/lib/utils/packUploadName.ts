// Pure naming rules for the pack upload form (PackUploadForm.svelte): the name
// a picked file suggests, the name a typed one becomes, and whether it clashes.
// Kept free of the Matrix client so it is unit-testable.
//
// The image grammar mirrors validateEmojiShortcode in matrix/client.ts; the
// sound grammar is the one in utils/soundboard.ts.

import { normalizeImageShortcodeName } from "./packRename";
import {
    isValidSoundName,
    normalizeSoundName,
    soundNameFromText,
} from "./soundboard";

export type PackUploadKind = "image" | "sound";
export type PackNameProblem = "empty" | "invalid" | "taken";

const IMAGE_SHORTCODE = /^[A-Za-z0-9_.+-]+$/;

/** The name a picked file suggests. An image shortcode keeps letters, digits,
 *  `_.+-` and turns other runs into `_`; a sound name drops the extension and
 *  keeps only the sound grammar. May be empty. */
export function nameFromFileName(
    kind: PackUploadKind,
    fileName: string,
): string {
    if (kind === "sound") {
        return soundNameFromText(fileName.replace(/\.[^.]+$/, ""));
    }
    const dot = fileName.lastIndexOf(".");
    const base = dot > 0 ? fileName.slice(0, dot) : fileName;
    return base
        .replace(/[^A-Za-z0-9_.+-]+/g, "_")
        .replace(/^[_.]+|[_.]+$/g, "");
}

/** The name a typed value is stored under: without surrounding colons or
 *  spaces, and for a sound made of the sound grammar's characters. */
export function nameFromTyped(kind: PackUploadKind, typed: string): string {
    if (kind === "sound") return soundNameFromText(normalizeSoundName(typed));
    return normalizeImageShortcodeName(typed);
}

/** Why a typed name cannot be added to a pack, or null when it can. */
export function packNameProblem(
    kind: PackUploadKind,
    typed: string,
    taken: readonly string[],
): PackNameProblem | null {
    const name = nameFromTyped(kind, typed);
    const valid =
        kind === "sound" ? isValidSoundName(name) : IMAGE_SHORTCODE.test(name);
    if (!valid) return name === "" ? "empty" : "invalid";
    if (taken.includes(name)) return "taken";
    return null;
}

/** Whether a file pick may replace the name field: only while it is empty or
 *  still holds the name the previous pick filled in. */
export function shouldAutofill(current: string, previousAuto: string): boolean {
    return current === "" || current === previousAuto;
}
