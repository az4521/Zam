import { midiSendMimetype } from "./midi";

/**
 * Matroska audio (.mka). The stream route plays it from its bytes
 * (matrix/videoStream.ts), but browsers often give the file no type, or call
 * it a video like any Matroska, so the name decides.
 */

const MKA_MIME = "audio/x-matroska";
const MKA_MIME_TYPES = new Set([MKA_MIME, "audio/matroska"]);

/** True when an attachment's mimetype or filename says it's a .mka file. */
export function isMatroskaAudio(
    mimetype: string | null | undefined,
    filename: string | null | undefined,
): boolean {
    const base = (mimetype ?? "").toLowerCase().split(";")[0].trim();
    return MKA_MIME_TYPES.has(base) || /\.mka$/i.test((filename ?? "").trim());
}

/** The mimetype to send a file with, where the browser's own is missing or
 *  wrong for its kind of audio (.mka, MIDI). Others come back unchanged. */
export function audioSendMimetype(
    mimetype: string | null | undefined,
    filename: string | null | undefined,
): string {
    if (!isMatroskaAudio(mimetype, filename))
        return midiSendMimetype(mimetype, filename);
    return mimetype?.toLowerCase().startsWith("audio/") ? mimetype : MKA_MIME;
}
