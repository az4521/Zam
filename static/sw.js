const DB_NAME = "matrix-sw";
const DB_STORE = "auth";
const APP_ORIGIN = self.location.origin;

// ── Offline app shell (audit PWA-01) ────────────────────────────────────────
// The offline contract, in full:
//   Guaranteed offline — the shell (`/`, `/index.html`, the entry/start
//     chunks, the root CSS, the manifest and icons) plus every
//     `/_app/immutable/` asset the browser successfully fetched during a
//     previous ONLINE session.
//   Never offline — anything under `/_matrix/`, remote media, /twemoji/,
//     /ruffle/, /sounds/, and any lazy chunk never once fetched online.
//   Never stale — navigations always try the network first; the cache answers
//     only when the network throws.
//   Updates — every deploy injects a different manifest + version below, so
//     this file's BYTES differ, so the browser installs the new worker,
//     precaches the new shell and deletes older `zam-shell-*` caches on
//     activate. `reloadToLatest()` in src/lib/update.ts keeps working: its
//     `fetch(location.href, {cache:"reload"})` is not a navigation request and
//     is classified `bypass`.
//   Cost — the runtime asset cache is version-scoped (`zam-shell-<version>`),
//     so a warmed one holds roughly 6 MB PER BUILD (the 5.5 MB crypto WASM is
//     served from `/_app/immutable/assets/` and is cached on demand like any
//     other asset), and every deploy discards it: a frequent deployer gets a
//     cold offline shell again after each one.
//
// The two constants below are replaced, quotes included, by
// scripts/sw-precache.mjs — a post-build node step (`npm run build` runs it
// after `vite build`), NOT a Vite plugin: a plugin's first `closeBundle`
// firing predates adapter-static writing `build/`. vite.config.ts is not
// involved. In dev this file is served verbatim, so they stay as literal
// placeholders and EVERY offline path (including the activate-time sweep)
// turns itself off.
const SW_PRECACHE_MANIFEST_JSON = "__SW_PRECACHE_MANIFEST__";
const SW_SHELL_VERSION = "__SW_SHELL_VERSION__";

// #region mirrored:swCacheRouting
// Hand-written mirror of src/lib/utils/swCacheRouting.ts — this file is not
// bundled and cannot import it. Change one, change both;
// swOfflineShell.mirrors.test.ts executes this region against that module's
// own case table.
const SW_SHELL_CACHE_PREFIX = "zam-shell-";
const SW_MODEL_ASSET_PATTERN = /\/df_bg\.[^/]*\.wasm$/;
const SW_BUILD_ASSET_PREFIX = "/_app/immutable/";
const SW_NAVIGATION_FALLBACK_URL = "/index.html";

function swClassifyRequest(input) {
	if (input.method !== "GET") return "bypass";
	if (input.hasAuthHeader) return "bypass";
	let parsed;
	try {
		parsed = new URL(input.url);
	} catch {
		return "bypass";
	}
	if (parsed.origin !== input.appOrigin) return "bypass";
	// Before the navigate check, deliberately. `mode === "navigate"` is also
	// true for <iframe>/<frame>/<embed>/<object>, and this worker's media-auth
	// branch admits exactly those destinations — so against a same-origin
	// homeserver a sub-resource navigation to a `/_matrix/` URL would be
	// claimed as a document, lose its Authorization header (401) and, once the
	// network failed, be answered with the cached index.html. Nothing under
	// `/_matrix/` is ever ours, whatever shape the request arrives in.
	if (parsed.pathname.includes("/_matrix/")) return "bypass";

	// The no-app push decryptor's page (HeadlessDecryptor.java) has to load as
	// itself. Claimed as a navigation, an unreachable network would answer it
	// with the cached app shell, and the whole app would boot in its place.
	if (parsed.pathname.startsWith("/push-decrypt/")) return "bypass";
	// Likewise FlashEmbed's sandbox frame, which must never become the app.
	if (parsed.pathname.startsWith("/flash-sandbox/")) return "bypass";
	// Bundle widget runner: an opaque-origin sandboxed iframe that must load
	// from the network, never the cached app shell.
	if (parsed.pathname === "/widget-runner.html") return "bypass";
	if (input.mode === "navigate" || input.destination === "document")
		return "navigate";
	// `startsWith`, never `includes`: the prefix must open the path, or a
	// homeserver route that merely CONTAINS it would be stored cache-first.
	if (parsed.pathname.startsWith(SW_BUILD_ASSET_PREFIX)) {
		// `new URL` normalises `..` segments but does NOT decode `%2f`, so
		// `/_app/immutable/..%2f..%2f_matrix/client/v3/sync` keeps a pathname
		// that still starts with the prefix while a server that decodes `%2F`
		// before resolving would answer it with `/_matrix/` content — which we
		// would then have classified cache-first and stored. A real Vite build
		// asset filename never contains a percent sign, so requiring none
		// closes the whole encoded-traversal class for free.
		if (parsed.pathname.indexOf("%") !== -1) return "bypass";
		// The noise filter model keeps its own cache that outlives deploys
		// (src/lib/audio/deepFilter.ts); a per-version copy here would double
		// ~34 MB of storage and be thrown away at the next deploy.
		if (SW_MODEL_ASSET_PATTERN.test(parsed.pathname)) return "bypass";
		return "asset";
	}
	return "bypass";
}

function swParsePrecacheManifest(raw) {
	if (typeof raw !== "string") return null;
	if (raw.startsWith("__SW_")) return null;
	let value;
	try {
		value = JSON.parse(raw);
	} catch {
		return null;
	}
	if (!Array.isArray(value)) return null;
	const urls = value.filter(
		(u) => typeof u === "string" && u.startsWith("/") && !u.startsWith("//"),
	);
	return urls.length > 0 ? urls : null;
}

function swShellCacheName(version) {
	return SW_SHELL_CACHE_PREFIX + version;
}

function swIsStaleShellCache(name, currentName) {
	return (
		typeof name === "string" &&
		name.startsWith(SW_SHELL_CACHE_PREFIX) &&
		name !== currentName
	);
}
// #endregion mirrored:swCacheRouting

// #region mirrored:shareTarget
// Hand-written mirror of src/lib/utils/shareTargetGuard.ts — this file is not
// bundled and cannot import it. Change one, change both;
// shareTargetGuard.mirrors.test.ts executes this region against that module's
// own case table.
const SHARE_MAX_FILES = 20;
const SHARE_MAX_FILE_BYTES = 100 * 1024 * 1024; // 100 MB
const SHARE_MAX_TOTAL_BYTES = 200 * 1024 * 1024; // 200 MB

function isShareTargetPost(req, origin) {
	if (req.method !== "POST") return false;
	if (req.mode !== "navigate") return false;
	let parsed;
	try {
		parsed = new URL(req.url);
	} catch {
		return false;
	}
	if (parsed.origin !== origin) return false;
	if (parsed.pathname !== "/share-target") return false;
	return true;
}

function limitShareFiles(files) {
	const kept = [];
	let totalSize = 0;
	for (const file of files) {
		if (kept.length >= SHARE_MAX_FILES) break;
		if (file.size > SHARE_MAX_FILE_BYTES) continue;
		if (totalSize + file.size > SHARE_MAX_TOTAL_BYTES) continue;
		kept.push(file);
		totalSize += file.size;
	}
	return { kept, dropped: files.length - kept.length };
}
// #endregion mirrored:shareTarget

// #region mirrored:notifActions
// Hand-written mirror of src/lib/utils/notifActions.ts — this file is not
// bundled and cannot import it. Change one, change both;
// notifActions.mirrors.test.ts executes this region against that module's
// own case table.

function buildReadReceiptPath(roomId, eventId, receiptType) {
	return `/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/receipt/${receiptType}/${encodeURIComponent(eventId)}`;
}

// Per-room receipt privacy for ONE account: { roomId: bool }, true = private.
// Holds only rooms whose effective value differs from the account default.
// Junk → {} (the account default then applies, fail closed). An object over
// the entry cap is rejected whole. Mirrors parseReceiptRoomPrivacy in
// src/lib/utils/notifActions.ts.
const RECEIPT_ROOM_PRIVACY_MAX = 5000;
const RECEIPT_ROOM_ID_MAX = 255;

function parseReceiptRoomPrivacy(raw) {
	const out = {};
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
	const keys = Object.keys(raw);
	if (keys.length > RECEIPT_ROOM_PRIVACY_MAX) return out;
	for (const key of keys) {
		const value = raw[key];
		if (typeof value !== "boolean") continue;
		if (!key.startsWith("!") || key.length > RECEIPT_ROOM_ID_MAX) continue;
		out[key] = value;
	}
	return out;
}

// A per-room entry (roomPrivacy[roomId]) wins over the account default
// (privacyByUser[userId]). Unknown/missing user → "m.read.private".
function swReceiptTypeFor(privacyByUser, userId, roomId, roomPrivacy) {
	if (!userId) return "m.read.private";
	if (typeof roomId === "string" && roomPrivacy && typeof roomPrivacy[roomId] === "boolean") {
		return roomPrivacy[roomId] ? "m.read.private" : "m.read";
	}
	if (!privacyByUser) return "m.read.private";
	return privacyByUser[userId] === false ? "m.read" : "m.read.private";
}

function ringNotificationTag(roomId, userId) {
	return userId ? `call:${userId}|${roomId}` : `call:${roomId}`;
}

function messageNotificationTag(roomId, userId) {
	return userId ? `${userId}|${roomId}` : roomId;
}

function roomNotificationTags(roomId, userId) {
	return userId
		? [
				`${userId}|${roomId}`,
				`call:${userId}|${roomId}`,
				roomId,
				`call:${roomId}`,
			]
		: [roomId, `call:${roomId}`];
}

function isRingToDismiss(data, ringEventId) {
	if (!data || typeof data !== "object") return false;
	return data.isCall === true && data.eventId === ringEventId;
}

const QUICK_REPLY_STASH_PREFIX = "notif_reply:";

function quickReplyStashKey(id) {
	return `${QUICK_REPLY_STASH_PREFIX}${id}`;
}

function buildQuickReplyStash(params) {
	const trimmed = params.text.trim();
	if (!params.roomId || !trimmed || !params.userId) return null;
	return {
		id: params.id,
		roomId: params.roomId,
		// A notification without an event id carries `undefined`; store null
		// so parseQuickReplyStash accepts the record on the page.
		eventId: params.eventId || null,
		text: trimmed,
		userId: params.userId,
		ts: params.ts,
	};
}
// #endregion mirrored:notifActions

// Is there a Cache API at all? Firefox private browsing has historically
// thrown SecurityError on the `caches` PROPERTY ACCESS (not just on open()),
// and Chrome throws when the user blocks all site data — so even `typeof
// caches` can throw here. Unguarded at module scope that would kill the whole
// worker, push included, which is the one thing offline support may never
// break. Any failure just means "no offline this session".
function swCacheApiAvailable() {
	try {
		return typeof caches !== "undefined" && caches !== null;
	} catch (e) {
		return false;
	}
}

const SW_PRECACHE_URLS = swParsePrecacheManifest(SW_PRECACHE_MANIFEST_JSON);
// Both halves must be injected. A version left as the placeholder would make
// swShellCacheName() return a garbage name that the activate sweep would then
// treat as "current", deleting every real shell cache on every start.
const SW_OFFLINE_ENABLED =
	swCacheApiAvailable() &&
	SW_PRECACHE_URLS !== null &&
	!SW_SHELL_VERSION.startsWith("__SW_");
const SW_SHELL_CACHE = swShellCacheName(SW_SHELL_VERSION);

// #region mirrored:swOfflineRuntime
// The four functions that actually touch the Cache API. Each takes its ambient
// dependencies through an optional `deps` bag — `caches`, `fetch`, the cache
// name, the precache list — so the call sites below pass nothing (the
// fallbacks bind the real globals) while swOfflineShell.mirrors.test.ts can
// EXECUTE this region in isolation against a fake Cache API. Regex-spotting
// these four is worthless: swapping `status === 200` for `response.ok` or
// dropping a `.catch()` changes real behaviour and no source assertion notices.
//
// The fallbacks are read per call and, where the Cache API is concerned,
// INSIDE the try — never in a parameter default. A parameter default that
// throws rejects an async function's promise just like a body throw, and a
// rejected promise handed to event.respondWith() is a NetworkError the browser
// does NOT retry on the network.

// Install must not hang: ~17 `cache: "reload"` fetches sit inside waitUntil,
// and a single stalled connection would hold install open until the browser's
// own event timeout rejects it. A failed install on a FIRST registration means
// no active worker at all — no web push. Same Promise.race idiom as
// shouldStayQuiet() below.
//
// 8 s is a TRADE-OFF, not a safety margin. initServiceWorker() (client.ts)
// awaits navigator.serviceWorker.ready before posting SET_AUTH, and this race
// sits inside install's waitUntil — so on a first-ever registration over a
// slow link every authenticated <img> renders 401-broken for as long as this
// number. Longer finishes the precache on worse connections (a timed-out item
// is simply not precached; it still caches on demand during the session).
// Shorter unblocks the media token sooner. 8 s covers ~140 KB of shell on a
// bad mobile link while keeping the worst-case broken-avatar window to about
// the length of a sync.
const SW_PRECACHE_TIMEOUT_MS = 8000;

/** Does this response carry an HTML body? */
function swIsHtmlResponse(response) {
	const contentType =
		(response && response.headers && response.headers.get("Content-Type")) ||
		"";
	return contentType.trim().toLowerCase().startsWith("text/html");
}

// Any base works: only the pathname is read, and an absolute URL ignores it.
// Deliberately NOT APP_ORIGIN — this region is executed standalone by
// swOfflineShell.mirrors.test.ts and may not touch worker globals.
const SW_URL_PARSE_BASE = "https://sw.invalid";

/**
 * Which precache entries may legitimately answer with HTML: the shell document,
 * under both of its Cache API keys. Everything else in the manifest is a build
 * asset, a manifest or an icon, for which an HTML body means the adapter-static
 * SPA fallback answered instead of the real file.
 */
function swUrlMayBeHtml(url) {
	let pathname;
	try {
		pathname = new URL(String(url), SW_URL_PARSE_BASE).pathname;
	} catch (e) {
		return false;
	}
	return pathname === "/" || pathname === SW_NAVIGATION_FALLBACK_URL;
}

/**
 * THE acceptance gate for anything that enters the shell cache — used by both
 * the install-time precache and the runtime cache-first path, so the two can
 * never drift.
 *
 * Store only a complete, first-party, non-HTML 200. `ok` is the tempting wrong
 * test: it is true for 204 and 206 as well, and a partial or empty body must
 * never stand in for the whole asset. An opaque cross-origin response must not
 * either, and a redirected response is by definition not the URL we asked for.
 *
 * The HTML rule is the one that matters most here. This app is adapter-static
 * with `fallback: index.html`, so the HOST answers an unknown path with
 * index.html and a 200 text/html. During a non-atomic deploy, or behind a CDN
 * edge holding the new sw.js but not the new chunk, a current-hash
 * `/_app/immutable/x.js` briefly misses and gets that fallback — and installs
 * cluster in exactly that window. Storing it would serve HTML for that chunk
 * for the life of this cache version, the module script would fail its MIME
 * check, and no reload could clear it (cache-first never re-asks). `/` and
 * `/index.html` are the only entries for which HTML is the correct body.
 */
function swMayStoreAssetResponse(response, url) {
	if (!response) return false;
	if (response.status !== 200) return false;
	if (response.type !== "basic") return false;
	if (response.redirected) return false;
	if (swIsHtmlResponse(response)) return swUrlMayBeHtml(url);
	return true;
}

/**
 * Fill the shell cache on install.
 *
 * Deliberately per-item, and an explicit fetch + gate + `cache.put()` rather
 * than `cache.add()`: `add` stores whatever the server returned on ANY 2xx,
 * which is precisely how the SPA-fallback HTML above gets baked in under a
 * `.js` key. The bulk add-all API is worse still — all-or-nothing, so one 404
 * or one flaky asset would reject install and the worker would never activate.
 * This worker's primary duty is web push, which predates offline support by
 * far; offline is additive and is never allowed to break it. Hence the per-item
 * `.catch()`: a rejected or refused entry must not abandon its siblings.
 *
 * `cache: "reload"` on each request bypasses the HTTP cache so we cannot bake
 * a stale copy of the shell we just deployed.
 */
async function swPrecacheShell(deps = {}) {
	try {
		const cacheStorage = deps.caches || caches;
		const doFetch = deps.fetch || fetch;
		const urls = deps.urls || SW_PRECACHE_URLS;
		const cache = await cacheStorage.open(deps.cacheName || SW_SHELL_CACHE);
		await Promise.race([
			Promise.all(
				// An async IIFE, so a SYNCHRONOUS throw (a bad Request, a fetch
				// that throws rather than rejects) becomes a rejection this
				// item's own .catch() absorbs. Thrown out of the map callback it
				// would escape to the outer try and abandon every sibling.
				urls.map((url) =>
					(async () => {
						const request = new Request(url, { cache: "reload" });
						const response = await doFetch(request);
						if (!swMayStoreAssetResponse(response, url)) return;
						await cache.put(request, response);
					})().catch(() => {}),
				),
			),
			new Promise((resolve) => setTimeout(resolve, SW_PRECACHE_TIMEOUT_MS)),
		]);
	} catch (e) {
		// No Cache API, quota exhausted, private mode — offline is simply
		// unavailable this session. Never fatal.
	}
}

/** Drop shell caches from previous builds. Prefix-scoped: never touches a cache we did not create. */
async function swSweepStaleCaches(deps = {}) {
	try {
		const cacheStorage = deps.caches || caches;
		const currentName = deps.cacheName || SW_SHELL_CACHE;
		const names = await cacheStorage.keys();
		await Promise.all(
			names
				.filter((name) => swIsStaleShellCache(name, currentName))
				.map((name) => cacheStorage.delete(name).catch(() => {})),
		);
	} catch (e) {
		/* nothing to sweep */
	}
}

/**
 * Network-FIRST for documents. The cache is only ever the offline fallback,
 * which is what keeps this from fighting the app's own update path: an online
 * user always gets the freshly deployed index.html.
 *
 * This path READS the cache and never writes to it — deliberately. A
 * same-origin document navigation classifies `navigate`, so leaving out
 * `cache.put()` is what keeps a document response out of the Cache API.
 */
