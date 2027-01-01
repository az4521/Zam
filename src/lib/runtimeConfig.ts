// Deployment settings read at runtime from `/config.json`, so one static build
// can be served by anyone on their own domain (the Element Web model). Every
// key is optional; a missing file or key keeps the built-in default, so the
// official deployment (which ships no config.json) behaves exactly as before.
//
// Only the web/PWA build reads the file. Electron, Android and iOS ship their
// own copy of the build and keep their build-time settings.
//
// See SELF_HOSTING.md for the key reference.

import { Capacitor } from "@capacitor/core";
import {
    parseAppearanceDefaults,
    type AppearanceDefaults,
} from "./appearanceDefaults";
import { parseHomeLinks, type HomeLink } from "./homeLinks";
import { parseSettingDefaults, type SettingDefaults } from "./settingDefaults";

export interface RuntimeConfig {
    /** Homeserver pre-filled on the login screen. */
    defaultHomeserver?: string;
    /** Pin sign-in and registration to `defaultHomeserver`. */
    disableCustomHomeserver?: boolean;
    /** Leave registration off the login screen. */
    disableRegistration?: boolean;
    /** Leave out everything about other homeservers. */
    disableFederation?: boolean;
    /** Sygnal notify endpoint web push pushers are registered against. */
    pushGatewayUrl?: string;
    /** VAPID public key; null turns web push off. */
    webPushVapidPublicKey?: string | null;
    /** app_id of the Sygnal `webpush` app. */
    webPushAppId?: string;
    /** Whether the web build checks GitHub for a newer release. */
    updateCheck?: boolean;
    /** KLIPY API key for the GIF picker. */
    klipyApiKey?: string;
    /** Tenor API key for the GIF picker; null turns Tenor off. */
    tenorApiKey?: string | null;
    /** Telegram sticker proxy base URL; null turns the proxy off. */
    telegramProxyUrl?: string | null;
    /** Discord link refresh service URL; null turns it off. */
    discordRefreshUrl?: string | null;
    /** Shared key sent to both of those services. */
    serviceKey?: string;
    /** Appearance for users who have not chosen their own. */
    appearance?: AppearanceDefaults;
    /** Other settings, likewise. */
    settings?: SettingDefaults;
    /** Links shown on the home page. */
    homeLinks?: HomeLink[];
}

const CACHE_KEY = "zam_runtime_config";
const CONFIG_PATH = "/config.json";
/** How long a first boot (nothing cached) waits for the file. */
const FIRST_LOAD_TIMEOUT_MS = 4000;

function httpUrl(value: unknown): string | undefined {
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    try {
        const url = new URL(trimmed);
        if (url.protocol !== "https:" && url.protocol !== "http:")
            return undefined;
        return trimmed.replace(/\/+$/, "");
    } catch {
        return undefined;
    }
}

/** A service URL: "", "off", null or false turn the service off. */
function serviceUrl(value: unknown): string | null | undefined {
    if (value === null || value === false) return null;
    if (typeof value === "string" && /^(off)?$/i.test(value.trim()))
        return null;
    return httpUrl(value);
}

function token(value: unknown, pattern: RegExp): string | undefined {
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    return pattern.test(trimmed) ? trimmed : undefined;
}

/**
 * Validates the raw JSON. Unknown keys, wrong types and malformed values are
 * dropped (that key keeps its default) rather than failing the whole file.
 */
