const DEFAULT_VAPID_PUBLIC_KEY =
    "BHDunEhVBbl-lVD3ICUfxPlIavtUGZtlMQ5fGCgkstZ-bzyINux5N_SNpoO5apHAaPNf5NSBzBIcTBWdZY1trwI";
const DEFAULT_PUSH_GATEWAY_URL =
    "https://sygnal.crafty.moe/_matrix/push/v1/notify";
const DEFAULT_APP_ID = "moe.crafty.matrix.webpush";

let config = {
    pushGatewayUrl: DEFAULT_PUSH_GATEWAY_URL,
    vapidPublicKey: DEFAULT_VAPID_PUBLIC_KEY,
    appId: DEFAULT_APP_ID,
};

const DB_NAME = "zam-apns-pwa";
const DB_VERSION = 1;

function openDb() {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
        req.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains("auth")) {
                db.createObjectStore("auth", { keyPath: "userId" });
            }
            if (!db.objectStoreNames.contains("meta")) {
                db.createObjectStore("meta", { keyPath: "key" });
            }
        };
    });
}

async function dbPut(storeName, value) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readwrite");
        const store = tx.objectStore(storeName);
        const req = store.put(value);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
    });
}

async function dbGet(storeName, key) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readonly");
        const store = tx.objectStore(storeName);
        const req = store.get(key);
        req.onerror = () => reject(req.error);
        req.onsuccess = () =>
            resolve(req.result ? req.result.value || req.result : null);
    });
}

async function dbGetAll(storeName) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readonly");
        const store = tx.objectStore(storeName);
        const req = store.getAll();
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result || []);
    });
}

async function dbDelete(storeName, key) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readwrite");
        const store = tx.objectStore(storeName);
        const req = store.delete(key);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
    });
}

function generatePushTag() {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return btoa(String.fromCharCode(...arr))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

function generateRandomString(length) {
    const arr = new Uint8Array(length);
    crypto.getRandomValues(arr);
    return btoa(String.fromCharCode(...arr))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "")
        .slice(0, length);
}