async function swNavigateNetworkFirst(request, deps = {}) {
	const doFetch = deps.fetch || fetch;
	try {
		return await doFetch(request);
	} catch (err) {
		let cache = null;
		try {
			cache = await (deps.caches || caches).open(
				deps.cacheName || SW_SHELL_CACHE,
			);
		} catch (e) {
			cache = null;
		}
		if (!cache) throw err;
		// `ignoreVary` on both lookups: the shell was precached by a WORKER
		// fetch, which sends `Accept: */*`, while a real navigation sends
		// `Accept: text/html,…`. A host that answers with `Vary: Accept` would
		// make both matches miss and offline support would silently do nothing
		// — the user just gets the browser's error page.
		const cached =
			(await cache
				.match(request, { ignoreSearch: true, ignoreVary: true })
				.catch(() => null)) ||
			(await cache
				.match(SW_NAVIGATION_FALLBACK_URL, { ignoreVary: true })
				.catch(() => null));
		if (cached) return cached;
		throw err;
	}
}

/**
 * Cache-FIRST for /_app/immutable/. Those filenames are content-hashed, so a
 * hit can never be stale. A miss is fetched and stored — that is what makes a
 * cold offline start work after one online session without precaching the
 * 48.7 MB build.
 */
async function swAssetCacheFirst(request, deps = {}) {
	const doFetch = deps.fetch || fetch;
	// The `caches` read lives inside the try, and the try catches a THROW as
	// well as a rejection: Firefox private browsing has thrown SecurityError on
	// the property access itself and Chrome throws when all site data is
	// blocked. `await caches.open(…).catch(() => null)` only handles the
	// rejection; a synchronous throw would reject this function's promise,
	// event.respondWith() would turn that into a NetworkError, and the browser
	// does NOT then fall back to the network — every build asset would fail and
	// the user would get a white screen on a perfectly good connection.
	let cache = null;
	try {
		cache = await (deps.caches || caches).open(
			deps.cacheName || SW_SHELL_CACHE,
		);
	} catch (e) {
		cache = null;
	}
	if (!cache) return doFetch(request);
	// `ignoreVary`, for the same reason the navigate path gives: the shell was
	// precached by a WORKER fetch (`Accept: */*`) while a <link rel=stylesheet>
	// asks with `Accept: text/css,*/*;q=0.1`. A host that answers `Vary: Accept`
	// would make the precached root CSS permanently unmatchable and the offline
	// shell would boot unstyled.
	const hit = await cache
		.match(request, { ignoreVary: true })
		.catch(() => null);
	// A HIT whose body is HTML was poisoned by an older build (see
	// swMayStoreAssetResponse) — an `/_app/immutable/` asset is never HTML.
	// Treat it as a miss so the entry self-heals on the next online load
	// instead of white-screening the app forever.
	if (hit && !swIsHtmlResponse(hit)) return hit;
	const response = await doFetch(request);
	if (swMayStoreAssetResponse(response, request && request.url)) {
		cache.put(request, response.clone()).catch(() => {});
	}
	return response;
}
// #endregion mirrored:swOfflineRuntime

/**
 * The offline layer's entry point. Returns null — never a Response, never a
 * rejected promise — for everything it does not own, so the twimg and
 * media-auth branches below keep their behaviour and `respondWith` is never
 * called twice for one event.
 */
function swOfflineShellResponse(request) {
	if (!SW_OFFLINE_ENABLED) return null;
	const kind = swClassifyRequest({
		method: request.method,
		mode: request.mode,
		destination: request.destination,
		url: request.url,
		appOrigin: APP_ORIGIN,
		hasAuthHeader: request.headers.has("Authorization"),
	});
	if (kind === "navigate") return swNavigateNetworkFirst(request);
	if (kind === "asset") return swAssetCacheFirst(request);
	return null;
}

function openDb() {
	return new Promise((resolve, reject) => {
		const req = indexedDB.open(DB_NAME, 1);
		req.onupgradeneeded = () => req.result.createObjectStore(DB_STORE);
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
		// A blocked upgrade (an older tab still holding the DB open) fires
		// neither onsuccess nor onerror, so without this the promise never
		// settles — and `authReady` hangs with it. The display path awaits
		// authReady, so a hang there shows NOTHING at all: fail closed, the one
		// outcome this module must never produce. Rejecting makes every caller
		// take its existing catch/fallback path and notify.
		req.onblocked = () => reject(new Error("blocked"));
	});
}

async function dbGet(key) {
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(DB_STORE, "readonly");
		const req = tx.objectStore(DB_STORE).get(key);
		req.onsuccess = () => resolve(req.result ?? null);
		req.onerror = () => reject(req.error);
	});
}

async function dbSet(key, value) {
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(DB_STORE, "readwrite");
		const req = tx.objectStore(DB_STORE).put(value, key);
		req.onsuccess = () => resolve();
		req.onerror = () => reject(req.error);
	});
}

// Every dbSet opens its own connection/transaction, so two concurrently
// running handlers would race and could persist out of order (memory says
// `true`, IndexedDB ends up `false`). Chain all writes onto one promise so
// they land in the order the messages arrived. `.then(run, run)` keeps the
// chain alive after a failed write.
let writeQueue = Promise.resolve();
function queueWrite(run) {
	writeQueue = writeQueue.then(run, run);
	return writeQueue;
}

function isValidHomeserverUrl(url) {
	try {
		const parsed = new URL(url);
		return parsed.protocol === "https:";
	} catch {
		return false;
	}
}

// ── Session record ──────────────────────────────────────────────────────────
// Hand-written mirror of src/lib/utils/nativeSessionRecord.ts — this file is
// copied verbatim into the build and cannot import TypeScript, so the rules
// live here twice. Change one, change both.
//
// Homeserver, token and identity are ONE stored value because they are only
// ever useful as one credential tuple. Four independently-written keys can
// TEAR: an account switch, a logout racing a login, or a worker killed
// mid-write leaves account A's bearer token paired with account B's homeserver,
// and this worker then sends the one to the other (external audit SEC-01). One
// key cannot tear — a reader gets the whole tuple or nothing.
//
// Every rejection below therefore means "this device has no credentials", never
// a partially-populated tuple, and null identities fail OPEN downstream (i.e.
// notify, don't inject) rather than building a garbage request out of junk.
//
// Unlike in the TypeScript copy, none of the container guards here are
// belt-and-braces: dbGet() returns whatever structured clone stored, so a real
// object, an array, a number or null can arrive where a string is expected.
const SESSION_KEY = "matrix_session_record";
const SESSION_VERSION = 1;
// The WORKER's own pre-record IndexedDB keys — deliberately not the Capacitor
// Preferences names in LEGACY_NATIVE_SESSION_KEYS, which are a different store
// on a different platform. Swept so a stale token does not sit at rest forever,
// but NEVER read back as a fallback: reading them is the bug. The access token
// is first, so a sweep that dies partway through has already removed the
// credential — and the presence probe in authReady can key off slot 0.
const LEGACY_SESSION_KEYS = [
	"accessToken",
	"homeserverUrl",
	"userId",
	"deviceId",
];

function nonBlank(value) {
	return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function validHomeserverUrl(value) {
	const raw = nonBlank(value);
	if (!raw) return null;
	// Trim BEFORE certifying, and keep the TRIMMED value: new URL() silently
	// tolerates surrounding whitespace, so "  https://hs  " would otherwise be
	// stamped valid with its padding intact and then concatenated into request
	// paths (mxGet does exactly that).
	const url = raw.trim();
	try {
		const parsed = new URL(url);
		if (parsed.protocol !== "https:" && parsed.protocol !== "http:")
			return null;
	} catch {
		// Not absolute ("/_matrix", "matrix.example.org") → we would have no
		// idea which server the token belongs to. Refuse the whole record.
		return null;
	}
	// A DELIBERATE extra restriction layered on top of the mirror, not drift
	// from it: the TS copy allows http: because a LAN homeserver works on
	// native, but this worker has only ever injected auth against https and
	// must keep doing so. Applied here so the writer and the reader agree —
	// restricting only one of them would store records that never parse.
	if (!isValidHomeserverUrl(url)) return null;
	return url;
}

/** A Matrix user id, cheaply: the identity half of the tuple. */
function validUserId(value) {
	const id = nonBlank(value);
	if (!id || !id.startsWith("@") || id.length < 2) return null;
	return id;
}

/**
 * Strict parse of the stored record — anything unexpected yields null, i.e.
 * "this device has no credentials", which every caller must treat as "contact
 * no homeserver", never as "use what's there".
 */
// Mirrors isValidPushTag in src/lib/utils/pushTag.ts.
const PUSH_TAG_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

function parseOAuthFields(rawOauth, rawExpiresAt) {
	const clientId =
		rawOauth && typeof rawOauth === "object"
			? nonBlank(rawOauth.clientId)
			: null;
	const issuer =
		rawOauth && typeof rawOauth === "object"
			? nonBlank(rawOauth.issuer)
			: null;
	if (!clientId || !issuer) return {};
	return {
		oauth: { clientId, issuer },
		...(typeof rawExpiresAt === "number" && Number.isFinite(rawExpiresAt)
			? { accessTokenExpiresAt: rawExpiresAt }
			: {}),
	};
}

function parseSessionRecord(raw) {
	if (typeof raw !== "string" || raw.trim().length === 0) return null;
	let parsed;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return null;
	}
	// Arrays and JSON primitives are not records; typeof null === "object".
	if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
		return null;
	// A record of another shape (older or newer) may mean something else by the
	// same field names — refuse rather than guess.
	if (parsed.v !== SESSION_VERSION) return null;
	const homeserverUrl = validHomeserverUrl(parsed.homeserverUrl);
	const accessToken = nonBlank(parsed.accessToken);
	const userId = validUserId(parsed.userId);
	if (!homeserverUrl || !accessToken || !userId) return null;
	// deviceId is optional by design (no device id → this worker simply never
	// suppresses), but a WRONG type means the record is corrupt, not partial.
	const rawDevice = parsed.deviceId;
	if (
		rawDevice !== undefined &&
		rawDevice !== null &&
		typeof rawDevice !== "string"
	)
		return null;
	return {
		v: SESSION_VERSION,
		homeserverUrl,
		accessToken,
		userId,
		deviceId: nonBlank(rawDevice),
		...parseOAuthFields(parsed.oauth, parsed.accessTokenExpiresAt),
		// Whether this account uses MSC4186 sliding sync.
		slidingSync: parsed.slidingSync === true,
		// The account's push tag (src/lib/utils/pushTag.ts), when it has a
		// well-formed one. Only the account map uses it.
		pushTag:
			typeof parsed.pushTag === "string" && PUSH_TAG_PATTERN.test(parsed.pushTag)
				? parsed.pushTag
				: null,
	};
}

/**
 * Build the record to store. Returns null — meaning "store nothing" — unless
 * the whole credential tuple is present and well-formed: a three-field best
 * effort is precisely the tear this record exists to make impossible.
 */
function buildSessionRecord(hs, token, user, device, oauthInfo, expiresAt, isSliding) {
	const homeserverUrl = validHomeserverUrl(hs);
	const accessToken = nonBlank(token);
	const userId = validUserId(user);
	if (!homeserverUrl || !accessToken || !userId) return null;
	return JSON.stringify({
		v: SESSION_VERSION,
		homeserverUrl,
		accessToken,
		userId,
		// Always present, explicitly null when unknown: an omitted key would be
		// indistinguishable from a truncated record.
		deviceId: nonBlank(device),
		...parseOAuthFields(oauthInfo, expiresAt),
		...(isSliding === true ? { slidingSync: true } : {}),
	});
}

let accessToken = null;
let homeserverUrl = null;
// Which account/device this worker belongs to. Needed only by the
// active-session suppression check below — null means "we don't know", which
// always resolves to "show the notification".
let userId = null;
let deviceId = null;
let oauth = null;
let accessTokenExpiresAt = null;
let slidingSync = false;
// Cached active-session heartbeat, read by shouldStayQuiet() below and reset
// here whenever the identity changes. Declared with the rest of the module
// state so the `message` listener never references it before its `let`.
let activeSessionCache = {};
// Set once the page has told us who we are (SET_AUTH) or that we are logged
// out (CLEAR_AUTH). The IndexedDB restore below checks it so it can never
// overwrite a fresher identity that arrived while its reads were in flight.
// Declared here, with the rest of the module state, so neither the restore nor
// the `message` listener can touch it before its `let`.
let authFromMessage = false;
// Device-global "hide message text in notifications" privacy setting, mirrored
// from the page (SET_NOTIF_PRIVACY). Mirrors src/lib/utils/notificationPrivacy.ts
// by hand — this file is not bundled and cannot import it. Change one, change both.
let hideNotificationBody = false;
// The account's "Ring for incoming DM calls" setting (SET_RING_ENABLED).
// Default on, like the setting.
let ringEnabled = true;
// Per-user read receipt privacy: { userId: boolean } where true = private receipts.
// Hydrated from IDB and kept in sync via SET_RECEIPT_PRIVACY.
let receiptPrivacyByUser = {};
// Per-room overrides: { userId: { roomId: bool } }, from the same message's
// optional `rooms` field. Persisted under "receiptRoomPrivacyByUser".
let receiptRoomPrivacyByUser = {};
// Every account signed in on this origin, user id → session, mirrored from the
// page (SET_ACCOUNTS) and kept in IndexedDB. A push names its account (the
// pusher's default_payload: `zam_tag`, a random per-account tag, or on pushers
// from before tags the user id as `zam_account`) and is handled with THAT
// account's session, so pushes for accounts other than the active one still
// notify. The field names mirror src/lib/utils/pushTag.ts.
// Same IndexedDB-held credentials as SESSION_KEY, one per account.
let accountSessions = {};
// Like authFromMessage, for the account map.
let accountsFromMessage = false;
const ACCOUNTS_KEY = "matrix_session_accounts";

// The stored map ({ userId: record string }, from serializeNativeAccounts in
// src/lib/utils/nativeSessionRecord.ts) parsed with the same strict reader as
// the single record; an entry filed under another user id is dropped.
function parseAccountSessions(raw) {
	const out = {};
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
	for (const key of Object.keys(raw)) {
		const session = parseSessionRecord(raw[key]);
		if (session && session.userId === key) out[key] = session;
	}
	return out;
}

// The active account's session, or null.
function activeSessionRecord() {
	if (!accessToken || !homeserverUrl || !userId) return null;
	return {
		accessToken,
		homeserverUrl,
		userId,
		deviceId,
		oauth,
		accessTokenExpiresAt,
		slidingSync,
	};
}

// The user id a push names, from its payload: the account whose push tag it
// carries, else the legacy plain user id. Null when it names none (a pusher
// that predates naming accounts). A tag no account here holds yields the tag
// itself, which matches no session: generic text, never another account's.
function accountOfPush(data) {
	const tag = typeof data.zam_tag === "string" ? data.zam_tag : "";
	if (tag) {
		for (const uid of Object.keys(accountSessions)) {
			if (accountSessions[uid].pushTag === tag) return uid;
		}
		return tag;
	}
	return typeof data.zam_account === "string" && data.zam_account
		? data.zam_account
		: null;
}

// The session for the account a push names: the active one when it names
// that account, or none while it is the only account here; else that
// account's entry.
// Null for an account no longer signed in here: generic text, unattributed.
function sessionForAccount(account) {
	const active = activeSessionRecord();
	// A push naming no account is the active one's only when it is the only
	// account here: with several, it is left unattributed rather than shown
	// under whichever account is active (MatrixMessagingService.resolveSession).
	if (!account) return Object.keys(accountSessions).length > 1 ? null : active;
	if (active && active.userId === account) return active;
	return accountSessions[account] || null;
}

const authReady = (async () => {
	// ONE read for the whole credential tuple. It used to be four, which was
	// four chances to read a torn set (see the record mirror above).
	const storedRecord = await dbGet(SESSION_KEY);
	// Fail open to today's behaviour: anything other than an explicit stored
	// `true` (missing value, null, legacy junk) means "show bodies". Hydrated
	// BEFORE the `authFromMessage` bail-out below — it is not part of the
	// credential tuple, and returning early used to skip it entirely, leaving
	// bodies visible when a SET_AUTH won the startup race. SET_NOTIF_PRIVACY
	// still wins over this read: that handler awaits `authReady` first.
	hideNotificationBody = (await dbGet("hideNotificationBody")) === true;
	ringEnabled = (await dbGet("ringEnabled")) !== false;
	// Hydrate receipt privacy map. Junk → empty object (fail closed to private).
	// A failed read must not reject authReady (the credential hydration
	// below depends on it); the map just stays empty, which fails closed.
	const storedPrivacy = await dbGet("receiptPrivacyByUser").catch(() => null);
	receiptPrivacyByUser =
		storedPrivacy && typeof storedPrivacy === "object" ? storedPrivacy : {};
	// Same junk-tolerant shape for the per-room map: each user's entry is
	// re-validated, anything malformed becomes {} for that user.
	const storedRooms = await dbGet("receiptRoomPrivacyByUser").catch(() => null);
	receiptRoomPrivacyByUser = {};
	if (storedRooms && typeof storedRooms === "object" && !Array.isArray(storedRooms)) {
		for (const uid of Object.keys(storedRooms)) {
			receiptRoomPrivacyByUser[uid] = parseReceiptRoomPrivacy(storedRooms[uid]);
		}
	}
	// Installs that predate the record still have the four per-key values at
	// rest. They are NEVER read back — reading them is the bug — but they are
	// swept so a stale token does not sit there forever. Slot 0 is the access
	// token, so its absence means the sweep already happened (or never had
	// anything to do): one extra read that costs nothing on every later start.
	// `.catch()` because this is housekeeping, and housekeeping must not be
	// able to fail the hydration that the push path depends on.
	const legacyToken = await dbGet(LEGACY_SESSION_KEYS[0]).catch(() => null);
	if (legacyToken != null) {
		// Queued but deliberately NOT awaited: `authReady` gates the push
		// display path, so it must never wait on a write — nor inherit its
		// failure. Nothing reads these keys, so nothing waits on the result.
		for (const key of LEGACY_SESSION_KEYS) {
			queueWrite(() => dbSet(key, null)).catch(() => {});
		}
	}
	// A SET_AUTH / CLEAR_AUTH message can land while these reads are in flight;
	// it is by definition fresher than what IndexedDB held, so it wins.
	// Overwriting it would leave the worker on a stale deviceId, which then
	// fails to match the blob's — and the worker would suppress a push meant
	// for the device that is actually running it (or resurrect an identity a
	// logout just cleared).
	// The other accounts' sessions. A SET_ACCOUNTS that landed meanwhile is
	// fresher, so it wins.
	const storedAccounts = await dbGet(ACCOUNTS_KEY).catch(() => null);
	if (!accountsFromMessage) accountSessions = parseAccountSessions(storedAccounts);
	if (authFromMessage) return;
	// All four fields or none of them: a record that does not validate means
	// "no credentials", never "use the parts that survived".
	const session = parseSessionRecord(storedRecord);
	if (session) {
		accessToken = session.accessToken;
		homeserverUrl = session.homeserverUrl;
		userId = session.userId;
		deviceId = session.deviceId;
		oauth = session.oauth || null;
		accessTokenExpiresAt = session.accessTokenExpiresAt ?? null;
		slidingSync = session.slidingSync === true;
	}
})();

