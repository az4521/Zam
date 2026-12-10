/**
 * Parsing git's smart-HTTP ref advertisement (`info/refs?service=git-upload-pack`,
 * protocol v0). Lists every ref with its SHA, so a branch can be resolved to a
 * commit without the rate-limited GitHub REST API. The bytes are fetched by
 * the desktop shell (electron/gitRefs.cjs) or the Android shell
 * (GitRefsPlugin.java); this module only turns the text into refs.
 *
 * Pure and never throws: malformed input yields whatever refs were readable.
 */

const SHA_PATTERN = /^[0-9a-f]{40}([0-9a-f]{24})?$/;
const FLUSH = 0;

/** Reads pkt-lines over the UTF-8 bytes. Null if the framing is broken. */
function readPktLines(bytes: Uint8Array): string[] | null {
    const lines: string[] = [];
    const decoder = new TextDecoder("utf-8", { fatal: false });
    let i = 0;
    while (i < bytes.length) {
        if (i + 4 > bytes.length) return null;
        let len = 0;
        for (let k = 0; k < 4; k++) {
            const c = bytes[i + k];
            const d =
                c >= 48 && c <= 57
                    ? c - 48
                    : c >= 97 && c <= 102
                      ? c - 87
                      : c >= 65 && c <= 70
                        ? c - 55
                        : -1;
            if (d < 0) return null;
            len = len * 16 + d;
        }
        if (len === FLUSH) {
            i += 4;
            continue;
        }
        if (len < 4 || i + len > bytes.length) return null;
        lines.push(decoder.decode(bytes.subarray(i + 4, i + len)));
        i += len;
    }
    return lines;
}

/** Plain newline-separated lines, used when the text is not pkt-line framed. */
function plainLines(text: string): string[] {
    return text.split("\n");
}

function addLine(refs: Map<string, string>, raw: string): void {
    // The first ref line carries capabilities after a NUL byte.
    const nul = raw.indexOf("\0");
    const line = (nul >= 0 ? raw.slice(0, nul) : raw).replace(/\r?\n$/, "");
    const sp = line.indexOf(" ");
    if (sp <= 0) return;
    const sha = line.slice(0, sp).toLowerCase();
    const name = line.slice(sp + 1).trim();
    if (!name || !SHA_PATTERN.test(sha)) return;
    if (!refs.has(name)) refs.set(name, sha);
}

/**
 * Ref name -> lowercase SHA for a ref advertisement. Accepts pkt-line framing
 * (as git sends it) or plain newline-separated "<sha> <ref>" lines.
 */
export function parseRefAdvertisement(text: string): Map<string, string> {
    const refs = new Map<string, string>();
    try {
        if (typeof text !== "string" || text.length === 0) return refs;
        const bytes = new TextEncoder().encode(text);
        const framed = readPktLines(bytes);
        const lines = framed ?? plainLines(text);
        for (const line of lines) addLine(refs, line);
    } catch {
        // Never throw on bad input; keep whatever parsed.
    }
    return refs;
}

/**
 * The commit SHA a branch points at. Looks up refs/heads/<branch>, then a
 * tag of that name (preferring the peeled commit over the tag object). The
 * literal branch name "HEAD" resolves HEAD itself.
 */
export function shaForBranch(
    refs: Map<string, string>,
    branch: string,
): string | null {
    if (!branch) return null;
    if (branch === "HEAD") return refs.get("HEAD") ?? null;
    return (
        refs.get(`refs/heads/${branch}`) ??
        refs.get(`refs/tags/${branch}^{}`) ??
        refs.get(`refs/tags/${branch}`) ??
        null
    );
}