function generateHex(length) {
    const arr = new Uint8Array(length / 2);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

function base64UrlEncode(buffer) {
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

function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
        .replace(/\-/g, "+")
        .replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

function showBanner(kind, text) {
    let banner = document.getElementById("feedback-banner");
    if (!banner) {
        banner = document.createElement("div");
        banner.id = "feedback-banner";
        banner.style.cssText =
            "padding:10px 16px; margin-bottom:12px; border-radius:8px; font-size:14px; display:flex; align-items:center; justify-content:space-between; box-sizing:border-box;";
        const container = document.querySelector(".container") || document.body;
        container.insertBefore(banner, container.firstChild);
    }
    banner.textContent = text;
    banner.className = `banner-${kind}`;
    if (kind === "error") {
        banner.style.background = "rgba(239, 68, 68, 0.15)";
        banner.style.color = "#ef4444";
        banner.style.border = "1px solid rgba(239, 68, 68, 0.3)";
    } else if (kind === "success") {
        banner.style.background = "rgba(34, 197, 94, 0.15)";
        banner.style.color = "#22c55e";
        banner.style.border = "1px solid rgba(34, 197, 94, 0.3)";
    } else {
        banner.style.background = "rgba(59, 130, 246, 0.15)";
        banner.style.color = "#3b82f6";
        banner.style.border = "1px solid rgba(59, 130, 246, 0.3)";
    }
    banner.classList.remove("hidden");
}

function clearBanner() {
    const banner = document.getElementById("feedback-banner");
    if (banner) {
        banner.classList.add("hidden");
    }
}

async function loadConfig() {
    try {
        const res = await fetch("./config.json");
        if (res.ok) {
            const json = await res.json();
            if (json.push_gateway_url)
                config.pushGatewayUrl = json.push_gateway_url;
            if (json.webpush_vapid_public_key)
                config.vapidPublicKey = json.webpush_vapid_public_key;
            if (json.webpush_app_id) config.appId = json.webpush_app_id;
        }
    } catch {}
}

async function applyUrlPrefill() {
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
        const hsInput = document.getElementById("homeserver-input");
        if (hsInput) hsInput.value = normalized;
    }

    if (userVal) {
        const userInput = document.getElementById("username-input");
        if (userInput) userInput.value = userVal.trim();
    }

    if (hideBodyVal !== null) {
        const hide = hideBodyVal === "1" || hideBodyVal === "true";
        const chk = document.getElementById("hide-body-checkbox");
        if (chk) chk.checked = hide;
        await dbPut("meta", { key: "hideBody", value: hide });
    }

    if (gatewayVal) {
        try {
            const u = new URL(gatewayVal);
            if (u.protocol === "https:") {
                config.pushGatewayUrl = gatewayVal;
            }
        } catch {}
    }

    // Scrub hash and prefill params while preserving OAuth/SSO/handoff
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
    ];
    for (const k of preservedKeys) {
        if (searchParams.has(k)) {
            keepSearch.set(k, searchParams.get(k));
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

async function resolveHomeserver(input) {
    let trimmed = input.trim().replace(/\/+$/, "");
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
            {
                signal: controller.signal,
            },
        );
        clearTimeout(timer);
        if (wellKnownRes.ok) {
            const json = await wellKnownRes.json();
            const baseUrl = json.m?.homeserver?.base_url;
            if (
                baseUrl &&
                (baseUrl.startsWith("https://") ||
                    baseUrl.startsWith("http://"))
            ) {
                const cleanBase = baseUrl.replace(/\/+$/, "");
                const vController = new AbortController();
                const vTimer = setTimeout(() => vController.abort(), 3000);
                try {
                    const vRes = await fetch(
                        `${cleanBase}/_matrix/client/versions`,
                        {
                            signal: vController.signal,
                        },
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

function isLocalhost(urlStr) {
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

async function discoverLoginOptions(input) {
    const serverStatus = document.getElementById("server-status");
    if (!input || !input.trim()) {
        serverStatus.textContent = "";
        return null;
    }

    serverStatus.textContent = "Checking server...";
    let baseUrl = "";
    try {
        baseUrl = await resolveHomeserver(input);
        serverStatus.textContent = `Connected to ${baseUrl}`;
        serverStatus.style.color = "#22c55e";
    } catch (err) {
        serverStatus.textContent = `Server connection failed: ${err.message}`;
        serverStatus.style.color = "#ef4444";
        return null;
    }

    let authMetadata = null;
    let loginFlows = null;

    try {
        const [metaRes, loginRes] = await Promise.all([
            fetch(`${baseUrl}/_matrix/client/v1/auth_metadata`).catch(
                () => null,
            ),
            fetch(`${baseUrl}/_matrix/client/v3/login`).catch(() => null),
        ]);

        if (metaRes && metaRes.ok) {
            const doc = await metaRes.json();
            if (
                doc &&
                typeof doc.issuer === "string" &&
                typeof doc.authorization_endpoint === "string" &&
                typeof doc.token_endpoint === "string" &&
                typeof doc.registration_endpoint === "string" &&
                Array.isArray(doc.grant_types_supported) &&
                doc.grant_types_supported.includes("authorization_code")
            ) {
                const isValidEndpoint = (e) =>
                    e.startsWith("https://") || isLocalhost(e);
                if (
                    isValidEndpoint(doc.issuer) &&
                    isValidEndpoint(doc.authorization_endpoint) &&
                    isValidEndpoint(doc.token_endpoint) &&
                    isValidEndpoint(doc.registration_endpoint)
                ) {
                    authMetadata = doc;
                }
            }
        }

        if (loginRes && loginRes.ok) {
            const doc = await loginRes.json();
            if (doc && Array.isArray(doc.flows)) {
                loginFlows = doc.flows;
            }
        }
    } catch {}

    const oauthSection = document.getElementById("login-oauth-section");
    const ssoSection = document.getElementById("login-sso-section");
    const ssoProvidersContainer = document.getElementById(
        "login-sso-providers",
    );
    const passwordForm = document.getElementById("login-password-form");
    const divider = document.getElementById("login-divider");

    let hasPassword = false;
    let ssoInfo = null;

    if (loginFlows) {
        hasPassword = loginFlows.some((f) => f.type === "m.login.password");
        const ssoFlow =
            loginFlows.find((f) => f.type === "m.login.sso") ||
            loginFlows.find((f) => f.type === "m.login.cas");
        if (ssoFlow) {
            const providers = [];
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

    if (authMetadata) {
        oauthSection.classList.remove("hidden");
        const btn = document.getElementById("login-oauth-btn");
        if (btn) btn.onclick = () => beginOAuthLogin(baseUrl, authMetadata);
    } else {
        oauthSection.classList.add("hidden");
    }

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
                pBtn.onclick = () =>
                    beginSsoLogin(baseUrl, ssoInfo.loginType, p.id);
                ssoProvidersContainer.appendChild(pBtn);
            }
        } else {
            const pBtn = document.createElement("button");
            pBtn.type = "button";
            pBtn.className = "btn primary full";
            pBtn.textContent = "Sign in with SSO";
            pBtn.onclick = () => beginSsoLogin(baseUrl, ssoInfo.loginType);
            ssoProvidersContainer.appendChild(pBtn);
        }
    } else {
        ssoSection.classList.add("hidden");
    }

    if (hasPassword || (!authMetadata && !ssoInfo)) {
        passwordForm.classList.remove("hidden");
    } else {
        passwordForm.classList.add("hidden");
    }

    const hasAuthMethod = !!authMetadata || !!ssoInfo;
    const hasPasswordMethod = hasPassword || (!authMetadata && !ssoInfo);

    if (hasAuthMethod && hasPasswordMethod) {
        divider.classList.remove("hidden");
    } else {
        divider.classList.add("hidden");
    }

    return { baseUrl, authMetadata, ssoInfo, hasPassword };
}

function getRedirectUri() {
    return window.location.origin + window.location.pathname;
}

function getClientsCache() {
    try {
        const raw = localStorage.getItem("zam_pwa_oauth_clients");
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

function setClientsCache(cache) {
    try {
        localStorage.setItem("zam_pwa_oauth_clients", JSON.stringify(cache));
    } catch {}
}

async function beginOAuthLogin(baseUrl, metadata) {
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
                document
                    .getElementById("login-oauth-section")
                    .classList.add("hidden");
                return;
            }
            const regJson = await regRes.json();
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
            showBanner("error", `OAuth registration error: ${err.message}`);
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
    } catch {}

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

async function handleOAuthCallback() {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");
    const err = params.get("error");
    const errDesc = params.get("error_description");
    const iss = params.get("iss");

    if (!code && !err && !state) return;

    const rawPending = localStorage.getItem("zam_pwa_oauth_pending");
    if (!rawPending) return;

    let pending = null;
    try {
        pending = JSON.parse(rawPending);
    } catch {}

    try {
        localStorage.removeItem("zam_pwa_oauth_pending");
    } catch {}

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
            code: code,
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

        const tokenJson = await tokenRes.json();
        const accessToken = tokenJson.access_token;
        const refreshToken = tokenJson.refresh_token || null;
        const expiresIn = tokenJson.expires_in;
        const accessTokenExpiresAt =
            typeof expiresIn === "number"
                ? requestStart + expiresIn * 1000
                : null;

        const whoamiRes = await fetch(
            `${pending.baseUrl}/_matrix/client/v3/account/whoami`,
            {
                headers: { Authorization: `Bearer ${accessToken}` },
            },
        );

        if (!whoamiRes.ok) {
            showBanner(
                "error",
                "Failed to verify account identity from whoami.",
            );
            return;
        }

        const whoamiJson = await whoamiRes.json();
        const userId = whoamiJson.user_id;
        const deviceId = whoamiJson.device_id || pending.deviceId;
        const pushTag = generatePushTag();

        const account = {
            userId,
            homeserverUrl: pending.baseUrl,
            accessToken,
            refreshToken,
            accessTokenExpiresAt,
            deviceId,
            pushTag,
            oauth: {
                clientId: pending.clientId,
                issuer: pending.issuer,
                tokenEndpoint: pending.metadata.token_endpoint,
                revocationEndpoint:
                    pending.metadata.revocation_endpoint || null,
            },
        };

        await dbPut("auth", account);
        showBanner("success", `Successfully signed in as ${userId} via OAuth!`);
        refreshUI();

        if (Notification.permission === "granted") {
            registerPush({ silent: true });
        }
    } catch (e) {
        showBanner("error", `OAuth callback error: ${e.message}`);
    }
}

function beginSsoLogin(baseUrl, loginType, idpId) {
    const state = generateHex(32);
    const pending = {
        state,
        baseUrl,
        createdAt: Date.now(),
    };
    try {
        localStorage.setItem("zam_pwa_sso_pending", JSON.stringify(pending));
    } catch {}

    const redirectUri = getRedirectUri();
    const suffix = idpId ? `/${encodeURIComponent(idpId)}` : "";
    const ssoUrl = `${baseUrl}/_matrix/client/v3/login/${loginType}/redirect${suffix}?redirectUrl=${encodeURIComponent(redirectUri + "?sso_state=" + state)}`;
    window.location.assign(ssoUrl);
}

async function handleSsoCallback() {
    const params = new URLSearchParams(window.location.search);
    const ssoState = params.get("sso_state");
    const loginToken = params.get("loginToken");

    if (!ssoState && !loginToken) return;

    const rawPending = localStorage.getItem("zam_pwa_sso_pending");
    if (!rawPending) return;

    let pending = null;
    try {
        pending = JSON.parse(rawPending);
    } catch {}

    try {
        localStorage.removeItem("zam_pwa_sso_pending");
    } catch {}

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

        const json = await res.json();
        const userId = json.user_id;
        const accessToken = json.access_token;
        const deviceId = json.device_id || "ZAM_PWA";
        const pushTag = generatePushTag();

        const account = {
            userId,
            homeserverUrl: pending.baseUrl,
            accessToken,
            deviceId,
            pushTag,
        };

        await dbPut("auth", account);
        showBanner("success", `Successfully signed in as ${userId} via SSO!`);
        refreshUI();

        if (Notification.permission === "granted") {
            registerPush({ silent: true });
        }
    } catch (e) {
        showBanner("error", `SSO callback error: ${e.message}`);
    }
}

async function refreshUI() {
    const statusPill = document.getElementById("status-pill");
    const pushStatusText = document.getElementById("push-status-text");
    const accountsList = document.getElementById("accounts-list");

    let swReg = null;
    if ("serviceWorker" in navigator) {
        swReg = await navigator.serviceWorker.getRegistration();
    }

    const perm = Notification.permission;
    const accounts = await dbGetAll("auth");

    if (perm === "granted" && accounts.length > 0 && swReg) {
        statusPill.textContent = "Active";
        statusPill.className = "status-pill active";
        pushStatusText.textContent = `Notifications active for ${accounts.length} account(s).`;
    } else {
        statusPill.textContent = "Setup needed";
        statusPill.className = "status-pill setup";
        pushStatusText.textContent = `Permission: ${perm} | Accounts: ${accounts.length} | SW: ${swReg ? "Ready" : "None"}`;
    }

    accountsList.innerHTML = "";
    if (accounts.length === 0) {
        const emptyDiv = document.createElement("div");
        emptyDiv.style.cssText =
            "font-size:13px; color:var(--text-muted); font-style:italic;";
        emptyDiv.textContent = "No accounts signed in yet.";
        accountsList.appendChild(emptyDiv);
    } else {
        for (const acc of accounts) {
            const div = document.createElement("div");
            div.className = "account-item";

            const info = document.createElement("div");
            info.className = "account-info";

            const idSpan = document.createElement("span");
            idSpan.className = "account-id";
            idSpan.textContent = acc.userId;

            const hsSpan = document.createElement("span");
            hsSpan.className = "account-hs";
            hsSpan.textContent = `${acc.homeserverUrl} (Device: ${acc.deviceId})`;

            info.appendChild(idSpan);
            info.appendChild(hsSpan);

            const btn = document.createElement("button");
            btn.className = "btn danger";
            btn.style.cssText = "padding:4px 8px; font-size:12px;";
            btn.textContent = "Sign Out";
            btn.onclick = () => signOutAccount(acc.userId);

            div.appendChild(info);
            div.appendChild(btn);
            accountsList.appendChild(div);
        }
    }

    const hideBody = await dbGet("meta", "hideBody");
    const hideCheckbox = document.getElementById("hide-body-checkbox");
    if (hideCheckbox) hideCheckbox.checked = !!hideBody;
}

async function registerPush({ silent = false } = {}) {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        if (!silent)
            showBanner("error", "Web Push is not supported in this browser.");
        return;
    }

    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
        if (!silent)
            showBanner("error", "Notification permission was not granted.");
        refreshUI();
        return;
    }

    let reg = await navigator.serviceWorker.getRegistration();
    if (!reg) {
        reg = await navigator.serviceWorker.register("./sw.js");
    }
    await navigator.serviceWorker.ready;

    let subscription = await reg.pushManager.getSubscription();
    if (!subscription) {
        const vapidKeyBytesArr = urlBase64ToUint8Array(config.vapidPublicKey);
        subscription = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: vapidKeyBytesArr,
        });
    }

    const subJson = subscription.toJSON();
    const endpoint = subJson.endpoint;
    const p256dh = subJson.keys ? subJson.keys.p256dh : "";
    const authKey = subJson.keys ? subJson.keys.auth : "";

    const accounts = await dbGetAll("auth");
    if (accounts.length === 0) {
        if (!silent)
            showBanner(
                "error",
                "Please sign in with at least one Matrix account first.",
            );
        refreshUI();
        return;
    }

    for (const acc of accounts) {
        if (!acc.pushTag) {
            acc.pushTag = generatePushTag();
            await dbPut("auth", acc);
        }

        const pusherUrl = `${acc.homeserverUrl.replace(/\/+$/, "")}/_matrix/client/v3/pushers/set`;
        const pusherBody = {
            pushkey: p256dh,
            kind: "http",
            app_id: config.appId,
            app_display_name: "Zam Push",
            device_display_name: `Zam Push (${acc.deviceId})`,
            lang: navigator.language || "en",
            append: true,
            data: {
                url: config.pushGatewayUrl,
                format: "event_id_only",
                endpoint: endpoint,
                auth: authKey,
                default_payload: { zam_tag: acc.pushTag },
            },
        };

        try {
            const res = await fetch(pusherUrl, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${acc.accessToken}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(pusherBody),
            });
            if (res.ok) {
                acc.pushkey = p256dh;
                await dbPut("auth", acc);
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

    if (!silent)
        showBanner(
            "success",
            "Push successfully enabled and registered with all accounts!",
        );
    refreshUI();
}

async function signOutAccount(userId) {
    const accounts = await dbGetAll("auth");
    const acc = accounts.find((a) => a.userId === userId);
    if (acc) {
        const sub = await (
            await navigator.serviceWorker?.getRegistration()
        )?.pushManager?.getSubscription();
        const pushkey = sub?.toJSON()?.keys?.p256dh || acc.pushkey || "";
        if (pushkey) {
            try {
                const pusherUrl = `${acc.homeserverUrl.replace(/\/+$/, "")}/_matrix/client/v3/pushers/set`;
                await fetch(pusherUrl, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${acc.accessToken}`,
                        "Content-Type": "application/json",
                    },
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
            } catch {}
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
            } catch {}
        } else {
            try {
                const logoutUrl = `${acc.homeserverUrl.replace(/\/+$/, "")}/_matrix/client/v3/logout`;
                await fetch(logoutUrl, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${acc.accessToken}`,
                    },
                });
            } catch {}
        }
    }

    await dbDelete("auth", userId);
    const remaining = await dbGetAll("auth");
    if (remaining.length === 0) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
            const sub = await reg.pushManager.getSubscription();
            if (sub) await sub.unsubscribe();
        }
    }
    showBanner("info", `Signed out account ${userId}.`);
    refreshUI();
}

