import {
    buildWebPushPusherBody,
    detectPlatform,
    extractWellKnownBaseUrl,
    normalizeRedirectUri,
    shouldGateBehindInstall,
} from "./helpers";
import { deletePwaCryptoStore } from "./cryptoStore";
import {
    initAccountCrypto,
    startSasVerification,
    verifyWithRecovery,
} from "./crypto";
import { inspectSecretStorage } from "./ssss";
import type {
    MxFetchFn,
    PwaAccountRecord,
    SasVerificationController,
} from "./types";

const DEFAULT_VAPID_PUBLIC_KEY =
    "BHDunEhVBbl-lVD3ICUfxPlIavtUGZtlMQ5fGCgkstZ-bzyINux5N_SNpoO5apHAaPNf5NSBzBIcTBWdZY1trwI";
const DEFAULT_PUSH_GATEWAY_URL =
    "https://sygnal.crafty.moe/_matrix/push/v1/notify";
const DEFAULT_APP_ID = "moe.crafty.matrix.webpush";
const SW_SCRIPT_URL = "./sw.js?v=8";

function clearAppBadgeSafe(): void {
    try {
        const nav = navigator as Navigator & {
            clearAppBadge?: () => Promise<void>;
            setAppBadge?: (count?: number) => Promise<void>;
        };
        if (typeof nav.clearAppBadge === "function") {
            void nav.clearAppBadge().catch(() => {});
        } else if (typeof nav.setAppBadge === "function") {
            void nav.setAppBadge(0).catch(() => {});
        }
    } catch {
        // ignore
    }
}

const config = {
    pushGatewayUrl: DEFAULT_PUSH_GATEWAY_URL,
    vapidPublicKey: DEFAULT_VAPID_PUBLIC_KEY,
    appId: DEFAULT_APP_ID,
};

const DB_NAME = "zam-apns-pwa";
const DB_VERSION = 1;

let verifyTargetUserId: string | null = null;
let addAccountExpanded = false;
let registerPushInFlight = false;
let activeSasController: SasVerificationController | null = null;
let usePassphraseMode = false;
// handoff.js may already have handed this page's tap off before app.js ran.
let lastHandledHandoffKey: string | null =
    (window as unknown as { __zamHandoffKey?: string }).__zamHandoffKey ??
    null;
const refreshInFlight = new Map<string, Promise<PwaAccountRecord | null>>();

function openDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains("auth")) {
                db.createObjectStore("auth", { keyPath: "userId" });
            }
            if (!db.objectStoreNames.contains("meta")) {
                db.createObjectStore("meta", { keyPath: "key" });
            }
        };
    });
}

async function dbPut(storeName: string, value: unknown): Promise<void> {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(storeName, "readwrite");
        const req = tx.objectStore(storeName).put(value);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve();
    });
}

async function dbGet<T>(storeName: string, key: string): Promise<T | null> {
    const db = await openDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readonly");
        const req = tx.objectStore(storeName).get(key);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
            const res = req.result as { value?: T } | T | undefined;
            if (!res) return resolve(null);
            if (typeof res === "object" && "value" in res) {
                return resolve((res as { value: T }).value);
            }
            return resolve(res as T);
        };
    });
}

async function dbGetAll<T>(storeName: string): Promise<T[]> {
    const db = await openDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readonly");
        const req = tx.objectStore(storeName).getAll();
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve((req.result as T[]) || []);
    });
}

async function dbDelete(storeName: string, key: string): Promise<void> {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(storeName, "readwrite");
        const req = tx.objectStore(storeName).delete(key);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve();
    });
}

function generatePushTag(): string {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return btoa(String.fromCharCode(...arr))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

function generateRandomString(length: number): string {
    const arr = new Uint8Array(length);
    crypto.getRandomValues(arr);
    return btoa(String.fromCharCode(...arr))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "")
        .slice(0, length);
}

function generateHex(length: number): string {
    const arr = new Uint8Array(length / 2);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

function base64UrlEncode(buffer: ArrayBuffer): string {
    let binary = "";
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary)
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
        .replace(/-/g, "+")
        .replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

function showBanner(kind: "error" | "success" | "info", text: string): void {
    const banner = document.getElementById("feedback-banner");
    if (!banner) return;
    banner.textContent = text;
    banner.className = `banner ${kind}`;
}

function clearBanner(): void {
    const banner = document.getElementById("feedback-banner");
    if (banner) {
        banner.className = "banner hidden";
    }
}

async function refreshAccountToken(
    account: PwaAccountRecord,
): Promise<PwaAccountRecord | null> {
    if (
        !account.refreshToken ||
        !account.oauth?.tokenEndpoint ||
        !account.oauth?.clientId
    ) {
        return null;
    }
    const existing = refreshInFlight.get(account.userId);
    if (existing) return existing;

    const promise = (async () => {
        try {
            const body = new URLSearchParams({
                grant_type: "refresh_token",
                refresh_token: account.refreshToken!,
                client_id: account.oauth!.clientId,
            });
            const requestStart = Date.now();
            const res = await fetch(account.oauth!.tokenEndpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                body: body.toString(),
            });
            if (!res.ok) return null;
            const json = (await res.json()) as {
                access_token?: string;
                refresh_token?: string;
                expires_in?: number;
            };
            if (!json.access_token) return null;

            account.accessToken = json.access_token;
            if (json.refresh_token) {
                account.refreshToken = json.refresh_token;
            }
            account.accessTokenExpiresAt =
                typeof json.expires_in === "number"
                    ? requestStart + json.expires_in * 1000
                    : null;
            await dbPut("auth", account);
            return account;
        } catch {
            return null;
        } finally {
            refreshInFlight.delete(account.userId);
        }
    })();

    refreshInFlight.set(account.userId, promise);
    return promise;
}

function mxFetchForAccount(account: PwaAccountRecord): MxFetchFn {
    return async (path: string, init: RequestInit = {}) => {
        const base = account.homeserverUrl.replace(/\/+$/, "");
        const url = path.startsWith("http") ? path : `${base}${path}`;

        if (
            account.accessTokenExpiresAt &&
            Date.now() >= account.accessTokenExpiresAt - 60000
        ) {
            const updated = await refreshAccountToken(account);
            if (updated) account = updated;
        }

        const headers = new Headers(init.headers);
        headers.set("Authorization", `Bearer ${account.accessToken}`);
        let res = await fetch(url, { ...init, headers });

        if (res.status === 401 && account.oauth?.tokenEndpoint) {
            const updated = await refreshAccountToken(account);
            if (updated) {
                account = updated;
                const retryHeaders = new Headers(init.headers);
                retryHeaders.set(
                    "Authorization",
                    `Bearer ${account.accessToken}`,
                );
                res = await fetch(url, { ...init, headers: retryHeaders });
            }
        }

        return res;
    };
}

async function loadConfig(): Promise<void> {
    try {
        const res = await fetch("./config.json");
        if (res.ok) {
            const json = (await res.json()) as {
                push_gateway_url?: string;
                webpush_vapid_public_key?: string;
                webpush_app_id?: string;
            };
            if (json.push_gateway_url) {
                config.pushGatewayUrl = json.push_gateway_url;
            }
            if (json.webpush_vapid_public_key) {
                config.vapidPublicKey = json.webpush_vapid_public_key;
            }
            if (json.webpush_app_id) config.appId = json.webpush_app_id;
        }
    } catch {
        // use defaults
    }
}