/**
 * Take down every notification this service worker posted.
 *
 * Unscoped on purpose: the tag-scoped close further down handles "this room
 * is now read", but on the way out of a session there is no room to scope to
 * — leaving a signed-out user's message text on screen is audit finding
 * PRIV-02. `getNotifications()` only ever returns this registration's own
 * notifications, so the page's `new Notification(...)` popups are NOT covered
 * here; AppShell closes those itself.
 */
function closeAllNotifications() {
	try {
		return self.registration
			.getNotifications()
			.then((list) => {
				for (const n of list) {
					try {
						n.close();
					} catch (e) {
						/* already gone */
					}
				}
			})
			.catch(() => {});
	} catch (e) {
		return Promise.resolve();
	}
}

/**
 * What a notification carries for its click handler.
 *
 * With no identity we cannot say whose message this is, so we deliberately
 * post a notification that is NOT routable — it still shows (web push is
 * userVisibleOnly, something must appear) but clicking it only focuses the
 * app. That is what lets the page fail OPEN on an unstamped notification
 * without reopening PRIV-02: nothing this build posts is both routable and
 * unattributable.
 */
function notificationData(roomId, isCall, eventId, postedBy, built) {
	if (!postedBy) return {};
	const d = roomId
		? { roomId: roomId, userId: postedBy }
		: { userId: postedBy };
	// The event the push named, so a tap jumps to the exact message instead of
	// merely opening the room. Only meaningful alongside a room id.
	if (roomId && eventId) d.eventId = eventId;
	if (roomId && built) {
		if (typeof built.eventTs === "number" && built.eventTs > 0) {
			d.eventTs = built.eventTs;
		}
		if (built.eventFetched) {
			d.threadKnown = true;
			if (built.threadRoot) d.threadRoot = built.threadRoot;
		}
	}
	// A call notification carries this so notificationclick's Accept knows to
	// join, not just open the room.
	if (isCall) d.isCall = true;
	// An invite carries what Accept needs with no page open: whether it is a
	// DM, and who sent it (see handleInviteAction).
	if (roomId && built && built.isInvite) {
		d.invite = true;
		d.inviteDirect = !!built.inviteDirect;
		d.inviterId = built.inviterId || "";
	}
	return d;
}

/**
 * Whether a displayed notification counts toward the app icon badge. Message
 * and mention notifications count (one per room). Call rings, invites and the
 * silent placeholders do not.
 */
function isBadgeCounted(n) {
	if (!n) return false;
	if (typeof n.tag === "string" && /^(silent:|call:)/.test(n.tag)) return false;
	const d = n.data;
	return !(d && typeof d === "object" && (d.isCall === true || d.invite === true));
}

/**
 * Sets the app icon badge from the message notifications still on screen, or
 * clears it at zero. Best effort: feature-checked and error-swallowing, so a
 * badge failure never throws or holds up a notification.
 */
async function updateAppBadgeFromNotifications() {
	try {
		const nav = self.navigator;
		if (!nav || !("setAppBadge" in nav) || !("clearAppBadge" in nav)) return;
		const list = await self.registration.getNotifications();
		const count = list.filter(isBadgeCounted).length;
		if (count > 0) await nav.setAppBadge(count);
		else await nav.clearAppBadge();
		// An open page counts differently and can't see this change, so it sends
		// its own count again while it is in view (PwaIntegration.svelte).
		const clients = await self.clients.matchAll({
			type: "window",
			includeUncontrolled: true,
		});
		for (const client of clients) client.postMessage({ type: "APP_BADGE_SET" });
	} catch {
		/* the badge is cosmetic */
	}
}

// Set once the activate handler has run — i.e. this worker now controls its
// clients and its fetch handler will intercept their <img> media requests.
let swActivated = false;

// Whether this worker is the active one. `swActivated` alone is not enough: the
// browser stops an idle worker and starts it again for the next event (Android
// does this constantly), and a restarted worker never sees `activate` again, so
// it never told the page media auth was ready.
function isActivated() {
	return swActivated || self.serviceWorker?.state === "activated";
}

// Tell controlled pages that authenticated media will now succeed: the worker is
// both activated (controlling the page, so it sees the <img> request) AND holds a
// token (so it can inject the Authorization header). Pages listen for this to
// retry any avatar/image that 401'd during the startup race, so a fresh load or
// SW update self-heals instead of stranding broken images until a manual reload.
// Called from BOTH the activate handler and the SET_AUTH handler because either
// can be the last of the pair to happen.
function broadcastMediaAuthReady() {
	if (!isActivated() || !accessToken) return;
	self.clients
		.matchAll({ includeUncontrolled: false, type: "window" })
		.then((clients) => {
			for (const c of clients) {
				try {
					c.postMessage({ type: "MEDIA_AUTH_READY" });
				} catch (e) {
					/* client gone */
				}
			}
		})
		.catch(() => {});
}

// Direct file transfers (src/lib/matrix/fileTransferStream.ts). The page feeds
// a received file down a MessagePort and this turns it into the response to a
// download request, so the browser saves it as one long ordinary download.
const FILE_STREAM_PATH = "/__zam_file_stream/";
const fileStreams = new Map();

function openFileStream(id, name, size, port) {
	let finish = () => {};
	const stream = {
		finished: new Promise((resolve) => {
			finish = resolve;
		}),
		name,
		size,
		port,
	};
	const end = () => {
		fileStreams.delete(id);
		port.close();
		finish();
	};
	let controller = null;
	stream.body = new ReadableStream({
		start(c) {
			controller = c;
		},
		pull() {
			port.postMessage({ type: "pull" });
		},
		cancel() {
			// The user cancelled the download in the browser.
			port.postMessage({ type: "cancelled" });
			end();
		},
	});
	port.onmessage = (e) => {
		const type = e.data?.type;
		if (type === "chunk") controller.enqueue(e.data.data);
		else if (type === "ping") port.postMessage({ type: "pong" });
		else if (type === "done") {
			controller.close();
			end();
		} else if (type === "error") {
			controller.error(new Error("transfer failed"));
			end();
		}
	};
	fileStreams.set(id, stream);
}

function fileStreamResponse(event, parsedUrl) {
	const id = parsedUrl.pathname.slice(FILE_STREAM_PATH.length);
	const stream = fileStreams.get(id);
	if (!stream) return new Response(null, { status: 404 });
	event.waitUntil(stream.finished);
	stream.port.postMessage({ type: "started" });
	return new Response(stream.body, {
		headers: {
			"Content-Type": "application/octet-stream",
			"Content-Length": String(stream.size),
			"Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(stream.name)}`,
			"X-Content-Type-Options": "nosniff",
		},
	});
}

self.addEventListener("message", (event) => {
	// Only accept messages from the app's own origin
	if (event.origin !== APP_ORIGIN) return;
	if (event.data?.type === "FILE_STREAM_OPEN" && event.ports[0]) {
		const { id, name, size } = event.data;
		openFileStream(id, name, size, event.ports[0]);
		return;
	}
	// The page asks before it registers a pusher that needs confirmPusher: an
	// older worker may still be running.
	if (event.data?.type === "CONFIRMS_PUSHERS" && event.ports[0]) {
		event.ports[0].postMessage(true);
		return;
	}
	if (event.data?.type === "DESKTOP_PUSH" && event.ports[0]) {
		event.waitUntil(
			handleDesktopPush(event.data.data, event.data.shown, event.ports[0]),
		);
		return;
	}
	if (event.data?.type === "DESKTOP_REPLY" && event.ports[0]) {
		event.waitUntil(handleDesktopReply(event.data.reply, event.ports[0]));
		return;
	}
	if (event.data?.type === "DESKTOP_PUSH_CLOSED") {
		desktopShown.delete(event.data.tag);
		return;
	}
	// Hold the event open for the whole async body: without waitUntil the
	// worker is terminable as soon as the sync part returns, so a toggle
	// followed by closing the tab could update memory but lose the
	// IndexedDB write — and the SW is cold for essentially every push.
	event.waitUntil(
		(async () => {
			if (event.data?.type === "SET_AUTH") {
				// Validate and normalise ONCE, then drive both memory and the
				// write from that single result. Memory is what the fetch
				// handler reads immediately and the record is what the next
				// cold start reads; deriving both from one parse is what makes
				// it impossible for them to describe different accounts.
				//
				// NEW COUPLING, introduced with the record: the identity is now
				// load-bearing for EVERYTHING. SET_AUTH used to set accessToken
				// and homeserverUrl even with no userId, so authenticated-media
				// injection in the fetch handler worked without an identity;
				// now a missing or malformed userId makes buildSessionRecord
				// return null, which zeroes the whole tuple and kills media auth
				// and push enrichment as well as active-session suppression.
				// Unreachable today — createAuthenticatedClient() in
				// src/lib/matrix/client.ts requires `userId: string`, so
				// getUserId() is never null by the time initServiceWorker posts
				// SET_AUTH. A future SSO/OIDC path that lands a token before the
				// user id is known would trip it, and silently.
				const record = buildSessionRecord(
					event.data.homeserverUrl,
					event.data.accessToken,
					event.data.userId,
					event.data.deviceId,
					event.data.oauth,
					event.data.accessTokenExpiresAt,
					event.data.slidingSync,
				);
				// Guaranteed non-null whenever `record` is: build and parse run
				// the same checks over the same values.
				const session = parseSessionRecord(record);
				// Set even when the message carries no usable session. The page
				// has told us what the current session IS; if that does not
				// validate, the answer is "no credentials", not "keep using the
				// previous account's" — and the startup read must not put an
				// older identity back either.
				authFromMessage = true;
				accessToken = session ? session.accessToken : null;
				homeserverUrl = session ? session.homeserverUrl : null;
				userId = session ? session.userId : null;
				deviceId = session ? session.deviceId : null;
				oauth = session ? session.oauth || null : null;
				accessTokenExpiresAt = session
					? (session.accessTokenExpiresAt ?? null)
					: null;
				slidingSync = session ? session.slidingSync === true : false;
				// A new identity invalidates any cached heartbeat decision.
				activeSessionCache = {};
				await queueWrite(async () => {
					if (!record) {
						// Nothing complete to store — and a PREVIOUS account's
						// record must not be left where the next cold start
						// would read it in place of the one we just refused.
						await dbSet(SESSION_KEY, null);
						return;
					}
					try {
						// ONE write: IndexedDB gives us no transaction across
						// keys, so the only way homeserver / token / identity
						// cannot come apart is being a single value.
						await dbSet(SESSION_KEY, record);
					} catch (err) {
						// A failed write must not leave the last account's
						// tuple readable on the next cold start.
						try {
							await dbSet(SESSION_KEY, null);
						} catch {
							/* nothing more we can do */
						}
						throw err;
					}
				});
				// Token is now in memory — if we already control the page, its
				// media requests will succeed; tell it to retry any that 401'd.
				broadcastMediaAuthReady();
				await prunePickerThumbCaches();
			} else if (event.data?.type === "SET_ACCOUNTS") {
				// Every account signed in on this origin (see accountSessions).
				// Sent whenever the page's account registry changes, so an
				// account signed out drops out here too.
				const records = event.data.records;
				accountsFromMessage = true;
				accountSessions = parseAccountSessions(records);
				activeSessionCache = {};
				await queueWrite(() =>
					dbSet(
						ACCOUNTS_KEY,
						records && typeof records === "object" ? records : null,
					),
				);
				// An account signed out here takes its picker thumbnails and its
				// read receipt settings, which name its rooms, along.
				await prunePickerThumbCaches();
				await pruneReceiptPrivacy();
			} else if (event.data?.type === "GET_MEDIA_AUTH_STATUS") {
				// The page asks whether it can leave media auth to us. Answer
				// after the stored token has been read, never with a guess.
				await authReady.catch(() => {});
				event.source?.postMessage({
					type: "MEDIA_AUTH_STATUS",
					hasToken: !!accessToken,
					activated: isActivated(),
				});
			} else if (event.data?.type === "CLEAR_AUTH") {
				// Logout / session expiry — forget the token so we stop injecting it,
				// and the identity so a stale device id can't silence this worker.
				authFromMessage = true;
				accessToken = null;
				homeserverUrl = null;
				userId = null;
				deviceId = null;
				oauth = null;
				accessTokenExpiresAt = null;
				slidingSync = false;
				activeSessionCache = {};
				await queueWrite(async () => {
					// The record holds the token, so it goes FIRST and alone:
					// if anything below throws, the credential is already gone.
					await dbSet(SESSION_KEY, null);
					// Then the pre-record keys, each independently guarded so
					// one failure cannot strand the copies after it — an
					// upgraded install would otherwise keep a second copy of
					// the token at rest right through logout.
					for (const key of LEGACY_SESSION_KEYS) {
						try {
							await dbSet(key, null);
						} catch {
							/* best effort — the token is already gone */
						}
					}
				});
				// Credentials are gone; now take the notifications that were
				// posted under them off the screen.
				await closeAllNotifications();
				await prunePickerThumbCaches();
			} else if (event.data?.type === "CLEAR_NOTIFICATIONS") {
				// An account switch keeps a valid session (the next account's
				// boot re-sends SET_AUTH), so it must not clear auth — but the
				// previous account's notifications still have to go.
				await closeAllNotifications();
			} else if (event.data?.type === "CLOSE_READ_NOTIFICATIONS") {
				// The app came into view or something was read. No push says so
				// on iOS, where Home Screen apps ask for event pushes only.
				await authReady.catch(() => {});
				const sessions = new Map(Object.entries(accountSessions));
				const active = activeSessionRecord();
				if (active) sessions.set(active.userId, active);
				let closed = 0;
				for (const session of sessions.values()) {
					closed += await closeReadRoomNotifications(session).catch(() => 0);
				}
				if (closed > 0) await updateAppBadgeFromNotifications();
			} else if (event.data?.type === "SET_NOTIF_PRIVACY") {
				// Wait out startup hydration first: its stored read lands after this
				// handler starts and would otherwise clobber the newer value with the
				// pre-toggle one (leaving bodies visible until the SW restarts).
				await authReady.catch(() => {});
				hideNotificationBody = event.data.hideBody === true;
				const hide = hideNotificationBody;
				await queueWrite(() => dbSet("hideNotificationBody", hide));
			} else if (event.data?.type === "SET_RING_ENABLED") {
				await authReady.catch(() => {});
				ringEnabled = event.data.enabled !== false;
				const enabled = ringEnabled;
				await queueWrite(() => dbSet("ringEnabled", enabled));
			} else if (event.data?.type === "SET_RECEIPT_PRIVACY") {
				// Per-user receipt privacy setting. Validate: userId must be a
				// non-empty string, private must be boolean; ignore junk.
				const userId = event.data.userId;
				const priv = event.data.private;
				if (typeof userId === "string" && userId && typeof priv === "boolean") {
					await authReady.catch(() => {});
					receiptPrivacyByUser[userId] = priv;
					// Persist the whole map (shallow copy to avoid a race with the
					// next handler that might mutate the live object).
					const copy = { ...receiptPrivacyByUser };
					await queueWrite(() => dbSet("receiptPrivacyByUser", copy));
					// `rooms` REPLACES this user's map; absent or junk → {}.
					receiptRoomPrivacyByUser[userId] = parseReceiptRoomPrivacy(
						event.data.rooms,
					);
					const roomsCopy = { ...receiptRoomPrivacyByUser };
					await queueWrite(() => dbSet("receiptRoomPrivacyByUser", roomsCopy));
				}
			}
		})().catch(() => {}),
	);
});

// ── Media lane ──────────────────────────────────────────────────────────────
// Image downloads from the homeserver share a small lane per origin, so they
// never take every connection the sync long-poll needs. Mirrors the rule in
// src/lib/utils/requestLanes.ts (change both): 2 in flight on HTTP/1.x, 6 on
// HTTP/2 and HTTP/3, and 2 while the protocol is unknown. A slot is held until
// the body is read, cancelled or errored, and a request that aborts while it
// waits leaves the queue. Only <img> requests are laned: video and audio
// stream for a long time and would hold a slot for the whole playback.
const mediaLaneWaiting = [];
let mediaLaneActive = 0;
const mediaLaneProtocols = new Map();

function mediaLaneUnderOrigin(name, origin) {
	if (name.indexOf(origin) !== 0) return false;
	const rest = name.slice(origin.length);
	return rest === "" || rest[0] === "/" || rest[0] === "?" || rest[0] === "#";
}

// The protocol the homeserver was last fetched over, from this worker's
// resource timing. Remembered once seen. Empty until a request has shown one.
function mediaLaneProtocol(origin) {
	const known = mediaLaneProtocols.get(origin);
	if (known) return known;
	let found = "";
	try {
		const entries = self.performance.getEntriesByType("resource");
		for (const e of entries) {
			if (e.nextHopProtocol && mediaLaneUnderOrigin(e.name, origin))
				found = e.nextHopProtocol;
		}
	} catch {
		found = "";
	}
	if (found) mediaLaneProtocols.set(origin, found);
	return found;
}

function mediaLaneLimit(origin) {
	const p = mediaLaneProtocol(origin).toLowerCase();
	return p.indexOf("h2") === 0 || p.indexOf("h3") === 0 ? 6 : 2;
}

function mediaLaneAbortError(signal) {
	return signal && signal.reason !== undefined
		? signal.reason
		: new DOMException("Aborted", "AbortError");
}

