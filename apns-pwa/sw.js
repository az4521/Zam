// Service Worker for Zam Companion Push PWA
const DB_NAME = "zam-apns-pwa";
const DB_VERSION = 1;
const WASM_CACHE_NAME = "zam-crypto-wasm";
const WASM_URL = "./matrix_sdk_crypto_wasm_bg.wasm";

const HEADLESS_DECRYPT_TIMEOUT_MS = 12000;
const METADATA_FETCH_TIMEOUT_MS = 4000;

try {
    importScripts("./sw-crypto.js?v=8");
} catch {
    // Crypto bundle absent or failed to load; encrypted messages fall back to generic text.
}

const refreshInFlight = new Map();

function withTimeout(promise, ms, fallback) {
    return Promise.race([
        promise,
        new Promise((resolve) => setTimeout(() => resolve(fallback), ms)),
    ]);
}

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

async function getAuthAccounts() {
    try {
        const db = await openDb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction("auth", "readonly");
            const store = tx.objectStore("auth");
            const req = store.getAll();
            req.onerror = () => reject(req.error);
            req.onsuccess = () => resolve(req.result || []);
        });
    } catch {
        return [];
    }
}

async function updateAuthAccount(account) {
    try {
        const db = await openDb();
        return new Promise((resolve, reject) => {
            const tx = db.transaction("auth", "readwrite");
            const store = tx.objectStore("auth");
            const req = store.put(account);
            req.onerror = () => reject(req.error);
            req.onsuccess = () => resolve(req.result);
        });
    } catch {}
}

async function getMeta(key) {
    try {
        const db = await openDb();
        return new Promise((resolve) => {
            const tx = db.transaction("meta", "readonly");
            const store = tx.objectStore("meta");
            const req = store.get(key);
            req.onerror = () => resolve(null);
            req.onsuccess = () => resolve(req.result ? req.result.value : null);
        });
    } catch {
        return null;
    }
}

async function setMeta(key, value) {
    try {
        const db = await openDb();
        return new Promise((resolve) => {
            const tx = db.transaction("meta", "readwrite");
            const store = tx.objectStore("meta");
            const req = store.put({ key, value });
            req.onerror = () => resolve(false);
            req.onsuccess = () => resolve(true);
        });
    } catch {
        return false;
    }
}

async function precacheWasm() {
    try {
        if (typeof caches === "undefined") return;
        const resolvedWasmUrl = new URL(WASM_URL, self.location.href).href;
        const cache = await caches.open(WASM_CACHE_NAME);
        const res = await fetch(resolvedWasmUrl, { cache: "reload" });
        if (res && res.status === 200) {
            await cache.put(resolvedWasmUrl, res);
        }
    } catch {
        // best effort
    }
}