async function applyUrlPrefill(): Promise<void> {
    const hash = window.location.hash.startsWith("#")
        ? window.location.hash.slice(1)
        : window.location.hash;
    const hashParams = new URLSearchParams(hash);
    const searchParams = new URLSearchParams(window.location.search);

    const hsVal =
        hashParams.get("homeserver") ||
        hashParams.get("hs") ||
        searchParams.get("homeserver") ||
        searchParams.get("hs");
    const userVal =
        hashParams.get("user") ||
        hashParams.get("username") ||
        searchParams.get("user") ||
        searchParams.get("username");
    const hideBodyVal =
        hashParams.get("hide_body") || searchParams.get("hide_body");
    const gatewayVal = hashParams.get("gateway") || searchParams.get("gateway");

    if (hsVal) {
        let normalized = hsVal.trim();
        if (
            !normalized.startsWith("http://") &&
            !normalized.startsWith("https://")
        ) {
            normalized = "https://" + normalized;
        }
        const hsInput = document.getElementById(
            "homeserver-input",
        ) as HTMLInputElement | null;
        if (hsInput) hsInput.value = normalized;
    }

    if (userVal) {
        const userInput = document.getElementById(
            "username-input",
        ) as HTMLInputElement | null;
        if (userInput) userInput.value = userVal.trim();
    }

    if (hideBodyVal !== null) {
        const hide = hideBodyVal === "1" || hideBodyVal === "true";
        const chk = document.getElementById(
            "hide-body-checkbox",
        ) as HTMLInputElement | null;
        if (chk) chk.checked = hide;
        await dbPut("meta", { key: "hideBody", value: hide });
    }

    if (gatewayVal) {
        try {
            const u = new URL(gatewayVal);
            if (u.protocol === "https:") {
                config.pushGatewayUrl = gatewayVal;
            }
        } catch {
            // ignore
        }
    }

    const keepSearch = new URLSearchParams();
    const preservedKeys = [
        "code",
        "state",
        "error",
        "error_description",
        "iss",
        "loginToken",
        "sso_state",
        "room",
        "event",
        "account",
        "tag",
        "call",
        "open",
    ];
    for (const k of preservedKeys) {
        const val = searchParams.get(k);
        if (val !== null) {
            keepSearch.set(k, val);
        }
    }
    const newSearchStr = keepSearch.toString()
        ? "?" + keepSearch.toString()
        : "";
    window.history.replaceState(
        {},
        "",
        window.location.pathname + newSearchStr,
    );
}

async function resolveHomeserver(input: string): Promise<string> {
    const trimmed = input.trim().replace(/\/+$/, "");
    if (!trimmed) throw new Error("Empty homeserver URL");
    let withProtocol = trimmed;
    if (
        !withProtocol.startsWith("http://") &&
        !withProtocol.startsWith("https://")
    ) {
        withProtocol = "https://" + withProtocol;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
        const wellKnownRes = await fetch(
            `${withProtocol}/.well-known/matrix/client`,
            { signal: controller.signal },
        );
        clearTimeout(timer);
        if (wellKnownRes.ok) {
            const json: unknown = await wellKnownRes.json();
            const cleanBase = extractWellKnownBaseUrl(json);
            if (cleanBase) {
                const vController = new AbortController();
                const vTimer = setTimeout(() => vController.abort(), 3000);
                try {
                    const vRes = await fetch(
                        `${cleanBase}/_matrix/client/versions`,
                        { signal: vController.signal },
                    );
                    clearTimeout(vTimer);
                    if (vRes.ok) return cleanBase;
                } catch {
                    clearTimeout(vTimer);
                }
            }
        }
    } catch {
        clearTimeout(timer);
    }

    const vController = new AbortController();
    const vTimer = setTimeout(() => vController.abort(), 3000);
    try {
        const vRes = await fetch(`${withProtocol}/_matrix/client/versions`, {
            signal: vController.signal,
        });
        clearTimeout(vTimer);
        if (vRes.ok) return withProtocol;
    } catch {
        clearTimeout(vTimer);
    }

    return withProtocol;
}

function isLocalhost(urlStr: string): boolean {
    try {
        const u = new URL(urlStr);
        return (
            u.hostname === "localhost" ||
            u.hostname === "127.0.0.1" ||
            u.hostname === "[::1]"
        );
    } catch {
        return false;
    }
}

interface AuthMetadata {
    issuer: string;
    authorization_endpoint: string;
    token_endpoint: string;
    registration_endpoint: string;
    revocation_endpoint?: string;
    grant_types_supported?: string[];
}

async function discoverLoginOptions(input: string): Promise<void> {
    const serverStatus = document.getElementById("server-status");
    if (!serverStatus) return;
    if (!input || !input.trim()) {
        serverStatus.textContent = "";
        return;
    }

    serverStatus.textContent = "Checking server...";
    serverStatus.style.color = "";
    let baseUrl = "";
    try {
        baseUrl = await resolveHomeserver(input);
        serverStatus.textContent = `Connected to ${baseUrl}`;
        serverStatus.style.color = "var(--success)";
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        serverStatus.textContent = `Server connection failed: ${msg}`;
        serverStatus.style.color = "var(--danger)";
        return;
    }

    let authMetadata: AuthMetadata | null = null;
    let loginFlows: Array<{
        type: string;
        identity_providers?: Array<{ id?: string; name?: string }>;
    }> | null = null;

    try {
        const [metaRes, loginRes] = await Promise.all([
            fetch(`${baseUrl}/_matrix/client/v1/auth_metadata`).catch(
                () => null,
            ),
            fetch(`${baseUrl}/_matrix/client/v3/login`).catch(() => null),
        ]);

        if (metaRes && metaRes.ok) {
            const doc = (await metaRes.json()) as Partial<AuthMetadata>;
            if (
                doc &&
                typeof doc.issuer === "string" &&
                typeof doc.authorization_endpoint === "string" &&
                typeof doc.token_endpoint === "string" &&
                typeof doc.registration_endpoint === "string" &&
                Array.isArray(doc.grant_types_supported) &&
                doc.grant_types_supported.includes("authorization_code")
            ) {
                const isValidEndpoint = (e: string) =>
                    e.startsWith("https://") || isLocalhost(e);
                if (
                    isValidEndpoint(doc.issuer) &&
                    isValidEndpoint(doc.authorization_endpoint) &&
                    isValidEndpoint(doc.token_endpoint) &&
                    isValidEndpoint(doc.registration_endpoint)
                ) {
                    authMetadata = doc as AuthMetadata;
                }
            }
        }

        if (loginRes && loginRes.ok) {
            const doc = (await loginRes.json()) as {
                flows?: typeof loginFlows;
            };
            if (doc && Array.isArray(doc.flows)) {
                loginFlows = doc.flows;
            }
        }
    } catch {
        // fallback to password
    }

    const oauthSection = document.getElementById("login-oauth-section");
    const ssoSection = document.getElementById("login-sso-section");
    const ssoProvidersContainer = document.getElementById(
        "login-sso-providers",
    );
    const passwordForm = document.getElementById("login-password-form");
    const divider = document.getElementById("login-divider");

    let hasPassword = false;
    let ssoInfo: {
        loginType: "sso" | "cas";
        providers: Array<{ id: string; name: string }>;
    } | null = null;

    if (loginFlows) {
        hasPassword = loginFlows.some((f) => f.type === "m.login.password");
        const ssoFlow =
            loginFlows.find((f) => f.type === "m.login.sso") ||
            loginFlows.find((f) => f.type === "m.login.cas");
        if (ssoFlow) {
            const providers: Array<{ id: string; name: string }> = [];
            if (Array.isArray(ssoFlow.identity_providers)) {
                for (const idp of ssoFlow.identity_providers) {
                    if (
                        idp &&
                        typeof idp.id === "string" &&
                        typeof idp.name === "string"
                    ) {
                        providers.push({ id: idp.id, name: idp.name });
                    }
                }
            }
            ssoInfo = {
                loginType: ssoFlow.type === "m.login.cas" ? "cas" : "sso",
                providers,
            };
        }
    } else {
        hasPassword = true;
    }

    if (oauthSection) {
        if (authMetadata) {
            oauthSection.classList.remove("hidden");
            const btn = document.getElementById("login-oauth-btn");
            if (btn) {
                const meta = authMetadata;
                btn.onclick = () => void beginOAuthLogin(baseUrl, meta);
            }
        } else {
            oauthSection.classList.add("hidden");
        }
    }

    if (ssoSection && ssoProvidersContainer) {
        if (ssoInfo) {
            ssoSection.classList.remove("hidden");
            ssoProvidersContainer.innerHTML = "";
            if (ssoInfo.providers.length > 0) {
                for (const p of ssoInfo.providers) {
                    const pBtn = document.createElement("button");
                    pBtn.type = "button";
                    pBtn.className = "btn primary full";
                    pBtn.style.marginBottom = "8px";
                    pBtn.textContent = `Continue with ${p.name}`;
                    const lt = ssoInfo.loginType;
                    pBtn.onclick = () => beginSsoLogin(baseUrl, lt, p.id);
                    ssoProvidersContainer.appendChild(pBtn);
                }
            } else {
                const pBtn = document.createElement("button");
                pBtn.type = "button";
                pBtn.className = "btn primary full";
                pBtn.textContent = "Sign in with SSO";
                const lt = ssoInfo.loginType;
                pBtn.onclick = () => beginSsoLogin(baseUrl, lt);
                ssoProvidersContainer.appendChild(pBtn);
            }
        } else {
            ssoSection.classList.add("hidden");
        }
    }

    if (passwordForm) {
        if (hasPassword || (!authMetadata && !ssoInfo)) {
            passwordForm.classList.remove("hidden");
        } else {
            passwordForm.classList.add("hidden");
        }
    }

    const hasAuthMethod = Boolean(authMetadata || ssoInfo);
    const hasPasswordMethod = hasPassword || (!authMetadata && !ssoInfo);
    if (divider) {
        if (hasAuthMethod && hasPasswordMethod) {
            divider.classList.remove("hidden");
        } else {
            divider.classList.add("hidden");
        }
    }
}