function mediaLaneAcquire(origin, signal) {
	if (signal && signal.aborted)
		return Promise.reject(mediaLaneAbortError(signal));
	if (
		mediaLaneWaiting.length === 0 &&
		mediaLaneActive < mediaLaneLimit(origin)
	) {
		mediaLaneActive++;
		return Promise.resolve();
	}
	return new Promise((resolve, reject) => {
		const onAbort = () => {
			const i = mediaLaneWaiting.indexOf(waiter);
			if (i >= 0) mediaLaneWaiting.splice(i, 1);
			reject(mediaLaneAbortError(signal));
		};
		const waiter = {
			origin,
			grant() {
				if (signal) signal.removeEventListener("abort", onAbort);
				mediaLaneActive++;
				resolve();
			},
		};
		mediaLaneWaiting.push(waiter);
		if (signal) signal.addEventListener("abort", onAbort);
	});
}

function mediaLaneRelease() {
	// Never below zero: a stray second release must not grant extra slots.
	if (mediaLaneActive > 0) mediaLaneActive--;
	while (
		mediaLaneWaiting.length > 0 &&
		mediaLaneActive < mediaLaneLimit(mediaLaneWaiting[0].origin)
	) {
		mediaLaneWaiting.shift().grant();
	}
}

// The response with its slot released when the body is done. The body is
// re-streamed through a ReadableStream so the slot covers the transfer.
// `signal` is the page's request signal. The browser may drop a response
// without reading or cancelling its body once the page has aborted, so an
// abort also cancels the body and frees the slot here.
function mediaLaneResponse(res, signal) {
	let released = false;
	const release = () => {
		if (!released) {
			released = true;
			mediaLaneRelease();
		}
	};
	if (!res.body || res.status === 204 || res.status === 304) {
		release();
		return res;
	}
	if (signal && signal.aborted) {
		// Already aborted: nothing will read this, so drop the body now.
		release();
		if (res.body) res.body.cancel().catch(() => {});
		return res;
	}
	const reader = res.body.getReader();
	let controllerRef = null;
	let finished = false;
	let onAbort = null;
	// Ends the hold exactly once: releases the slot and detaches the abort
	// listener. Every path (done, error, cancel, abort) goes through here.
	const finish = () => {
		finished = true;
		if (signal && onAbort) signal.removeEventListener("abort", onAbort);
		onAbort = null;
		release();
	};
	const body = new ReadableStream({
		start(controller) {
			controllerRef = controller;
		},
		pull(controller) {
			return reader.read().then(
				({ done, value }) => {
					if (finished) return;
					if (done) {
						finish();
						controller.close();
					} else {
						controller.enqueue(value);
					}
				},
				(err) => {
					if (finished) return;
					finish();
					controller.error(err);
				},
			);
		},
		cancel(reason) {
			finish();
			return reader.cancel(reason);
		},
	});
	if (signal) {
		onAbort = () => {
			const err = mediaLaneAbortError(signal);
			finish();
			reader.cancel(err).catch(() => {});
			try {
				controllerRef.error(err);
			} catch {
				// Already closed or errored.
			}
		};
		signal.addEventListener("abort", onAbort);
	}
	return new Response(body, {
		status: res.status,
		statusText: res.statusText,
		headers: res.headers,
	});
}

self.addEventListener("fetch", (event) => {
	// Web Share Target (manifest share_target.action). The browser POSTs the
	// shared payload here; stash it in IndexedDB and redirect to a normal GET
	// the app boot consumes (/?share_target=1). UNTRUSTED input — we only
	// STASH, never act on it. Guard: only intercept when method === POST,
	// origin matches, pathname is /share-target, and mode === navigate.
	// Anything else falls through (not swallowed, not respondWith'd).
	if (isShareTargetPost(event.request, APP_ORIGIN)) {
		event.respondWith(
			(async () => {
				try {
					const form = await event.request.formData();
					const allFiles = form
						.getAll("files")
						.filter(
							(f) => f && typeof f === "object" && "size" in f,
						);
					const { kept, dropped } = limitShareFiles(allFiles);
					await dbSet("share_target_payload", {
						title: form.get("title") || "",
						text: form.get("text") || "",
						url: form.get("url") || "",
						files: kept,
						droppedFiles: dropped > 0 ? dropped : undefined,
						ts: Date.now(),
					});
				} catch (e) {
					/* malformed multipart — still redirect to a clean page */
				}
				return Response.redirect("/?share_target=1", 303);
			})(),
		);
		return;
	}

	// Ahead of the offline shell, which would answer this navigation itself.
	if (
		event.request.url.startsWith(`${APP_ORIGIN}${FILE_STREAM_PATH}`) &&
		event.request.method === "GET"
	) {
		event.respondWith(
			fileStreamResponse(event, new URL(event.request.url)),
		);
		return;
	}

	// Offline app shell first (audit PWA-01). Returns null for everything it
	// does not own — navigations and /_app/immutable/ GETs only — so the twimg
	// and media-auth branches below are unchanged and respondWith is never
	// called twice for one event.
	const shell = swOfflineShellResponse(event.request);
	if (shell) {
		event.respondWith(shell);
		return;
	}

	const url = event.request.url;

	let parsedUrl;
	try {
		parsedUrl = new URL(url);
	} catch {
		return;
	}

	// No-referrer proxy for X's and Bluesky's video servers — no fallback to avoid leaking Referer
	if (
		parsedUrl.hostname === "video.twimg.com" ||
		parsedUrl.hostname === "video.bsky.app"
	) {
		event.respondWith(
			fetch(
				new Request(url, {
					method: event.request.method,
					headers: event.request.headers,
					mode: "cors",
					credentials: "omit",
					referrerPolicy: "no-referrer",
				}),
			),
		);
		return;
	}

	// Only inject auth on HTML-element-initiated requests (img, video, audio, etc.)
	// JS fetch calls (destination === '') already include auth headers themselves
	const isElementRequest =
		event.request.destination !== "" &&
		event.request.destination !== "document" &&
		event.request.destination !== "script" &&
		event.request.destination !== "style";
	const alreadyHasAuth = event.request.headers.has("Authorization");
	// Only inject the token on the authenticated MEDIA endpoints — never on any
	// other /_matrix/ path. This matches the URLs mxcToHttp builds (download +
	// thumbnail under /_matrix/client/v1/media/) and the push-notification
	// thumbnail below, so the access token can't leak onto other homeserver APIs.
	// `includes` (not `startsWith`) so homeservers mounted under a base path
	// (e.g. https://host/matrix/_matrix/client/v1/media/…) still match; the
	// origin + base-path checks below further constrain the destination.
	if (
		!parsedUrl.pathname.includes("/_matrix/client/v1/media/") ||
		!isElementRequest ||
		alreadyHasAuth
	)
		return;

	// Picker thumbnails (src/lib/utils/pickerThumbCache.ts): drop the marker
	// before anything is sent, so the homeserver never sees it.
	const pickerThumb =
		parsedUrl.pathname.includes("/_matrix/client/v1/media/thumbnail/") &&
		parsedUrl.searchParams.has(PICKER_THUMB_PARAM);
	let forwardUrl = url;
	if (pickerThumb) {
		const stripped = new URL(url);
		stripped.searchParams.delete(PICKER_THUMB_PARAM);
		forwardUrl = stripped.href;
	}
	const passThrough = () =>
		pickerThumb ? fetch(forwardUrl) : fetch(event.request);

	event.respondWith(
		authReady
			.then(() => {
				// Check ORIGIN (scheme + host + port, not just hostname — a
				// media URL on the homeserver's host at an attacker-chosen
				// port or over plain http must not receive the token) and the
				// path prefix, so two homeservers on the same domain at
				// different paths can't cross-contaminate either.
				// Mirrors src/lib/utils/mediaAuthOrigin.ts — change both; its
				// test reads this file and pins the pair together.
				let hsUrl;
				try {
					hsUrl = new URL(homeserverUrl);
				} catch {
					return passThrough();
				}
				const hsBase = hsUrl.pathname.endsWith("/")
					? hsUrl.pathname
					: hsUrl.pathname + "/";
				const reqBase = parsedUrl.pathname.endsWith("/")
					? parsedUrl.pathname
					: parsedUrl.pathname + "/";
				if (
					!accessToken ||
					parsedUrl.origin !== hsUrl.origin ||
					!reqBase.startsWith(hsBase)
				)
					return passThrough();

				const headers = new Headers(event.request.headers);
				headers.set("Authorization", `Bearer ${accessToken}`);
				if (pickerThumb && userId)
					return pickerThumbResponse(event, forwardUrl, headers, userId);
				const init = {
					method: event.request.method,
					headers,
					cache: "default",
					// Below sync (which is high priority and not intercepted here).
					priority: "low",
					// The page aborts offscreen <img> loads; stop the download with it.
					signal: event.request.signal,
				};
				if (event.request.destination !== "image")
					return fetch(forwardUrl, init);
				return mediaLaneAcquire(hsUrl.origin, event.request.signal).then(
					() =>
						fetch(forwardUrl, init).then(
							(res) => mediaLaneResponse(res, event.request.signal),
							(err) => {
								mediaLaneRelease();
								throw err;
							},
						),
				);
			})
			.catch((err) => {
				// An aborted request is over; don't go fetch it anyway.
				if (event.request.signal && event.request.signal.aborted)
					throw err;
				return passThrough();
			}),
	);
});

// ── Picker thumbnail cache ──────────────────────────────────────────────────
// Custom emoji / sticker thumbnails the pickers show, kept on the device so a
// picker reopens without re-downloading every image. See
// src/lib/utils/pickerThumbCache.ts, which holds the page half and the
// constants repeated here (pickerThumbCache.test.ts pins them together).
//
// This is the one place the worker stores media fetched with the access
// token, so it is fenced in: only thumbnails the page marked, one cache per
// account, and that cache is deleted once the account is not signed in here
// (prunePickerThumbCaches, run on SET_AUTH / SET_ACCOUNTS / CLEAR_AUTH).
// An mxc:// image never changes, so an entry never goes stale.
const PICKER_THUMB_PARAM = "zam_picker_thumb";
const PICKER_THUMB_CACHE_PREFIX = "zam-picker-thumbs:";
// Bound the cache: thumbnails are small, but packs come and go.
const PICKER_THUMB_MAX_ENTRIES = 5000;
let pickerThumbPutsSinceTrim = 0;

async function pickerThumbResponse(event, fetchUrl, headers, forUser) {
	let cache = null;
	try {
		cache = await caches.open(PICKER_THUMB_CACHE_PREFIX + forUser);
		// ignoreVary: the stored response may say `Vary: Authorization`, and
		// the lookup carries no header.
		const hit = await cache.match(fetchUrl, { ignoreVary: true });
		if (hit) return hit;
	} catch {
		cache = null;
	}
	const res = await fetch(fetchUrl, {
		headers,
		cache: "default",
		signal: event.request.signal,
	});
	const type = res.headers.get("content-type") || "";
	// Store only a whole image, and only if the account is still the one we
	// fetched for: a put after sign-out would recreate a pruned cache.
	if (cache && res.status === 200 && type.startsWith("image/")) {
		const copy = res.clone();
		event.waitUntil(
			(async () => {
				if (userId !== forUser) return;
				await cache.put(fetchUrl, copy);
				if (++pickerThumbPutsSinceTrim >= 100) {
					pickerThumbPutsSinceTrim = 0;
					const keys = await cache.keys();
					// keys() is in insertion order: drop the oldest.
					const excess = keys.length - PICKER_THUMB_MAX_ENTRIES;
					for (let i = 0; i < excess; i++) await cache.delete(keys[i]);
				}
			})().catch(() => {}),
		);
	}
	return res;
}

// Delete the picker thumbnail cache of every account not signed in here.
async function prunePickerThumbCaches() {
	if (typeof caches === "undefined") return;
	// The stored account list is read in authReady; before that an empty
	// list would delete every other signed-in account's cache.
	await authReady.catch(() => {});
	const keep = new Set(Object.keys(accountSessions));
	if (userId) keep.add(userId);
	try {
		for (const name of await caches.keys()) {
			if (!name.startsWith(PICKER_THUMB_CACHE_PREFIX)) continue;
			if (!keep.has(name.slice(PICKER_THUMB_CACHE_PREFIX.length)))
				await caches.delete(name);
		}
	} catch {
		/* best effort */
	}
}

// Forget the read receipt settings of every account not signed in here. The
// page sends an account's own again on every start.
async function pruneReceiptPrivacy() {
	await authReady.catch(() => {});
	const signedIn = (uid) => uid === userId || !!accountSessions[uid];
	for (const [key, map] of [
		["receiptPrivacyByUser", receiptPrivacyByUser],
		["receiptRoomPrivacyByUser", receiptRoomPrivacyByUser],
	]) {
		const gone = Object.keys(map).filter((uid) => !signedIn(uid));
		if (gone.length === 0) continue;
		for (const uid of gone) delete map[uid];
		const copy = { ...map };
		await queueWrite(() => dbSet(key, copy)).catch(() => {});
	}
}

// ── Web Push (PWA notifications) ────────────────────────────────────────────
// Sygnal sends "event_id_only" web push: just event_id / room_id. We fetch the
// event/room/sender from the homeserver (using the stored auth) to show a
// useful notification, then fall back to a generic one.

const SW_TOKEN_REFRESH_MARGIN_MS = 60000;
const swRefreshInFlight = new Map();

function sessionNeedsRefresh(session, now) {
	return !!(
		session &&
		session.oauth &&
		typeof session.accessTokenExpiresAt === "number" &&
		session.accessTokenExpiresAt > 0 &&
		session.accessTokenExpiresAt - now <= SW_TOKEN_REFRESH_MARGIN_MS
	);
}

async function refreshSwSession(session) {
	if (!session || !session.oauth || !session.userId) return null;
	const existing = swRefreshInFlight.get(session.userId);
	if (existing) return existing;
	const run = (async () => {
		const headless = self.pushDecryptHeadless;
		if (!headless || typeof headless.refreshHeadless !== "function") return null;
		const fresh = await headless
			.refreshHeadless({
				userId: session.userId,
				accessToken: session.accessToken,
				fetchFn: sessionFetch(session),
			})
			.catch(() => null);
		if (!fresh || typeof fresh.accessToken !== "string" || !fresh.accessToken) {
			return null;
		}
		session.accessToken = fresh.accessToken;
		if (typeof fresh.expiresAt === "number") {
			session.accessTokenExpiresAt = fresh.expiresAt;
		}
		if (userId === session.userId) {
			accessToken = fresh.accessToken;
			if (typeof fresh.expiresAt === "number") {
				accessTokenExpiresAt = fresh.expiresAt;
			}
			const updatedRecord = buildSessionRecord(
				homeserverUrl,
				accessToken,
				userId,
				deviceId,
				oauth,
				accessTokenExpiresAt,
				slidingSync,
			);
			if (updatedRecord) {
				await queueWrite(() => dbSet(SESSION_KEY, updatedRecord)).catch(() => {});
			}
		}
		if (accountSessions[session.userId]) {
			accountSessions[session.userId].accessToken = fresh.accessToken;
			if (typeof fresh.expiresAt === "number") {
				accountSessions[session.userId].accessTokenExpiresAt = fresh.expiresAt;
			}
			await queueWrite(async () => {
				const rawAccounts = await dbGet(ACCOUNTS_KEY).catch(() => null);
				if (!rawAccounts || typeof rawAccounts !== "object" || Array.isArray(rawAccounts)) {
					return;
				}
				const entryRaw = rawAccounts[session.userId];
				if (typeof entryRaw !== "string") return;
				try {
					const parsed = JSON.parse(entryRaw);
					if (!parsed || typeof parsed !== "object") return;
					parsed.accessToken = fresh.accessToken;
					if (typeof fresh.expiresAt === "number") {
						parsed.accessTokenExpiresAt = fresh.expiresAt;
					}
					await dbSet(ACCOUNTS_KEY, {
						...rawAccounts,
						[session.userId]: JSON.stringify(parsed),
					});
				} catch {
					/* best effort */
				}
			}).catch(() => {});
		}
		return session;
	})().finally(() => {
		swRefreshInFlight.delete(session.userId);
	});
	swRefreshInFlight.set(session.userId, run);
	return run;
}

// Set while the desktop app has this worker handle a push (DESKTOP_PUSH below).
let desktopPort = null;
const desktopAnswers = new Map();

function useDesktopPort(port) {
	desktopPort = port;
	port.onmessage = (event) => {
		if (event.data?.type !== "answer") return;
		desktopAnswers.get(event.data.id)?.(event.data.answer);
		desktopAnswers.delete(event.data.id);
	};
}

// `fetch` for an account's own homeserver requests. In a desktop app started
// by a push, the app makes them, over that account's own Tor circuits when the
// proxy setting keeps accounts apart (src/lib/utils/hostFetch.ts).
function sessionFetch(session) {
	const port = desktopPort;
	if (!port) return (input, init) => fetch(input, init);
	const headless = self.pushDecryptHeadless;
	if (!headless?.createHostFetch) {
		return () => Promise.reject(new TypeError("no push bundle"));
	}
	return headless.createHostFetch(
		{
			request: (request) =>
				new Promise((resolve) => {
					// The app may be gone, with nobody left to answer.
					const timer = setTimeout(() => {
						desktopAnswers.delete(request.id);
						port.postMessage({ type: "request-cancel", id: request.id });
						resolve({ ok: false, error: "no answer" });
					}, 60000);
					desktopAnswers.set(request.id, (answer) => {
						clearTimeout(timer);
						resolve(answer);
					});
					port.postMessage({ type: "request", request });
				}),
			cancel: (id) => port.postMessage({ type: "request-cancel", id }),
		},
		session.userId,
	);
}

// `session` is the account to ask as; omitted, the active account.
async function mxGetWithStatus(path, session) {
	await authReady;
	const s = session === undefined ? activeSessionRecord() : session;
	if (!s) return { ok: false, status: 0, errcode: null, json: null };
	const base = s.homeserverUrl.endsWith("/")
		? s.homeserverUrl.slice(0, -1)
		: s.homeserverUrl;
	try {
		const res = await sessionFetch(s)(base + path, {
			headers: { Authorization: `Bearer ${s.accessToken}` },
		});
		if (!res.ok) {
			let errcode = null;
			try {
				const errJson = await res.json();
				if (errJson && typeof errJson.errcode === "string") {
					errcode = errJson.errcode;
				}
			} catch {
				/* ignore */
			}
			return { ok: false, status: res.status, errcode, json: null };
		}
		return { ok: true, status: res.status, errcode: null, json: await res.json() };
	} catch {
		return { ok: false, status: -1, errcode: null, json: null };
	}
}

async function mxGet(path, session) {
	const res = await mxGetWithStatus(path, session);
	return res.json;
}