self.addEventListener("install", (event) => {
    event.waitUntil(
        (async () => {
            await Promise.race([
                precacheWasm(),
                new Promise((resolve) => setTimeout(resolve, 8000)),
            ]);
            await self.skipWaiting();
        })(),
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(Promise.all([self.clients.claim(), clearAppBadge()]));
});

function clearAppBadge() {
    try {
        if (typeof self.navigator?.clearAppBadge === "function") {
            return self.navigator.clearAppBadge().catch(() => {});
        }
        if (typeof self.navigator?.setAppBadge === "function") {
            return self.navigator.setAppBadge(0).catch(() => {});
        }
    } catch {
        // ignore
    }
    return Promise.resolve();
}

// #region mirrored:apnsStale
// Pure helpers for closeStaleNotifications. apns-pwa/sw.js is not bundled, so
// src/lib/utils/apnsPwaStale.test.ts evaluates this region directly.
function buildStaleSyncFilter(roomIds) {
    return {
        room: {
            rooms: roomIds,
            timeline: { limit: 30 },
            state: { not_types: ["*"], lazy_load_members: true },
            ephemeral: { not_types: ["*"] },
            account_data: { not_types: ["*"] },
            include_leave: false,
        },
        presence: { not_types: ["*"] },
        account_data: { not_types: ["*"] },
    };
}

// Own, non-call notifications that name a room. Accepts Notification objects
// or plain { data } objects.
function staleCandidateNotifications(list, userId) {
    const out = [];
    for (const n of list || []) {
        const d = (n && n.data) || {};
        if (d.userId !== userId || d.isCall) continue;
        if (typeof d.roomId !== "string" || !d.roomId) continue;
        out.push(n);
    }
    return out;
}

// Per joined room of a classic /sync response: whether the room has zero
// notification and highlight counts, and which event ids are redacted in the
// returned timeline. Rooms absent from rooms.join are not reported.
function syncStaleSummary(json) {
    const result = {};
    const join = json && json.rooms && json.rooms.join;
    if (!join || typeof join !== "object") return result;
    for (const roomId of Object.keys(join)) {
        const room = join[roomId] || {};
        const unread = room.unread_notifications || {};
        const zero =
            typeof unread.notification_count === "number" &&
            unread.notification_count === 0 &&
            typeof unread.highlight_count === "number" &&
            unread.highlight_count === 0;
        const redacted = [];
        const events =
            room.timeline && Array.isArray(room.timeline.events)
                ? room.timeline.events
                : [];
        for (const ev of events) {
            if (!ev || typeof ev !== "object") continue;
            if (ev.type === "m.room.redaction") {
                const target =
                    typeof ev.redacts === "string"
                        ? ev.redacts
                        : ev.content && typeof ev.content.redacts === "string"
                          ? ev.content.redacts
                          : "";
                if (target) redacted.push(target);
            }
            if (
                ev.unsigned &&
                ev.unsigned.redacted_because &&
                typeof ev.event_id === "string"
            ) {
                redacted.push(ev.event_id);
            }
        }
        result[roomId] = { zero, redacted };
    }
    return result;
}
// #endregion mirrored:apnsStale

function unwrapPushPayload(rawJson) {
    if (!rawJson || typeof rawJson !== "object") {
        return {
            kind: "ignore",
            eventId: null,
            roomId: null,
            unread: null,
            zamTag: null,
            message: null,
        };
    }

    let data;
    if (rawJson.notification && typeof rawJson.notification === "object") {
        data = { ...rawJson.notification };
    } else if (rawJson.data && typeof rawJson.data === "object") {
        data = { ...rawJson.data };
    } else {
        data = { ...rawJson };
    }

    const extractTag = (obj) => {
        if (!obj || typeof obj !== "object") return null;
        if (typeof obj.zam_tag === "string" && obj.zam_tag) return obj.zam_tag;
        if (typeof obj.zam_account === "string" && obj.zam_account) {
            return obj.zam_account;
        }
        return null;
    };

    let zamTag =
        extractTag(data) ||
        extractTag(data.default_payload) ||
        extractTag(rawJson) ||
        extractTag(rawJson.default_payload);

    if (!zamTag && Array.isArray(data.devices)) {
        for (const dev of data.devices) {
            const dp = dev && dev.data && dev.data.default_payload;
            zamTag = extractTag(dp);
            if (zamTag) break;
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

    let unread = null;
    if (typeof data.unread === "number" && Number.isFinite(data.unread)) {
        unread = data.unread;
    } else if (
        data.counts &&
        typeof data.counts.unread === "number" &&
        Number.isFinite(data.counts.unread)
    ) {
        unread = data.counts.unread;
    }

    let kind = "ignore";
    if (!eventId && unread === 0) {
        kind = "clear";
    } else if (!eventId && unread !== null && unread > 0) {
        kind = "badge";
    } else if (eventId || message) {
        kind = "alert";
    }

    return { kind, eventId, roomId, unread, zamTag, message };
}

async function refreshAccountToken(account) {
    if (
        !account?.refreshToken ||
        !account?.oauth?.tokenEndpoint ||
        !account?.oauth?.clientId
    ) {
        return null;
    }
    const userId = account.userId;
    if (refreshInFlight.has(userId)) {
        return refreshInFlight.get(userId);
    }

    const promise = (async () => {
        try {
            const body = new URLSearchParams({
                grant_type: "refresh_token",
                refresh_token: account.refreshToken,
                client_id: account.oauth.clientId,
            });
            const requestStart = Date.now();
            const res = await fetch(account.oauth.tokenEndpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                body: body.toString(),
            });
            if (!res.ok) return null;
            const json = await res.json();
            if (!json.access_token) return null;

            account.accessToken = json.access_token;
            if (json.refresh_token) {
                account.refreshToken = json.refresh_token;
            }
            if (typeof json.expires_in === "number") {
                account.accessTokenExpiresAt =
                    requestStart + json.expires_in * 1000;
            } else {
                account.accessTokenExpiresAt = null;
            }
            await updateAuthAccount(account);
            return account;
        } catch {
            return null;
        } finally {
            refreshInFlight.delete(userId);
        }
    })();

    refreshInFlight.set(userId, promise);
    return promise;
}

async function ensureFreshToken(account) {
    if (
        account.accessTokenExpiresAt &&
        Date.now() >= account.accessTokenExpiresAt - 60000
    ) {
        const updated = await refreshAccountToken(account);
        if (updated) return updated;
    }
    return account;
}

async function mxGet(url, account) {
    const hs = account.homeserverUrl;
    const fullUrl = hs.endsWith("/") ? hs.slice(0, -1) + url : hs + url;
    account = await ensureFreshToken(account);
    let token = account.accessToken;

    let res = await fetch(fullUrl, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    if (res.status === 401 && account.oauth?.tokenEndpoint) {
        const updated = await refreshAccountToken(account);
        if (updated) {
            token = updated.accessToken;
            res = await fetch(fullUrl, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
        }
    }

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
}

async function decryptInWorker(roomId, evRes, account) {
    const cryptoApi = self.apnsPwaCrypto;
    if (!cryptoApi || typeof cryptoApi.decryptPushEvent !== "function") {
        return null;
    }
    try {
        const fresh = await ensureFreshToken(account);
        const wasmUrl = new URL(
            cryptoApi.wasmPath || WASM_URL,
            self.location.href,
        ).href;
        return await Promise.race([
            cryptoApi.decryptPushEvent({
                homeserverUrl: fresh.homeserverUrl,
                accessToken: fresh.accessToken,
                userId: fresh.userId,
                deviceId: fresh.deviceId,
                roomId,
                event: evRes,
                wasmUrl,
            }),
            new Promise((resolve) =>
                setTimeout(() => resolve(null), HEADLESS_DECRYPT_TIMEOUT_MS),
            ),
        ]);
    } catch {
        return null;
    }
}

function resolveAccount(accounts, zamTag) {
    if (zamTag) {
        const matched = accounts.find(
            (a) => a.pushTag === zamTag || a.userId === zamTag,
        );
        if (matched) return matched;
    }
    return accounts.length === 1 ? accounts[0] : null;
}

// iOS revokes a Web Push subscription after repeated pushes that show nothing,
// so every push answers with a notification that is shown and closed at once.
async function showAndCloseSilently() {
    try {
        const tag = "silent:" + Date.now() + Math.random();
        await self.registration.showNotification("Zam", {
            tag,
            silent: true,
            badge: "./icon-192.png",
        });
        const shown = await self.registration.getNotifications({ tag });
        for (const n of shown) n.close();
    } catch {
        // best effort
    }
}

// Closes this account's room notifications that were read elsewhere (zero
// unread counts in a classic sync) or whose event was redacted. Never throws.
// keepEventId is the event a push just notified about, so a racing count does
// not close the notification that was just shown.
async function closeStaleNotifications(account, keepEventId) {
    try {
        if (!account || !account.userId) return;
        const notifications = await self.registration.getNotifications();
        const own = staleCandidateNotifications(notifications, account.userId);
        const roomIds = [...new Set(own.map((n) => n.data.roomId))];
        if (roomIds.length === 0) return;

        const filter = encodeURIComponent(
            JSON.stringify(buildStaleSyncFilter(roomIds)),
        );
        const json = await mxGet(
            `/_matrix/client/v3/sync?timeout=0&filter=${filter}`,
            account,
        );
        const summary = syncStaleSummary(json);

        for (const n of own) {
            const d = n.data;
            const info = summary[d.roomId];
            if (!info) continue;
            if (keepEventId && d.eventId === keepEventId) continue;
            const redacted =
                typeof d.eventId === "string" &&
                info.redacted.includes(d.eventId);
            if (info.zero || redacted) n.close();
        }
    } catch {
        // best effort
    }
}

self.addEventListener("push", (event) => {
    event.waitUntil(
        (async () => {
            try {
                let rawJson = null;
                try {
                    if (event.data) {
                        try {
                            rawJson = event.data.json();
                        } catch {
                            const txt = event.data.text();
                            try {
                                rawJson = JSON.parse(txt);
                            } catch {
                                rawJson = { message: txt };
                            }
                        }
                    }
                } catch {
                    rawJson = null;
                }

                const push = unwrapPushPayload(rawJson);
                const accounts = await getAuthAccounts();

                if (push.kind === "clear") {
                    const notifications =
                        await self.registration.getNotifications();
                    for (const acc of accounts) {
                        if (
                            !push.zamTag ||
                            acc.pushTag === push.zamTag ||
                            acc.userId === push.zamTag
                        ) {
                            for (const n of notifications) {
                                const nData = n.data || {};
                                if (
                                    (!push.roomId ||
                                        nData.roomId === push.roomId) &&
                                    (!push.zamTag ||
                                        nData.pushTag === push.zamTag ||
                                        nData.userId === acc.userId)
                                ) {
                                    n.close();
                                }
                            }
                        }
                    }
                    await clearAppBadge();
                    await showAndCloseSilently();
                    return;
                }

                if (push.kind === "badge") {
                    const target = resolveAccount(accounts, push.zamTag);
                    for (const acc of target ? [target] : accounts) {
                        await closeStaleNotifications(acc);
                    }
                    await clearAppBadge();
                    await showAndCloseSilently();
                    return;
                }

                if (push.kind !== "alert" || accounts.length === 0) {
                    await showAndCloseSilently();
                    return;
                }

                const account = resolveAccount(accounts, push.zamTag);
                if (!account) {
                    await self.registration.showNotification("Zam", {
                        body: push.message || "New message",
                        icon: "./icon-192.png",
                        badge: "./icon-192.png",
                    });
                    return;
                }

                let title = "Zam";
                let body = "New message";
                let isCall = false;

                const roomId = push.roomId;
                const eventId = push.eventId;

                if (roomId && eventId) {
                    let eventType = "";
                    let content = {};
                    let sender = "";
                    let senderName = "";
                    let roomName = "";
                    let redacted = false;

                    try {
                        const evRes = await mxGet(
                            `/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/event/${encodeURIComponent(eventId)}`,
                            account,
                        );
                        if (evRes) {
                            if (
                                evRes.unsigned &&
                                evRes.unsigned.redacted_because
                            ) {
                                redacted = true;
                            }
                            eventType = evRes.type || "";
                            content = evRes.content || {};
                            sender = evRes.sender || "";

                            if (eventType === "m.room.encrypted") {
                                const dec = await decryptInWorker(
                                    roomId,
                                    evRes,
                                    account,
                                );
                                if (dec) {
                                    eventType = dec.type;
                                    content = dec.content || {};
                                }
                            }
                        }
                    } catch {}

                    if (redacted) {
                        await closeStaleNotifications(account, null);
                        await showAndCloseSilently();
                        return;
                    }

                    if (sender) {
                        senderName = sender;
                    }

                    const memberPromise = sender
                        ? withTimeout(
                              mxGet(
                                  `/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/state/m.room.member/${encodeURIComponent(sender)}`,
                                  account,
                              ).catch(() => null),
                              METADATA_FETCH_TIMEOUT_MS,
                              null,
                          )
                        : Promise.resolve(null);

                    const namePromise = withTimeout(
                        mxGet(
                            `/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/state/m.room.name`,
                            account,
                        ).catch(() => null),
                        METADATA_FETCH_TIMEOUT_MS,
                        null,
                    );

                    const [memberRes, nameRes] = await Promise.all([
                        memberPromise,
                        namePromise,
                    ]);

                    if (
                        memberRes &&
                        typeof memberRes.displayname === "string" &&
                        memberRes.displayname.trim()
                    ) {
                        senderName = memberRes.displayname.trim();
                    }

                    if (nameRes && typeof nameRes.name === "string") {
                        roomName = nameRes.name.trim();
                    }

                    if (!roomName) {
                        try {
                            const membersRes = await withTimeout(
                                mxGet(
                                    `/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/joined_members`,
                                    account,
                                ).catch(() => null),
                                METADATA_FETCH_TIMEOUT_MS,
                                null,
                            );
                            if (
                                membersRes &&
                                membersRes.joined &&
                                typeof membersRes.joined === "object"
                            ) {
                                const otherMembers = Object.entries(
                                    membersRes.joined,
                                ).filter(([uid]) => uid !== account.userId);
                                if (otherMembers.length === 1) {
                                    roomName =
                                        otherMembers[0][1]?.display_name ||
                                        otherMembers[0][0];
                                }
                            }
                        } catch {}
                    }

                    const callTypes = new Set([
                        "m.call.invite",
                        "org.matrix.msc4075.rtc.notification",
                        "org.matrix.msc4075.call.notify",
                        "m.call.notify",
                    ]);

                    if (
                        eventType === "m.room.member" &&
                        content.membership === "invite"
                    ) {
                        title = roomName
                            ? `Invitation to ${roomName}`
                            : "Room Invitation";
                        body = senderName
                            ? `${senderName} invited you to join this room.`
                            : "You received a room invitation.";
                    } else if (callTypes.has(eventType)) {
                        isCall = true;
                        title = roomName
                            ? `Incoming Call in ${roomName}`
                            : "Incoming Call";
                        body = senderName
                            ? `${senderName} is calling you.`
                            : "Someone is calling you.";
                    } else if (eventType === "m.room.encrypted") {
                        title = roomName || senderName || "Zam";
                        body =
                            senderName && title !== senderName
                                ? `${senderName}: Encrypted message`
                                : "Encrypted message";
                    } else if (eventType === "m.room.message") {
                        const msgtype = content.msgtype;
                        const text =
                            typeof content.body === "string"
                                ? content.body.trim()
                                : "";
                        const prefix =
                            senderName && roomName !== senderName
                                ? `${senderName}: `
                                : "";
                        if (msgtype === "m.image")
                            body = `${prefix}sent an image`;
                        else if (msgtype === "m.audio")
                            body = `${prefix}sent an audio message`;
                        else if (msgtype === "m.video")
                            body = `${prefix}sent a video`;
                        else if (msgtype === "m.file")
                            body = `${prefix}sent a file`;
                        else if (text) body = `${prefix}${text}`;
                        else body = `${prefix}sent a message`;
                        title = roomName || senderName || "Zam";
                    } else {
                        title = roomName || senderName || "Zam";
                        body = senderName
                            ? `${senderName} sent a message`
                            : "New message";
                    }

                    const hideBody = await getMeta("hideBody");
                    if (hideBody && !isCall) {
                        body = senderName
                            ? `${senderName} sent a message`
                            : "New encrypted message";
                    }
                } else if (push.message) {
                    body = push.message;
                }

                await clearAppBadge();

                const options = {
                    body,
                    tag: `${account.userId}|${roomId || "room"}|${eventId || Date.now()}`,
                    renotify: true,
                    data: {
                        roomId,
                        eventId,
                        userId: account.userId,
                        pushTag: account.pushTag,
                        isCall,
                    },
                    badge: "./icon-192.png",
                    icon: "./icon-192.png",
                };

                await self.registration.showNotification(title, options);
                await closeStaleNotifications(account, eventId).catch(() => {});
            } catch {
                await self.registration.showNotification("Zam", {
                    body: "New message",
                    icon: "./icon-192.png",
                    badge: "./icon-192.png",
                });
            }
        })(),
    );
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    event.waitUntil(
        (async () => {
            await clearAppBadge();
            const data = event.notification.data || {};
            const roomId = data.roomId;
            const eventId = data.eventId;
            const userId = data.userId;
            const pushTag = data.pushTag;
            const isCall = data.isCall;

            const deepLinkParams = new URLSearchParams();
            if (roomId) deepLinkParams.set("room", roomId);
            if (eventId) deepLinkParams.set("event", eventId);
            if (userId) deepLinkParams.set("account", userId);
            if (pushTag) deepLinkParams.set("tag", pushTag);
            if (isCall) deepLinkParams.set("call", "1");

            const deepLinkQuery = deepLinkParams.toString();
            const deepLink = deepLinkQuery
                ? "moe.crafty.matrix://open?" + deepLinkQuery
                : "moe.crafty.matrix://open";

            const params = new URLSearchParams(deepLinkParams);
            params.set("open", "1");

            const handoffId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            await setMeta("pendingHandoff", {
                id: handoffId,
                deepLink,
                ts: Date.now(),
            });

            const pwaUrl = "./?" + params.toString();

            const allClients = await clients.matchAll({
                type: "window",
                includeUncontrolled: true,
            });

            for (const client of allClients) {
                if ("focus" in client) {
                    try {
                        await client.focus();
                        client.postMessage({
                            type: "OPEN_ZAM_DEEP_LINK",
                            deepLink,
                            id: handoffId,
                        });
                        return;
                    } catch {}
                }
            }

            await clients.openWindow(pwaUrl);
        })(),
    );
});

self.addEventListener("message", (event) => {
    if (event.data && event.data.type === "TEST_NOTIFICATION") {
        event.waitUntil(
            self.registration.showNotification("Zam Test", {
                body: "Web Push notifications are working correctly!",
                icon: "./icon-192.png",
                badge: "./icon-192.png",
            }),
        );
    }
});