function getRedirectUri(): string {
    return normalizeRedirectUri(
        window.location.origin,
        window.location.pathname,
    );
}

function getClientsCache(): Record<
    string,
    { clientId: string; issuer: string }
> {
    try {
        const raw = localStorage.getItem("zam_pwa_oauth_clients");
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

function setClientsCache(
    cache: Record<string, { clientId: string; issuer: string }>,
): void {
    try {
        localStorage.setItem("zam_pwa_oauth_clients", JSON.stringify(cache));
    } catch {
        // ignore
    }
}

async function beginOAuthLogin(
    baseUrl: string,
    metadata: AuthMetadata,
): Promise<void> {
    const redirectUri = getRedirectUri();
    const clientKeyStr = `${baseUrl}|${redirectUri}`;
    const cache = getClientsCache();
    let clientId = cache[clientKeyStr]?.clientId;

    if (!clientId) {
        try {
            const regRes = await fetch(metadata.registration_endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    client_name: "Zam Push",
                    client_uri: window.location.origin,
                    application_type: "web",
                    redirect_uris: [redirectUri],
                    grant_types: ["authorization_code", "refresh_token"],
                    response_types: ["code"],
                    token_endpoint_auth_method: "none",
                }),
            });
            if (!regRes.ok) {
                const errText = await regRes.text();
                showBanner(
                    "error",
                    `OAuth client registration refused: ${errText}`,
                );
                return;
            }
            const regJson = (await regRes.json()) as { client_id?: string };
            clientId = regJson.client_id;
            if (!clientId) {
                showBanner(
                    "error",
                    "OAuth client registration failed: missing client_id",
                );
                return;
            }
            cache[clientKeyStr] = { clientId, issuer: metadata.issuer };
            setClientsCache(cache);
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            showBanner("error", `OAuth registration error: ${msg}`);
            return;
        }
    }

    const codeVerifier = generateRandomString(64);
    const encoder = new TextEncoder();
    const digest = await crypto.subtle.digest(
        "SHA-256",
        encoder.encode(codeVerifier),
    );
    const codeChallenge = base64UrlEncode(digest);

    const deviceId = generateRandomString(10);
    const state = generateHex(32);
    const scope = `urn:matrix:client:api:* urn:matrix:client:device:${deviceId}`;

    const pending = {
        state,
        codeVerifier,
        deviceId,
        clientId,
        issuer: metadata.issuer,
        baseUrl,
        redirectUri,
        metadata,
        createdAt: Date.now(),
    };
    try {
        localStorage.setItem("zam_pwa_oauth_pending", JSON.stringify(pending));
    } catch {
        // ignore
    }

    const authUrl = new URL(metadata.authorization_endpoint);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("response_mode", "query");
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("scope", scope);
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("code_challenge_method", "S256");
    authUrl.searchParams.set("code_challenge", codeChallenge);

    window.location.assign(authUrl.toString());
}

async function completeAccountSignIn(account: PwaAccountRecord): Promise<void> {
    await dbPut("auth", account);
    addAccountExpanded = false;
    verifyTargetUserId = account.userId;

    try {
        const status = await initAccountCrypto(
            account,
            mxFetchForAccount(account),
        );
        account.e2eeInitialized = status.initialized;
        account.e2eeVerified = status.verified;
        account.hasBackupKey = status.hasBackupKey;
        account.backupVersion = status.backupVersion;
        await dbPut("auth", account);
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        showBanner(
            "info",
            `Signed in as ${account.userId}. Crypto init will retry: ${msg}`,
        );
    }

    const platform = detectPlatform();
    if (platform.notificationPermission === "granted") {
        await registerPush({ silent: true });
    }
    await refreshUI();
}

async function handleOAuthCallback(): Promise<void> {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");
    const err = params.get("error");
    const errDesc = params.get("error_description");
    const iss = params.get("iss");

    if (!code && !err && !state) return;

    const rawPending = localStorage.getItem("zam_pwa_oauth_pending");
    if (!rawPending) return;

    let pending: {
        state: string;
        codeVerifier: string;
        deviceId: string;
        clientId: string;
        issuer: string;
        baseUrl: string;
        redirectUri: string;
        metadata: AuthMetadata;
        createdAt: number;
    } | null = null;
    try {
        pending = JSON.parse(rawPending);
    } catch {
        pending = null;
    }

    try {
        localStorage.removeItem("zam_pwa_oauth_pending");
    } catch {
        // ignore
    }

    if (!pending || Date.now() - pending.createdAt > 30 * 60 * 1000) {
        showBanner("error", "OAuth login session expired.");
        return;
    }
    if (!state || state !== pending.state) {
        showBanner("error", "OAuth state mismatch.");
        return;
    }
    if (iss && iss !== pending.issuer) {
        showBanner("error", "OAuth issuer mismatch.");
        return;
    }
    if (err) {
        showBanner("error", `OAuth error: ${errDesc || err}`);
        return;
    }
    if (!code) return;

    try {
        const body = new URLSearchParams({
            grant_type: "authorization_code",
            client_id: pending.clientId,
            code_verifier: pending.codeVerifier,
            redirect_uri: pending.redirectUri,
            code,
        });

        const requestStart = Date.now();
        const tokenRes = await fetch(pending.metadata.token_endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: body.toString(),
        });
        if (!tokenRes.ok) {
            const errText = await tokenRes.text();
            showBanner("error", `OAuth token exchange failed: ${errText}`);
            return;
        }

        const tokenJson = (await tokenRes.json()) as {
            access_token: string;
            refresh_token?: string;
            expires_in?: number;
        };
        const accessToken = tokenJson.access_token;
        const refreshToken = tokenJson.refresh_token || null;
        const accessTokenExpiresAt =
            typeof tokenJson.expires_in === "number"
                ? requestStart + tokenJson.expires_in * 1000
                : null;

        const whoamiRes = await fetch(
            `${pending.baseUrl}/_matrix/client/v3/account/whoami`,
            { headers: { Authorization: `Bearer ${accessToken}` } },
        );
        if (!whoamiRes.ok) {
            showBanner(
                "error",
                "Failed to verify account identity from whoami.",
            );
            return;
        }

        const whoamiJson = (await whoamiRes.json()) as {
            user_id: string;
            device_id?: string;
        };
        const account: PwaAccountRecord = {
            userId: whoamiJson.user_id,
            homeserverUrl: pending.baseUrl,
            accessToken,
            refreshToken,
            accessTokenExpiresAt,
            deviceId: whoamiJson.device_id || pending.deviceId,
            pushTag: generatePushTag(),
            oauth: {
                clientId: pending.clientId,
                issuer: pending.issuer,
                tokenEndpoint: pending.metadata.token_endpoint,
                revocationEndpoint:
                    pending.metadata.revocation_endpoint || null,
            },
        };

        await completeAccountSignIn(account);
        showBanner(
            "success",
            `Signed in as ${account.userId}. Verify encryption below to decrypt messages.`,
        );
    } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        showBanner("error", `OAuth callback error: ${msg}`);
    }
}