// #region mirrored:mentions
// Hand-mirrored from src/lib/utils/encryptedMentions.ts (and into
// MatrixMessagingService.java); a test runs this region against the same
// cases. In an encrypted "mentions only" room the server cannot see mentions,
// so a per-room override rule has it push every encrypted message, and only
// the ones this check passes after decryption are shown.
const ENCRYPTED_MENTIONS_RULE_PREFIX = "moe.crafty.matrix.e2ee_mentions.";

function mentionWordRegExp(word) {
	return new RegExp(
		"(^|\\W)" + word.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&") + "(\\W|$)",
		"i",
	);
}

function isMentionOfUser(content, userId, displayName) {
	if (!content || typeof content !== "object") return false;
	const mentions = content["m.mentions"];
	if (mentions && typeof mentions === "object" && !Array.isArray(mentions)) {
		if (Array.isArray(mentions.user_ids) && mentions.user_ids.includes(userId))
			return true;
		return mentions.room === true;
	}
	const body = content.body;
	if (typeof body !== "string" || !body) return false;
	const match = /^@([^:]+):/.exec(userId);
	const localpart = match ? match[1] : "";
	return [displayName || "", localpart, "@room"].some(
		(word) => !!word && mentionWordRegExp(word).test(body),
	);
}
// #endregion mirrored:mentions

// #region mirrored:customNotify
// Hand-mirrored from isCustomNotifyType() in src/lib/utils/customEventNotify.ts
// (and into MatrixMessagingService.java); a test runs this region against the
// same table. A custom event type (a widget's moves, say) is hidden in the
// timeline and notifies only when it mentions the user, so a push for one
// that does not is closed silently.
const CUSTOM_NOTIFY_MESSAGE_TYPES = [
	"m.room.message",
	"m.sticker",
	"org.matrix.msc3381.poll.start",
	"m.poll.start",
	"moe.crafty.matrix.file_offer",
];
const CUSTOM_NOTIFY_SILENT_TYPES = [
	"com.zam.call.kick",
	"moe.crafty.matrix.sticker_attachment",
];
const CUSTOM_NOTIFY_RESERVED_PREFIXES = [
	"m.",
	"org.matrix.",
	"io.element.",
	"im.vector.",
];

function isCustomNotifyType(type) {
	if (typeof type !== "string" || !type || type.indexOf(".") < 0) return false;
	if (CUSTOM_NOTIFY_MESSAGE_TYPES.includes(type)) return false;
	if (CUSTOM_NOTIFY_SILENT_TYPES.includes(type)) return false;
	return !CUSTOM_NOTIFY_RESERVED_PREFIXES.some((p) => type.startsWith(p));
}
// #endregion mirrored:customNotify

/** Whether this room has the encrypted-mentions rule (see above), enabled.
 *  Any doubt (network, 404) is "no", which shows the message as before. */
async function hasEncryptedMentionsRule(roomId, session) {
	const rule = await mxGet(
		`/_matrix/client/v3/pushrules/global/override/${encodeURIComponent(ENCRYPTED_MENTIONS_RULE_PREFIX + roomId)}`,
		session,
	);
	return !!rule && typeof rule === "object" && rule.enabled !== false;
}

/** Whether a room is a DM: the account's m.direct, as the in-app ringer
 *  decides; only when that cannot be read, "at most two joined members". */
async function isDirectRoom(roomId, session) {
	if (session && session.userId) {
		const direct = await mxGet(
			`/_matrix/client/v3/user/${encodeURIComponent(session.userId)}/account_data/m.direct`,
			session,
		);
		if (direct && typeof direct === "object") {
			return Object.values(direct).some(
				(rooms) => Array.isArray(rooms) && rooms.includes(roomId),
			);
		}
	}
	const joined = await mxGet(
		`/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/joined_members`,
		session,
	);
	return !!(
		joined &&
		joined.joined &&
		typeof joined.joined === "object" &&
		Object.keys(joined.joined).length <= 2
	);
}

// `session` as for mxGet.
async function mxPost(path, body, session) {
	await authReady;
	const s = session === undefined ? activeSessionRecord() : session;
	if (!s) return false;
	const base = s.homeserverUrl.endsWith("/")
		? s.homeserverUrl.slice(0, -1)
		: s.homeserverUrl;
	try {
		const res = await sessionFetch(s)(base + path, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${s.accessToken}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify(body),
		});
		return res.ok;
	} catch {
		return false;
	}
}

// conn_id of the read check. The page's SDK sends none, so this one-shot
// connection cannot disturb the app's own sliding sync on this device.
const PUSH_CHECK_CONN_ID = "zam-push-check";

// #region mirrored:pushReadCheck
const SLIDING_TIMELINE_LIMIT = 30;

function parseReadJson(json) {
	if (!json) return null;
	if (typeof json === "string") {
		try {
			const parsed = JSON.parse(json);
			return parsed && typeof parsed === "object" && !Array.isArray(parsed)
				? parsed
				: null;
		} catch {
			return null;
		}
	}
	return typeof json === "object" && !Array.isArray(json) ? json : null;
}

function syncV3FilterObject(roomIds) {
	const none = { not_types: ["*"] };
	return {
		room: {
			rooms: Array.isArray(roomIds) ? roomIds.filter(Boolean) : [],
			timeline: { limit: SLIDING_TIMELINE_LIMIT },
			state: { not_types: ["*"], lazy_load_members: true },
			ephemeral: none,
			account_data: none,
			include_leave: false,
		},
		presence: none,
		account_data: none,
	};
}

function syncV3RoomUnread(json, roomId) {
	const root = parseReadJson(json);
	if (!root || !roomId) return null;
	const room = root.rooms && root.rooms.join && root.rooms.join[roomId];
	if (!room || typeof room !== "object") return null;
	const unread = room.unread_notifications;
	if (!unread || typeof unread !== "object") return null;
	const n = unread.notification_count;
	const h = unread.highlight_count;
	if (typeof n !== "number" || typeof h !== "number") return null;
	return Math.max(n, h);
}

function slidingSyncRequestBody(connId, roomIds) {
	const subscriptions = {};
	const receiptRooms = [];
	if (Array.isArray(roomIds)) {
		for (const roomId of roomIds) {
			if (!roomId) continue;
			subscriptions[roomId] = {
				timeline_limit: SLIDING_TIMELINE_LIMIT,
				required_state: [],
			};
			receiptRooms.push(roomId);
		}
	}
	return {
		conn_id: connId,
		room_subscriptions: subscriptions,
		extensions: {
			receipts: { enabled: true, rooms: receiptRooms },
		},
	};
}

function threadRootOf(content) {
	const rel =
		content && typeof content === "object" ? content["m.relates_to"] : null;
	if (!rel || typeof rel !== "object" || rel.rel_type !== "m.thread") {
		return null;
	}
	return typeof rel.event_id === "string" && rel.event_id.length > 0
		? rel.event_id
		: null;
}

function receiptCovers(scope, targetThread) {
	if (scope == null) return true;
	if (targetThread == null) return scope === "main";
	return targetThread === scope;
}

function extractOwnReceipts(root, roomId, selfUserId) {
	const out = [];
	const content =
		root.extensions &&
		root.extensions.receipts &&
		root.extensions.receipts.rooms &&
		root.extensions.receipts.rooms[roomId] &&
		root.extensions.receipts.rooms[roomId].content;
	if (!content || typeof content !== "object") return out;
	for (const receiptEventId of Object.keys(content)) {
		if (!receiptEventId) continue;
		const byType = content[receiptEventId];
		if (!byType || typeof byType !== "object") continue;
		for (const type of ["m.read", "m.read.private"]) {
			const byUser = byType[type];
			if (!byUser || typeof byUser !== "object") continue;
			const userEntry = byUser[selfUserId];
			if (!userEntry || typeof userEntry !== "object") continue;
			const rawThread = userEntry.thread_id;
			const scope =
				typeof rawThread === "string" && rawThread.length > 0 ? rawThread : null;
			out.push({ eventId: receiptEventId, scope });
		}
	}
	return out;
}

function hasPositiveCount(room) {
	return (
		(typeof room.notification_count === "number" && room.notification_count > 0) ||
		(typeof room.highlight_count === "number" && room.highlight_count > 0)
	);
}

function slidingSyncEventRead(
	json,
	roomId,
	selfUserId,
	eventId,
	eventTs = 0,
	threadKnown = false,
	threadRoot = null,
) {
	const root = parseReadJson(json);
	if (!root || !roomId) return null;
	const room = root.rooms && root.rooms[roomId];
	if (!room || typeof room !== "object") return null;

	if (hasPositiveCount(room)) return false;
	if (!selfUserId || !eventId) return false;

	const ownReceipts = extractOwnReceipts(root, roomId, selfUserId);
	const timeline = Array.isArray(room.timeline) ? room.timeline : [];
	const indexById = new Map();
	const threadRoots = new Array(timeline.length);
	const senders = new Array(timeline.length);
	const types = new Array(timeline.length);
	let oldestTs = 0;

	for (let i = 0; i < timeline.length; i++) {
		const ev = timeline[i];
		if (!ev || typeof ev !== "object") continue;
		if (
			i === 0 &&
			typeof ev.origin_server_ts === "number" &&
			ev.origin_server_ts > 0
		) {
			oldestTs = ev.origin_server_ts;
		}
		if (typeof ev.event_id === "string" && ev.event_id.length > 0) {
			indexById.set(ev.event_id, i);
		}
		threadRoots[i] = threadRootOf(ev.content);
		senders[i] = typeof ev.sender === "string" ? ev.sender : null;
		types[i] = typeof ev.type === "string" ? ev.type : null;
	}

	const idx = indexById.get(eventId);
	const effectiveThreadKnown = threadKnown || idx !== undefined;
	const effectiveThread = threadKnown
		? threadRoot
		: idx !== undefined
			? threadRoots[idx]
			: null;

	for (const r of ownReceipts) {
		if (r.eventId === eventId) {
			if (!effectiveThreadKnown || receiptCovers(r.scope, effectiveThread)) {
				return true;
			}
		}
	}

	if (idx !== undefined) {
		for (const r of ownReceipts) {
			if (!receiptCovers(r.scope, effectiveThread)) continue;
			const rIdx = indexById.get(r.eventId);
			if (rIdx !== undefined && rIdx >= idx) return true;
		}
		for (let j = idx + 1; j < timeline.length; j++) {
			if (
				senders[j] === selfUserId &&
				types[j] !== "m.reaction" &&
				(threadRoots[j] ?? null) === (effectiveThread ?? null)
			) {
				return true;
			}
		}
		return false;
	}

	if (eventTs > 0 && oldestTs > 0 && eventTs < oldestTs) {
		for (const r of ownReceipts) {
			if (!indexById.has(r.eventId)) continue;
			if (threadKnown) {
				if (receiptCovers(r.scope, threadRoot)) return true;
			} else if (r.scope == null) {
				return true;
			}
		}
	}

	return false;
}

function slidingSyncNotificationRead(
	json,
	roomId,
	selfUserId,
	eventIds,
	latestTs = 0,
) {
	const root = parseReadJson(json);
	if (!root || !roomId || !selfUserId) return false;
	let checked = false;
	if (Array.isArray(eventIds) && eventIds.length > 0) {
		for (const id of eventIds) {
			if (typeof id !== "string" || !id) continue;
			checked = true;
			if (
				slidingSyncEventRead(root, roomId, selfUserId, id, latestTs, false, null) !==
				true
			) {
				return false;
			}
		}
		if (checked) return true;
	}

	const room = root.rooms && root.rooms[roomId];
	if (!room || typeof room !== "object" || hasPositiveCount(room)) return false;
	const timeline = Array.isArray(room.timeline) ? room.timeline : [];
	if (!timeline.length) return false;
	const last = timeline[timeline.length - 1];
	if (!last || typeof last !== "object" || typeof last.event_id !== "string" || !last.event_id) {
		return false;
	}
	const lastThread = threadRootOf(last.content);
	for (const r of extractOwnReceipts(root, roomId, selfUserId)) {
		if (r.eventId !== last.event_id) continue;
		if (r.scope == null || (lastThread == null && r.scope === "main")) {
			return true;
		}
	}
	return false;
}

/**
 * Event ids redacted according to one room's timeline in a read-check response:
 * the targets of m.room.redaction events, and events carrying unsigned.redacted_because.
 * Sliding sync puts the timeline in an array; classic sync in timeline.events.
 */
function redactedEventIds(json, roomId) {
	const out = [];
	try {
		const root = parseReadJson(json);
		if (!root || !roomId || !root.rooms || typeof root.rooms !== "object") {
			return out;
		}
		let events = null;
		const slidingRoom = root.rooms[roomId];
		const joinedRoom = root.rooms.join && root.rooms.join[roomId];
		if (slidingRoom && typeof slidingRoom === "object" && Array.isArray(slidingRoom.timeline)) {
			events = slidingRoom.timeline;
		} else if (
			joinedRoom &&
			typeof joinedRoom === "object" &&
			joinedRoom.timeline &&
			Array.isArray(joinedRoom.timeline.events)
		) {
			events = joinedRoom.timeline.events;
		}
		if (!events) return out;
		const seen = new Set();
		const add = (id) => {
			if (typeof id === "string" && id && !seen.has(id)) {
				seen.add(id);
				out.push(id);
			}
		};
		for (const ev of events) {
			if (!ev || typeof ev !== "object") continue;
			if (ev.type === "m.room.redaction") {
				if (typeof ev.redacts === "string" && ev.redacts) {
					add(ev.redacts);
				} else if (
					ev.content &&
					typeof ev.content === "object" &&
					typeof ev.content.redacts === "string" &&
					ev.content.redacts
				) {
					add(ev.content.redacts);
				}
			}
			if (
				ev.unsigned &&
				typeof ev.unsigned === "object" &&
				ev.unsigned.redacted_because &&
				typeof ev.event_id === "string"
			) {
				add(ev.event_id);
			}
		}
	} catch {
		return [];
	}
	return out;
}
// #endregion mirrored:pushReadCheck

/**
 * One-shot read check over the account's chosen sync transport (classic /v3/sync
 * or MSC4186 sliding sync). Returns parsed JSON or null on failure.
 */
async function fetchReadCheckJson(roomIds, session) {
	await authReady;
	if (!session || !roomIds.length) return null;
	if (sessionNeedsRefresh(session, Date.now())) {
		const refreshed = await refreshSwSession(session);
		if (refreshed) session = refreshed;
	}
	const base = session.homeserverUrl.endsWith("/")
		? session.homeserverUrl.slice(0, -1)
		: session.homeserverUrl;
	try {
		let res;
		if (session.slidingSync) {
			res = await sessionFetch(session)(
				base +
					"/_matrix/client/unstable/org.matrix.simplified_msc3575/sync?timeout=0",
				{
					method: "POST",
					headers: {
						Authorization: `Bearer ${session.accessToken}`,
						"Content-Type": "application/json",
					},
					body: JSON.stringify(
						slidingSyncRequestBody(PUSH_CHECK_CONN_ID, roomIds),
					),
				},
			);
		} else {
			const filter = encodeURIComponent(
				JSON.stringify(syncV3FilterObject(roomIds)),
			);
			res = await sessionFetch(session)(
				`${base}/_matrix/client/v3/sync?timeout=0&set_presence=offline&filter=${filter}`,
				{
					headers: { Authorization: `Bearer ${session.accessToken}` },
				},
			);
		}
		if (!res.ok) return null;
		return await res.json();
	} catch {
		return null;
	}
}

/**
 * One read-check request, two answers: the rooms the server reports read and the
 * event ids redacted in each room's timeline. `targets` maps roomId ->
 * `{ eventId?, eventIds?, eventTs?, threadKnown?, threadRoot? }`.
 * Returns `{ read: Set, redacted: Map<roomId, Set<eventId>> }`; empty on any failure.
 */
async function fetchReadState(roomIds, session, targets = {}) {
	const read = new Set();
	const redacted = new Map();
	const json = await fetchReadCheckJson(roomIds, session);
	if (!json) return { read, redacted };
	for (const roomId of roomIds) {
		const gone = redactedEventIds(json, roomId);
		if (gone.length) redacted.set(roomId, new Set(gone));
		if (!session.slidingSync) {
			if (syncV3RoomUnread(json, roomId) === 0) read.add(roomId);
			continue;
		}
		const target = targets[roomId];
		if (target && typeof target.eventId === "string" && target.eventId) {
			if (
				slidingSyncEventRead(
					json,
					roomId,
					session.userId,
					target.eventId,
					target.eventTs || 0,
					!!target.threadKnown,
					target.threadRoot || null,
				) === true
			) {
				read.add(roomId);
			}
		} else if (
			slidingSyncNotificationRead(
				json,
				roomId,
				session.userId,
				target && target.eventIds ? target.eventIds : [],
				(target && target.eventTs) || 0,
			) === true
		) {
			read.add(roomId);
		}
	}
	return { read, redacted };
}

/**
 * Rooms the server reports read, respecting the account's sync transport.
 * Returns a Set; empty on any failure.
 */
async function fetchReadRooms(roomIds, session, targets = {}) {
	return (await fetchReadState(roomIds, session, targets)).read;
}

/**
 * Close this account's message notifications whose room the server now reports
 * read, and those whose shown event was redacted. Calls and invites are left
 * alone. Runs on pushes and when the page asks. Resolves with how many closed.
 */
async function closeReadRoomNotifications(session) {
	if (!session) return 0;
	let list = [];
	try {
		list = await self.registration.getNotifications();
	} catch {
		return 0;
	}
	const byRoom = new Map();
	for (const n of list) {
		const d = n.data || {};
		if (d.userId !== session.userId || !d.roomId || d.isCall || d.invite) {
			continue;
		}
		if (!byRoom.has(d.roomId)) byRoom.set(d.roomId, []);
		byRoom.get(d.roomId).push(n);
	}
	if (byRoom.size === 0) return 0;
	const targets = {};
	for (const [roomId, notifications] of byRoom) {
		if (notifications.length === 1) {
			const d = notifications[0].data || {};
			if (typeof d.eventId === "string" && d.eventId) {
				targets[roomId] = {
					eventId: d.eventId,
					eventTs: typeof d.eventTs === "number" ? d.eventTs : 0,
					threadKnown: !!d.threadKnown,
					threadRoot: d.threadRoot || null,
				};
				continue;
			}
		}
		const eventIds = [];
		let eventTs = 0;
		for (const n of notifications) {
			const d = n.data || {};
			if (typeof d.eventId === "string" && d.eventId) eventIds.push(d.eventId);
			if (typeof d.eventTs === "number" && d.eventTs > eventTs) {
				eventTs = d.eventTs;
			}
		}
		targets[roomId] = { eventIds, eventTs };
	}
	const { read, redacted } = await fetchReadState(
		[...byRoom.keys()],
		session,
		targets,
	);
	let closed = 0;
	for (const [roomId, notifications] of byRoom) {
		if (read.has(roomId)) {
			for (const n of notifications) n.close();
			closed += notifications.length;
			continue;
		}
		const gone = redacted.get(roomId);
		if (!gone) continue;
		for (const n of notifications) {
			const d = n.data || {};
			if (typeof d.eventId === "string" && gone.has(d.eventId)) {
				n.close();
				closed++;
			}
		}
	}
	return closed;
}

