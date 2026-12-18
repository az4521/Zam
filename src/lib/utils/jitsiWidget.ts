/**
 * Jitsi room widgets. Element clients create these with type "jitsi",
 * `data.domain` and `data.conferenceId`, and a `url` that points at Element's
 * own jitsi.html wrapper. That wrapper refuses to be framed by other origins,
 * so the Jitsi server's meeting page is loaded directly instead. The same
 * domain and conference id put Zam users in the same meeting as Element users.
 *
 * Servers that require a login (`data.auth === "openidtoken-jwt"`) are served
 * the way Element's wrapper does it: a JWT carrying the user's Matrix OpenID
 * token, which Prosody checks against the homeserver. Pure helpers only (no SDK
 * or Svelte imports), so everything here is unit-tested.
 */

/** `data.auth` value for servers that need an OpenID-backed JWT. */
export const JITSI_OPENID_JWT_AUTH = "openidtoken-jwt";

type WidgetLike = { type?: string; data: Record<string, unknown> };

/**
 * The meeting page `https://<domain>/<conferenceId>` a Jitsi widget names, or
 * null when `w` is not a Jitsi widget or its data does not name a usable
 * meeting. The domain must be a bare host (optionally with a port): a scheme,
 * path, query or userinfo in it is refused.
 */
export function jitsiConferenceUrl(w: WidgetLike): URL | null {
    if (w.type !== "jitsi") return null;
    const { domain, conferenceId } = w.data;
    if (typeof domain !== "string" || typeof conferenceId !== "string") {
        return null;
    }
    const host = domain.trim();
    const room = conferenceId.trim();
    if (!host || !room || !/^[A-Za-z0-9.-]+(:\d{1,5})?$/.test(host)) {
        return null;
    }
    try {
        return new URL(`https://${host}/${encodeURIComponent(room)}`);
    } catch {
        return null;
    }
}

/** True when joining needs a JWT built from an OpenID token. */
export function jitsiNeedsJwt(w: WidgetLike): boolean {
    return (
        w.data.auth === JITSI_OPENID_JWT_AUTH && jitsiConferenceUrl(w) !== null
    );
}

/**
 * The URL a Jitsi widget's frame loads, or null when `w` is not a usable
 * Jitsi widget. Jitsi reads JSON values from the fragment (config.*,
 * userInfo.*) and the login token from the `jwt` query parameter.
 */
export function jitsiMeetingUrl(
    w: WidgetLike,
    displayName: string,
    jwt?: string | null,
): string | null {
    const url = jitsiConferenceUrl(w);
    if (!url) return null;
    if (jwt) url.searchParams.set("jwt", jwt);
    const params: string[] = [];
    if (w.data.isAudioOnly === true) params.push("config.startAudioOnly=true");
    if (displayName) {
        params.push(
            `userInfo.displayName=${encodeURIComponent(JSON.stringify(displayName))}`,
        );
    }
    url.hash = params.join("&");
    return url.toString();
}

function base64Url(bytes: Uint8Array): string {
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary)
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replace(/=+$/, "");
}

/** A compact HS256 JWT. */
export async function signJwtHs256(
    payload: object,
    secret: string,
): Promise<string> {
    const encoder = new TextEncoder();
    const signingInput = [{ alg: "HS256", typ: "JWT" }, payload]
        .map((part) => base64Url(encoder.encode(JSON.stringify(part))))
        .join(".");
    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"],
    );
    const signature = await crypto.subtle.sign(
        "HMAC",
        key,
        encoder.encode(signingInput),
    );
    return `${signingInput}.${base64Url(new Uint8Array(signature))}`;
}

export interface JitsiJwtInput {
    /** The Jitsi server's host, as in `data.domain`. */
    domain: string;
    roomId: string;
    displayName: string;
    /** The homeserver's OpenID token response. */
    openId: { access_token: string; matrix_server_name: string };
}

/**
 * The claims Element's wrapper sends for openidtoken-jwt servers (see
 * prosody-mod-auth-matrix-user-verification). `iss` only has to match what the
 * Jitsi side was configured with, and Element uses the domain.
 */
export function jitsiJwtPayload(input: JitsiJwtInput): object {
    return {
        iss: input.domain,
        sub: input.domain,
        aud: `https://${input.domain}`,
        room: "*",
        context: {
            matrix: {
                token: input.openId.access_token,
                room_id: input.roomId,
                server_name: input.openId.matrix_server_name,
            },
            user: { avatar: "", name: input.displayName },
        },
    };
}

/**
 * The JWT for an openidtoken-jwt server. The signing secret is irrelevant: the
 * token only carries the OpenID data to Prosody, which verifies it with the
 * homeserver, so Element uses a placeholder too.
 */
export function createJitsiJwt(input: JitsiJwtInput): Promise<string> {
    return signJwtHs256(jitsiJwtPayload(input), "notused");
}