function beginSsoLogin(
    baseUrl: string,
    loginType: "sso" | "cas",
    idpId?: string,
): void {
    const state = generateHex(32);
    const pending = { state, baseUrl, createdAt: Date.now() };
    try {
        localStorage.setItem("zam_pwa_sso_pending", JSON.stringify(pending));
    } catch {
        // ignore
    }

    const redirectUri = getRedirectUri();
    const suffix = idpId ? `/${encodeURIComponent(idpId)}` : "";
    const ssoUrl = `${baseUrl}/_matrix/client/v3/login/${loginType}/redirect${suffix}?redirectUrl=${encodeURIComponent(redirectUri + "?sso_state=" + state)}`;
    window.location.assign(ssoUrl);
}

async function handleSsoCallback(): Promise<void> {
    const params = new URLSearchParams(window.location.search);
    const ssoState = params.get("sso_state");
    const loginToken = params.get("loginToken");
    if (!ssoState && !loginToken) return;

    const rawPending = localStorage.getItem("zam_pwa_sso_pending");
    if (!rawPending) return;

    let pending: { state: string; baseUrl: string; createdAt: number } | null =
        null;
    try {
        pending = JSON.parse(rawPending);
    } catch {
        pending = null;
    }

    try {
        localStorage.removeItem("zam_pwa_sso_pending");
    } catch {
        // ignore
    }

    if (!pending || Date.now() - pending.createdAt > 30 * 60 * 1000) {
        showBanner("error", "SSO login session expired.");
        return;
    }
    if (!ssoState || ssoState !== pending.state) {
        showBanner("error", "SSO state mismatch.");
        return;
    }
    if (!loginToken) return;

    try {
        const res = await fetch(`${pending.baseUrl}/_matrix/client/v3/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                type: "m.login.token",
                token: loginToken,
                initial_device_display_name: "Zam Push",
            }),
        });
        if (!res.ok) {
            const errText = await res.text();
            showBanner("error", `SSO token login failed: ${errText}`);
            return;
        }
        const json = (await res.json()) as {
            user_id: string;
            access_token: string;
            device_id?: string;
        };
        const account: PwaAccountRecord = {
            userId: json.user_id,
            homeserverUrl: pending.baseUrl,
            accessToken: json.access_token,
            deviceId: json.device_id || generateRandomString(10),
            pushTag: generatePushTag(),
        };

        await completeAccountSignIn(account);
        showBanner(
            "success",
            `Signed in as ${account.userId}. Verify encryption below to decrypt messages.`,
        );
    } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        showBanner("error", `SSO callback error: ${msg}`);
    }
}

async function loginWithPassword(e: Event): Promise<void> {
    e.preventDefault();
    const hsInput = document.getElementById(
        "homeserver-input",
    ) as HTMLInputElement;
    const userInput = document.getElementById(
        "username-input",
    ) as HTMLInputElement;
    const passInput = document.getElementById(
        "password-input",
    ) as HTMLInputElement;

    let hs = "";
    try {
        hs = await resolveHomeserver(hsInput.value);
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        showBanner("error", `Homeserver error: ${msg}`);
        return;
    }

    const username = userInput.value.trim();
    const password = passInput.value;
    if (!hs || !username || !password) {
        showBanner(
            "error",
            "Please fill in homeserver, username, and password.",
        );
        return;
    }

    try {
        const res = await fetch(`${hs}/_matrix/client/v3/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                type: "m.login.password",
                identifier: { type: "m.id.user", user: username },
                password,
                initial_device_display_name: "Zam Push",
            }),
        });
        if (!res.ok) {
            const errText = await res.text();
            showBanner("error", `Login failed: ${errText}`);
            return;
        }
        const json = (await res.json()) as {
            user_id: string;
            access_token: string;
            device_id?: string;
        };

        passInput.value = "";
        userInput.value = "";

        const account: PwaAccountRecord = {
            userId: json.user_id,
            homeserverUrl: hs,
            accessToken: json.access_token,
            deviceId: json.device_id || generateRandomString(10),
            pushTag: generatePushTag(),
        };
        await completeAccountSignIn(account);
        showBanner(
            "success",
            `Signed in as ${account.userId}. Verify encryption below to decrypt messages.`,
        );
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        showBanner("error", `Login error: ${msg}`);
    }
}

async function loginWithToken(e: Event): Promise<void> {
    e.preventDefault();
    const hsInput = document.getElementById(
        "homeserver-input",
    ) as HTMLInputElement;
    const tokenInput = document.getElementById(
        "token-input",
    ) as HTMLInputElement;
    const deviceInput = document.getElementById(
        "device-id-input",
    ) as HTMLInputElement;

    let hs = "";
    try {
        hs = await resolveHomeserver(hsInput.value);
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        showBanner("error", `Homeserver error: ${msg}`);
        return;
    }

    const token = tokenInput.value.trim();
    const deviceIdInput = deviceInput.value.trim();
    if (!hs || !token) {
        showBanner("error", "Please fill in homeserver and access token.");
        return;
    }

    try {
        const res = await fetch(`${hs}/_matrix/client/v3/account/whoami`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
            showBanner("error", "Invalid access token or homeserver.");
            return;
        }
        const json = (await res.json()) as {
            user_id: string;
            device_id?: string;
        };

        tokenInput.value = "";
        deviceInput.value = "";

        const account: PwaAccountRecord = {
            userId: json.user_id,
            homeserverUrl: hs,
            accessToken: token,
            deviceId:
                json.device_id || deviceIdInput || generateRandomString(10),
            pushTag: generatePushTag(),
        };
        await completeAccountSignIn(account);
        showBanner(
            "success",
            `Signed in as ${account.userId}. Verify encryption below to decrypt messages.`,
        );
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        showBanner("error", `Token login error: ${msg}`);
    }
}

