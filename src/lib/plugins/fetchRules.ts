/**
 * The sites a plugin may reach with zam.network.fetch, from its manifest's
 * `fetch`: "https://example.org", "https://*.example.org" (subdomains only),
 * "http://127.0.0.1:8080", "https://*" (any site). `*` as the port matches any
 * port; without a port it is the scheme's own. A `*` host never matches an IP
 * address or localhost: those have to be listed. Pure: manifest.ts parses with
 * it, pluginFetch.ts checks every request and redirect against it. Plugins are
 * full-trust page code, so this is disclosure, not a sandbox.
 */

export interface FetchRule {
    scheme: "http" | "https";
    /** Lowercase; "*" for any, "*.example.org" for subdomains. */
    host: string;
    port: number | "*";
}

const RULE =
    /^(https?):\/\/(\*|(?:\*\.)?[a-z0-9_-]+(?:\.[a-z0-9_-]+)*|\[[0-9a-f:.]+\])(?::(\*|\d{1,5}))?$/i;
const DEFAULT_PORT = { http: 80, https: 443 };

/** A rule string, or null when malformed. */
export function parseFetchRule(raw: string): FetchRule | null {
    const m = RULE.exec(raw);
    if (!m) return null;
    const scheme = m[1].toLowerCase() as FetchRule["scheme"];
    let port: FetchRule["port"] = DEFAULT_PORT[scheme];
    if (m[3] === "*") port = "*";
    else if (m[3]) {
        port = Number(m[3]);
        if (port < 1 || port > 65535) return null;
    }
    return { scheme, host: m[2].toLowerCase(), port };
}

/** An IP address or this device, as URL.hostname spells them. */
function isLocalOrIp(host: string): boolean {
    return (
        host.startsWith("[") ||
        /^\d+\.\d+\.\d+\.\d+$/.test(host) ||
        /(^|\.)localhost\.?$/.test(host)
    );
}

export function fetchAllowed(rules: readonly FetchRule[], url: URL): boolean {
    const scheme = url.protocol.slice(0, -1);
    if (scheme !== "http" && scheme !== "https") return false;
    const host = url.hostname.toLowerCase();
    const port = url.port ? Number(url.port) : DEFAULT_PORT[scheme];
    return rules.some((r) => {
        if (r.scheme !== scheme) return false;
        if (r.port !== "*" && r.port !== port) return false;
        if (r.host === "*") return !isLocalOrIp(host);
        if (r.host.startsWith("*.")) return host.endsWith(r.host.slice(1));
        return r.host === host;
    });
}
