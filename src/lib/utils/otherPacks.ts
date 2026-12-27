/** The part of an image pack this needs. */
interface PackLike<E extends { shortcode: string }> {
    id: string;
    emojis: E[];
}

/**
 * The packs of the user's other rooms and spaces, for use in this room too.
 * A `:shortcode:` is resolved by name, so these never take a name that an
 * offered pack, an earlier one of them, or a standard emoji already has:
 * otherwise some room's pack could change what a typed name means.
 */
export function otherRoomPacks<
    E extends { shortcode: string },
    P extends PackLike<E>,
>(
    offered: readonly P[],
    all: readonly P[],
    isStandard: (shortcode: string) => boolean,
): P[] {
    const ids = new Set(offered.map((p) => p.id));
    const taken = new Set(
        offered.flatMap((p) => p.emojis.map((e) => e.shortcode)),
    );
    const out: P[] = [];
    for (const pack of all) {
        if (ids.has(pack.id)) continue;
        ids.add(pack.id);
        const emojis = pack.emojis.filter((e) => {
            if (taken.has(e.shortcode) || isStandard(e.shortcode)) return false;
            taken.add(e.shortcode);
            return true;
        });
        if (emojis.length > 0) out.push({ ...pack, emojis });
    }
    return out;
}

/** Which of `packs` the emoji `used` in a message come from. */
export function packsUsed<
    E extends { shortcode: string; mxcUrl: string },
    P extends PackLike<E>,
>(
    packs: readonly P[],
    used: readonly { shortcode: string; mxcUrl: string }[],
): P[] {
    return packs.filter((p) =>
        p.emojis.some((e) =>
            used.some(
                (u) => u.shortcode === e.shortcode && u.mxcUrl === e.mxcUrl,
            ),
        ),
    );
}
