// Links a self-hosted deployment puts on the home page (`home_links` in
// config.json): its website, webmail and so on.

export interface HomeLink {
    name: string;
    url: string;
    /** Shown under the name. */
    host: string;
    /** An emoji. Without one the page shows a generic link icon. */
    icon?: string;
}

const MAX_LINKS = 24;
const MAX_NAME_LENGTH = 60;
/** Long enough for any emoji sequence (families, flags), too short for text. */
const MAX_ICON_LENGTH = 16;

function parseLink(raw: unknown): HomeLink | null {
    if (!raw || typeof raw !== "object") return null;
    const r = raw as Record<string, unknown>;
    if (typeof r.name !== "string" || typeof r.url !== "string") return null;
    const name = r.name.trim().slice(0, MAX_NAME_LENGTH);
    if (!name) return null;
    let url: URL;
    try {
        url = new URL(r.url.trim());
    } catch {
        return null;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const link: HomeLink = { name, url: url.href, host: url.host };
    const icon = typeof r.icon === "string" ? r.icon.trim() : "";
    if (icon && icon.length <= MAX_ICON_LENGTH) link.icon = icon;
    return link;
}

/** Validates the raw list. A malformed entry is dropped, the rest stay. */
export function parseHomeLinks(raw: unknown): HomeLink[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .map(parseLink)
        .filter((l) => l !== null)
        .slice(0, MAX_LINKS);
}
