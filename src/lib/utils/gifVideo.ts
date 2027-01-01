/**
 * GIF-like video flags. A video whose m.video content.info carries these
 * (mautrix `fi.mau.*` convention, read by gomuks) plays as a GIF in Zam: muted,
 * looping and autoplaying with no controls, so its sound is never played.
 */

import { isPlayableHeifSequence } from "./attachmentMime";

/** The keys a GIF-like m.video carries in content.info. */
export const GIF_VIDEO_INFO_FLAGS: Readonly<Record<string, true>> = {
    "fi.mau.gif": true,
    "fi.mau.loop": true,
    "fi.mau.autoplay": true,
    "fi.mau.hide_controls": true,
    "fi.mau.no_audio": true,
};

/** Whether an m.video's content.info asks for GIF playback. */
export function isGifVideoInfo(info: unknown): boolean {
    if (typeof info !== "object" || info === null) return false;
    const r = info as Record<string, unknown>;
    return r["fi.mau.gif"] === true || r["fi.mau.autoplay"] === true;
}

/** Whether a message shown as a video is a HEIF image sequence, which plays
 *  as a GIF does: it is a moving picture without sound. */
export function isSequenceContent(
    content: Record<string, unknown> | null | undefined,
): boolean {
    const mimetype = (
        content?.info as { mimetype?: unknown } | null | undefined
    )?.mimetype;
    const name = content?.filename ?? content?.body;
    return isPlayableHeifSequence(
        typeof mimetype === "string" ? mimetype : null,
        typeof name === "string" ? name : null,
    );
}