async function registerPush({ silent = false } = {}): Promise<void> {
    const platform = detectPlatform();
    if (!platform.supportsWebPush) {
        if (!silent) {
            showBanner("error", "Web Push is not supported in this browser.");
        }
        return;
    }

    if (registerPushInFlight) return;
    registerPushInFlight = true;
    await refreshUI();

    try {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") {
            if (!silent) {
                showBanner("error", "Notification permission was not granted.");
            }
            return;
        }

        const reg = await navigator.serviceWorker.register(SW_SCRIPT_URL);
        await reg.update().catch(() => {});
        await navigator.serviceWorker.ready;

        let subscription = await reg.pushManager.getSubscription();
        const oldPushkey = subscription?.toJSON()?.keys?.p256dh || null;
        if (!silent && subscription) {
            await subscription.unsubscribe().catch(() => {});
            subscription = null;
        }
        if (!subscription) {
            const vapidKeyBytesArr = urlBase64ToUint8Array(
                config.vapidPublicKey,
            );
            subscription = await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: vapidKeyBytesArr,
            });
        }

        const subJson = subscription.toJSON();
        const endpoint = subJson.endpoint || subscription.endpoint;
        const p256dh = subJson.keys?.p256dh || "";
        const authKey = subJson.keys?.auth || "";

        const accounts = await dbGetAll<PwaAccountRecord>("auth");
        if (accounts.length === 0) {
            if (!silent) {
                showBanner(
                    "error",
                    "Please sign in with at least one Matrix account first.",
                );
            }
            return;
        }

        let okCount = 0;
        for (const acc of accounts) {
            if (!acc.pushTag) {
                acc.pushTag = generatePushTag();
                await dbPut("auth", acc);
            }

            const pusherBody = buildWebPushPusherBody({
                p256dh,
                appId: config.appId,
                deviceId: acc.deviceId,
                lang: navigator.language || "en",
                pushGatewayUrl: config.pushGatewayUrl,
                endpoint,
                authKey,
                pushTag: acc.pushTag,
            });

            const prevAccountPushkey = acc.pushkey || null;

            try {
                const mxFetch = mxFetchForAccount(acc);
                const res = await mxFetch("/_matrix/client/v3/pushers/set", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(pusherBody),
                });
                if (res.ok) {
                    acc.pushkey = p256dh;
                    await dbPut("auth", acc);
                    okCount++;

                    const staleKeys = new Set(
                        [oldPushkey, prevAccountPushkey].filter(
                            (k): k is string => Boolean(k) && k !== p256dh,
                        ),
                    );
                    for (const staleKey of staleKeys) {
                        try {
                            await mxFetch("/_matrix/client/v3/pushers/set", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                    kind: null,
                                    app_id: config.appId,
                                    pushkey: staleKey,
                                    app_display_name: "",
                                    device_display_name: "",
                                    lang: "en",
                                    data: {},
                                }),
                            });
                        } catch {
                            // best effort stale pusher cleanup
                        }
                    }
                } else {
                    console.error(
                        "Failed to register pusher for",
                        acc.userId,
                        await res.text(),
                    );
                }
            } catch (err) {
                console.error("Pusher register error for", acc.userId, err);
            }
        }

        if (!silent) {
            if (okCount === accounts.length) {
                showBanner(
                    "success",
                    "Push notifications enabled and registered!",
                );
            } else if (okCount > 0) {
                showBanner(
                    "info",
                    `Push registered for ${okCount} of ${accounts.length} account(s).`,
                );
            } else {
                showBanner(
                    "error",
                    "Could not register push with the homeserver.",
                );
            }
        }
    } catch (err) {
        if (!silent) {
            const msg = err instanceof Error ? err.message : String(err);
            showBanner("error", `Failed to enable push: ${msg}`);
        }
    } finally {
        registerPushInFlight = false;
        await refreshUI();
    }
}

async function signOutAccount(userId: string): Promise<void> {
    const accounts = await dbGetAll<PwaAccountRecord>("auth");
    const acc = accounts.find((a) => a.userId === userId);
    if (acc) {
        const mxFetch = mxFetchForAccount(acc);
        const reg = await navigator.serviceWorker?.getRegistration();
        const sub = await reg?.pushManager?.getSubscription();
        const pushkey = sub?.toJSON()?.keys?.p256dh || acc.pushkey || "";
        if (pushkey) {
            try {
                await mxFetch("/_matrix/client/v3/pushers/set", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        kind: null,
                        app_id: config.appId,
                        pushkey,
                        app_display_name: "",
                        device_display_name: "",
                        lang: "en",
                        data: {},
                    }),
                });
            } catch {
                // ignore
            }
        }

        if (acc.oauth?.revocationEndpoint && acc.refreshToken) {
            try {
                const body = new URLSearchParams({
                    token: acc.refreshToken,
                    token_type_hint: "refresh_token",
                    client_id: acc.oauth.clientId,
                });
                await fetch(acc.oauth.revocationEndpoint, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded",
                    },
                    body: body.toString(),
                });
            } catch {
                // ignore
            }
        } else {
            try {
                await mxFetch("/_matrix/client/v3/logout", {
                    method: "POST",
                });
            } catch {
                // ignore
            }
        }

        await deletePwaCryptoStore(acc.userId, acc.deviceId);
    }

    await dbDelete("auth", userId);
    if (verifyTargetUserId === userId) {
        verifyTargetUserId = null;
    }

    const remaining = await dbGetAll<PwaAccountRecord>("auth");
    if (remaining.length === 0) {
        const reg = await navigator.serviceWorker?.getRegistration();
        if (reg) {
            const sub = await reg.pushManager?.getSubscription();
            if (sub) await sub.unsubscribe().catch(() => {});
        }
    }
    showBanner("info", `Signed out ${userId}.`);
    await refreshUI();
}

function setPassphraseMode(enabled: boolean): void {
    usePassphraseMode = enabled;
    const keyGroup = document.getElementById("recovery-key-group");
    const passGroup = document.getElementById("recovery-passphrase-group");
    const toggleBtn = document.getElementById("toggle-passphrase-btn");
    if (keyGroup) keyGroup.classList.toggle("hidden", enabled);
    if (passGroup) passGroup.classList.toggle("hidden", !enabled);
    if (toggleBtn) {
        toggleBtn.textContent = enabled
            ? "Use recovery key instead"
            : "Use passphrase instead";
    }
}

async function refreshVerificationCard(
    accounts: PwaAccountRecord[],
): Promise<void> {
    const verifyCard = document.getElementById("verify-card");
    const subtitle = document.getElementById("verify-subtitle");
    if (!verifyCard) return;

    let target = verifyTargetUserId
        ? accounts.find((a) => a.userId === verifyTargetUserId) || null
        : null;
    if (!target) {
        target = accounts.find((a) => !a.e2eeVerified) || null;
        verifyTargetUserId = target ? target.userId : null;
    }

    if (!target) {
        verifyCard.classList.add("hidden");
        return;
    }

    verifyCard.classList.remove("hidden");
    if (subtitle) {
        subtitle.textContent = `Account ${target.userId} (Device: ${target.deviceId}). Verify this push device to decrypt end-to-end encrypted notifications.`;
    }

    try {
        const info = await inspectSecretStorage(
            mxFetchForAccount(target),
            target.userId,
        );
        const toggleBtn = document.getElementById("toggle-passphrase-btn");
        if (toggleBtn) {
            toggleBtn.classList.toggle("hidden", !info.hasPassphrase);
        }
        if (!info.hasPassphrase && usePassphraseMode) {
            setPassphraseMode(false);
        }
    } catch {
        // leave recovery UI as-is
    }
}

