<script lang="ts">
    import { tForPlatform } from "$lib/i18n/appText";
    import { t } from "$lib/i18n";
    import { onMount } from "svelte";
    import {
        forgetLaunchPicture,
        launchPageReady,
        setLaunchPictureAllowed,
    } from "$lib/launchPicture";
    import { page } from "$app/state";
    import { goto } from "$app/navigation";
    import {
        reconnect,
        startSync,
        initServiceWorker,
        clearServiceWorkerAuth,
        stopClient,
        getClient,
        leaveVoiceCall,
        setTokenRefreshListener,
        updateServiceWorkerAuth,
        getLatestTokens,
        setSyncRestarter,
    } from "$lib/matrix/client";
    import { isPendingOAuthCallback } from "$lib/matrix/oauth";
    import { unregisterPush } from "$lib/push";
    import { showToast } from "$lib/stores/toasts.svelte";
    import {
        installMediaHealer,
        noteSyncStateForMedia,
    } from "$lib/stores/mediaAuth.svelte";
    import { clearNativeSession, syncNativeSession } from "$lib/nativeSession";
    import { isSlidingSyncEnabled } from "$lib/matrix/slidingSyncPref";
    // The crypto-store delete helper is deliberately NOT imported here: session
    // expiry must never wipe the crypto store (user decision, 2026-07-30 — only
    // an explicit logout does), and sessionTeardown.test.ts asserts on this
    // file's source text to keep it that way. The boot retry below IS wanted: it
    // finishes a wipe that an explicit logout started and IndexedDB blocked.
    import {
        CryptoKeysUncheckedError,
        CryptoStoreLostError,
        SessionInUseError,
        retryPendingCryptoWipes,
        waitForSessionOwnership,
    } from "$lib/matrix/crypto";
    import {
        auth,
        saveSession,
        loadStoredSession,
        expireActiveSession,
        applyRefreshedTokens,
    } from "$lib/stores/auth.svelte";
    import {
        accountsState,
        recoverRegistryFromBackup,
        reloadRegistryFromStorage,
        switchActive,
    } from "$lib/stores/accounts.svelte";
    import { reloadIntoActiveAccount } from "$lib/stores/accountSwitch";
    import { holdAppPageLock } from "$lib/appPageLock";
    import { setProxyAccount } from "$lib/proxyBridge";
    import { getLastOpenedRoomId } from "$lib/stores/rooms.svelte";
    import {
        deepLinkBootAccount,
        parseDeepLinkHash,
    } from "$lib/utils/deepLinkHash";
    import {
        peekPendingRoute,
        savePendingRoute,
    } from "$lib/utils/pendingNotificationRoute";
    import {
        onNativeNotificationTap,
        peekPendingNativeTap,
    } from "$lib/pushDecrypt";
    import {
        isUiOpeningTap,
        tapBootAccount,
        tapPreferredRoomId,
        type NativeNotificationTap,
    } from "$lib/utils/nativeNotificationTap";
    import { rootView, shouldRestoreSession } from "$lib/utils/sessionView";
    import { bootMark, scheduleBootLog } from "$lib/utils/bootTiming";
    import {
        IDLE_SESSION_STARTUP,
        isLiveAttempt,
        reduceSessionStartup,
        type SessionStartupState,
    } from "$lib/utils/sessionStartup";
    import { releaseSessionResources } from "$lib/utils/sessionTeardown";
    import { clearAllNotificationSurfaces } from "$lib/utils/notificationSurfaces";
    import AppShell from "$lib/components/layout/AppShell.svelte";
    import { fade } from "svelte/transition";
    import Splash from "$lib/components/layout/Splash.svelte";
    import { markFreshSignIn } from "$lib/stores/onboarding.svelte";
    import { reloadPresetCache } from "$lib/stores/settings.svelte";
    import HealthBanners from "$lib/components/layout/HealthBanners.svelte";

    // Before anything renders: images that need the token are fetched with it
    // wherever the service worker can't add it (see mediaAuth's token guard).
    installMediaHealer();
    // Modal-only components are fetched on first open. The promise is cached
    // so reopening does not re-enter the loader; a failed load is retried.
    function lazy<T>(load: () => Promise<T>): () => Promise<T> {
        let pending: Promise<T> | null = null;
        return () =>
            (pending ??= load().catch((e) => {
                pending = null;
                throw e;
            }));
    }

    const loadLoginView = lazy(
        () => import("$lib/components/layout/LoginView.svelte"),
    );

    const RESTORE_FAILED_MESSAGE = t("rootPage.failedToReconnectPleaseLogIn");
    const SYNC_START_FAILED_MESSAGE = t("rootPage.signedInButSyncingCouldNot");
    const SESSION_EXPIRED_MESSAGE = t(
        "rootPage.yourSessionHasExpiredPleaseSign",
    );

    // Add-account mode ("/?add"): reactive to the URL so an in-app SPA nav
    // (AccountSwitcher → goto("/?add")) flips it WITHOUT a route remount. It is
    // an orthogonal override of the view — force the login form even with a
    // running session so a second account can sign in.
    const isAddAccountMode = $derived(page.url.searchParams.has("add"));

    // Whether to silently restore is a BOOT-TIME decision, computed
    // synchronously at init (NOT in onMount) so the very FIRST render shows the
    // splash — never the login card — when a stored session exists. Reads
    // window.location directly (ssr=false → window exists at init).
    const addModeAtInit = new URLSearchParams(window.location.search).has(
        "add",
    );
    // Returning from an OAuth provider lands on "/" with the sign-in result in
    // the URL. Restoring the stored account over it would swallow that result
    // (add-account sign-ins come back here too), so it is treated like add mode.
    const oauthReturnAtInit = isPendingOAuthCallback(window.location.href);
    // An empty registry may mean the browser wiped localStorage (it does on a
    // full disk) while the IndexedDB copy still holds the accounts. Checking
    // that is async, so show the splash instead of the login card until it
    // answers; on a fresh install that costs one IndexedDB read.
    const deepLinkAccountAtInit = deepLinkBootAccount(
        window.location.hash,
        accountsState.registry.accounts.map((a) => a.userId),
        accountsState.registry.activeUserId,
    );
    const mayRecoverAtInit = accountsState.registry.accounts.length === 0;
    let restoring = $state(
        shouldRestoreSession({
            hasStoredSession:
                !!loadStoredSession() ||
                !!deepLinkAccountAtInit ||
                mayRecoverAtInit,
            isAddAccountMode: addModeAtInit || oauthReturnAtInit,
        }),
    );

    // Matches AppShell's fade-in; none under reduced motion.
    const splashFadeMs = window.matchMedia("(prefers-reduced-motion: reduce)")
        .matches
        ? 0
        : 250;

    // A session is saved here: the splash is then a silent app-shaped skeleton.
    const hadSessionAtInit = !!loadStoredSession() || !!deepLinkAccountAtInit;

    // Set while another tab runs this session; the splash then says so.
    let sessionInUse = $state(false);

    // OAuth refresh tokens rotate: every refresh has to reach storage, the
    // service worker and the native push mirror, or the next restart (or the
    // next notification) uses a dead token. Registered before any client exists.
    setTokenRefreshListener((tokens) => {
        applyRefreshedTokens(tokens.userId, tokens);
        if (auth.userId !== tokens.userId) return;
        updateServiceWorkerAuth(tokens.accessToken);
        const account = loadStoredSession();
        if (auth.homeserverUrl && auth.userId) {
            syncNativeSession({
                homeserverUrl: auth.homeserverUrl,
                accessToken: tokens.accessToken,
                userId: auth.userId,
                deviceId: auth.deviceId,
                oauth: account?.oauth ?? null,
                accessTokenExpiresAt: tokens.expiresAt ?? null,
                slidingSync: isSlidingSyncEnabled(auth.userId),
            }).catch(() => {});
        }
    });

    const view = $derived(
        isAddAccountMode
            ? "login"
            : rootView({
                  isAuthenticated: auth.isAuthenticated,
                  restoring,
              }),
    );

    // Android starts with a picture of the last screen over the page. AppShell
    // takes it down; where no app follows, it must not hide what is here.
    $effect(() => {
        if (view === "login" || sessionInUse) launchPageReady();
    });
    // The app keeps what the page before a reload had allowed.
    $effect(() => {
        if (view !== "shell") setLaunchPictureAllowed(false);
    });

    // Startup is ONE transaction (audit AUTH-01): a login or restore only
    // becomes observable — AppShell mounted, account persisted — once sync is
    // actually running, and an attempt the app has moved past (expiry, or a
    // newer attempt) can never publish itself late. A plain `let`, not $state:
    // the guards below decide "did this apply?" by comparing state objects with
    // ===, and $state would hand back a reactive PROXY of the reducer's result
    // — identity survives that today, but if it ever stopped doing so both
    // guards would silently invert (a stale failure would stop a live
    // successor's client; a dead attempt would commit). Nothing renders this,
    // so it must not be reactive.
    let startup: SessionStartupState = IDLE_SESSION_STARTUP;

    // Disposer for the running sync's client listeners (LIFE-02). A plain
    // `let`, not $state — nothing renders it.
    let disposeSync: (() => void) | null = null;

    /** Open a startup transaction; the returned id tags its result. */
    function beginStartup(): number {
        startup = reduceSessionStartup(startup, { type: "begin" });
        return startup.attempt;
    }

    /**
     * Bind this attempt's sync listeners. Both entry points come through here,
     * so a previous session's listeners are always detached first — and an
     * attempt that was superseded while `startSync` ran disposes the listeners
     * it just created instead of publishing them, so a dead session can never
     * own `disposeSync`.
     */
    async function beginSync(
        attempt: number,
        preferredRoomId: string | null = null,
        onCachePainted?: () => void,
    ): Promise<void> {
        disposeSync?.();
        disposeSync = null;
        const dispose = await startSync(
            (state) => {
                auth.syncState = state;
                noteSyncStateForMedia(state);
            },
            handleSessionExpired,
            (reason) => showToast(reason, { tone: "accent" }),
            preferredRoomId,
            onCachePainted,
        );
        // A restore may have published the shell early (onCachePainted), which
        // moves the attempt from "starting" to "active": still ours.
        const ours =
            isLiveAttempt(startup, attempt) ||
            (startup.phase === "active" && startup.attempt === attempt);
        if (!ours) {
            dispose();
            return;
        }
        disposeSync = dispose;
        // Coming back from a background release (backgroundRelease.ts)
        // starts sync again, for this same session.
        setSyncRestarter(() => restartSync(attempt));
    }

    /**
     * Start sync again for the running session after its client was stopped
     * in the background. Unlike beginSync, `attempt` has committed by now
     * (phase "active"); listeners are kept only while it still is the live
     * session, so an expiry or a new sign-in meanwhile wins.
     */
    async function restartSync(attempt: number): Promise<void> {
        disposeSync?.();
        disposeSync = null;
        const dispose = await startSync(
            (state) => {
                auth.syncState = state;
                noteSyncStateForMedia(state);
            },
            handleSessionExpired,
            (reason) => showToast(reason, { tone: "accent" }),
            getLastOpenedRoomId(auth.userId),
        );
        if (startup.phase !== "active" || startup.attempt !== attempt) {
            dispose();
            return;
        }
        disposeSync = dispose;
    }

    /**
     * Roll a failed startup back. Returns false when the attempt had already
     * been superseded — the expiry teardown (or a newer attempt) owns the
     * client and the visible state, so we must not touch either.
     */
    function failStartup(attempt: number, message: string): boolean {
        const previous = startup;
        startup = reduceSessionStartup(startup, {
            type: "failed",
            attempt,
            error: message,
        });
        if (startup === previous) return false;
        setSyncRestarter(null);
        disposeSync?.();
        disposeSync = null;
        // The client this attempt created never became the app's client.
        stopClient();
        return true;
    }

    /**
     * Publish a finished startup. `apply` runs only while this attempt is
     * still the live one, so a session that expired mid-startup is never
     * overwritten by the startup it outlived.
     */
    function commitStartup(attempt: number, apply: () => void): boolean {
        const previous = startup;
        startup = reduceSessionStartup(startup, { type: "succeeded", attempt });
        if (startup === previous) return false;
        apply();
        return true;
    }

    /**
     * Hand a failure to the ALREADY MOUNTED LoginView as a thrown error, and
     * take `auth.error` with it: that store field is a one-shot carrier read by
     * LoginView.onMount, so a value left behind here would surface at the next
     * sign-in instead.
     */
    function takeStartupError(fallback: string): string {
        const message = auth.error ?? startup.error ?? fallback;
        auth.error = null;
        return message;
    }

    // Invoked when the homeserver rejects our token (M_UNKNOWN_TOKEN) — during
    // restore or later while the app is open. Tears down the dead session and
    // flips state back to the LOGIN view IN PLACE (no route hop, no redirect):
    // the reactive {#if} swaps AppShell → LoginView, and LoginView surfaces
    // auth.error on mount. Stays SYNCHRONOUS: nothing here may be awaited.
    function handleSessionExpired() {
        forgetLaunchPicture();
        // Before anything tears down: the popups on screen belong to a session
        // that no longer exists, and expiry returns to login IN PLACE — the
        // next account signs in with them still up. First, too, because
        // AppShell is what registered them and the view swap below unmounts it.
        clearAllNotificationSurfaces();
        // Capture the expiring account's client BEFORE teardown nulls it, so
        // its push registration can still be released. Each call below is
        // guarded, so a slow or throwing teardown can NEVER block the return to
        // login.
        //
        // Its crypto store is NOT released here, and that is the point: expiry
        // is not a sign-out. See `sessionTeardown.ts` — a spurious
        // M_UNKNOWN_TOKEN must not destroy key material. (R4's note here read
        // "release its native/push/crypto resources the same way an explicit
        // logout does"; that was written against master and stopped being true
        // when the expiry wipe was removed.)
        const client = getClient();

        // Invalidate any startup in flight FIRST: one that resolves after this
        // must not publish the session we are tearing down.
        startup = reduceSessionStartup(startup, {
            type: "invalidated",
            error: SESSION_EXPIRED_MESSAGE,
        });

        releaseSessionResources({
            // The call goes first: it needs the live client, and leaving it
            // notifies the voice store, which only mirrors that while AppShell
            // is mounted — i.e. before the flip below (audit LIFE-01).
            leaveCall: () => leaveVoiceCall(),
            disposeSync: () => {
                setSyncRestarter(null);
                disposeSync?.();
                disposeSync = null;
            },
            stopClient,
            clearServiceWorkerAuth,
            unregisterPush: () => (client ? unregisterPush(client) : undefined),
            clearNativeSession,
        });

        expireActiveSession();
        auth.error = SESSION_EXPIRED_MESSAGE;
        restoring = false;
    }

    onMount(() => {
        const handleBootNotificationTap = (
            roomId: string,
            userId: string | undefined,
            eventId: string | undefined,
        ) => {
            if (!userId) return;
            if (
                !accountsState.registry.accounts.some(
                    (a) => a.userId === userId,
                )
            ) {
                showToast(
                    t("appShell.notificationAccountNotSignedIn", { userId }),
                );
                return;
            }
            savePendingRoute(localStorage, {
                userId,
                roomId,
                ...(eventId ? { eventId } : {}),
            });
            if (accountsState.registry.activeUserId !== userId || !restoring) {
                switchActive(userId);
                reloadIntoActiveAccount();
            }
        };

        const onSwMessage = (e: MessageEvent) => {
            if (view === "shell") return;
            if (e.data?.type === "OPEN_ROOM" && e.data.roomId) {
                e.ports?.[0]?.postMessage({ handled: true });
                handleBootNotificationTap(
                    e.data.roomId,
                    typeof e.data.userId === "string"
                        ? e.data.userId
                        : undefined,
                    typeof e.data.eventId === "string"
                        ? e.data.eventId
                        : undefined,
                );
            }
        };
        if ("serviceWorker" in navigator) {
            navigator.serviceWorker.addEventListener("message", onSwMessage);
        }

        const unsubNativeTap = onNativeNotificationTap(
            (tap: NativeNotificationTap) => {
                if (!isUiOpeningTap(tap)) return;
                handleBootNotificationTap(tap.roomId, tap.userId, tap.eventId);
            },
            () => view !== "shell",
        );

        (async () => {
            bootMark("restore-start");
            // Before anything reads tokens: wait out a token refresh the
            // Android push service may be running (appPageLock.ts), then take
            // the registry it may have rewritten.
            await holdAppPageLock();
            reloadRegistryFromStorage();
            // Put back accounts a localStorage wipe took (registryBackup.ts)
            // BEFORE anything reads the registry, the wipe sweep below included.
            const recovered = await recoverRegistryFromBackup();
            bootMark("registry-recovered");
            if (recovered) {
                showToast(
                    tForPlatform("rootPage.storageWipedSessionRecovered"),
                    {
                        tone: "accent",
                        sticky: true,
                    },
                );
            }
            // Finish any crypto-store wipe a previous logout could not complete
            // (another tab held the IndexedDB open, so the delete was blocked
            // and the reload won). Fire-and-forget: boot must never wait on it.
            // Every account still on this device is passed through so the sweep
            // can never delete a store that is still in use.
            retryPendingCryptoWipes(
                accountsState.registry.accounts.map((a) => ({
                    userId: a.userId,
                    deviceId: a.deviceId,
                })),
            ).catch(() => {});
            // A notification tapped with no window open (PWA deep link or
            // Android cold-start intent) names its account: boot that account
            // straight away without starting the previous active one first.
            const nativeTap = await peekPendingNativeTap();
            const signedIn = accountsState.registry.accounts.map(
                (a) => a.userId,
            );
            const active = accountsState.registry.activeUserId;
            const bootAs =
                deepLinkBootAccount(window.location.hash, signedIn, active) ??
                tapBootAccount(nativeTap, signedIn, active);
            if (!restoring) {
                if (bootAs && !addModeAtInit && !oauthReturnAtInit) {
                    restoring = true;
                } else {
                    await setProxyAccount("");
                    return;
                }
            }
            if (bootAs) {
                console.info("[notifications] booting the tapped account");
                switchActive(bootAs);
                reloadPresetCache();
            }
            const stored = loadStoredSession();
            // Before this account's first request.
            await setProxyAccount(stored?.userId ?? "");
            if (!stored) {
                restoring = false;
                return;
            }
            const deepLink = parseDeepLinkHash(window.location.hash);
            const preferredRoomId =
                (deepLink &&
                (!deepLink.userId || deepLink.userId === stored.userId)
                    ? deepLink.roomId
                    : null) ??
                peekPendingRoute(localStorage, stored.userId)?.roomId ??
                tapPreferredRoomId(nativeTap, stored.userId) ??
                getLastOpenedRoomId(stored.userId);
            const attempt = beginStartup();
            // Publishes the session: AppShell mounts in place, NO goto. Runs
            // once, either as soon as the saved room list is painted (the app
            // appears from its cache while sync is still starting) or, with
            // nothing saved, when sync is running.
            const publishSession = () =>
                commitStartup(attempt, () => {
                    auth.userId = stored.userId;
                    auth.homeserverUrl = stored.homeserverUrl;
                    // A refresh during startup may already have rotated the token.
                    auth.accessToken =
                        getLatestTokens(stored.userId)?.accessToken ??
                        stored.accessToken;
                    auth.deviceId = stored.deviceId;
                    auth.isAuthenticated = true;
                    // No sync state yet: not "offline", just not started.
                    if (auth.syncState === "STOPPED") auth.syncState = "";
                    restoring = false;
                    initServiceWorker();
                    bootMark("shell-committed");
                    scheduleBootLog();
                });
            try {
                bootMark("reconnect-start");
                await reconnect(
                    stored.homeserverUrl,
                    stored.userId,
                    stored.accessToken,
                    stored.deviceId,
                    stored.oauth
                        ? {
                              oauth: stored.oauth,
                              refreshToken: stored.refreshToken,
                              accessTokenExpiresAt: stored.accessTokenExpiresAt,
                          }
                        : undefined,
                );
                bootMark("reconnect-done");
                await beginSync(attempt, preferredRoomId, publishSession);
            } catch (err) {
                // The device was signed out (its encryption data was lost):
                // back to login like an expired session, saying why.
                if (err instanceof CryptoStoreLostError) {
                    handleSessionExpired();
                    auth.error = err.message;
                    return;
                }
                // Another tab has the session: wait on the splash for it to
                // close, then start over, as it may have signed out meanwhile.
                if (err instanceof SessionInUseError) {
                    sessionInUse = true;
                    await waitForSessionOwnership(
                        stored.userId,
                        stored.deviceId,
                    );
                    window.location.reload();
                    return;
                }
                const message =
                    err instanceof CryptoKeysUncheckedError
                        ? err.message
                        : RESTORE_FAILED_MESSAGE;
                // The app was already shown from the saved room list and sync
                // then failed to start: take it back down to the login view,
                // as a failure before it was shown would (the session is
                // kept, unlike an expiry).
                if (startup.phase === "active" && startup.attempt === attempt) {
                    clearAllNotificationSurfaces();
                    setSyncRestarter(null);
                    disposeSync?.();
                    disposeSync = null;
                    stopClient();
                    startup = reduceSessionStartup(startup, {
                        type: "invalidated",
                        error: message,
                    });
                    auth.isAuthenticated = false;
                    auth.userId = null;
                    auth.accessToken = null;
                    auth.deviceId = null;
                    auth.homeserverUrl = "";
                    auth.syncState = "STOPPED";
                    auth.error = message;
                    restoring = false;
                    return;
                }
                // A superseded attempt's owner already published its own state.
                if (failStartup(attempt, message)) {
                    auth.error = message;
                    restoring = false;
                }
                return;
            }
            // Sync is running (the shell may already be up from the cache).
            publishSession();
        })();

        return () => {
            unsubNativeTap();
            if ("serviceWorker" in navigator) {
                navigator.serviceWorker.removeEventListener(
                    "message",
                    onSwMessage,
                );
            }
        };
    });

    // Login/register success (from LoginView). Sync comes FIRST: saveSession is
    // both the persistence and the `isAuthenticated` flip, so running it before
    // startSync would persist an unusable session and unmount the only view
    // that can report the failure (audit AUTH-01). A rejection here is the
    // contract with LoginView's catch — it clears the form's spinner and shows
    // the message. Add-account KEEPS the full-page reload so no store state
    // from the previous account survives the switch.
    async function handleAuthenticated(result: {
        userId: string;
        accessToken: string;
        deviceId: string;
        homeserverUrl: string;
        refreshToken?: string;
        oauth?: { clientId: string; issuer: string };
        accessTokenExpiresAt?: number;
    }) {
        // What to persist: the sign-in result, with any tokens a refresh has
        // rotated since (sync may already be running against a new pair).
        const sessionToSave = () => {
            const latest = result.oauth ? getLatestTokens(result.userId) : null;
            return {
                userId: result.userId,
                accessToken: latest?.accessToken ?? result.accessToken,
                deviceId: result.deviceId,
                homeserverUrl: result.homeserverUrl,
                ...(result.oauth
                    ? {
                          oauth: result.oauth,
                          refreshToken:
                              latest?.refreshToken ?? result.refreshToken,
                          accessTokenExpiresAt:
                              latest?.expiresAt ?? result.accessTokenExpiresAt,
                      }
                    : {}),
            };
        };
        markFreshSignIn(result.userId);
        if (isAddAccountMode) {
            // No sync starts in this document: persisting and reloading IS the
            // switch, and the reload's restore path is the transaction.
            saveSession(sessionToSave());
            reloadIntoActiveAccount();
            return;
        }

        const attempt = beginStartup();
        try {
            await beginSync(attempt);
        } catch {
            failStartup(attempt, SYNC_START_FAILED_MESSAGE);
            throw new Error(takeStartupError(SYNC_START_FAILED_MESSAGE));
        }
        const committed = commitStartup(attempt, () => {
            saveSession(sessionToSave());
            initServiceWorker();
        });
        // Superseded mid-startup (the token was revoked while we were
        // starting): the form is still on screen, so tell it rather than
        // leaving its spinner running forever.
        if (!committed)
            throw new Error(takeStartupError(SESSION_EXPIRED_MESSAGE));
    }

    // Switch to a dormant account: full reload boots it with clean stores.
    function continueAs(userId: string): void {
        switchActive(userId);
        reloadIntoActiveAccount();
    }

    function backToActive(): void {
        if (auth.isAuthenticated) {
            // SPA-entered add mode: the session is still running — drop "?add"
            // in place and the reactive view swaps back to the shell.
            goto("/", { replaceState: true });
        } else {
            // Full-page load of /?add: restore was skipped, so boot the active
            // account through the normal "/" restore path.
            window.location.replace("/");
        }
    }
</script>

{#if view === "splash"}
    <!-- Fixed over whatever replaces it, so when the app mounts the skeleton
         fades out while the app fades in (AppShell's animate-fade-in) instead
         of one vanishing before the other appears. -->
    <div
        data-splash
        class="fixed inset-0 z-[200]"
        out:fade={{ duration: splashFadeMs }}
    >
        <Splash
            message={sessionInUse
                ? tForPlatform("rootPage.sessionOpenInAnotherTab")
                : null}
            quiet={hadSessionAtInit}
        />
    </div>
{/if}

{#if view === "shell"}
    <AppShell />
{:else if view !== "splash"}
    {#await loadLoginView() then { default: LoginView }}
        <LoginView
            {isAddAccountMode}
            onAuthenticated={handleAuthenticated}
            onContinueAs={continueAs}
            onBackToActive={backToActive}
        />
    {/await}
{/if}

<HealthBanners />
