/**
 * GIF-like video flags. A video whose m.video content.info carries these
 * (mautrix `fi.mau.*` convention, read by gomuks) plays as a GIF in Zam: muted,
 * looping and autoplaying with no controls, so its sound is never played.
 */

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