async function handleVerifyRecoverySubmit(e: Event): Promise<void> {
    e.preventDefault();
    const accounts = await dbGetAll<PwaAccountRecord>("auth");
    const target = accounts.find((a) => a.userId === verifyTargetUserId);
    if (!target) {
        showBanner("error", "No account selected to verify.");
        return;
    }

    const keyInput = document.getElementById(
        "recovery-key-input",
    ) as HTMLInputElement | null;
    const passInput = document.getElementById(
        "recovery-passphrase-input",
    ) as HTMLInputElement | null;
    const submitBtn = document.getElementById(
        "verify-recovery-btn",
    ) as HTMLButtonElement | null;

    const recoveryKey = usePassphraseMode ? "" : (keyInput?.value ?? "");
    const passphrase = usePassphraseMode ? (passInput?.value ?? "") : "";

    if (!recoveryKey.trim() && !passphrase) {
        showBanner(
            "error",
            usePassphraseMode
                ? "Enter your security passphrase."
                : "Enter your recovery key.",
        );
        return;
    }

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Verifying...";
    }

    try {
        const status = await verifyWithRecovery(
            target,
            mxFetchForAccount(target),
            usePassphraseMode ? { passphrase } : { recoveryKey },
        );
        target.e2eeInitialized = status.initialized;
        target.e2eeVerified = status.verified;
        target.hasBackupKey = status.hasBackupKey;
        target.backupVersion = status.backupVersion;
        await dbPut("auth", target);

        if (keyInput) keyInput.value = "";
        if (passInput) passInput.value = "";
        verifyTargetUserId = null;

        showBanner(
            "success",
            status.hasBackupKey
                ? `Encryption verified and backup keys loaded for ${target.userId}!`
                : `Device verified for ${target.userId}!`,
        );
        await refreshUI();
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        showBanner("error", msg);
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Verify & Enable Decryption";
        }
    }
}

async function handleStartSas(): Promise<void> {
    if (activeSasController) {
        await activeSasController.cancel().catch(() => {});
        activeSasController = null;
    }
    const accounts = await dbGetAll<PwaAccountRecord>("auth");
    const target = accounts.find((a) => a.userId === verifyTargetUserId);
    if (!target) {
        showBanner("error", "No account selected to verify.");
        return;
    }

    const startBtn = document.getElementById(
        "start-sas-btn",
    ) as HTMLButtonElement | null;
    const confirmBtn = document.getElementById(
        "sas-confirm-btn",
    ) as HTMLButtonElement | null;
    const cancelBtn = document.getElementById(
        "sas-cancel-btn",
    ) as HTMLButtonElement | null;
    const statusText = document.getElementById("sas-status-text");
    const emojiGrid = document.getElementById("sas-emoji-grid");

    if (startBtn) startBtn.disabled = true;
    if (cancelBtn) cancelBtn.classList.remove("hidden");
    if (confirmBtn) confirmBtn.classList.add("hidden");
    if (emojiGrid) {
        emojiGrid.innerHTML = "";
        emojiGrid.classList.add("hidden");
    }

    try {
        activeSasController = await startSasVerification(
            target,
            mxFetchForAccount(target),
            {
                onStage: (msg) => {
                    if (statusText) statusText.textContent = msg;
                },
                onEmojis: (emojis) => {
                    if (!emojiGrid) return;
                    emojiGrid.innerHTML = "";
                    for (const item of emojis) {
                        const cell = document.createElement("div");
                        cell.className = "emoji-cell";
                        const sym = document.createElement("div");
                        sym.className = "emoji-symbol";
                        sym.textContent = item.symbol;
                        const desc = document.createElement("div");
                        desc.className = "emoji-desc";
                        desc.textContent = item.description;
                        cell.appendChild(sym);
                        cell.appendChild(desc);
                        emojiGrid.appendChild(cell);
                    }
                    emojiGrid.classList.remove("hidden");
                    if (startBtn) startBtn.classList.add("hidden");
                    if (confirmBtn) {
                        confirmBtn.disabled = false;
                        confirmBtn.classList.remove("hidden");
                    }
                },
                onDone: async (status) => {
                    activeSasController = null;
                    target.e2eeInitialized = status.initialized;
                    target.e2eeVerified = status.verified;
                    target.hasBackupKey = status.hasBackupKey;
                    target.backupVersion = status.backupVersion;
                    await dbPut("auth", target);
                    verifyTargetUserId = null;

                    if (startBtn) {
                        startBtn.disabled = false;
                        startBtn.classList.remove("hidden");
                    }
                    if (confirmBtn) confirmBtn.classList.add("hidden");
                    if (cancelBtn) cancelBtn.classList.add("hidden");
                    if (emojiGrid) emojiGrid.classList.add("hidden");

                    showBanner(
                        "success",
                        `Encryption verified for ${target.userId}!`,
                    );
                    await refreshUI();
                },
                onError: (msg) => {
                    activeSasController = null;
                    if (statusText) statusText.textContent = msg;
                    showBanner("error", msg);
                    if (startBtn) {
                        startBtn.disabled = false;
                        startBtn.classList.remove("hidden");
                    }
                    if (confirmBtn) confirmBtn.classList.add("hidden");
                    if (cancelBtn) cancelBtn.classList.add("hidden");
                },
            },
        );
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (statusText) statusText.textContent = msg;
        showBanner("error", msg);
        if (startBtn) startBtn.disabled = false;
        if (cancelBtn) cancelBtn.classList.add("hidden");
    }
}