/**
 * Ask the open pages to decrypt one event for a notification. Resolves with
 * the first `{ type, content }` answer, or null when no page answers in time.
 */
const DECRYPT_VIA_PAGE_TIMEOUT_MS = 3000;
const DECRYPT_VIA_HIDDEN_PAGE_TIMEOUT_MS = 2000;
async function decryptViaPage(roomId, eventId) {
	let clients = [];
	try {
		clients = await self.clients.matchAll({
			type: "window",
			includeUncontrolled: true,
		});
	} catch {
		return null;
	}
	if (!clients.length) return null;
	const allHidden = clients.every((c) => c.visibilityState === "hidden");
	const timeoutMs = allHidden
		? DECRYPT_VIA_HIDDEN_PAGE_TIMEOUT_MS
		: DECRYPT_VIA_PAGE_TIMEOUT_MS;
	return new Promise((resolve) => {
		let pending = clients.length;
		const done = (value) => {
			clearTimeout(timer);
			resolve(value);
		};
		const timer = setTimeout(() => done(null), timeoutMs);
		for (const client of clients) {
			const channel = new MessageChannel();
			channel.port1.onmessage = (e) => {
				const r = e.data;
				if (
					r &&
					typeof r.type === "string" &&
					r.type !== "m.room.encrypted" &&
					r.content &&
					typeof r.content === "object"
				) {
					done(r);
				} else if (--pending === 0) {
					done(null);
				}
			};
			try {
				client.postMessage(
					{ type: "DECRYPT_FOR_PUSH", roomId, eventId }, [channel.port2]);
			} catch {
				if (--pending === 0) done(null);
			}
		}
	});
}

// The no-app-running decryptor (src/lib/pushDecryptHeadless.ts, bundled by
// scripts/build-push-decrypt.mjs). importScripts only works while the worker
// script is evaluated, hence top level; absent in dev builds, which is fine.
try {
	importScripts("/push-decrypt/decrypt.js");
} catch {
	// No bundle: encrypted pushes need an open page to decrypt.
}

// Matches HEADLESS_DECRYPT_TIMEOUT on Android (MatrixMessagingService.java).
const HEADLESS_DECRYPT_TIMEOUT_MS = 12000;

/**
 * Decrypt in this worker when no page could: opens the crypto store itself,
 * and only while no page has it open (the decryptor checks the store lock).
 */
async function decryptInWorker(roomId, event, session, quoted) {
	const headless = self.pushDecryptHeadless;
	if (!headless || !session || !session.deviceId) return null;
	try {
		// Bounded so a stuck decrypt can't hold the push event (and with it
		// this worker) open: the notification shows with the generic text,
		// the worker goes idle, and the browser's idle shutdown frees the
		// crypto store lock the stuck decrypt still holds.
		return await Promise.race([
			headless.decryptHeadless({
				homeserverUrl: session.homeserverUrl,
				accessToken: session.accessToken,
				userId: session.userId,
				deviceId: session.deviceId,
				roomId,
				event,
				quoted,
				// The app's own hashed copy; build-push-decrypt.mjs stamps the path.
				wasmUrl: new URL(headless.wasmPath, self.location.href).href,
				fetchFn: sessionFetch(session),
			}),
			new Promise((resolve) =>
				setTimeout(() => resolve(null), HEADLESS_DECRYPT_TIMEOUT_MS),
			),
		]);
	} catch {
		return null;
	}
}

/** An authenticated 128px thumbnail URL for an mxc:// URI, or null. */
function thumbnailUrl(mxc, session) {
	if (typeof mxc !== "string" || !mxc.startsWith("mxc://")) return null;
	const rest = mxc.slice("mxc://".length);
	const slash = rest.indexOf("/");
	if (slash <= 0) return null;
	const server = rest.slice(0, slash);
	const mediaId = rest.slice(slash + 1);
	const base = session.homeserverUrl.endsWith("/")
		? session.homeserverUrl.slice(0, -1)
		: session.homeserverUrl;
	// authenticated thumbnail — the SW fetch handler injects auth too,
	// but build the URL explicitly so the OS-side fetch carries it.
	return (
		`${base}/_matrix/client/v1/media/thumbnail/${encodeURIComponent(server)}/` +
		`${encodeURIComponent(mediaId)}?width=128&height=128&method=crop`
	);
}

// #region mirrored:invite
/**
 * What an invite's stripped state says: who invited us, the room's name and
 * picture, and whether it is a space or a DM. Null when the events hold no
 * pending invite for `selfUserId`. Mirrored by parseInviteState() in
 * MatrixMessagingService.java.
 */
function parseInviteState(events, selfUserId) {
	if (!Array.isArray(events)) return null;
	const str = (v) => (typeof v === "string" ? v.trim() : "");
	let invite = null;
	let roomName = "";
	let alias = "";
	let roomAvatar = "";
	let isSpace = false;
	const members = new Map();
	for (const e of events) {
		if (!e || typeof e !== "object") continue;
		const c = e.content && typeof e.content === "object" ? e.content : {};
		if (e.type === "m.room.member" && typeof e.state_key === "string") {
			members.set(e.state_key, c);
			if (e.state_key === selfUserId && c.membership === "invite") invite = e;
		} else if (e.type === "m.room.create") {
			isSpace = c.type === "m.space";
		} else if (e.type === "m.room.name") {
			roomName = str(c.name);
		} else if (e.type === "m.room.canonical_alias") {
			alias = str(c.alias);
		} else if (e.type === "m.room.avatar") {
			roomAvatar = str(c.url);
		}
	}
	if (!invite) return null;
	const inviterId = str(invite.sender);
	const inviter = members.get(inviterId) || {};
	return {
		inviterId,
		inviterName: str(inviter.displayname),
		inviterAvatar: str(inviter.avatar_url),
		roomName: roomName || alias,
		roomAvatar,
		isSpace,
		isDirect: invite.content && invite.content.is_direct === true,
	};
}

/**
 * Title, text and picture for an invite. A DM is the inviter's; a space or a
 * named room is the room's, with the inviter in the text. Mirrored by
 * inviteNotification() in MatrixMessagingService.java.
 */
function inviteNotificationText(info) {
	const who = info.inviterName || info.inviterId || "Someone";
	if (info.isSpace) {
		return {
			title: info.roomName || "Space invite",
			body: `${who} invited you to join this space`,
			avatar: info.roomAvatar || info.inviterAvatar,
		};
	}
	if (info.isDirect || !info.roomName) {
		return {
			title: who,
			body: info.isDirect
				? "Invited you to a direct chat"
				: "Invited you to a room",
			avatar: info.inviterAvatar || info.roomAvatar,
		};
	}
	return {
		title: info.roomName,
		body: `${who} invited you to join this room`,
		avatar: info.roomAvatar || info.inviterAvatar,
	};
}

// #endregion mirrored:invite

/**
 * The room's pending invite for this account, read from a one-room /sync: an
 * invited user cannot read the room's events or state, but sync hands out
 * the invite's stripped state. timeout=0 and set_presence=offline so this
 * neither waits nor marks the account online; the next_batch is discarded,
 * so the app's own sync (and its to-device queue) is untouched.
 */
async function fetchInvite(roomId, session) {
	if (!session || !session.userId) return null;
	const none = { not_types: ["*"] };
	const filter = {
		room: {
			rooms: [roomId],
			timeline: { limit: 0, not_types: ["*"] },
			state: none,
			ephemeral: none,
			account_data: none,
			include_leave: false,
		},
		presence: none,
		account_data: none,
	};
	const res = await mxGet(
		`/_matrix/client/v3/sync?timeout=0&set_presence=offline&filter=${encodeURIComponent(JSON.stringify(filter))}`,
		session,
	);
	const invited =
		res && res.rooms && res.rooms.invite && res.rooms.invite[roomId];
	const events = invited && invited.invite_state && invited.invite_state.events;
	const info = parseInviteState(events, session.userId);
	// Stripped state may lack the inviter's member event: their profile.
	if (info && info.inviterId && (!info.inviterName || !info.inviterAvatar)) {
		const p = await mxGet(
			`/_matrix/client/v3/profile/${encodeURIComponent(info.inviterId)}`,
			session,
		);
		if (p && typeof p === "object") {
			if (!info.inviterName && typeof p.displayname === "string")
				info.inviterName = p.displayname.trim();
			if (!info.inviterAvatar && typeof p.avatar_url === "string")
				info.inviterAvatar = p.avatar_url.trim();
		}
	}
	return info;
}

// `session` is the account the push is for; null → the generic text.
// Whether event content is a reply in a thread (m.thread relation).
function isThreadReplyContent(content) {
	const rel = content && content["m.relates_to"];
	return !!rel && rel.rel_type === "m.thread" && typeof rel.event_id === "string";
}

async function buildNotification(data, session) {
	// Never compose a body before the privacy flag has been hydrated from
	// IndexedDB — reading it early would default to "show bodies".
	await authReady;
	const roomId = data.room_id;
	const eventId = data.event_id;
	let title = "New message";
	let body = "You have a new message";
	let icon = "/favicon.png";
	let isCall = false;
	let eventFetched = false;
	let eventTs = 0;
	let threadRoot = null;

	if (roomId && eventId && session) {
		const rid = encodeURIComponent(roomId);
		let refreshedThisPush = false;
		if (sessionNeedsRefresh(session, Date.now())) {
			refreshedThisPush = true;
			const refreshed = await refreshSwSession(session);
			if (refreshed) session = refreshed;
		}

		let nameRes = await mxGet(
			`/_matrix/client/v3/rooms/${rid}/state/m.room.name/`,
			session,
		);
		if (nameRes && nameRes.name) title = nameRes.name;

		let eventRes = await mxGetWithStatus(
			`/_matrix/client/v3/rooms/${rid}/event/${encodeURIComponent(eventId)}`,
			session,
		);
		if (
			!eventRes.ok &&
			(eventRes.status === 401 || eventRes.errcode === "M_UNKNOWN_TOKEN") &&
			session.oauth &&
			!refreshedThisPush
		) {
			refreshedThisPush = true;
			const refreshed = await refreshSwSession(session);
			if (refreshed) {
				session = refreshed;
				eventRes = await mxGetWithStatus(
					`/_matrix/client/v3/rooms/${rid}/event/${encodeURIComponent(eventId)}`,
					session,
				);
				if (!nameRes) {
					nameRes = await mxGet(
						`/_matrix/client/v3/rooms/${rid}/state/m.room.name/`,
						session,
					);
					if (nameRes && nameRes.name) title = nameRes.name;
				}
			}
		}
		let event = eventRes.json;
		// Redacted before this push was handled: nothing left to show.
		if (
			event &&
			event.unsigned &&
			typeof event.unsigned === "object" &&
			event.unsigned.redacted_because
		) {
			return { redacted: true };
		}
		if (event) {
			eventFetched = true;
			if (
				typeof event.origin_server_ts === "number" &&
				event.origin_server_ts > 0
			) {
				eventTs = event.origin_server_ts;
			}
			threadRoot = threadRootOf(event.content);
		}
		// A thread reply, read from the wire content: the relation stays
		// outside the encryption, so it is there before any decryption.
		// Mirrors isThreadReplyContent in src/lib/utils/threadNotification.ts.
		const threadReply = isThreadReplyContent(event && event.content);
		// The message it replies to, read from the wire content likewise.
		let quoted = null;
		const replyTo =
			event &&
			!hideNotificationBody &&
			self.pushDecryptHeadless &&
			self.pushDecryptHeadless.replyTargetId
				? self.pushDecryptHeadless.replyTargetId(event.content)
				: null;
		// The sender sits in the clear on the event envelope, so this check
		// needs no keys. A message the account sent itself (another device, or
		// this one) is not something to alert on: the push handler stays silent
		// for it. Checked before decryption so none of that work runs.
		if (event && session && event.sender === session.userId) {
			return { own: true };
		}
		// An invite: the push names our own invite event, which an invitee can
		// usually not fetch (only joined members see a room under "shared"
		// history). Either way the room's stripped state says who invited us.
		if (
			!event ||
			(event.type === "m.room.member" &&
				event.state_key === session.userId &&
				event.content &&
				event.content.membership === "invite")
		) {
			const invite = await fetchInvite(roomId, session);
			if (invite) {
				const text = inviteNotificationText(invite);
				return {
					title: text.title,
					body: text.body,
					icon: thumbnailUrl(text.avatar, session) || "/favicon.png",
					roomId,
					eventId: null,
					isCall: false,
					isInvite: true,
					// For an Accept with no page open (see handleInviteAction).
					inviteDirect: invite.isDirect,
					inviterId: invite.inviterId,
				};
			}
		}
		if (replyTo) {
			quoted = await mxGet(
				`/_matrix/client/v3/rooms/${rid}/event/${encodeURIComponent(replyTo)}`,
				session,
			);
			if (quoted && quoted.unsigned && quoted.unsigned.redacted_because)
				quoted = null;
		}
		// This worker holds no E2EE keys, so an encrypted message is still
		// m.room.encrypted here. Ask an open page to decrypt it (see
		// src/lib/pushDecrypt.ts); with none open, keep the generic text.
		// An open page only runs the ACTIVE account, so only that account's
		// pushes are worth asking it about; any other account's store is free
		// for the worker's own decryptor.
		if (event && event.type === "m.room.encrypted") {
			let clear = null;
			if (session.userId === userId) {
				const pageHoldsLock =
					session.deviceId &&
					self.pushDecryptHeadless &&
					typeof self.pushDecryptHeadless.hasSharedStoreLock === "function"
						? await self.pushDecryptHeadless
								.hasSharedStoreLock(session.userId, session.deviceId)
								.catch(() => null)
						: null;
				if (pageHoldsLock !== false) {
					clear = await decryptViaPage(roomId, eventId);
					if (clear && quoted && quoted.type === "m.room.encrypted") {
						const q = await decryptViaPage(roomId, replyTo);
						if (q) quoted = { ...quoted, type: q.type, content: q.content };
					}
				}
			}
			if (!clear) {
				clear = await decryptInWorker(
					roomId,
					event,
					session,
					quoted || undefined,
				);
				if (clear && clear.quoted) quoted = { ...quoted, ...clear.quoted };
			}
			if (clear) event = { ...event, type: clear.type, content: clear.content };
			// A "mentions only" room: the server pushed this only because it
			// cannot read it. Show it if it mentions us; otherwise (or when it
			// cannot be decrypted, which is what happened before the rule
			// existed: no push at all) close it silently.
			if (await hasEncryptedMentionsRule(roomId, session)) {
				if (!clear) return { own: true };
				const me = await mxGet(
					`/_matrix/client/v3/rooms/${rid}/state/m.room.member/${encodeURIComponent(session.userId)}`,
					session,
				);
				const myName =
					me && typeof me.displayname === "string" ? me.displayname : "";
				if (!isMentionOfUser(event.content, session.userId, myName))
					return { own: true };
			}
		}
		// Silent Zam events (call kick, sticker attachments) never notify.
		if (event && CUSTOM_NOTIFY_SILENT_TYPES.includes(event.type))
			return { own: true };
		// A custom event type notifies only when it mentions us (see the
		// mirrored:customNotify region). Still-encrypted ones stay generic.
		const customEvent =
			!!event && event.state_key === undefined && isCustomNotifyType(event.type);
		if (
			customEvent &&
			!isMentionOfUser(event.content, session.userId, "")
		)
			return { own: true };
		if (event) {
			// Homeserver-supplied and untrusted: coerce to strings so a
			// malformed event can't blow up on .trim() below.
			const sender = typeof event.sender === "string" ? event.sender : "";
			// A hidden-history placeholder's "_" body is never shown; the
			// generic "sent a message" text below is used. The marker must stay
			// identical to HIDDEN_HISTORY_PLACEHOLDER_KEY in
			// src/lib/utils/hiddenHistory.ts.
			const hiddenPlaceholder =
				!!event.content && event.content["moe.crafty.hidden_history"] === true;
			const rawMsg = event.content && event.content.body;
			const msg =
				typeof rawMsg === "string" && !hiddenPlaceholder ? rawMsg : "";
			let senderName = sender;
			const member = await mxGet(
				`/_matrix/client/v3/rooms/${rid}/state/m.room.member/${encodeURIComponent(sender)}`,
				session,
			);
			if (
				member &&
				typeof member.displayname === "string" &&
				member.displayname
			)
				senderName = member.displayname;
			const name = senderName.trim();

			// MSC4075 ring (the SDK's rtc.notification, or an older
			// call-notify) → render an incoming CALL, not a message.
			// Keep this rule identical to pushNotificationKind() in
			// src/lib/utils/pushNotificationKind.ts (a test guards the
			// contract). event_id_only pushes carry no sound tweak, so the
			// event TYPE is what decides the ring here. The unstable type is
			// what is actually stored/pushed; the stable one is accepted too.
			//
			// Only a DM rings (same rule as the in-app ringer and
			// MatrixMessagingService.java): a room or space call is
			// join-on-demand, so it shows as a plain notification even when
			// the caller's client asked for a ring.
			const evtType = typeof event.type === "string" ? event.type : "";
			const content = event.content || {};
			const isRtcNotification =
				evtType === "org.matrix.msc4075.rtc.notification";
			const isCallNotify =
				isRtcNotification ||
				evtType === "org.matrix.msc4075.call.notify" ||
				evtType === "m.call.notify";
			let wantsRing = false;
			if (isRtcNotification) {
				// matrix-js-sdk 43's ring: notification_type, and it stops
				// ringing at sender_ts + lifetime (capped at 2 minutes), so a
				// late push doesn't ring for a call that already gave up.
				wantsRing = content.notification_type === "ring";
				if (
					wantsRing &&
					typeof content.sender_ts === "number" &&
					typeof content.lifetime === "number" &&
					Date.now() >
						content.sender_ts + Math.min(content.lifetime, 120000)
				)
					wantsRing = false;
			} else if (isCallNotify) {
				// Older call-notify: an absent notify_type means ring.
				wantsRing =
					content.notify_type === undefined ||
					content.notify_type === "ring";
			}
			const isDm = wantsRing ? await isDirectRoom(roomId, session) : false;
			isCall = wantsRing && isDm && ringEnabled;

			if (isCall) {
				title = "Incoming call";
				body = name ? name : "Someone is calling";
			} else if (wantsRing && isDm) {
				// Ringing turned off in settings: still say so, quietly.
				body = name ? `${name} is calling` : "Incoming call";
			} else if (isCallNotify) {
				body = name ? `${name} started a call` : "A call started";
			} else {
				// Same comparisons as notificationBody() in
				// src/lib/utils/notificationPrivacy.ts: trim both sides so a
				// whitespace-only body counts as absent, and drop the text
				// entirely when the privacy setting is on.
				const text = hideNotificationBody ? "" : msg.trim();
				if (text) body = name ? `${name}: ${text}` : text;
				else if (name)
					body = customEvent ? `${name} sent an update` : `${name} sent a message`;
				// Under the message: a closed notification shows the first line.
				if (quoted && typeof quoted.sender === "string") {
					let quotedName = "You";
					if (quoted.sender !== session.userId) {
						const m = await mxGet(
							`/_matrix/client/v3/rooms/${rid}/state/m.room.member/${encodeURIComponent(quoted.sender)}`,
							session,
						);
						quotedName =
							m && typeof m.displayname === "string" && m.displayname
								? m.displayname
								: quoted.sender;
					}
					const { quotedText, replyLine } = self.pushDecryptHeadless;
					body += `\n${replyLine(quotedName, quotedText(quoted.type, quoted.content))}`;
				}
			}
		}

		// Say a thread reply is one, as the app's own notifications do.
		if (threadReply) title = `${title} \u203a Thread`;

		const avatarRes = await mxGet(
			`/_matrix/client/v3/rooms/${rid}/state/m.room.avatar/`,
			session,
		);
		icon = thumbnailUrl(avatarRes && avatarRes.url, session) || icon;
	}

	return {
		title,
		body,
		icon,
		roomId,
		eventId,
		isCall,
		eventFetched,
		eventTs,
		threadRoot,
	};
}