export function parseRuntimeConfig(raw: unknown): RuntimeConfig {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const r = raw as Record<string, unknown>;
    const out: RuntimeConfig = {};

    const homeserver = httpUrl(r.default_homeserver);
    if (homeserver) out.defaultHomeserver = homeserver;
    // Locking needs a server to lock to.
    if (r.disable_custom_homeserver === true && homeserver)
        out.disableCustomHomeserver = true;
    if (r.disable_registration === true) out.disableRegistration = true;
    if (r.disable_federation === true) out.disableFederation = true;

    const gateway = httpUrl(r.push_gateway_url);
    if (gateway) out.pushGatewayUrl = gateway;

    const vapid = r.webpush_vapid_public_key;
    if (vapid === null || vapid === "" || vapid === false) {
        out.webPushVapidPublicKey = null;
    } else {
        const key = token(vapid, /^[A-Za-z0-9_-]{40,200}={0,2}$/);
        if (key) out.webPushVapidPublicKey = key;
    }

    const appId = token(r.webpush_app_id, /^[A-Za-z0-9._-]{1,64}$/);
    if (appId) out.webPushAppId = appId;

    if (typeof r.update_check === "boolean") out.updateCheck = r.update_check;

    const klipy = token(r.klipy_api_key, /^[A-Za-z0-9_-]{1,128}$/);
    if (klipy) out.klipyApiKey = klipy;
    const tenor = r.tenor_api_key;
    if (
        tenor === null ||
        tenor === false ||
        (typeof tenor === "string" && /^(off)?$/i.test(tenor.trim()))
    ) {
        out.tenorApiKey = null;
    } else {
        const key = token(tenor, /^[A-Za-z0-9_-]{1,128}$/);
        if (key) out.tenorApiKey = key;
    }

    const tg = serviceUrl(r.telegram_proxy_url);
    if (tg !== undefined) out.telegramProxyUrl = tg;
    const discord = serviceUrl(r.discord_refresh_url);
    if (discord !== undefined) out.discordRefreshUrl = discord;
    const serviceKey = token(r.service_key, /^[\x21-\x7e]{1,256}$/);
    if (serviceKey) out.serviceKey = serviceKey;

    const appearance = parseAppearanceDefaults(r.appearance);
    if (Object.keys(appearance).length > 0) out.appearance = appearance;
    const settings = parseSettingDefaults(r.default_settings);
    if (Object.keys(settings).length > 0) out.settings = settings;

    const homeLinks = parseHomeLinks(r.home_links);
    if (homeLinks.length > 0) out.homeLinks = homeLinks;

    return out;
}

let current: RuntimeConfig = {};

/** The settings in effect. Empty (all defaults) until loaded. */
export function runtimeConfig(): RuntimeConfig {
    return current;
}

/** Test hook: replace the settings in effect. */
export function setRuntimeConfig(config: RuntimeConfig): void {
    current = config;
}

/** Whether this runtime reads config.json (web and PWA only). */
export function readsRuntimeConfig(): boolean {
    if (typeof window === "undefined") return false;
    if (Capacitor.isNativePlatform()) return false;
    if (window.desktop !== undefined) return false;
    if (/electron/i.test(navigator.userAgent)) return false;
    return true;
}

function readCache(): unknown {
    try {
        const raw = localStorage.getItem(CACHE_KEY);
        return raw === null ? undefined : JSON.parse(raw);
    } catch {
        return undefined;
    }
}

function writeCache(raw: unknown): void {
    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(raw));
    } catch {
        // private mode / quota: the next boot fetches again
    }
}

/**
 * Fetches config.json. Resolves to the parsed JSON, `{}` when the server has
 * no such file (or answers with something that is not JSON, such as an SPA
 * fallback page), and undefined when the request itself failed (offline).
 */
export async function fetchRuntimeConfig(
    fetchFn: typeof fetch = (...args) => fetch(...args),
    timeoutMs = FIRST_LOAD_TIMEOUT_MS,
): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetchFn(CONFIG_PATH, {
            cache: "no-cache",
            signal: controller.signal,
        });
        if (!res.ok) return {};
        try {
            return await res.json();
        } catch {
            return {};
        }
    } catch {
        return undefined;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Loads the settings at boot, before any app module reads them. With a copy
 * cached by an earlier visit, that copy applies at once and the file is
 * refreshed in the background (an edit applies from the next load), so boot
 * never waits on it. A first visit waits for the file, up to a few seconds.
 */
export async function loadRuntimeConfig(
    fetchFn?: typeof fetch,
): Promise<RuntimeConfig> {
    if (!readsRuntimeConfig()) return current;
    const cached = readCache();
    const refresh = fetchRuntimeConfig(fetchFn).then((raw) => {
        if (raw === undefined) return undefined;
        writeCache(raw);
        return raw;
    });
    if (cached !== undefined) {
        current = parseRuntimeConfig(cached);
        void refresh;
        return current;
    }
    current = parseRuntimeConfig(await refresh);
    return current;
}