async function refreshUI(): Promise<void> {
    const platform = detectPlatform();
    const statusPill = document.getElementById("status-pill");
    const installGate = document.getElementById("ios-install-gate");
    const nonSafariNote = document.getElementById("ios-non-safari-note");
    const setupFlow = document.getElementById("setup-flow");

    if (shouldGateBehindInstall(platform)) {
        if (installGate) installGate.classList.remove("hidden");
        if (nonSafariNote) {
            nonSafariNote.classList.toggle("hidden", platform.isIosSafari);
        }
        if (setupFlow) setupFlow.classList.add("hidden");
        if (statusPill) {
            statusPill.textContent = "Install required";
            statusPill.className = "pill warn";
        }
        return;
    }

    if (installGate) installGate.classList.add("hidden");
    if (setupFlow) setupFlow.classList.remove("hidden");

    const pushStatusText = document.getElementById("push-status-text");
    const accountsList = document.getElementById("accounts-list");
    const enablePushBtn = document.getElementById(
        "enable-push-btn",
    ) as HTMLButtonElement | null;
    const testNotifBtn = document.getElementById(
        "test-notif-btn",
    ) as HTMLButtonElement | null;
    const signinFormBody = document.getElementById("signin-form-body");
    const toggleAddBtn = document.getElementById("toggle-add-account-btn");

    let swReg: ServiceWorkerRegistration | undefined;
    if ("serviceWorker" in navigator) {
        swReg = await navigator.serviceWorker.getRegistration();
    }
    const pushSub = swReg
        ? await swReg.pushManager?.getSubscription().catch(() => null)
        : null;

    const accounts = await dbGetAll<PwaAccountRecord>("auth");
    const perm = platform.notificationPermission;

    // Sign-in card collapse once at least one account exists
    if (signinFormBody && toggleAddBtn) {
        if (accounts.length === 0) {
            signinFormBody.classList.remove("hidden");
            toggleAddBtn.classList.add("hidden");
        } else {
            signinFormBody.classList.toggle("hidden", !addAccountExpanded);
            toggleAddBtn.classList.remove("hidden");
            toggleAddBtn.textContent = addAccountExpanded
                ? "Hide Sign In"
                : "Add Account";
        }
    }

    if (enablePushBtn) {
        enablePushBtn.disabled =
            !platform.supportsWebPush ||
            accounts.length === 0 ||
            registerPushInFlight;
        enablePushBtn.textContent = registerPushInFlight
            ? "Enabling..."
            : pushSub && perm === "granted"
              ? "Re-register Push"
              : "Enable Push";
    }
    if (testNotifBtn) {
        testNotifBtn.disabled =
            !platform.supportsWebPush || perm !== "granted" || !swReg;
    }

    const allVerified =
        accounts.length > 0 && accounts.every((a) => Boolean(a.e2eeVerified));
    if (statusPill && pushStatusText) {
        if (!platform.supportsWebPush) {
            statusPill.textContent = "Unsupported";
            statusPill.className = "pill error";
            pushStatusText.className = "banner error";
            pushStatusText.textContent =
                "Web Push is not supported in this browser. On iOS, add this page to your Home Screen from Safari.";
        } else if (
            perm === "granted" &&
            accounts.length > 0 &&
            swReg &&
            pushSub
        ) {
            statusPill.textContent = allVerified ? "Active" : "Verify E2EE";
            statusPill.className = allVerified ? "pill" : "pill warn";
            pushStatusText.className = "banner success";
            pushStatusText.textContent = allVerified
                ? `Push notifications and E2EE decryption active for ${accounts.length} account(s).`
                : `Push is active for ${accounts.length} account(s), but encryption verification is still needed to decrypt message previews.`;
        } else {
            statusPill.textContent = "Setup needed";
            statusPill.className = "pill warn";
            pushStatusText.className = "banner info";
            pushStatusText.textContent =
                accounts.length === 0
                    ? "Sign in above to register this device for push notifications."
                    : `Permission: ${perm} | Accounts: ${accounts.length} | Tap Enable Push to activate notifications.`;
        }
    }

    if (accountsList) {
        accountsList.innerHTML = "";
        if (accounts.length === 0) {
            const emptyDiv = document.createElement("div");
            emptyDiv.className = "card-sub";
            emptyDiv.style.margin = "0";
            emptyDiv.textContent = "No accounts signed in yet.";
            accountsList.appendChild(emptyDiv);
        } else {
            for (const acc of accounts) {
                const row = document.createElement("div");
                row.className = "account-row";

                const info = document.createElement("div");
                info.className = "account-info";

                const idSpan = document.createElement("span");
                idSpan.className = "account-name";
                idSpan.textContent = acc.userId;

                const hsSpan = document.createElement("span");
                hsSpan.className = "account-homeserver";
                hsSpan.textContent = `${acc.homeserverUrl} (Device: ${acc.deviceId})`;

                const badges = document.createElement("div");
                badges.className = "account-badges";

                const e2eeBadge = document.createElement("span");
                if (acc.e2eeVerified) {
                    e2eeBadge.className = "badge ok";
                    e2eeBadge.textContent = acc.hasBackupKey
                        ? "Verified (E2EE + Backup ready)"
                        : "Verified (E2EE ready)";
                } else {
                    e2eeBadge.className = "badge warn";
                    e2eeBadge.textContent = "Unverified";
                }
                badges.appendChild(e2eeBadge);

                const pushBadge = document.createElement("span");
                if (acc.pushkey) {
                    pushBadge.className = "badge info";
                    pushBadge.textContent = "Push registered";
                } else {
                    pushBadge.className = "badge warn";
                    pushBadge.textContent = "Push pending";
                }
                badges.appendChild(pushBadge);

                info.appendChild(idSpan);
                info.appendChild(hsSpan);
                info.appendChild(badges);

                const actions = document.createElement("div");
                actions.className = "account-actions";

                if (!acc.e2eeVerified) {
                    const verifyBtn = document.createElement("button");
                    verifyBtn.type = "button";
                    verifyBtn.className = "btn primary sm";
                    verifyBtn.textContent = "Verify";
                    verifyBtn.onclick = () => {
                        verifyTargetUserId = acc.userId;
                        void refreshVerificationCard(accounts);
                        document
                            .getElementById("verify-card")
                            ?.scrollIntoView({ behavior: "smooth" });
                    };
                    actions.appendChild(verifyBtn);
                }

                const signOutBtn = document.createElement("button");
                signOutBtn.type = "button";
                signOutBtn.className = "btn danger sm";
                signOutBtn.textContent = "Sign Out";
                signOutBtn.onclick = () => void signOutAccount(acc.userId);
                actions.appendChild(signOutBtn);

                row.appendChild(info);
                row.appendChild(actions);
                accountsList.appendChild(row);
            }
        }
    }

    const hideBody = await dbGet<boolean>("meta", "hideBody");
    const hideCheckbox = document.getElementById(
        "hide-body-checkbox",
    ) as HTMLInputElement | null;
    if (hideCheckbox) hideCheckbox.checked = Boolean(hideBody);

    await refreshVerificationCard(accounts);
}

function buildZamDeepLink(opts: {
    roomId?: string | null;
    eventId?: string | null;
    userId?: string | null;
    tag?: string | null;
    isCall?: boolean;
}): string {
    const params = new URLSearchParams();
    if (opts.roomId) params.set("room", opts.roomId);
    if (opts.eventId) params.set("event", opts.eventId);
    if (opts.userId) params.set("account", opts.userId);
    if (opts.tag) params.set("tag", opts.tag);
    if (opts.isCall) params.set("call", "1");
    const qs = params.toString();
    return qs ? "moe.crafty.matrix://open?" + qs : "moe.crafty.matrix://open";
}

