/**
 * Row identity for the `:shortcode` suggestion list. The list is redrawn on
 * every keystroke, so a candidate that is still in it must keep its row (and
 * its image), not be rebuilt as a new one.
 */
import type { EmojiCandidate } from "$lib/utils/emojiAutocomplete";

/**
 * One key per candidate, from its kind, name, source and url. Two packs can
 * hold the same shortcode, and even the same image, so a repeat of an earlier
 * key gets a `#n` suffix. Real keys are JSON arrays and end in `]`, so a
 * suffixed key can never collide with another candidate's key.
 */
export function candidateRowKeys(
    candidates: readonly EmojiCandidate[],
): string[] {
    const seen = new Map<string, number>();
    return candidates.map((c) => {
        const base = JSON.stringify(
            c.kind === "unicode"
                ? [c.kind, c.name, "", c.emoji]
                : [c.kind, c.shortcode, c.source ?? "", c.url],
        );
        const n = (seen.get(base) ?? 0) + 1;
        seen.set(base, n);
        return n === 1 ? base : `${base}#${n}`;
    });
}

/**
 * Whether a custom row draws its <img>. A row that has shown an image keeps
 * it: its pack sheet loading later must not swap the node for a sprite. A row
 * that has not drawn yet uses the sprite when its sheet cell is ready.
 */
export function rowShowsImage(
    alreadyShowingImage: boolean,
    spriteReady: boolean,
): boolean {
    return alreadyShowingImage || !spriteReady;
}