async function loginWithPassword(e) {
    if (e) e.preventDefault();
    const inputVal = document.getElementById("homeserver-input").value;
    let hs = "";
    try {
        hs = await resolveHomeserver(inputVal);
    } catch (err) {
        showBanner("error", `Homeserver error: ${err.message}`);
        return;
    }

    const username = document.getElementById("username-input").value.trim();
    const password = document.getElementById("password-input").value;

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
                password: password,
                initial_device_display_name: "Zam Push",
            }),
        });

        if (!res.ok) {
            const errText = await res.text();
            showBanner("error", `Login failed: ${errText}`);
            return;
        }

        const json = await res.json();
        const userId = json.user_id;
        const accessToken = json.access_token;
        const deviceId = json.device_id || "ZAM_PWA";
        const pushTag = generatePushTag();

        await dbPut("auth", {
            userId,
            homeserverUrl: hs,
            accessToken,
            deviceId,
            pushTag,
        });

        document.getElementById("password-input").value = "";
        document.getElementById("username-input").value = "";
        showBanner("success", `Successfully signed in as ${userId}!`);
        refreshUI();

        if (Notification.permission === "granted") {
            registerPush({ silent: true });
        }
    } catch (err) {
        showBanner("error", `Login error: ${err.message}`);
    }
}

