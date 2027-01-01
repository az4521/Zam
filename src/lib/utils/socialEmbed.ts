// Instagram and TikTok links whose posts can be played in a frame, from the
// sites' own embed pages. No SDK, no DOM: LinkPreview.svelte shows the player.

export interface SocialEmbed {
    site: "instagram" | "tiktok";
    /** The site's embed page for this post. */
    playerUrl: string;
    /** Instagram reels and TikTok videos are 9:16; an Instagram post has its
     *  header, picture and caption on a taller page. */
    tall: boolean;
}

const INSTAGRAM_HOSTS = new Set([
    "instagram.com",
    "m.instagram.com",
    "instagr.am",
]);
const INSTAGRAM_KINDS = new Set(["p", "reel", "reels", "tv"]);
const INSTAGRAM_CODE = /^[A-Za-z0-9_-]{5,40}$/;
const TIKTOK_HOSTS = new Set(["tiktok.com", "m.tiktok.com"]);
const TIKTOK_ID = /^\d{8,25}$/;

/**
 * Whether the site lets its player run in a page on `page` (an origin). On a
 * local address, which the desktop and phone apps have, TikTok shows an advert
 * for its app in place of the player; the ordinary preview is better there.
 */
export function socialEmbedPlaysOn(embed: SocialEmbed, page: string): boolean {
    if (embed.site !== "tiktok") return true;
    let u: URL;
    try {
        u = new URL(page);
    } catch {
        return false;
    }
    return (
        u.protocol === "https:" &&
        u.hostname !== "localhost" &&
        !/^[\d.]+$|^\[/.test(u.hostname)
    );
}

/**
 * The player for an Instagram or TikTok link, or null. TikTok's short links
 * (vm.tiktok.com) don't hold the video's id, so they aren't players until
 * something has resolved them: pass the preview's canonical link then.
 */
export function parseSocialEmbed(raw: string): SocialEmbed | null {
    let u: URL;
    try {
        u = new URL(raw.trim());
    } catch {
        return null;
    }
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const parts = u.pathname.split("/").filter((s) => s !== "");

    if (INSTAGRAM_HOSTS.has(host)) {
        // /p/CODE, and /username/p/CODE as the site now writes them.
        const at = INSTAGRAM_KINDS.has(parts[0]) ? 0 : 1;
        const kind = parts[at];
        const code = parts[at + 1];
        if (!INSTAGRAM_KINDS.has(kind) || !code || !INSTAGRAM_CODE.test(code))
            return null;
        const reel = kind === "reel" || kind === "reels";
        return {
            site: "instagram",
            playerUrl: `https://www.instagram.com/${reel ? "reel" : "p"}/${code}/embed/`,
            tall: reel,
        };
    }
    if (TIKTOK_HOSTS.has(host)) {
        // /@name/video/ID, and /@name/photo/ID for picture posts.
        const [name, kind, id] = parts;
        if (!name?.startsWith("@") || !(kind === "video" || kind === "photo"))
            return null;
        if (!id || !TIKTOK_ID.test(id)) return null;
        return {
            site: "tiktok",
            playerUrl: `https://www.tiktok.com/player/v1/${id}?autoplay=1`,
            tall: true,
        };
    }
    return null;
}