function showHandoffAndRedirect(deepLink: string, handoffKey: string): void {
    const handoffCard = document.getElementById("handoff-card");
    const handoffBtn = document.getElementById(
        "handoff-btn",
    ) as HTMLAnchorElement | null;
    const handoffSub = document.getElementById("handoff-subtitle");
    if (handoffCard) handoffCard.classList.remove("hidden");
    if (handoffBtn) handoffBtn.href = deepLink;
    if (handoffSub) {
        handoffSub.textContent =
            "Tap Open in Zam below if Zam did not open automatically.";
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (lastHandledHandoffKey !== handoffKey) {
        lastHandledHandoffKey = handoffKey;
        window.location.href = deepLink;
    }
}

async function checkPendingHandoff(): Promise<void> {
    const params = new URLSearchParams(window.location.search);
    const roomId = params.get("room");
    const eventId = params.get("event");
    const userId = params.get("account");
    const tag = params.get("tag");
    const isCall = params.get("call") === "1";

    const hasAny =
        params.has("room") ||
        params.has("event") ||
        params.has("account") ||
        params.has("tag") ||
        params.has("call") ||
        params.has("open");

    if (hasAny) {
        const deepLink = buildZamDeepLink({
            roomId,
            eventId,
            userId,
            tag,
            isCall,
        });
        await dbPut("meta", { key: "pendingHandoff", value: null }).catch(
            () => {},
        );
        showHandoffAndRedirect(deepLink, "url:" + window.location.search);
        return;
    }

    try {
        const pending = await dbGet<{
            id?: string;
            deepLink?: string;
            ts?: number;
        } | null>("meta", "pendingHandoff");
        if (
            pending &&
            typeof pending.deepLink === "string" &&
            pending.deepLink &&
            typeof pending.ts === "number" &&
            Date.now() - pending.ts < 5 * 60 * 1000
        ) {
            await dbPut("meta", { key: "pendingHandoff", value: null }).catch(
                () => {},
            );
            showHandoffAndRedirect(
                pending.deepLink,
                pending.id || String(pending.ts),
            );
        }
    } catch {
        // ignore
    }
}

// Re-registers existing pushers on open (silently) when push is already enabled,
// so installs made before a pusher-body change pick up the new flags.
async function resumePushIfEnabled(): Promise<void> {
    if (detectPlatform().notificationPermission !== "granted") return;
    try {
        const reg =
            await navigator.serviceWorker.getRegistration(SW_SCRIPT_URL);
        const sub = await reg?.pushManager.getSubscription();
        if (sub) await registerPush({ silent: true });
    } catch {
        // best effort
    }
}

async function ensureExistingAccountsCrypto(): Promise<void> {
    const accounts = await dbGetAll<PwaAccountRecord>("auth");
    let changed = false;
    for (const acc of accounts) {
        if (!acc.e2eeInitialized) {
            try {
                const status = await initAccountCrypto(
                    acc,
                    mxFetchForAccount(acc),
                );
                acc.e2eeInitialized = status.initialized;
                acc.e2eeVerified = status.verified;
                acc.hasBackupKey = status.hasBackupKey;
                acc.backupVersion = status.backupVersion;
                await dbPut("auth", acc);
                changed = true;
            } catch {
                // will retry next open
            }
        }
    }
    if (changed) {
        await refreshUI();
    }
}

window.addEventListener("DOMContentLoaded", async () => {
    clearBanner();
    const platform = detectPlatform();

    const copySetupBtn = document.getElementById("copy-setup-url-btn");
    if (copySetupBtn) {
        copySetupBtn.onclick = () => {
            navigator.clipboard
                ?.writeText(window.location.href)
                .catch(() => {});
            copySetupBtn.textContent = "Link Copied";
            setTimeout(() => {
                copySetupBtn.textContent = "Copy Setup Link";
            }, 2000);
        };
    }

    if (shouldGateBehindInstall(platform)) {
        await refreshUI();
        return;
    }

    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.addEventListener("message", (event) => {
            if (event.data && event.data.type === "OPEN_ZAM_DEEP_LINK") {
                void dbPut("meta", {
                    key: "pendingHandoff",
                    value: null,
                }).catch(() => {});
                showHandoffAndRedirect(
                    event.data.deepLink,
                    event.data.id || event.data.deepLink,
                );
            }
        });
    }

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            clearAppBadgeSafe();
            void checkPendingHandoff();
        }
    });
    window.addEventListener("focus", () => {
        void checkPendingHandoff();
    });
    window.addEventListener("pageshow", () => {
        void checkPendingHandoff();
    });

    clearAppBadgeSafe();
    void checkPendingHandoff();

    await loadConfig();
    await applyUrlPrefill();

    if ("serviceWorker" in navigator) {
        try {
            const reg = await navigator.serviceWorker.register(SW_SCRIPT_URL);
            void reg.update().catch(() => {});
        } catch {
            // ignore
        }
    }

    await handleOAuthCallback();
    await handleSsoCallback();

    const postAuthParams = new URLSearchParams(window.location.search);
    for (const authKey of [
        "code",
        "state",
        "error",
        "error_description",
        "iss",
        "loginToken",
        "sso_state",
    ]) {
        postAuthParams.delete(authKey);
    }
    const scrubbedSearch = postAuthParams.toString()
        ? "?" + postAuthParams.toString()
        : "";
    if (window.location.search !== scrubbedSearch) {
        window.history.replaceState(
            {},
            "",
            window.location.pathname + scrubbedSearch,
        );
    }

    const hsInput = document.getElementById(
        "homeserver-input",
    ) as HTMLInputElement | null;
    if (hsInput && hsInput.value) {
        void discoverLoginOptions(hsInput.value);
    }

    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    if (hsInput) {
        hsInput.oninput = () => {
            if (debounceTimer) clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                void discoverLoginOptions(hsInput.value);
            }, 450);
        };
    }

    const checkServerBtn = document.getElementById("check-server-btn");
    if (checkServerBtn && hsInput) {
        checkServerBtn.onclick = () => {
            void discoverLoginOptions(hsInput.value);
        };
    }

    const toggleAddBtn = document.getElementById("toggle-add-account-btn");
    if (toggleAddBtn) {
        toggleAddBtn.onclick = () => {
            addAccountExpanded = !addAccountExpanded;
            void refreshUI();
        };
    }

    // Verification tabs
    document.querySelectorAll("[data-verify-tab]").forEach((tab) => {
        (tab as HTMLElement).onclick = () => {
            document
                .querySelectorAll("[data-verify-tab]")
                .forEach((t) => t.classList.remove("active"));
            tab.classList.add("active");
            const mode = tab.getAttribute("data-verify-tab");
            document
                .getElementById("verify-pane-recovery")
                ?.classList.toggle("hidden", mode !== "recovery");
            document
                .getElementById("verify-pane-sas")
                ?.classList.toggle("hidden", mode !== "sas");
        };
    });

    const togglePassBtn = document.getElementById("toggle-passphrase-btn");
    if (togglePassBtn) {
        togglePassBtn.onclick = () => setPassphraseMode(!usePassphraseMode);
    }

    const verifyRecoveryForm = document.getElementById("verify-recovery-form");
    if (verifyRecoveryForm) {
        verifyRecoveryForm.onsubmit = (e) => void handleVerifyRecoverySubmit(e);
    }

    const startSasBtn = document.getElementById("start-sas-btn");
    if (startSasBtn) {
        startSasBtn.onclick = () => void handleStartSas();
    }

    const confirmSasBtn = document.getElementById(
        "sas-confirm-btn",
    ) as HTMLButtonElement | null;
    if (confirmSasBtn) {
        confirmSasBtn.onclick = async () => {
            if (!activeSasController) return;
            confirmSasBtn.disabled = true;
            try {
                await activeSasController.confirm();
            } catch (err) {
                const msg = err instanceof Error ? err.message : String(err);
                showBanner("error", msg);
                confirmSasBtn.disabled = false;
            }
        };
    }

    const cancelSasBtn = document.getElementById("sas-cancel-btn");
    if (cancelSasBtn) {
        cancelSasBtn.onclick = async () => {
            await activeSasController?.cancel();
            activeSasController = null;
            document
                .getElementById("start-sas-btn")
                ?.classList.remove("hidden");
            const sBtn = document.getElementById(
                "start-sas-btn",
            ) as HTMLButtonElement | null;
            if (sBtn) sBtn.disabled = false;
            document.getElementById("sas-confirm-btn")?.classList.add("hidden");
            cancelSasBtn.classList.add("hidden");
            document.getElementById("sas-emoji-grid")?.classList.add("hidden");
        };
    }

    const passwordForm = document.getElementById("login-password-form");
    if (passwordForm) passwordForm.onsubmit = (e) => void loginWithPassword(e);

    const tokenForm = document.getElementById("login-token-form");
    if (tokenForm) tokenForm.onsubmit = (e) => void loginWithToken(e);

    const enablePushBtn = document.getElementById("enable-push-btn");
    if (enablePushBtn) {
        enablePushBtn.onclick = () => void registerPush({ silent: false });
    }

    const testNotifBtn = document.getElementById("test-notif-btn");
    if (testNotifBtn) {
        testNotifBtn.onclick = async () => {
            if ("serviceWorker" in navigator) {
                const reg = await navigator.serviceWorker.ready;
                if (reg.active) {
                    reg.active.postMessage({ type: "TEST_NOTIFICATION" });
                }
            }
        };
    }

    const hideCheckbox = document.getElementById(
        "hide-body-checkbox",
    ) as HTMLInputElement | null;
    if (hideCheckbox) {
        hideCheckbox.onchange = async (e) => {
            const val = (e.target as HTMLInputElement).checked;
            await dbPut("meta", { key: "hideBody", value: val });
        };
    }

    const dismissBtn = document.getElementById("handoff-dismiss-btn");
    if (dismissBtn) {
        dismissBtn.onclick = () => {
            document.getElementById("handoff-card")?.classList.add("hidden");
            void dbPut("meta", { key: "pendingHandoff", value: null }).catch(
                () => {},
            );
            window.history.replaceState({}, "", window.location.pathname);
        };
    }

    await refreshUI();
    await checkPendingHandoff();
    void ensureExistingAccountsCrypto();
    void resumePushIfEnabled();
});