async function loginWithToken(e) {
    if (e) e.preventDefault();
    const inputVal = document.getElementById("homeserver-input").value;
    let hs = "";
    try {
        hs = await resolveHomeserver(inputVal);
    } catch (err) {
        showBanner("error", `Homeserver error: ${err.message}`);
        return;
    }

    const token = document.getElementById("token-input").value.trim();
    const deviceIdInput = document
        .getElementById("device-id-input")
        .value.trim();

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

        const json = await res.json();
        const userId = json.user_id;
        const deviceId = json.device_id || deviceIdInput || "ZAM_PWA";
        const pushTag = generatePushTag();

        await dbPut("auth", {
            userId,
            homeserverUrl: hs,
            accessToken: token,
            deviceId,
            pushTag,
        });

        document.getElementById("token-input").value = "";
        document.getElementById("device-id-input").value = "";
        showBanner("success", `Successfully signed in as ${userId}!`);
        refreshUI();

        if (Notification.permission === "granted") {
            registerPush({ silent: true });
        }
    } catch (err) {
        showBanner("error", `Token login error: ${err.message}`);
    }
}

function buildZamDeepLink({ roomId, eventId, userId, tag, isCall }) {
    const params = new URLSearchParams();
    if (roomId) params.set("room", roomId);
    if (eventId) params.set("event", eventId);
    if (userId) params.set("account", userId);
    if (tag) params.set("tag", tag);
    if (isCall) params.set("call", "1");
    return "moe.crafty.matrix://open?" + params.toString();
}

