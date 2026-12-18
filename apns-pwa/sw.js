// Service Worker for Zam Companion Push PWA
const DB_NAME = "zam-apns-pwa";
const DB_VERSION = 1;

const MAX_FUTURE_SKEW_MS = 300000;
const MAX_GRACE_MS = 7200000;

const refreshInFlight = new Map();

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

self.addEventListener("install", (event) => {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
    event.waitUntil(self.clients.claim());
});

function unwrapPushPayload(json) {
    if (!json) return {};
    if (json.notification) return json.notification;
    if (json.data) return json.data;
    return json;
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

            const requestStart = Date.now();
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

async function mxGet(url, account) {
    let hs = account.homeserverUrl;
    let token = account.accessToken;
    const fullUrl = hs.endsWith("/") ? hs.slice(0, -1) + url : hs + url;

    if (
        account.accessTokenExpiresAt &&
        Date.now() >= account.accessTokenExpiresAt - 60000
    ) {
        const updated = await refreshAccountToken(account);
        if (updated) {
            token = updated.accessToken;
        }
    }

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

async function shouldStayQuiet(account) {
    try {
        const url = `/_matrix/client/v3/user/${encodeURIComponent(account.userId)}/account_data/moe.crafty.matrix.active_session`;
        const blob = await mxGet(url, account);
        if (!blob || typeof blob !== "object") return false;
        const otherDevice = blob.deviceId;
        const ts = blob.ts;
        const graceMs = blob.graceMs;
        if (typeof otherDevice !== "string" || !otherDevice) return false;
        if (typeof ts !== "number" || !Number.isFinite(ts)) return false;
        if (
            typeof graceMs !== "number" ||
            !Number.isFinite(graceMs) ||
            graceMs <= 0
        )
            return false;
        if (otherDevice === account.deviceId) return false;
        const now = Date.now();
        if (ts > now + MAX_FUTURE_SKEW_MS) return false;
        return now - ts < Math.min(graceMs, MAX_GRACE_MS);
    } catch {
        return false;
    }
}

self.addEventListener("push", (event) => {
    event.waitUntil(
        (async () => {
            let rawJson = null;
            let data = {};
            try {
                if (event.data) {
                    try {
                        rawJson = event.data.json();
                        data = unwrapPushPayload(rawJson);
                    } catch {
                        const txt = event.data.text();
                        try {
                            rawJson = JSON.parse(txt);
                            data = unwrapPushPayload(rawJson);
                        } catch {
                            data = { _raw: txt };
                        }
                    }
                }
            } catch {
                data = {};
            }

            const eventId = data.event_id;
            const roomId = data.room_id;
            const counts = data.counts;
            const zamTag =
                data.zam_tag ||
                data.zam_account ||
                (data.default_payload && data.default_payload.zam_tag) ||
                (rawJson && rawJson.zam_tag);

            if (!eventId && counts && counts.unread === 0) {
                // Clear push
                const accounts = await getAuthAccounts();
                const notifications =
                    await self.registration.getNotifications();
                for (const acc of accounts) {
                    if (
                        !zamTag ||
                        acc.pushTag === zamTag ||
                        acc.userId === zamTag
                    ) {
                        for (const n of notifications) {
                            const nData = n.data || {};
                            if (
                                (!roomId || nData.roomId === roomId) &&
                                (!zamTag ||
                                    nData.pushTag === zamTag ||
                                    nData.userId === acc.userId)
                            ) {
                                n.close();
                            }
                        }
                    }
                }
                return;
            }

            const accounts = await getAuthAccounts();
            if (accounts.length === 0) return;

            let account = null;
            if (zamTag) {
                account = accounts.find(
                    (a) => a.pushTag === zamTag || a.userId === zamTag,
                );
            }
            if (!account) {
                account = accounts[0];
            }
            if (!account) return;

            // Check active session suppression
            const quiet = await shouldStayQuiet(account);
            if (quiet) return;

            let title = "Zam";
            let body = "New message";
            let isCall = false;

            // Classify and fetch details
            let eventType = "";
            let content = {};
            let sender = "";
            let roomName = "";

            if (roomId && eventId) {
                try {
                    const evRes = await mxGet(
                        `/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/event/${encodeURIComponent(eventId)}`,
                        account,
                    );
                    if (evRes) {
                        eventType = evRes.type;
                        content = evRes.content || {};
                        sender = evRes.sender;
                    }
                } catch {}

                try {
                    const nameRes = await mxGet(
                        `/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/state/m.room.name`,
                        account,
                    );
                    if (nameRes && nameRes.name) {
                        roomName = nameRes.name;
                    }
                } catch {}

                if (!roomName) {
                    try {
                        const membersRes = await mxGet(
                            `/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/joined_members`,
                            account,
                        );
                        if (
                            membersRes &&
                            membersRes.joined &&
                            typeof membersRes.joined === "object"
                        ) {
                            const otherMembers = Object.entries(
                                membersRes.joined,
                            ).filter(([uid]) => uid !== account.userId);
                            if (otherMembers.length > 0) {
                                roomName =
                                    otherMembers[0][1].display_name ||
                                    otherMembers[0][0];
                            }
                        }
                    } catch {}
                }

                if (
                    eventType === "m.room.member" &&
                    content.membership === "invite"
                ) {
                    title = roomName
                        ? `Invitation to ${roomName}`
                        : "Room Invitation";
                    body = `${sender} invited you to join this room.`;
                } else if (eventType === "m.call.invite") {
                    title = roomName
                        ? `Incoming Call in ${roomName}`
                        : "Incoming Call";
                    body = `${sender} is calling you.`;
                    isCall = true;
                } else if (eventType === "m.room.message") {
                    const msgtype = content.msgtype;
                    const text = content.body || "";
                    if (msgtype === "m.image")
                        body = `${sender}: sent an image`;
                    else if (msgtype === "m.audio")
                        body = `${sender}: sent an audio message`;
                    else if (msgtype === "m.video")
                        body = `${sender}: sent a video`;
                    else if (msgtype === "m.file")
                        body = `${sender}: sent a file`;
                    else body = `${sender}: ${text}`;
                    title = roomName || "Zam";
                } else {
                    title = roomName || "Zam";
                    body = `${sender} sent a message`;
                }
            } else if (data.message) {
                body = data.message;
            }

            const hideBody = await getMeta("hideBody");
            if (hideBody) {
                body = "New encrypted message";
            }

            const options = {
                body: body,
                tag: roomId || eventId || "zam-push",
                data: {
                    roomId,
                    eventId,
                    userId: account.userId,
                    pushTag: account.pushTag,
                    isCall,
                },
                badge: "./favicon.ico",
                icon: "./favicon.ico",
            };

            await self.registration.showNotification(title, options);
        })(),
    );
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    event.waitUntil(
        (async () => {
            const data = event.notification.data || {};
            const roomId = data.roomId;
            const eventId = data.eventId;
            const userId = data.userId;
            const pushTag = data.pushTag;
            const isCall = data.isCall;

            const params = new URLSearchParams();
            if (roomId) params.set("room", roomId);
            if (eventId) params.set("event", eventId);
            if (userId) params.set("account", userId);
            if (pushTag) params.set("tag", pushTag);
            if (isCall) params.set("call", "1");

            const deepLink = "moe.crafty.matrix://open?" + params.toString();

            const allClients = await clients.matchAll({
                type: "window",
                includeUncontrolled: true,
            });

            for (const client of allClients) {
                client.postMessage({
                    type: "OPEN_ZAM_DEEP_LINK",
                    deepLink,
                });
                if ("focus" in client) {
                    try {
                        await client.focus();
                        return;
                    } catch {}
                }
            }

            const pwaUrl = "./?" + params.toString();
            await clients.openWindow(pwaUrl);
        })(),
    );
});

self.addEventListener("message", (event) => {
    if (event.data && event.data.type === "TEST_NOTIFICATION") {
        event.waitUntil(
            self.registration.showNotification("Zam Test", {
                body: "Web Push notifications are working correctly!",
                icon: "./favicon.ico",
            }),
        );
    }
});