// ── Active-session suppression ────────────────────────────────────────────
// Hand-written mirror of shouldSuppressForActiveDevice() (plus the strict
// parse in parseActiveSession()) from src/lib/utils/activeSession.ts — the SW
// cannot import TypeScript, so keep the two in step. Fails open in every
// ambiguous case: a suppression bug must never eat a notification.
const ACTIVE_SESSION_KEY = "moe.crafty.matrix.active_session";
const MAX_FUTURE_SKEW_MS = 300000;
// Mirrors MAX_GRACE_MS in activeSession.ts: a blob past this is a bug, and
// honouring it would mute this device indefinitely. Must stay above the
// longest duration Settings can produce (2h custom ceiling) — this clamp is
// silent, so a lower value here would quietly shorten the user's setting.
const MAX_GRACE_MS = 7200000;
const ACTIVE_SESSION_CACHE_MS = 10000;
// `activeSessionCache` is declared with the module auth state near the top of
// this file, next to the `userId`/`deviceId` it is keyed to.

async function shouldStayQuiet(session) {
	try {
		// A push can wake a stopped worker while the IndexedDB restore is still
		// in flight; without this the identity would read as null on every cold
		// start and suppression would never apply. A rejected authReady is
		// caught below → notify.
		//
		// Bounded regardless: openDb() rejects on `onblocked`, so the one known
		// way authReady could hang is already closed, but ANY other cause of a
		// never-settling authReady would hang waitUntil here and show NOTHING —
		// fail closed, the one outcome this whole check must never produce. The
		// race is the guarantee, not a workaround for a specific bug. On timeout
		// the identity reads below are null and we notify.
		await Promise.race([
			authReady,
			new Promise((resolve) => setTimeout(resolve, 3000)),
		]);
		// don't know who we are → notify
		if (!session || !session.userId || !session.deviceId) return false;
		const now = Date.now();
		// Per account: each one's heartbeat lives in its own account data.
		const cached = activeSessionCache[session.userId] || {
			fetchedAt: 0,
			value: null,
		};
		let blob = cached.value;
		// Short cache: several pushes can land in one burst; one GET covers
		// them. A negative age means the clock jumped back — refetch rather
		// than trust an entry stamped in the future.
		const age = now - cached.fetchedAt;
		if (age > ACTIVE_SESSION_CACHE_MS || age < 0) {
			blob = await mxGet(
				`/_matrix/client/v3/user/${encodeURIComponent(session.userId)}/account_data/${ACTIVE_SESSION_KEY}`,
				session,
			);
			activeSessionCache[session.userId] = { fetchedAt: now, value: blob };
		}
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
		if (otherDevice === session.deviceId) return false; // it's us
		if (ts > now + MAX_FUTURE_SKEW_MS) return false; // broken clock
		return now - ts < Math.min(graceMs, MAX_GRACE_MS);
	} catch {
		return false; // anything unexpected (IndexedDB, network) → notify
	}
}

// Auto-dismiss delay for an unanswered incoming-call ring notification (ms).
// Mirrors CALL_RING_TIMEOUT_MS in src/lib/utils/callRingTimeout.ts and
// IncomingCallNotification.java — keep the three in sync. A closed-device call
// push has no "call ended" signal, so without this the ring lingers forever.
const RING_AUTO_DISMISS_MS = 45000;

// While a call rings, the worker re-shows its notification this often. A web
// notification alerts (sound, vibration) only when it is shown, so showing it
// again is what makes the device ring on and on, like Android does.
const RING_REPEAT_MS = 4000;

// Vibration pattern, for call notifications only.
const RING_VIBRATE = [500, 250, 500, 250, 500];

// Rings that have ended (answered, declined, closed or timed out), keyed by
// room and event. The repeat loop checks this right before each re-show, so a
// tap that lands while it awaits cannot be followed by a fresh alert. In memory
// and capped; the loop lives in this worker, so a restart stops it too.
const ENDED_RING_MAX = 100;
const endedRings = new Set();

function ringKey(roomId, eventId, userId) {
	return `${userId || ""}\n${roomId}\n${eventId}`;
}

function markRingEnded(key) {
	endedRings.add(key);
	// Set iteration is insertion order, so the oldest entries go first.
	while (endedRings.size > ENDED_RING_MAX) {
		endedRings.delete(endedRings.values().next().value);
	}
}

// Whether this ring's notification is still on screen. Gone (dismissed by the
// user, or closed by another path) ends the repeat. A failed lookup also counts
// as gone, so a broken lookup stops the ring instead of ringing forever.
async function isRingShowing(roomId, eventId, userId) {
	try {
		const list = await self.registration.getNotifications({
			tag: ringNotificationTag(roomId, userId),
		});
		return list.some(
			(n) =>
				isRingToDismiss(n.data, eventId) &&
				(!userId || !n.data?.userId || n.data.userId === userId),
		);
	} catch {
		return false;
	}
}

// Takes down THIS ring (matching eventId) if it is still up. A newer ring or a
// same-room message notification must not be closed.
async function closeRing(roomId, eventId, userId) {
	try {
		const list = await self.registration.getNotifications({
			tag: ringNotificationTag(roomId, userId),
		});
		for (const notification of list) {
			if (
				isRingToDismiss(notification.data, eventId) &&
				(!userId ||
					!notification.data?.userId ||
					notification.data.userId === userId)
			) {
				notification.close();
			}
		}
	} catch {
		/* no lookup: it lingers as it did before */
	}
}

// Keeps a call notification that was just shown by `show` ringing: it is shown
// again every RING_REPEAT_MS until the first of the RING_AUTO_DISMISS_MS timeout
// (then it is closed, so an unanswered call reads as "missed"), the notification
// no longer being on screen, or the ring being answered, declined or closed.
// The push event's waitUntil keeps this alive for the wait; if the worker is
// killed first the ring just stops, no worse than an unanswered ring before.
// Never rejects.
async function repeatCallRing(show, roomId, eventId, userId) {
	// Without a room there is no tag to look the ring up by, so it cannot repeat.
	if (!roomId) return;
	const key = ringKey(roomId, eventId, userId);
	const deadline = Date.now() + RING_AUTO_DISMISS_MS;
	try {
		for (;;) {
			const remaining = deadline - Date.now();
			if (remaining <= 0) break;
			await new Promise((resolve) =>
				setTimeout(resolve, Math.min(RING_REPEAT_MS, remaining)),
			);
			if (Date.now() >= deadline) break;
			if (
				endedRings.has(key) ||
				!(await isRingShowing(roomId, eventId, userId))
			) {
				return;
			}
			// Checked again synchronously, so nothing can end the ring between
			// this check and the show below.
			if (endedRings.has(key)) return;
			await show();
		}
		await closeRing(roomId, eventId, userId);
	} catch {
		/* a failed re-show ends the ring; the push event must not reject */
	} finally {
		markRingEnded(key);
	}
}

// ── Duplicate and silent pushes ───────────────────────────────────────────
// Event ids this worker has already posted a notification for, keyed by room
// and event. A device can end up with two live pushers (an old subscription
// left behind), and the homeserver then sends the same event twice; each copy
// used to post its own alert. The record is in memory and expires after a few
// minutes: a worker restart forgets it, which at worst shows one extra copy.
const SHOWN_EVENT_TTL_MS = 5 * 60 * 1000;
const SHOWN_EVENT_MAX = 200;
// Map iteration is insertion order, and entries are only added at "now", so
// the oldest entries sit at the front.
const shownEvents = new Map();

// Records `key` and returns true when it was already recorded (a duplicate).
// Synchronous on purpose: two copies of one push can arrive together, and the
// first must claim the key before the second one looks.
function claimShownEvent(key, now = Date.now()) {
	for (const [k, seenAt] of shownEvents) {
		if (now - seenAt <= SHOWN_EVENT_TTL_MS) break;
		shownEvents.delete(k);
	}
	if (shownEvents.has(key)) return true;
	shownEvents.set(key, now);
	while (shownEvents.size > SHOWN_EVENT_MAX) {
		shownEvents.delete(shownEvents.keys().next().value);
	}
	return false;
}

// #region pushPayload
function unwrapPushPayload(json) {
	if (!json || typeof json !== "object") return {};
	const n =
		json.notification && typeof json.notification === "object"
			? { ...json.notification }
			: { ...json };
	if (typeof n.zam_tag !== "string" && typeof json.zam_tag === "string") {
		n.zam_tag = json.zam_tag;
	}
	if (
		typeof n.zam_account !== "string" &&
		typeof json.zam_account === "string"
	) {
		n.zam_account = json.zam_account;
	}
	if (
		typeof n.zam_tag !== "string" &&
		typeof n.zam_account !== "string" &&
		Array.isArray(n.devices)
	) {
		for (const dev of n.devices) {
			const dp = dev && dev.data && dev.data.default_payload;
			if (!dp || typeof dp !== "object") continue;
			if (typeof dp.zam_tag === "string" && dp.zam_tag) {
				n.zam_tag = dp.zam_tag;
				break;
			}
			if (typeof dp.zam_account === "string" && dp.zam_account) {
				n.zam_account = dp.zam_account;
				break;
			}
		}
	}
	// Sygnal's webpush pushkin flattens the counts to the top level
	// (`unread`, `missed_calls`); the raw Matrix shape nests them.
	if (!n.counts || typeof n.counts !== "object") {
		const counts = {};
		if (typeof n.unread === "number") counts.unread = n.unread;
		if (typeof n.missed_calls === "number") {
			counts.missed_calls = n.missed_calls;
		}
		if (Object.keys(counts).length > 0) n.counts = counts;
		else delete n.counts;
	}
	return n;
}

// A push naming no room and no event is a badge refresh, never a message.
// Synapse and tuwunel send one after a read receipt moves. An unread count of
// 0 may be left out on the way, so a push that only names our account counts.
function isBadgePush(data) {
	return (
		!data.room_id &&
		!data.event_id &&
		!!(data.counts || data.zam_tag || data.zam_account)
	);
}
// #endregion pushPayload

self.addEventListener("push", (event) => {
	let data = {};
	try {
		if (event.data) {
			// Sygnal webpush sends JSON; tolerate plain-text too.
			try {
				const json = event.data.json();
				data = unwrapPushPayload(json);
			} catch {
				const txt = event.data.text();
				try {
					const json = JSON.parse(txt);
					data = unwrapPushPayload(json);
				} catch {
					data = { _raw: txt };
				}
			}
		}
	} catch {
		data = {};
	}
	handlePush(data, (work) => event.waitUntil(work));
});

// The homeserver's test push for a new pusher (MSC4174): it sends nothing else
// to the pusher until its token comes back. A browser has one push subscription
// for all accounts, so the token may be any one's; `zam_account` names the
// account where it is known (desktop).
async function confirmPusher(data) {
	await Promise.race([
		authReady,
		new Promise((resolve) => setTimeout(resolve, 3000)),
	]).catch(() => {});
	const active = activeSessionRecord();
	const sessions = Object.values(accountSessions).filter(
		(s) => s.userId !== active?.userId,
	);
	if (active) sessions.unshift(active);
	for (let session of sessions) {
		if (data.zam_account && session.userId !== data.zam_account) continue;
		if (sessionNeedsRefresh(session, Date.now())) {
			session = (await refreshSwSession(session)) || session;
		}
		for (const path of [
			"unstable/org.matrix.msc4174/pushers/ack",
			"v3/pushers/ack",
		]) {
			const res = await sessionFetch(session)(
				`${session.homeserverUrl.replace(/\/+$/, "")}/_matrix/client/${path}`,
				{
					method: "POST",
					headers: {
						Authorization: `Bearer ${session.accessToken}`,
						"Content-Type": "application/json",
					},
					body: JSON.stringify({
						app_id: data.app_id,
						ack_token: data.ack_token,
					}),
				},
			).catch(() => null);
			if (res?.ok) return;
		}
	}
}

// Everything a push does, for web push above and for DESKTOP_PUSH below.
function handlePush(data, waitUntil) {
	if (typeof data.ack_token === "string") {
		waitUntil(
			(async () => {
				await confirmPusher(data).catch(() => {});
				// A push must show something, as below.
				await showAndCloseSilently().catch(() => {});
			})(),
		);
		return;
	}
	// No room at all → a badge refresh, never a message. tuwunel sends one
	// after every read receipt that moves, carrying only the account-wide
	// unread count, which is rarely 0. It used to fall through to a generic
	// "You have a new message" for a room the user had just READ. Instead, ask
	// which rooms still showing a notification are read now and close those.
	// The silent placeholder keeps iOS Safari from revoking the subscription
	// over a push that showed nothing (it sends one per read).
	if (isBadgePush(data)) {
		waitUntil(
			(async () => {
				await Promise.race([
					authReady,
					new Promise((resolve) => setTimeout(resolve, 3000)),
				]).catch(() => {});
				await closeReadRoomNotifications(
					sessionForAccount(accountOfPush(data)),
				).catch(() => {});
				await showAndCloseSilently().catch(() => {});
				await updateAppBadgeFromNotifications();
			})(),
		);
		return;
	}

	// counts.unread === 0 → a "clear" push: the server is telling us this room
	// was read (on this device or another). Take the room's notification down
	// instead of merely declining to post a new one — leaving it up is exactly
	// the "I already read that" complaint this handles.
	//
	// The price: Chrome checks userVisibleOnly AFTER waitUntil settles and is
	// satisfied by any visible notification, so the stale popup used to pay
	// that bill for us. Closing it can leave zero visible notifications, which
	// drains the push budget and may eventually earn the browser's own generic
	// "This site has been updated in the background" notice. There is no way to
	// both dismiss the notification and satisfy userVisibleOnly, so this is the
	// cost of the feature, not a bug: a popup for a message the user already
	// read is the worse outcome. This path returned without showing anything
	// before the change too — the precedent is already here.
	// A push that names an event is a message: its count can be 0 for other
	// reasons, so it takes the normal path, which skips it once it is
	// confirmed read.
	if (!data.event_id && data.counts && data.counts.unread === 0) {
		// Scoped to the room and account the push names. A clear push without
		// a room_id tells us nothing about WHICH notification is stale, and
		// closing all of them would hide genuinely unread rooms.
		const clearedRoomId = data.room_id;
		if (clearedRoomId) {
			// The .catch() below handles a rejected lookup; this try handles a
			// synchronous throw (getNotifications absent), which would escape
			// past the return and abort the whole push event.
			try {
				waitUntil(
					(async () => {
						await Promise.race([
							authReady,
							new Promise((resolve) => setTimeout(resolve, 3000)),
						]).catch(() => {});
						const clearedSession = sessionForAccount(accountOfPush(data));
						const clearedUser = clearedSession ? clearedSession.userId : null;
						await Promise.all(
							roomNotificationTags(clearedRoomId, clearedUser).map((tag) =>
								self.registration
									.getNotifications({ tag })
									.then((list) => {
										for (const n of list) {
											if (
												!clearedUser ||
												!n.data?.userId ||
												n.data.userId === clearedUser
											) {
												n.close();
											}
										}
									})
									.catch(() => {}),
							),
						);
						await updateAppBadgeFromNotifications();
					})(),
				);
			} catch {
				// Nothing we can close; fall through to the return.
			}
		}
		return;
	}

	// Claimed here, before any await, so a second copy of this push that
	// arrives meanwhile sees the claim (see claimShownEvent). Scoped by the
	// push's account hint so two accounts in the same room both notify.
	const accountHint =
		typeof data.zam_tag === "string"
			? data.zam_tag
			: typeof data.zam_account === "string"
				? data.zam_account
				: "";
	const duplicatePush =
		typeof data.room_id === "string" &&
		typeof data.event_id === "string" &&
		claimShownEvent(`${accountHint}\n${data.room_id}\n${data.event_id}`);

	// userVisibleOnly subscriptions REQUIRE a notification per push or the
	// browser penalises/blocks the subscription — so always show something,
	// even if enrichment fails.
	waitUntil(
		(async () => {
			if (duplicatePush) {
				await showAndCloseSilently();
				return;
			}
			// The account this push is for, resolved once: enrichment, the
			// quiet check, decryption and the account stamp all use it. Bounded
			// like shouldStayQuiet's wait, so a hung restore still notifies.
			await Promise.race([
				authReady,
				new Promise((resolve) => setTimeout(resolve, 3000)),
			]).catch(() => {});
			let session = sessionForAccount(accountOfPush(data));
			const postedBy = session ? session.userId : null;
			if (await alreadyNotified(data.room_id, data.event_id, postedBy)) {
				await showAndCloseSilently();
				return;
			}
			if (session && sessionNeedsRefresh(session, Date.now())) {
				const refreshed = await refreshSwSession(session);
				if (refreshed) session = refreshed;
			}
			// Another device is demonstrably in use → stay quiet. Checked first
			// so none of the enrichment fetches below run when we won't show
			// anything. Never throws; returns false on any doubt.
			if (await shouldStayQuiet(session)) return;

			const n = await buildNotification(data, session).catch(() => ({
				title: "New message",
				body: "You have a new message",
				icon: "/favicon.png",
				roomId: data.room_id,
			}));
			if (n.own || n.redacted) {
				await showAndCloseSilently();
				return;
			}
			// Already read elsewhere: a push queued while this device slept, or
			// one the user read on another device while it was being built
			// (decryption can take seconds). Only a confirmed read skips (see
			// fetchReadRooms). Invites are exempt: an invited room's count says
			// nothing about the invite.
			if (session && data.room_id && !n.isInvite) {
				const read = await fetchReadRooms([data.room_id], session, {
					[data.room_id]: {
						eventId: data.event_id,
						eventTs: n.eventTs || 0,
						threadKnown: !!n.eventFetched,
						threadRoot: n.threadRoot || null,
					},
				});
				if (read.has(data.room_id)) {
					await showAndCloseSilently();
					return;
				}
			}
			const show = () =>
					self.registration.showNotification(n.title, {
				body: n.body,
				icon: n.icon,
				badge: "/favicon_foreground.png",
				tag: n.isCall
					? (n.roomId ? ringNotificationTag(n.roomId, postedBy) : undefined)
					: (n.roomId ? messageNotificationTag(n.roomId, postedBy) : undefined),
				renotify: true,
				data: notificationData(
					n.roomId,
					n.isCall,
					n.eventId,
					postedBy,
					n,
				),
				// A call persists until answered/dismissed and offers
				// Accept/Decline; a message is a normal transient popup with
				// Reply/Mark-as-read actions (when routable).
				...(n.isCall
					? {
							requireInteraction: true,
								vibrate: RING_VIBRATE,
							actions: [
								{ action: "accept", title: "Accept" },
								{ action: "decline", title: "Decline" },
							],
						}
					: n.isInvite
						? n.roomId && session
							? {
									actions: [
										{ action: "invite-accept", title: "Accept" },
										{ action: "invite-decline", title: "Decline" },
									],
								}
							: {}
						: n.roomId
						? {
								actions: [
									{
										action: "reply",
										type: "text",
										title: "Reply",
										placeholder: "Reply…",
									},
									{ action: "markread", title: "Mark as read" },
								],
							}
						: {}),
			});
			await show();
			// A call keeps ringing (re-shown) until it ends, so an unanswered
			// one does not linger forever (see repeatCallRing). A message
			// notification is transient already; it only refreshes the badge.
			if (n.isCall) {
				await repeatCallRing(show, n.roomId, n.eventId, postedBy);
				return;
			}
			// Reads and redactions in other rooms are picked up on every message
			// push, not only on badge pushes. After the show, so it never delays
			// the notification.
			await closeReadRoomNotifications(session).catch(() => {});
			void updateAppBadgeFromNotifications();
			return;
		})(),
	);
}

