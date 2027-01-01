/**
 * Avatar background palette — deterministic, index derived from name hash.
 * Values reference CSS variables defined in app.css (:root --avatar-color-*).
 */
export const AVATAR_PALETTE = [
    "var(--avatar-color-0)",
    "var(--avatar-color-1)",
    "var(--avatar-color-2)",
    "var(--avatar-color-3)",
    "var(--avatar-color-4)",
    "var(--avatar-color-5)",
    "var(--avatar-color-6)",
    "var(--avatar-color-7)",
];

const STARTS_WITH_EMOJI = /^[\p{Extended_Pictographic}\p{Regional_Indicator}]/u;

/**
 * The first visible character of `text`, upper-cased, or `fallback` when there
 * is none. Never half of an emoji, which `text[0]` gives.
 */
export function firstCharacter(
    text: string | null | undefined,
    fallback = "?",
): string {
    if (!text) return fallback;
    // Older browsers have no Segmenter: a whole code point is close enough.
    const first =
        typeof Intl !== "undefined" && "Segmenter" in Intl
            ? [...new Intl.Segmenter().segment(text.slice(0, 64))][0]?.segment
            : Array.from(text)[0];
    return first?.toUpperCase() ?? fallback;
}

export function getAvatarInitials(name: string | null | undefined): string {
    let label = name?.trim();
    if (!label) return "?";
    if (label.startsWith("@")) {
        label = label.slice(1).split(":")[0];
        if (!label) return "?";
    }
    const allWords = label.split(/\s+/).filter(Boolean);
    // An emoji beside a name is decoration, not an initial.
    const named = allWords.filter((word) => !STARTS_WITH_EMOJI.test(word));
    if (named.length === 0) return firstCharacter(allWords[0]);
    if (named.length === 1) return firstCharacter(named[0]);
    return firstCharacter(named[0]) + firstCharacter(named[named.length - 1]);
}

export function getAvatarColor(seed: string | null | undefined): string {
    const value = seed || "?";
    let hash = 0;
    for (let i = 0; i < value.length; i++) {
        hash = value.charCodeAt(i) + ((hash << 5) - hash);
    }
    return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}
