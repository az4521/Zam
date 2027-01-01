export type InlinePart =
    | { kind: "text"; text: string }
    | { kind: "emote"; name: string; mxc: string };

/** The custom emoji of a message by name, from its `formatted_body`. */
function emotesByName(formattedBody: string): Map<string, string> {
    const emotes = new Map<string, string>();
    const parsed = new DOMParser().parseFromString(formattedBody, "text/html");
    for (const image of parsed.querySelectorAll("img[data-mx-emoticon]")) {
        const name = image.getAttribute("alt") ?? image.getAttribute("title");
        const mxc = image.getAttribute("src");
        if (name && mxc?.startsWith("mxc://")) emotes.set(name, mxc);
    }
    return emotes;
}

/**
 * Split the plain text of a message at its custom emoji, for previews that show
 * one line of text. Names the message has no image for stay text.
 */
export function splitInlineEmotes(
    text: string,
    formattedBody: unknown,
): InlinePart[] {
    const hasEmotes =
        typeof formattedBody === "string" &&
        formattedBody.includes("data-mx-emoticon");
    if (!hasEmotes) return [{ kind: "text", text }];

    const emotes = emotesByName(formattedBody);
    const parts: InlinePart[] = [];
    for (const piece of text.split(/(:[^\s:]+:)/)) {
        const mxc = emotes.get(piece);
        if (mxc) parts.push({ kind: "emote", name: piece, mxc });
        else if (piece) parts.push({ kind: "text", text: piece });
    }
    return parts;
}