// ── Desktop pushes ──────────────────────────────────────────────────────────
// The desktop app, started by a push while it was quit, has the worker build
// the notification and shows it itself (electron/pushWake.cjs). In Electron a
// worker's own notifications have no working getNotifications (the promise
// never settles) and their clicks go nowhere, so the registration's two calls
// are replaced with ones that talk to the app. Only the app sends these
// messages, so nothing changes in a browser.
const desktopShown = new Map();

function desktopNotification(tag, data) {
	return {
		tag,
		data,
		close() {
			if (!desktopShown.delete(tag)) return;
			if (!tag.startsWith("silent:")) desktopPort?.postMessage({ type: "close", tag });
		},
	};
}

function useDesktopNotifications(port, shown) {
	useDesktopPort(port);
	for (const n of Array.isArray(shown) ? shown : []) {
		desktopShown.set(n.tag, desktopNotification(n.tag, n.data));
	}
	self.registration.showNotification = async (title, options = {}) => {
		const tag = options.tag || `untagged:${Date.now()}`;
		const data = options.data || {};
		desktopShown.set(tag, desktopNotification(tag, data));
		if (tag.startsWith("silent:")) return;
		desktopPort?.postMessage({
			type: "show",
			notification: {
				tag,
				title,
				body: options.body || "",
				data,
				canReply:
					!!data.roomId &&
					!!data.userId &&
					!!options.actions?.some((a) => a.action === "reply"),
			},
		});
	};
	self.registration.getNotifications = async (filter) =>
		[...desktopShown.values()].filter((n) => !filter?.tag || n.tag === filter.tag);
}

async function handleDesktopPush(data, shown, port) {
	port.postMessage({ type: "ack" });
	useDesktopNotifications(port, shown);
	const work = [];
	try {
		handlePush(unwrapPushPayload(data), (p) => work.push(p));
		await Promise.allSettled(work);
	} finally {
		port.postMessage({ type: "done" });
	}
}

/** A reply typed into a desktop notification. No page of the app is open, so it
 *  is sent from here (src/lib/pushReplyHeadless.ts). */
async function handleDesktopReply({ roomId, eventId, userId, text, txnId }, port) {
	let sent = null;
	useDesktopPort(port);
	try {
		await authReady;
		const headless = self.pushDecryptHeadless;
		let session = sessionForAccount(userId);
		if (session && sessionNeedsRefresh(session, Date.now())) {
			session = (await refreshSwSession(session)) || session;
		}
		if (headless && session?.deviceId) {
			sent = await headless.replyHeadless({
				homeserverUrl: session.homeserverUrl,
				accessToken: session.accessToken,
				userId: session.userId,
				deviceId: session.deviceId,
				roomId,
				eventId: eventId || undefined,
				text,
				txnId,
				wasmUrl: new URL(headless.wasmPath, self.location.href).href,
				fetchFn: sessionFetch(session),
			});
		}
	} catch {
		// Reported as not sent.
	}
	port.postMessage({ type: "replied", ok: !!sent });
}

// Quick-action handlers for notification actions (Reply / Mark as read).
// Hand-mirrors the messageNotificationActions() contract from
// src/lib/utils/notifActions.ts — the SW cannot import TypeScript.
// Produces postMessage shapes consumed by Task 3 (page-side handlers).
// The cold-start deep link (parseDeepLinkHash in src/lib/utils/deepLinkHash.ts):
// the room, the event, and the account it belongs to, so the app can switch
// to that account first.
function deepLinkUrl(roomId, eventId, postedBy) {
	if (!roomId) return "/";
	let url = `/#room=${encodeURIComponent(roomId)}`;
	if (eventId) url += `&event=${encodeURIComponent(eventId)}`;
	if (postedBy) url += `&user=${encodeURIComponent(postedBy)}`;
	return url;
}

async function handleQuickReply(roomId, replyText, eventId, postedBy) {
	try {
		const clients = await self.clients.matchAll({
			type: "window",
			includeUncontrolled: true,
		});
		const open = clients.find((c) => "focus" in c);
		const text = (replyText || "").trim();
		// If we have inline text, ALWAYS stash it first (so a crash or close never
		// loses the typed text), then route to the page or open a new one.
		if (text) {
			// Stash: id = timestamp + random, record via buildQuickReplyStash.
			const stashId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
			const record = buildQuickReplyStash({
				id: stashId,
				roomId: roomId,
				eventId: eventId,
				text: text,
				userId: postedBy,
				ts: Date.now(),
			});
			// Write the stash. A failure here must not block the post/openWindow —
			// wrap in its own try/catch and pass null stashId on error.
			let savedStashId = null;
			if (record) {
				try {
					await queueWrite(() => dbSet(quickReplyStashKey(stashId), record));
					savedStashId = stashId;
				} catch {
					// Stash write failed; the post/openWindow still proceeds.
				}
			}
			// Open page: focus + post NOTIF_REPLY with stashId.
			if (open) {
				await open.focus().catch(() => {});
				open.postMessage({
					type: "NOTIF_REPLY",
					roomId: roomId,
					text: text,
					eventId: eventId,
					userId: postedBy,
					stashId: savedStashId,
				});
				return;
			}
			// No open page: openWindow to the room (with event when present).
			self.clients.openWindow(deepLinkUrl(roomId, eventId, postedBy));
			return;
		}
		// No inline text (blank or whitespace): open the room to compose.
		if (open) {
			await open.focus().catch(() => {});
			open.postMessage({
				type: "OPEN_ROOM",
				roomId: roomId,
				userId: postedBy,
				eventId: eventId,
			});
		} else {
			self.clients.openWindow(deepLinkUrl(roomId, eventId, postedBy));
		}
	} catch {
		// Swallow — waitUntil must never reject.
	}
}

async function handleQuickMarkRead(roomId, eventId, postedBy) {
	try {
		const clients = await self.clients.matchAll({
			type: "window",
			includeUncontrolled: true,
		});
		const open = clients.find((c) => "focus" in c);
		// If a page is open, let it handle the read receipt (crypto context).
		// Do NOT focus/open — a mark-read is a silent dismiss.
		if (open) {
			open.postMessage({
				type: "NOTIF_MARK_READ",
				roomId: roomId,
				eventId: eventId,
				userId: postedBy,
			});
			return;
		}
		// No open page → send a privacy-aware read receipt directly. Await authReady
		// (bounded like shouldStayQuiet) to ensure receiptPrivacyByUser is hydrated.
		if (roomId && eventId) {
			await Promise.race([
				authReady,
				new Promise((resolve) => setTimeout(resolve, 3000)),
			]).catch(() => {});
			// As the account the notification was posted under.
			const session = sessionForAccount(postedBy || null);
			if (!session) return;
			const receiptType = swReceiptTypeFor(
				receiptPrivacyByUser,
				session.userId,
				roomId,
				receiptRoomPrivacyByUser[session.userId],
			);
			await mxPost(
				buildReadReceiptPath(roomId, eventId, receiptType),
				{},
				session,
			);
		}
	} catch {
		// Swallow — waitUntil must never reject.
	}
}

/**
 * Accept / Decline on an invite notification. An open page does it (its
 * accept records a DM in m.direct and loads the room's state, and its decline
 * settles the room list); Accept also brings the page forward. With no page
 * open, the worker joins or leaves itself, and Accept opens the room.
 */
async function handleInviteAction(roomId, postedBy, accept, data) {
	try {
		if (!roomId || !postedBy) return;
		const clients = await self.clients.matchAll({
			type: "window",
			includeUncontrolled: true,
		});
		const open = clients.find((c) => "focus" in c);
		if (open) {
			if (accept) await open.focus().catch(() => {});
			open.postMessage({
				type: "NOTIF_INVITE",
				roomId,
				userId: postedBy,
				accept,
			});
			return;
		}
		await Promise.race([
			authReady,
			new Promise((resolve) => setTimeout(resolve, 3000)),
		]).catch(() => {});
		const session = sessionForAccount(postedBy);
		if (!session) return;
		const rid = encodeURIComponent(roomId);
		if (!accept) {
			await mxPost(`/_matrix/client/v3/rooms/${rid}/leave`, {}, session);
			return;
		}
		const joined = await mxPost(
			`/_matrix/client/v3/rooms/${rid}/join`,
			{},
			session,
		);
		// A DM accepted here goes into m.direct, as the app's own accept does.
		if (joined && data.inviteDirect && data.inviterId) {
			await addDirectRoom(session, data.inviterId, roomId);
		}
		// Joined: open the room. Failed: the same link shows the invites
		// inbox once the invite has synced, to try again there.
		await self.clients.openWindow(deepLinkUrl(roomId, null, postedBy));
	} catch {
		// Swallow — waitUntil must never reject.
	}
}

/** Add `roomId` to the account's m.direct under `userId`. Best effort. */
async function addDirectRoom(session, userId, roomId) {
	const path = `/_matrix/client/v3/user/${encodeURIComponent(session.userId)}/account_data/m.direct`;
	const current = (await mxGet(path, session)) || {};
	const rooms = Array.isArray(current[userId]) ? current[userId] : [];
	if (rooms.includes(roomId)) return;
	const base = session.homeserverUrl.endsWith("/")
		? session.homeserverUrl.slice(0, -1)
		: session.homeserverUrl;
	try {
		await sessionFetch(session)(base + path, {
			method: "PUT",
			headers: {
				Authorization: `Bearer ${session.accessToken}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ ...current, [userId]: [...rooms, roomId] }),
		});
	} catch {
		// The room still opens; it just files as a room, not a DM.
	}
}

// The same check against what is still on screen. iOS starts a fresh worker
// for most pushes, so the in-memory record above rarely sees the second copy
// there; a notification this worker posted earlier carries its event id in
// `data` and survives the restart.
async function alreadyNotified(roomId, eventId, userId) {
	if (typeof roomId !== "string" || typeof eventId !== "string") return false;
	try {
		for (const tag of roomNotificationTags(roomId, userId)) {
			const list = await self.registration.getNotifications({ tag });
			if (
				list.some(
					(n) =>
						n.data &&
						n.data.eventId === eventId &&
						(!userId || n.data.userId === userId),
				)
			) {
				return true;
			}
		}
	} catch {
		/* no lookup: treat as new */
	}
	return false;
}

let silentPushCount = 0;

// A push that must not alert still has to show a notification: iOS Safari
// (and Chrome's userVisibleOnly) revokes the subscription when a push shows
// nothing. So post a silent one and close it at once. It gets its own tag so
// closing it cannot touch a real notification for the same room.
async function showAndCloseSilently() {
	const tag = `silent:${++silentPushCount}`;
	await self.registration.showNotification("New message", {
		tag,
		silent: true,
		badge: "/favicon_foreground.png",
	});
	const list = await self.registration.getNotifications({ tag });
	for (const n of list) n.close();
}

self.addEventListener("notificationclick", (event) => {
	event.notification.close();
	const data = event.notification.data || {};
	const roomId = data.roomId;
	// The account this notification was posted under, so the page can refuse
	// to open the room in a session that is not the one that posted it.
	const postedBy = data.userId;
	// Any action or tap on a call ends its ring, so the repeat stops.
	if (data.isCall) {
		markRingEnded(ringKey(data.roomId, data.eventId, data.userId));
	}
	// Decline on a call notification just takes it down — open nothing.
	if (event.action === "decline") return;
	if (event.action === "invite-accept" || event.action === "invite-decline") {
		event.waitUntil(
			handleInviteAction(roomId, postedBy, event.action === "invite-accept", data),
		);
		return;
	}
	// Quick-reply: routes to page postMessage when open+text, else opens room.
	if (event.action === "reply") {
		event.waitUntil(
			handleQuickReply(roomId, event.reply, data.eventId, postedBy).then(() =>
					updateAppBadgeFromNotifications(),
				),
		);
		return;
	}
	// Quick-mark-read: silent dismiss (postMessage to page if open, else HTTP).
	if (event.action === "markread") {
		event.waitUntil(
			handleQuickMarkRead(roomId, data.eventId, postedBy).then(() =>
					updateAppBadgeFromNotifications(),
				),
		);
		return;
	}
	// Accept on a call → open the room AND join; every other tap just opens
	// the room. The page reads this flag off the OPEN_ROOM message.
		const joinCall = !!data.isCall && event.action === "accept";
		// A window takes the tap only if its page is past boot and listening
		// (AppShell.svelte onSwMessage). A window still on its splash or login
		// card has no listener, so a bare postMessage to it was lost and the
		// tap landed on the last-viewed room. Each window is asked on a reply
		// port: the first that answers takes it, and a window is opened only
		// when none does.
		const OPEN_ROOM_ACK_MS = 3500;
		event.waitUntil(
			self.clients
				.matchAll({ type: "window", includeUncontrolled: true })
				.then(async (clients) => {
					const windows = clients
						.filter((c) => "focus" in c)
						.sort((a, b) => {
							const score = (c) =>
								(c.focused ? 2 : 0) +
								(c.visibilityState === "visible" ? 1 : 0);
							return score(b) - score(a);
						});
					if (!roomId) {
						if (windows.length) await windows[0].focus().catch(() => {});
						else return self.clients.openWindow("/");
						return;
					}
					for (const client of windows) {
						await client.focus().catch(() => {});
						const taken = await new Promise((resolve) => {
							const channel = new MessageChannel();
							const timer = setTimeout(
								() => resolve(false),
								OPEN_ROOM_ACK_MS,
							);
							channel.port1.onmessage = () => {
								clearTimeout(timer);
								resolve(true);
							};
							try {
								client.postMessage({
										type: "OPEN_ROOM",
										roomId: roomId,
										userId: postedBy,
										joinCall: joinCall,
										eventId: data.eventId,
									},
									[channel.port2],
								);
							} catch (err) {
								clearTimeout(timer);
								resolve(false);
							}
						});
						if (taken) return;
					}
					return self.clients.openWindow(
						deepLinkUrl(roomId, data.eventId, postedBy),
					);
				}),
		);
});

// A notification closed without a tap (swiped away, or closed by this worker)
// ends its call ring, and the badge follows the notifications still up.
self.addEventListener("notificationclose", (event) => {
	const data = event.notification.data || {};
	if (data.isCall) {
		markRingEnded(ringKey(data.roomId, data.eventId, data.userId));
	}
	event.waitUntil(updateAppBadgeFromNotifications());
});

self.addEventListener("install", (event) => {
	self.skipWaiting();
	if (!SW_OFFLINE_ENABLED) return;
	event.waitUntil(swPrecacheShell());
});
self.addEventListener("activate", (event) => {
	// We now control our clients, so our fetch handler will see their media
	// requests. If the token already arrived (SET_AUTH before activate), tell
	// the page it can retry; otherwise the SET_AUTH handler will, once it lands.
	swActivated = true;
	event.waitUntil(
		Promise.all([
			self.clients.claim(),
			SW_OFFLINE_ENABLED ? swSweepStaleCaches() : Promise.resolve(),
		]).then(() => broadcastMediaAuthReady()),
	);
});
