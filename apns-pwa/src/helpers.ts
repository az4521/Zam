export interface PlatformInfo {
    isIos: boolean;
    isStandalone: boolean;
    isIosSafari: boolean;
    supportsWebPush: boolean;
    notificationPermission: NotificationPermission | "unsupported";
}

export function detectPlatform(
    nav?: {
        userAgent?: string;
        platform?: string;
        maxTouchPoints?: number;
        standalone?: boolean;
        serviceWorker?: unknown;
    } | null,
    matchMediaFn?: ((query: string) => { matches: boolean }) | null,
    globals?: {
        Notification?: { permission?: NotificationPermission } | undefined;
        PushManager?: unknown;
    },
): PlatformInfo {
    const n =
        nav !== undefined
            ? nav
            : typeof navigator !== "undefined"
              ? (navigator as {
                    userAgent?: string;
                    platform?: string;
                    maxTouchPoints?: number;
                    standalone?: boolean;
                    serviceWorker?: unknown;
                })
              : null;
    const ua = n?.userAgent ?? "";
    const platform = n?.platform ?? "";
    const maxTouchPoints =
        typeof n?.maxTouchPoints === "number" ? n.maxTouchPoints : 0;

    const isIos =
        /iP(hone|ad|od)/.test(ua) ||
        (platform === "MacIntel" && maxTouchPoints > 1);

    const mm =
        matchMediaFn !== undefined
            ? matchMediaFn
            : typeof matchMedia === "function"
              ? matchMedia
              : null;
    let displayStandalone = false;
    try {
        displayStandalone = Boolean(mm?.("(display-mode: standalone)").matches);
    } catch {
        displayStandalone = false;
    }
    const isStandalone = n?.standalone === true || displayStandalone;

    const isIosSafari =
        isIos &&
        /Safari/i.test(ua) &&
        !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(ua);

    const hasNotification =
        globals !== undefined
            ? globals.Notification !== undefined
            : typeof Notification !== "undefined";
    const hasPushManager =
        globals !== undefined
            ? globals.PushManager !== undefined
            : typeof PushManager !== "undefined";
    const hasSw = Boolean(n && "serviceWorker" in n && n.serviceWorker);

    let notificationPermission: NotificationPermission | "unsupported" =
        "unsupported";
    if (hasNotification) {
        try {
            const perm =
                globals !== undefined
                    ? globals.Notification?.permission
                    : Notification.permission;
            if (perm === "granted" || perm === "denied" || perm === "default") {
                notificationPermission = perm;
            }
        } catch {
            notificationPermission = "unsupported";
        }
    }

    return {
        isIos,
        isStandalone,
        isIosSafari,
        supportsWebPush: hasSw && hasPushManager && hasNotification,
        notificationPermission,
    };
}

export function shouldGateBehindInstall(platform: PlatformInfo): boolean {
    return platform.isIos && !platform.isStandalone;
}

export function extractWellKnownBaseUrl(json: unknown): string | null {
    if (!json || typeof json !== "object") return null;
    const rec = json as Record<string, unknown>;
    const hs = rec["m.homeserver"];
    if (!hs || typeof hs !== "object") return null;
    const baseUrl = (hs as Record<string, unknown>).base_url;
    if (typeof baseUrl !== "string") return null;
    const trimmed = baseUrl.trim().replace(/\/+$/, "");
    if (!trimmed.startsWith("https://") && !trimmed.startsWith("http://")) {
        return null;
    }
    return trimmed;
}

export function normalizeRedirectUri(origin: string, pathname: string): string {
    let cleanPath = pathname || "/";
    if (cleanPath.endsWith("/index.html")) {
        cleanPath = cleanPath.slice(0, -"index.html".length);
    }
    if (!cleanPath.startsWith("/")) {
        cleanPath = "/" + cleanPath;
    }
    return `${origin.replace(/\/+$/, "")}${cleanPath}`;
}

export interface UnwrappedWebPush {
    kind: "clear" | "badge" | "alert" | "ignore";
    eventId: string | null;
    roomId: string | null;
    unread: number | null;
    zamTag: string | null;
    message: string | null;
    raw: Record<string, unknown>;
}

export function classifyWebPushPayload(rawJson: unknown): UnwrappedWebPush {
    if (!rawJson || typeof rawJson !== "object") {
        return {
            kind: "ignore",
            eventId: null,
            roomId: null,
            unread: null,
            zamTag: null,
            message: null,
            raw: {},
        };
    }

    const root = rawJson as Record<string, unknown>;
    let data: Record<string, unknown>;
    if (root.notification && typeof root.notification === "object") {
        data = { ...(root.notification as Record<string, unknown>) };
    } else if (root.data && typeof root.data === "object") {
        data = { ...(root.data as Record<string, unknown>) };
    } else {
        data = { ...root };
    }

    const extractTag = (obj: unknown): string | null => {
        if (!obj || typeof obj !== "object") return null;
        const r = obj as Record<string, unknown>;
        if (typeof r.zam_tag === "string" && r.zam_tag) return r.zam_tag;
        if (typeof r.zam_account === "string" && r.zam_account) {
            return r.zam_account;
        }
        return null;
    };

    let zamTag =
        extractTag(data) ??
        extractTag(data.default_payload) ??
        extractTag(root) ??
        extractTag(root.default_payload);

    if (!zamTag && Array.isArray(data.devices)) {
        for (const dev of data.devices) {
            if (dev && typeof dev === "object") {
                const devData = (dev as Record<string, unknown>).data;
                if (devData && typeof devData === "object") {
                    zamTag = extractTag(
                        (devData as Record<string, unknown>).default_payload,
                    );
                    if (zamTag) break;
                }
            }
        }
    }

    const eventId =
        typeof data.event_id === "string" && data.event_id
            ? data.event_id
            : null;
    const roomId =
        typeof data.room_id === "string" && data.room_id ? data.room_id : null;
    const message =
        typeof data.message === "string" && data.message ? data.message : null;

    let unread: number | null = null;
    if (typeof data.unread === "number" && Number.isFinite(data.unread)) {
        unread = data.unread;
    } else if (data.counts && typeof data.counts === "object") {
        const c = (data.counts as Record<string, unknown>).unread;
        if (typeof c === "number" && Number.isFinite(c)) {
            unread = c;
        }
    }

    let kind: UnwrappedWebPush["kind"] = "ignore";
    if (!eventId && unread === 0) {
        kind = "clear";
    } else if (!eventId && unread !== null && unread > 0) {
        kind = "badge";
    } else if (eventId || message) {
        kind = "alert";
    }

    return {
        kind,
        eventId,
        roomId,
        unread,
        zamTag,
        message,
        raw: data,
    };
}

export interface WebPushPusherOptions {
    p256dh: string;
    appId: string;
    deviceId: string;
    lang?: string;
    pushGatewayUrl: string;
    endpoint: string;
    authKey: string;
    pushTag: string;
}

export function buildWebPushPusherBody(opts: WebPushPusherOptions) {
    return {
        pushkey: opts.p256dh,
        kind: "http" as const,
        app_id: opts.appId,
        app_display_name: "Zam Push",
        device_display_name: `Zam Push (${opts.deviceId})`,
        lang: opts.lang || "en",
        append: true,
        data: {
            url: opts.pushGatewayUrl,
            format: "event_id_only" as const,
            // Badge (count-only) pushes must reach the worker: they dismiss
            // notifications read on other devices. See README "Web Push".
            events_only: false,
            endpoint: opts.endpoint,
            auth: opts.authKey,
            default_payload: { zam_tag: opts.pushTag },
        },
    };
}