async function handleHandoff() {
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
        params.has("call");

    if (hasAny) {
        const handoffCard = document.getElementById("handoff-card");
        const handoffBtn = document.getElementById("handoff-btn");
        if (handoffCard) handoffCard.classList.remove("hidden");

        const deepLink = buildZamDeepLink({
            roomId,
            eventId,
            userId,
            tag,
            isCall,
        });
        if (handoffBtn) handoffBtn.href = deepLink;
        window.location.href = deepLink;
    }
}

function checkIosBanner() {
    const isIos =
        /iP(hone|ad|od)/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isStandalone =
        navigator.standalone === true ||
        matchMedia("(display-mode: standalone)").matches;
    if (isIos && !isStandalone) {
        const banner = document.getElementById("ios-install-banner");
        if (banner) banner.classList.remove("hidden");
    }
}

window.addEventListener("DOMContentLoaded", async () => {
    await loadConfig();
    await applyUrlPrefill();

    if ("serviceWorker" in navigator) {
        try {
            await navigator.serviceWorker.register("./sw.js");
        } catch {}
    }

    await handleOAuthCallback();
    await handleSsoCallback();

    const hsInput = document.getElementById("homeserver-input");
    if (hsInput && hsInput.value) {
        discoverLoginOptions(hsInput.value);
    }

    let debounceTimer = null;
    if (hsInput) {
        hsInput.oninput = () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                discoverLoginOptions(hsInput.value);
            }, 450);
        };
    }

    const checkServerBtn = document.getElementById("check-server-btn");
    if (checkServerBtn && hsInput) {
        checkServerBtn.onclick = () => {
            discoverLoginOptions(hsInput.value);
        };
    }

    await refreshUI();
    await handleHandoff();
    checkIosBanner();

    // Tabs
    document.querySelectorAll(".tab").forEach((tab) => {
        tab.onclick = () => {
            document
                .querySelectorAll(".tab")
                .forEach((t) => t.classList.remove("active"));
            tab.classList.add("active");
            const mode = tab.getAttribute("data-tab");
            if (mode === "password") {
                document
                    .getElementById("pane-password")
                    .classList.remove("hidden");
                document.getElementById("pane-token").classList.add("hidden");
            } else {
                document
                    .getElementById("pane-password")
                    .classList.add("hidden");
                document
                    .getElementById("pane-token")
                    .classList.remove("hidden");
            }
        };
    });

    const passwordForm = document.getElementById("login-password-form");
    if (passwordForm) passwordForm.onsubmit = loginWithPassword;

    const tokenForm = document.getElementById("login-token-form");
    if (tokenForm) tokenForm.onsubmit = loginWithToken;

    const enablePushBtn = document.getElementById("enable-push-btn");
    if (enablePushBtn)
        enablePushBtn.onclick = () => registerPush({ silent: false });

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

    const hideCheckbox = document.getElementById("hide-body-checkbox");
    if (hideCheckbox) {
        hideCheckbox.onchange = async (e) => {
            const val = e.target.checked;
            await dbPut("meta", { key: "hideBody", value: val });
        };
    }

    const dismissBtn = document.getElementById("handoff-dismiss-btn");
    if (dismissBtn) {
        dismissBtn.onclick = () => {
            const handoffCard = document.getElementById("handoff-card");
            if (handoffCard) handoffCard.classList.add("hidden");
            window.history.replaceState({}, "", window.location.pathname);
        };
    }

    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.addEventListener("message", (event) => {
            if (event.data && event.data.type === "OPEN_ZAM_DEEP_LINK") {
                const handoffCard = document.getElementById("handoff-card");
                const handoffBtn = document.getElementById("handoff-btn");
                if (handoffCard) handoffCard.classList.remove("hidden");
                if (handoffBtn) handoffBtn.href = event.data.deepLink;
                window.location.href = event.data.deepLink;
            }
        });
    }
});
