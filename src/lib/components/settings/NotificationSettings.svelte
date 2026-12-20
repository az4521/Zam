<script lang="ts">
    import { t } from "$lib/i18n";
    import OptionSelector from "$lib/components/ui/OptionSelector.svelte";
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";
    import {
        DEFAULT_PUSH_RULES,
        setAccountNotificationsDisabled,
        getClient,
        isAccountNotificationsDisabled,
        getDefaultPushRuleLevel,
        publishActiveSession,
        setDefaultPushRuleLevel,
        getKeywordRules,
        addKeywordRule,
        setKeywordRuleBehavior,
        setKeywordRuleEnabled,
        deleteKeywordRule,
        type PushRuleLevel,
        type KeywordBehavior,
    } from "$lib/matrix/client";
    import {
        GRACE_OPTIONS,
        MAX_CUSTOM_GRACE_MINUTES,
        MIN_CUSTOM_GRACE_MS,
        graceMsToMinutesInput,
        isPresetGraceMs,
        normalizeGraceMs,
        parseCustomGraceMinutes,
    } from "$lib/utils/activeSession";
    import { validateKeyword } from "$lib/utils/keywordRules";
    import { changeDoNotDisturb } from "$lib/stores/presence.svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import {
        setActiveSessionGraceMs,
        setBluePings,
        setDesktopAlertMode,
        setDeviceNotifications,
        settingsState,
    } from "$lib/stores/settings.svelte";
    import {
        canFlashTaskbar,
        type DesktopAlertMode,
    } from "$lib/utils/desktopAlert";
    import {
        initWebPush,
        requestWebPushPermission,
        teardownWebPush,
    } from "$lib/webPush";
    import {
        checkNativeNotificationPermission,
        pushDebug,
        requestNativeNotificationPermission,
        switchPushProvider,
        unregisterPush,
        initPush,
        applyIosSideloadPushConfig,
    } from "$lib/push";
    import { isIos } from "$lib/utils/mobileNative";
    import {
        getIosSideloadPushConfig,
        setIosSideloadPushConfig,
    } from "$lib/iosSideloadPush";
    import {
        validateBarkUrl,
        validateNtfyUrl,
        validateNtfyToken,
        buildPushPwaSetupUrl,
        isDefaultRelayAllowedHost,
        findZamPushPwaDevice,
        type IosPushMode,
        type IosSideloadPushConfig,
    } from "$lib/utils/iosSideloadPush";
    import { getDeviceTrust } from "$lib/matrix/crypto";
    import { verifyOwnDevice } from "$lib/stores/verification.svelte";
    import {
        getPushProviderPref,
        getUnifiedPushStatus,
        unifiedPushSupported,
        type PushProviderPref,
        type UnifiedPushStatus,
    } from "$lib/unifiedPush";
    import { Capacitor } from "@capacitor/core";
    import { onMount } from "svelte";

    // Android posts every notification from the native push service, so the
    // in-app pop-up setting does nothing there, and its OS permission comes
    // from the native plugin (the WebView has no Notification API).
    const nativeApp = Capacitor.isNativePlatform();
    const iosNative = isIos();

    const initialIosPush = getIosSideloadPushConfig();
    let iosMode = $state<IosPushMode>(initialIosPush.mode);
    let iosBarkUrl = $state(initialIosPush.barkUrl);
    let iosNtfyUrl = $state(initialIosPush.ntfyUrl);
    let iosNtfyToken = $state(initialIosPush.ntfyToken);
    let iosSendUnencrypted = $state(
        initialIosPush.sendUnencryptedThroughGateway,
    );
    let iosPushSaving = $state(false);
    let iosPushError = $state<string | null>(null);
    let iosPushSaved = $state(false);
    let iosPwaCopied = $state(false);
    let iosPwaDeviceId = $state<string | null>(null);
    let iosPwaVerified = $state<boolean | null>(null);
    let iosPwaChecking = $state(false);
    let iosPwaVerifying = $state(false);
    const pwaSetupUrl = $derived(
        buildPushPwaSetupUrl(getClient()?.baseUrl, getClient()?.getUserId()),
    );
    const iosBarkCustomHost = $derived(
        validateBarkUrl(iosBarkUrl).ok &&
            !isDefaultRelayAllowedHost(iosBarkUrl),
    );
    const iosNtfyCustomHost = $derived(
        validateNtfyUrl(iosNtfyUrl).ok &&
            !isDefaultRelayAllowedHost(iosNtfyUrl),
    );

    async function refreshIosPwaStatus() {
        const client = getClient();
        if (!iosNative || iosMode !== "pwa" || !client) return;
        iosPwaChecking = true;
        try {
            const res = await (client as any).getPushers();
            const pushers = Array.isArray(res?.pushers) ? res.pushers : [];
            const found = findZamPushPwaDevice(pushers);
            if (!found) {
                iosPwaDeviceId = null;
                iosPwaVerified = null;
                return;
            }
            iosPwaDeviceId = found.deviceId;
            const userId = client.getUserId();
            if (!userId) {
                iosPwaVerified = null;
                return;
            }
            const trust = await getDeviceTrust(userId, found.deviceId);
            iosPwaVerified = trust ? trust.isVerified : null;
        } catch {
            // Keep prior state on transient error.
        } finally {
            iosPwaChecking = false;
        }
    }

    async function verifyIosPwaDevice() {
        if (!iosPwaDeviceId || iosPwaVerifying) return;
        iosPwaVerifying = true;
        try {
            await verifyOwnDevice(iosPwaDeviceId);
        } catch {
            showErrorToast(
                t("notificationSettings.couldNotUpdateNotifications"),
            );
        } finally {
            iosPwaVerifying = false;
        }
    }

    function currentIosConfig(): IosSideloadPushConfig {
        return {
            mode: iosMode,
            barkUrl: iosBarkUrl,
            ntfyUrl: iosNtfyUrl,
            ntfyToken: iosNtfyToken,
            sendUnencryptedThroughGateway: iosSendUnencrypted,
        };
    }

    async function selectIosMode(next: string) {
        iosMode = next as IosPushMode;
        iosPushError = null;
        iosPushSaved = false;
        if (iosMode === "off" || iosMode === "pwa") {
            await applyIosSideloadPushConfig(getClient(), currentIosConfig());
            if (iosMode === "pwa") {
                void refreshIosPwaStatus();
            }
        } else if (iosMode === "bark") {
            const v = validateBarkUrl(iosBarkUrl);
            if (v.ok) {
                await applyIosSideloadPushConfig(
                    getClient(),
                    currentIosConfig(),
                );
            } else {
                setIosSideloadPushConfig(currentIosConfig());
            }
        } else if (iosMode === "ntfy") {
            const uv = validateNtfyUrl(iosNtfyUrl);
            const tv = validateNtfyToken(iosNtfyToken);
            if (uv.ok && tv.ok) {
                await applyIosSideloadPushConfig(
                    getClient(),
                    currentIosConfig(),
                );
            } else {
                setIosSideloadPushConfig(currentIosConfig());
            }
        } else {
            setIosSideloadPushConfig(currentIosConfig());
        }
    }

    async function saveIosRelay() {
        iosPushError = null;
        iosPushSaved = false;
        if (iosMode === "bark") {
            const v = validateBarkUrl(iosBarkUrl);
            if (!v.ok) {
                iosPushError = t(`notificationSettings.${v.errorKey}`);
                return;
            }
        } else if (iosMode === "ntfy") {
            const uv = validateNtfyUrl(iosNtfyUrl);
            if (!uv.ok) {
                iosPushError = t(`notificationSettings.${uv.errorKey}`);
                return;
            }
            const tv = validateNtfyToken(iosNtfyToken);
            if (!tv.ok) {
                iosPushError = t(`notificationSettings.${tv.errorKey}`);
                return;
            }
        }
        iosPushSaving = true;
        try {
            await applyIosSideloadPushConfig(getClient(), currentIosConfig());
            if (!pushDebug.lastError) {
                iosPushSaved = true;
            } else {
                iosPushError = pushDebug.lastError;
            }
        } finally {
            iosPushSaving = false;
        }
    }

    async function toggleIosSendUnencrypted(enabled: boolean) {
        iosSendUnencrypted = enabled;
        iosPushSaved = false;
        iosPushError = null;
        if (iosMode === "bark" && validateBarkUrl(iosBarkUrl).ok) {
            await saveIosRelay();
        } else if (
            iosMode === "ntfy" &&
            validateNtfyUrl(iosNtfyUrl).ok &&
            validateNtfyToken(iosNtfyToken).ok
        ) {
            await saveIosRelay();
        } else {
            setIosSideloadPushConfig(currentIosConfig());
        }
    }

    function copyPwaSetupUrl() {
        navigator.clipboard.writeText(pwaSetupUrl).catch(() => {});
        iosPwaCopied = true;
        setTimeout(() => {
            iosPwaCopied = false;
        }, 2000);
    }

    // Every notification for this account switched off server-side (often
    // from another client): nothing below can notify while it is.
    const accountNotificationsOff = $derived(
        isAccountNotificationsDisabled() === true,
    );
    let accountNotificationsPending = $state(false);
    async function setAccountNotifications(enabled: boolean) {
        if (accountNotificationsPending) return;
        accountNotificationsPending = true;
        try {
            // Do Not Disturb is the master rule plus busy presence: turning
            // notifications back on ends it (and clears the master rule).
            if (enabled && settingsState.doNotDisturb)
                await changeDoNotDisturb(false);
            else await setAccountNotificationsDisabled(!enabled);
        } catch {
            showErrorToast(
                t("notificationSettings.couldNotUpdateNotifications"),
            );
        } finally {
            accountNotificationsPending = false;
        }
    }

    // This device only: stop its popups and sound, and drop its pusher so the
    // server stops pushing here. Other devices are untouched.
    async function setDeviceNotificationsEnabled(enabled: boolean) {
        setDeviceNotifications(enabled);
        const client = getClient();
        if (!client) return;
        try {
            if (enabled) {
                await initPush(client);
                await initWebPush(client);
            } else {
                await unregisterPush(client);
                await teardownWebPush(client);
            }
        } catch {
            showErrorToast(
                t("notificationSettings.couldNotUpdateNotifications"),
            );
        }
    }
    const taskbarFlash = canFlashTaskbar();

    function currentPermission(): NotificationPermission | "unsupported" {
        return typeof Notification === "undefined"
            ? "unsupported"
            : Notification.permission;
    }

    // Native starts as "granted" so the row doesn't flash in before the
    // async check says otherwise.
    let permission = $state<NotificationPermission | "unsupported">(
        nativeApp ? "granted" : currentPermission(),
    );
    let permissionLoading = $state(false);

    if (nativeApp)
        void checkNativeNotificationPermission().then((p) => (permission = p));

    // ── Push service (Android): FCM or a UnifiedPush distributor ──────────
    const pushServiceSupported = unifiedPushSupported();
    let upStatus = $state<UnifiedPushStatus | null>(null);
    let pushPref = $state<PushProviderPref>(getPushProviderPref());
    let pushSwitching = $state(false);
    // pushDebug is a plain object; mirror the bit this panel shows.
    let activeProvider = $state(pushDebug.provider);
    let activeDistributor = $state(pushDebug.upDistributor);

    async function refreshPushService() {
        upStatus = await getUnifiedPushStatus();
        activeProvider = pushDebug.provider;
        activeDistributor = pushDebug.upDistributor;
    }

    // Re-read on return to the app: the usual way to get a distributor is to
    // leave, install ntfy, and come back.
    onMount(() => {
        if (!pushServiceSupported && !iosNative) return;
        if (pushServiceSupported) void refreshPushService();
        if (iosNative && iosMode === "pwa") void refreshIosPwaStatus();
        const onVisible = () => {
            if (document.visibilityState !== "visible") return;
            if (pushServiceSupported) void refreshPushService();
            if (iosNative && iosMode === "pwa") void refreshIosPwaStatus();
        };
        document.addEventListener("visibilitychange", onVisible);
        return () =>
            document.removeEventListener("visibilitychange", onVisible);
    });

    // A chosen distributor that has since been uninstalled has no option;
    // push.ts then behaves as "auto", so show that.
    const pushSelectValue = $derived(
        pushPref.startsWith("up:") &&
            !upStatus?.distributors.some(
                (d) => `up:${d.packageName}` === pushPref,
            )
            ? "auto"
            : pushPref,
    );

    function distributorLabel(pkg: string | null): string {
        if (!pkg) return "";
        return (
            upStatus?.distributors.find((d) => d.packageName === pkg)?.label ??
            pkg
        );
    }

    async function pickPushService(raw: string) {
        const pref = raw as PushProviderPref;
        pushPref = pref;
        pushSwitching = true;
        try {
            await switchPushProvider(getClient(), pref);
        } catch (e) {
            showErrorToast(
                toastMessage(
                    e,
                    t("notificationSettings.pushServiceSwitchFailed"),
                ),
            );
        } finally {
            pushSwitching = false;
            await refreshPushService();
        }
    }

    let soundEnabled = $state(
        localStorage.getItem("notifSoundEnabled") !== "false",
    );
    let defaultRulesTick = $state(0);

    async function requestPermission() {
        permissionLoading = true;
        if (nativeApp) {
            permission = await requestNativeNotificationPermission(getClient());
            permissionLoading = false;
            return;
        }
        permission = await requestWebPushPermission().catch(currentPermission);
        if (permission === "granted") {
            const client = getClient();
            if (client) await initWebPush(client).catch(() => {});
        }
        permission = currentPermission();
        permissionLoading = false;
    }

    function setSoundEnabled(enabled: boolean) {
        soundEnabled = enabled;
        localStorage.setItem("notifSoundEnabled", String(enabled));
    }

    const alertModeOptions: ReadonlyArray<{
        value: DesktopAlertMode;
        label: string;
        title: string;
    }> = [
        {
            value: "loud",
            label: t("notificationSettings.loudOnly"),
            title: t("notificationSettings.onlyNotificationsThatMakeASound"),
        },
        {
            value: "all",
            label: t("notificationSettings.silentAndLoud"),
            title: t("notificationSettings.everyNotificationLoudOrSilent"),
        },
        {
            value: "none",
            label: t("notificationSettings.none"),
            title: t("notificationSettings.neverAlertOnThisDevice"),
        },
    ];

    let graceSaveError = $state(false);
    let graceSavePending = $state(false);

    /** Shared by the picker and the retry button: re-picking the option that
     *  is already selected fires no `change`, so a failed save needs its own
     *  way back. That matters most for "Off" (0) — the heartbeat writer stops
     *  republishing once the grace is 0, so nothing else would ever retry it. */
    async function publishGrace(grace: number) {
        graceSaveError = false;
        graceSavePending = true;
        try {
            // The account-data write is what carries the choice to the user's
            // other devices, the service worker and the Android service — it
            // runs for every value, "Off" (0) included. If it fails, a focused
            // peer will republish the old grace and quietly undo the change,
            // so surface the failure instead of swallowing it.
            //
            // `false` means the write was skipped (no client / no device id),
            // which leaves the OLD grace in the blob just as surely as a thrown
            // error does — so treat the two identically rather than reporting a
            // save that never happened.
            if (!(await publishActiveSession(grace))) graceSaveError = true;
        } catch {
            graceSaveError = true;
        } finally {
            graceSavePending = false;
        }
    }

    async function pickActiveSessionGrace(raw: string) {
        const grace = normalizeGraceMs(Number(raw));
        setActiveSessionGraceMs(grace);
        await publishGrace(grace);
    }

    const CUSTOM_OPTION = "custom";

    /* Seeded once, when the panel mounts: a stored grace that matches no
     * preset — typed here or on another device — must come back as "Custom"
     * with its value filled in, not blank and not snapped to a preset. */
    let graceIsCustom = $state(
        !isPresetGraceMs(settingsState.activeSessionGraceMs),
    );
    let customMinutes = $state(
        isPresetGraceMs(settingsState.activeSessionGraceMs)
            ? ""
            : graceMsToMinutesInput(settingsState.activeSessionGraceMs),
    );
    let customError = $state("");

    function onGraceSelect(raw: string) {
        customError = "";
        if (raw !== CUSTOM_OPTION) {
            graceIsCustom = false;
            void pickActiveSessionGrace(raw);
            return;
        }
        graceIsCustom = true;
        // Nothing is saved by picking "Custom" — the value only lands when the
        // user commits one, so a half-typed number can't reach the other
        // devices. Prefill from the current setting where that's meaningful.
        if (customMinutes.trim().length === 0)
            customMinutes = graceMsToMinutesInput(
                Math.max(
                    settingsState.activeSessionGraceMs,
                    MIN_CUSTOM_GRACE_MS,
                ),
            );
    }

    /* Validation lives in activeSession.ts so the ceiling here is the same
     * number every reader clamps to. Out-of-range input is REJECTED with a
     * message rather than quietly curbed: storing a value the readers would
     * shorten is exactly how this control ends up lying about its behaviour. */
    async function saveCustomGrace() {
        const parsed = parseCustomGraceMinutes(customMinutes);
        if (!parsed.ok) {
            customError = parsed.error;
            return;
        }
        customError = "";
        customMinutes = graceMsToMinutesInput(parsed.ms);
        setActiveSessionGraceMs(parsed.ms);
        await publishGrace(parsed.ms);
    }

    const selectClass =
        "flex-shrink-0 bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2 outline-none border border-transparent focus:border-zam-accent/50";

    const ruleLevels = $derived.by(() => {
        void defaultRulesTick;
        return Object.fromEntries(
            DEFAULT_PUSH_RULES.map((rule) => [
                rule.ruleId,
                getDefaultPushRuleLevel(rule.ruleId),
            ]),
        ) as Record<string, PushRuleLevel>;
    });

    /* `?? fallback` only fires for a MISSING message. An Error whose message is
     * "" (or whitespace) is common enough — a rethrow that lost its cause, an
     * SDK error built from an empty body — and toasting it renders an empty
     * red box that tells the user nothing. Treat blank as absent. */
    function toastMessage(error: unknown, fallback: string): string {
        const message = (error as Error)?.message;
        return typeof message === "string" && message.trim().length > 0
            ? message
            : fallback;
    }

    async function setRuleLevel(
        rule: (typeof DEFAULT_PUSH_RULES)[number],
        level: PushRuleLevel,
    ) {
        try {
            await setDefaultPushRuleLevel(rule.ruleId, rule.kind, level);
        } catch (e) {
            // The server kept the old rule: say so, and let the row snap back to
            // the canonical value rather than showing the change as applied.
            showErrorToast(
                toastMessage(
                    e,
                    t("notificationSettings.couldNotSaveNotificationSetting"),
                ),
            );
        } finally {
            defaultRulesTick++;
        }
    }

    const keywordRules = $derived(getKeywordRules());
    let newKeyword = $state("");
    let keywordError = $state("");
    let addPending = $state(false);
    let rowPending = $state<string | null>(null);

    const behaviorOptions: ReadonlyArray<{
        value: KeywordBehavior;
        label: string;
        title: string;
    }> = [
        {
            value: "highlight_sound",
            label: t("notificationSettings.highlightSound"),
            title: t("notificationSettings.notifyWithAHighlightAndSound"),
        },
        {
            value: "highlight",
            label: t("notificationSettings.highlight"),
            title: t("notificationSettings.notifyWithAHighlight"),
        },
        {
            value: "notify",
            label: t("notificationSettings.notify"),
            title: t("notificationSettings.notifyWithoutAHighlight"),
        },
    ];

    async function addKeyword() {
        const result = validateKeyword(
            newKeyword,
            keywordRules.map((r) => r.pattern),
        );
        if (!result.ok) {
            keywordError = result.error;
            return;
        }
        addPending = true;
        keywordError = "";
        try {
            await addKeywordRule(result.pattern, "highlight_sound");
            newKeyword = "";
        } catch (e) {
            keywordError =
                (e as Error)?.message ??
                t("notificationSettings.failedToAddKeyword");
        } finally {
            addPending = false;
        }
    }

    async function changeBehavior(ruleId: string, behavior: KeywordBehavior) {
        rowPending = ruleId;
        keywordError = "";
        try {
            await setKeywordRuleBehavior(ruleId, behavior);
        } catch (e) {
            keywordError =
                (e as Error)?.message ??
                t("notificationSettings.failedToUpdateKeyword");
        } finally {
            rowPending = null;
        }
    }

    async function toggleEnabled(ruleId: string, enabled: boolean) {
        rowPending = ruleId;
        keywordError = "";
        try {
            await setKeywordRuleEnabled(ruleId, enabled);
        } catch (e) {
            keywordError =
                (e as Error)?.message ??
                t("notificationSettings.failedToUpdateKeyword");
        } finally {
            rowPending = null;
        }
    }

    async function removeKeyword(ruleId: string) {
        rowPending = ruleId;
        keywordError = "";
        try {
            await deleteKeywordRule(ruleId);
        } catch (e) {
            keywordError =
                (e as Error)?.message ??
                t("notificationSettings.failedToDeleteKeyword");
        } finally {
            rowPending = null;
        }
    }
</script>

<div class="space-y-6">
    <section data-setting-anchor="notif-account-off">
        <div
            class="flex items-center gap-3 py-2 border-b border-zam-divider {accountNotificationsOff
                ? 'rounded-md p-3 bg-zam-warning/20'
                : ''}"
        >
            <div class="flex-1 min-w-0">
                <p class="text-sm text-zam-textPrimary">
                    {t("notificationSettings.accountNotifications")}
                </p>
                <p class="text-xs text-zam-textMuted">
                    {accountNotificationsOff
                        ? t(
                              "notificationSettings.accountNotificationsOffDetail",
                          )
                        : t("notificationSettings.accountNotificationsDetail")}
                </p>
            </div>
            <ToggleSwitch
                checked={!accountNotificationsOff}
                onChange={setAccountNotifications}
                label={t("notificationSettings.accountNotifications")}
            />
        </div>
    </section>

    <section data-setting-anchor="notif-device-enabled">
        <div class="flex items-center gap-3 py-2 border-b border-zam-divider">
            <div class="flex-1 min-w-0">
                <p class="text-sm text-zam-textPrimary">
                    {t("notificationSettings.thisDeviceNotifications")}
                </p>
                <p class="text-xs text-zam-textMuted">
                    {t("notificationSettings.thisDeviceNotificationsDetail")}
                </p>
            </div>
            <ToggleSwitch
                checked={settingsState.deviceNotifications}
                onChange={setDeviceNotificationsEnabled}
                label={t("notificationSettings.thisDeviceNotifications")}
            />
        </div>
    </section>

    <h3
        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
    >
        {t("notificationSettings.thisDevice")}
    </h3>

    {#if !iosNative && permission !== "granted"}
        <section data-setting-anchor="notif-system">
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
            >
                {t("notificationSettings.systemPermission")}
            </p>
            <div
                class="flex items-center gap-3 py-2 border-b border-zam-divider"
            >
                <div class="flex-1 min-w-0">
                    <p class="text-sm text-zam-textPrimary">
                        {t("notificationSettings.pushNotifications")}
                    </p>
                    <p class="text-xs text-zam-textMuted">
                        {#if permission === "denied"}
                            {t(
                                "notificationSettings.permissionIsBlockedInSystemSettings",
                            )}
                        {:else if permission === "unsupported"}
                            {t(
                                "notificationSettings.notificationsAreNotSupportedHere",
                            )}
                        {:else}
                            {t(
                                "notificationSettings.allowThisAppToSendNotifications",
                            )}
                        {/if}
                    </p>
                </div>
                <button
                    onclick={requestPermission}
                    disabled={permissionLoading ||
                        permission === "denied" ||
                        permission === "unsupported"}
                    class="px-3 py-1.5 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-zam-accent flex items-center gap-2 flex-shrink-0"
                >
                    {permissionLoading
                        ? t("notificationSettings.requesting")
                        : permission === "denied"
                          ? t("notificationSettings.blocked")
                          : permission === "unsupported"
                            ? t("notificationSettings.unavailable")
                            : t("notificationSettings.enable")}
                </button>
            </div>
        </section>
    {/if}

    {#if pushServiceSupported && upStatus}
        <section data-setting-anchor="notif-push-service">
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
            >
                {t("notificationSettings.pushService")}
            </p>
            <div
                class="flex items-center gap-3 py-2 border-b border-zam-divider"
            >
                <div class="flex-1 min-w-0">
                    <p class="text-sm text-zam-textPrimary">
                        {t("notificationSettings.pushServiceLabel")}
                    </p>
                    <p class="text-xs text-zam-textMuted">
                        {t("notificationSettings.pushServiceDescription")}
                    </p>
                </div>
                <select
                    class={selectClass}
                    value={pushSelectValue}
                    disabled={pushSwitching}
                    onchange={(e) => pickPushService(e.currentTarget.value)}
                    aria-label={t("notificationSettings.pushService")}
                >
                    <option value="auto"
                        >{t(
                            "notificationSettings.pushServiceAutomatic",
                        )}</option
                    >
                    <option value="fcm"
                        >{upStatus.fcmAvailable
                            ? t("notificationSettings.pushServiceFcm")
                            : t(
                                  "notificationSettings.pushServiceFcmUnavailable",
                              )}</option
                    >
                    {#each upStatus.distributors as d (d.packageName)}
                        <option value={`up:${d.packageName}`}
                            >{t("notificationSettings.pushServiceUnifiedPush", {
                                label: d.label,
                            })}</option
                        >
                    {/each}
                </select>
            </div>
            <p class="text-xs text-zam-textMuted mt-2" aria-live="polite">
                {#if activeProvider === "unifiedpush"}
                    {t("notificationSettings.pushServiceActiveUnifiedPush", {
                        label: distributorLabel(activeDistributor),
                    })}
                {:else if activeProvider === "fcm"}
                    {t("notificationSettings.pushServiceActiveFcm")}
                {:else if activeProvider === "none"}
                    {t("notificationSettings.pushServiceActiveNone")}
                {/if}
            </p>
            {#if upStatus.distributors.length === 0}
                <p class="text-xs text-zam-textMuted mt-1">
                    {t("notificationSettings.pushServiceNoDistributor")}
                </p>
            {/if}
        </section>
    {/if}

    {#if iosNative}
        <section data-setting-anchor="notif-ios-push">
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
            >
                {t("notificationSettings.iosPushTitle")}
            </p>
            <div
                class="flex items-center gap-3 py-2 border-b border-zam-divider"
            >
                <div class="flex-1 min-w-0">
                    <p class="text-sm text-zam-textPrimary">
                        {t("notificationSettings.iosPushModeLabel")}
                    </p>
                </div>
                <select
                    class={selectClass}
                    value={iosMode}
                    disabled={iosPushSaving}
                    onchange={(e) => selectIosMode(e.currentTarget.value)}
                    aria-label={t("notificationSettings.iosPushModeLabel")}
                >
                    <option value="off"
                        >{t("notificationSettings.iosPushModeOff")}</option
                    >
                    <option value="bark"
                        >{t("notificationSettings.iosPushModeBark")}</option
                    >
                    <option value="ntfy"
                        >{t("notificationSettings.iosPushModeNtfy")}</option
                    >
                    <option value="pwa"
                        >{t("notificationSettings.iosPushModePwa")}</option
                    >
                </select>
            </div>

            {#if iosMode === "bark"}
                <div class="py-3 border-b border-zam-divider space-y-2">
                    <p class="text-sm text-zam-textPrimary">
                        {t("notificationSettings.iosPushBarkUrlLabel")}
                    </p>
                    <input
                        type="url"
                        class="w-full px-3 py-2 rounded bg-zam-inputBg text-zam-textPrimary border border-zam-border text-sm"
                        placeholder="https://api.day.app/your-key"
                        bind:value={iosBarkUrl}
                    />
                    <p class="text-xs text-zam-textMuted">
                        {t("notificationSettings.iosPushBarkUrlHint")}
                    </p>
                    {#if iosBarkCustomHost}
                        <div
                            class="rounded-md p-3 bg-zam-warning/20 border border-zam-warning/40 text-xs text-zam-textPrimary"
                        >
                            {t("notificationSettings.iosPushCustomHostWarning")}
                        </div>
                    {/if}
                    <button
                        onclick={saveIosRelay}
                        disabled={iosPushSaving}
                        class="px-3 py-1.5 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50"
                    >
                        {iosPushSaving
                            ? t("notificationSettings.iosPushSaving")
                            : t("notificationSettings.iosPushSave")}
                    </button>
                </div>
            {:else if iosMode === "ntfy"}
                <div class="py-3 border-b border-zam-divider space-y-2">
                    <p class="text-sm text-zam-textPrimary">
                        {t("notificationSettings.iosPushNtfyUrlLabel")}
                    </p>
                    <input
                        type="url"
                        class="w-full px-3 py-2 rounded bg-zam-inputBg text-zam-textPrimary border border-zam-border text-sm"
                        placeholder="https://ntfy.sh/your-topic"
                        bind:value={iosNtfyUrl}
                    />
                    <p class="text-xs text-zam-textMuted">
                        {t("notificationSettings.iosPushNtfyUrlHint")}
                    </p>
                    {#if iosNtfyCustomHost}
                        <div
                            class="rounded-md p-3 bg-zam-warning/20 border border-zam-warning/40 text-xs text-zam-textPrimary"
                        >
                            {t("notificationSettings.iosPushCustomHostWarning")}
                        </div>
                    {/if}
                    <p class="text-sm text-zam-textPrimary pt-2">
                        {t("notificationSettings.iosPushNtfyTokenLabel")}
                    </p>
                    <input
                        type="password"
                        class="w-full px-3 py-2 rounded bg-zam-inputBg text-zam-textPrimary border border-zam-border text-sm"
                        placeholder="tk_..."
                        bind:value={iosNtfyToken}
                    />
                    <button
                        onclick={saveIosRelay}
                        disabled={iosPushSaving}
                        class="px-3 py-1.5 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50"
                    >
                        {iosPushSaving
                            ? t("notificationSettings.iosPushSaving")
                            : t("notificationSettings.iosPushSave")}
                    </button>
                </div>
            {:else if iosMode === "pwa"}
                <div class="py-3 border-b border-zam-divider space-y-2">
                    <p class="text-xs text-zam-textMuted">
                        {t("notificationSettings.iosPushPwaDescription")}
                    </p>
                    <div
                        class="p-2 rounded bg-zam-inputBg border border-zam-border font-mono text-xs text-zam-textPrimary break-all"
                    >
                        {pwaSetupUrl}
                    </div>
                    <div class="flex gap-2 pt-1">
                        <button
                            onclick={() =>
                                window.open(pwaSetupUrl, "_blank", "noopener")}
                            class="px-3 py-1.5 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors"
                        >
                            {t("notificationSettings.iosPushPwaOpenSafari")}
                        </button>
                        <button
                            onclick={copyPwaSetupUrl}
                            class="px-3 py-1.5 rounded text-sm font-semibold bg-zam-hover text-zam-textPrimary transition-colors"
                        >
                            {iosPwaCopied
                                ? t("notificationSettings.iosPushPwaCopied")
                                : t("notificationSettings.iosPushPwaCopyLink")}
                        </button>
                        <button
                            onclick={refreshIosPwaStatus}
                            disabled={iosPwaChecking}
                            class="px-3 py-1.5 rounded text-sm font-semibold bg-zam-hover text-zam-textPrimary transition-colors disabled:opacity-50"
                        >
                            {iosPwaChecking
                                ? t("notificationSettings.iosPushPwaChecking")
                                : t("notificationSettings.iosPushPwaRefresh")}
                        </button>
                    </div>
                    <ol
                        class="space-y-2 pt-2 text-xs text-zam-textMuted list-decimal list-inside"
                    >
                        <li>
                            {t("notificationSettings.iosPushPwaStep1")}
                        </li>
                        <li>
                            {#if iosPwaDeviceId}
                                <span class="text-zam-textPositive">
                                    {t(
                                        "notificationSettings.iosPushPwaStep2Connected",
                                        { deviceId: iosPwaDeviceId },
                                    )}
                                </span>
                            {:else}
                                {t(
                                    "notificationSettings.iosPushPwaStep2Waiting",
                                )}
                            {/if}
                        </li>
                        <li>
                            {#if !iosPwaDeviceId}
                                {t(
                                    "notificationSettings.iosPushPwaStep3Pending",
                                )}
                            {:else if iosPwaVerified}
                                <span class="text-zam-textPositive">
                                    {t(
                                        "notificationSettings.iosPushPwaStep3Verified",
                                    )}
                                </span>
                            {:else}
                                <span>
                                    {t(
                                        "notificationSettings.iosPushPwaStep3Unverified",
                                    )}
                                </span>
                                <button
                                    onclick={verifyIosPwaDevice}
                                    disabled={iosPwaVerifying}
                                    class="ml-2 px-2.5 py-1 rounded text-xs font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50"
                                >
                                    {t(
                                        "notificationSettings.iosPushPwaVerifyButton",
                                    )}
                                </button>
                            {/if}
                        </li>
                    </ol>
                </div>
            {/if}

            {#if iosMode === "bark" || iosMode === "ntfy"}
                <div class="py-3 border-b border-zam-divider space-y-3">
                    <div class="flex items-center gap-3">
                        <div class="flex-1 min-w-0">
                            <p class="text-sm text-zam-textPrimary">
                                {t(
                                    "notificationSettings.iosPushSendUnencryptedLabel",
                                )}
                            </p>
                            <p class="text-xs text-zam-textMuted">
                                {t(
                                    "notificationSettings.iosPushSendUnencryptedDescription",
                                )}
                            </p>
                        </div>
                        <ToggleSwitch
                            checked={iosSendUnencrypted}
                            onChange={toggleIosSendUnencrypted}
                            label={t(
                                "notificationSettings.iosPushSendUnencryptedLabel",
                            )}
                        />
                    </div>
                    <div
                        class="rounded-md p-3 bg-zam-warning/20 border border-zam-warning/40 text-xs text-zam-textPrimary"
                    >
                        {t(
                            "notificationSettings.iosPushSendUnencryptedWarning",
                        )}
                    </div>
                </div>
            {/if}

            <p class="text-xs text-zam-textMuted mt-2" aria-live="polite">
                {#if iosPushError}
                    <span class="text-zam-danger">{iosPushError}</span>
                {:else if iosPushSaved}
                    <span class="text-zam-textPositive"
                        >{t("notificationSettings.iosPushSaved")}</span
                    >
                {:else if iosMode === "bark"}
                    {t("notificationSettings.iosPushActiveBark")}
                {:else if iosMode === "ntfy"}
                    {t("notificationSettings.iosPushActiveNtfy")}
                {:else if iosMode === "pwa"}
                    {t("notificationSettings.iosPushActivePwa")}
                {:else}
                    {t("notificationSettings.iosPushActiveOff")}
                {/if}
            </p>
        </section>
    {/if}

    <section data-setting-anchor="notif-blue-pings">
        <div class="flex items-center gap-3 py-2 border-b border-zam-divider">
            <div class="flex-1 min-w-0">
                <p class="text-sm text-zam-textPrimary">
                    {t("notificationSettings.bluePings")}
                </p>
                <p class="text-xs text-zam-textMuted">
                    {t("notificationSettings.bluePingsDescription")}
                </p>
            </div>
            <ToggleSwitch
                checked={settingsState.bluePings}
                onChange={setBluePings}
                label={t("notificationSettings.bluePings")}
            />
        </div>
    </section>

    <section data-setting-anchor="notif-sound">
        <p
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
        >
            {t("notificationSettings.sound")}
        </p>
        <div class="flex items-center gap-3 py-2 border-b border-zam-divider">
            <div class="flex-1 min-w-0">
                <p class="text-sm text-zam-textPrimary">
                    {t("notificationSettings.notificationSound")}
                </p>
                <p class="text-xs text-zam-textMuted">
                    {t("notificationSettings.playASoundForLoudNotifications")}
                </p>
            </div>
            <ToggleSwitch
                checked={soundEnabled}
                onChange={setSoundEnabled}
                label={t("notificationSettings.notificationSound")}
            />
        </div>
    </section>

    {#if !nativeApp}
        <section data-setting-anchor="notif-desktop">
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
            >
                {taskbarFlash
                    ? t("notificationSettings.desktopAlerts")
                    : t("notificationSettings.popUps")}
            </p>
            <div
                class="flex items-center gap-3 py-2 border-b border-zam-divider"
            >
                <div class="flex-1 min-w-0">
                    <p class="text-sm text-zam-textPrimary">
                        {taskbarFlash
                            ? t("notificationSettings.popUpAndTaskbarFlash")
                            : t("notificationSettings.popUpNotifications")}
                    </p>
                    <p class="text-xs text-zam-textMuted">
                        {taskbarFlash
                            ? t(
                                  "notificationSettings.whichNotificationsShowASystemPop",
                              )
                            : t(
                                  "notificationSettings.whichNotificationsShowASystemPopUp",
                              )}
                    </p>
                </div>
                <OptionSelector
                    value={settingsState.desktopAlertMode}
                    options={alertModeOptions}
                    onChange={setDesktopAlertMode}
                    ariaLabel={taskbarFlash
                        ? t("notificationSettings.desktopAlerts")
                        : t("notificationSettings.popUps")}
                />
            </div>
        </section>
    {/if}

    <section data-setting-anchor="notif-devices">
        <p
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
        >
            {t("notificationSettings.multipleDevices")}
        </p>
        <div class="flex items-center gap-3 py-2 border-b border-zam-divider">
            <div class="flex-1 min-w-0">
                <p class="text-sm text-zam-textPrimary">
                    {t("notificationSettings.quietOnMyOtherDevices")}
                </p>
                <p class="text-xs text-zam-textMuted">
                    {t("notificationSettings.whileYouReActivelyUsingOne")}
                </p>
            </div>
            <select
                class={selectClass}
                value={graceIsCustom
                    ? CUSTOM_OPTION
                    : String(settingsState.activeSessionGraceMs)}
                onchange={(e) => onGraceSelect(e.currentTarget.value)}
                aria-label={t("notificationSettings.quietOnMyOtherDevices")}
            >
                {#each GRACE_OPTIONS as opt (opt.value)}
                    <option value={String(opt.value)}>{opt.label}</option>
                {/each}
                <option value={CUSTOM_OPTION}
                    >{t("notificationSettings.custom")}</option
                >
            </select>
        </div>
        {#if graceIsCustom}
            <div class="flex items-center justify-end gap-2 mt-2">
                <input
                    type="number"
                    min="1"
                    max={MAX_CUSTOM_GRACE_MINUTES}
                    step="1"
                    inputmode="decimal"
                    class="w-24 bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2 outline-none border border-transparent focus:border-zam-accent/50"
                    value={customMinutes}
                    oninput={(e) => (customMinutes = e.currentTarget.value)}
                    onkeydown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            saveCustomGrace();
                        }
                    }}
                    aria-label={t(
                        "notificationSettings.customQuietDurationInMinutes",
                    )}
                    aria-invalid={customError ? "true" : undefined}
                />
                <span class="text-xs text-zam-textMuted"
                    >{t("notificationSettings.minutesMax", {
                        MAX_CUSTOM_GRACE_MINUTES,
                    })}</span
                >
                <button
                    onclick={saveCustomGrace}
                    disabled={graceSavePending}
                    class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-backgroundSecondary hover:bg-zam-messageHover text-zam-textPrimary transition-colors disabled:opacity-50 flex-shrink-0"
                    >{graceSavePending
                        ? t("common.saving")
                        : t("common.save")}</button
                >
            </div>
            {#if customError}
                <p
                    class="text-xs text-zam-danger mt-1 text-end"
                    aria-live="polite"
                >
                    {customError}
                </p>
            {/if}
        {/if}
        {#if graceSaveError}
            <div class="flex items-start gap-2 mt-2">
                <p
                    class="flex-1 min-w-0 text-sm text-zam-danger"
                    aria-live="polite"
                >
                    {t("notificationSettings.couldnTSaveToYourAccount")}
                </p>
                <button
                    onclick={() =>
                        publishGrace(settingsState.activeSessionGraceMs)}
                    disabled={graceSavePending}
                    aria-label={t(
                        "notificationSettings.retrySavingTheOtherDeviceQuiet",
                    )}
                    class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-backgroundSecondary hover:bg-zam-messageHover text-zam-textPrimary transition-colors disabled:opacity-50 flex-shrink-0"
                    >{graceSavePending
                        ? t("notificationSettings.retrying")
                        : t("common.retry")}</button
                >
            </div>
        {/if}
    </section>

    <h3
        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
    >
        {t("notificationSettings.rules")}
    </h3>

    <section data-setting-anchor="notif-rules">
        <p
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-1"
        >
            {t("notificationSettings.notificationRules")}
        </p>
        <p class="text-xs text-zam-textMuted mb-3">
            {t("notificationSettings.loudNotifyWithSoundSilentNotify")}
        </p>
        <div class="space-y-1">
            {#each DEFAULT_PUSH_RULES as rule}
                <div
                    class="flex items-center gap-3 py-2 border-b border-zam-divider"
                >
                    <div class="flex-1 min-w-0">
                        <p class="text-sm text-zam-textPrimary">
                            {rule.label}
                        </p>
                        <p class="text-xs text-zam-textMuted">
                            {rule.description}
                        </p>
                    </div>
                    <OptionSelector
                        value={ruleLevels[rule.ruleId]}
                        options={[
                            { value: "loud", label: "Loud" },
                            { value: "silent", label: "Silent" },
                            { value: "off", label: "Off" },
                        ]}
                        onChange={(level) => setRuleLevel(rule, level)}
                        ariaLabel={rule.label}
                    />
                </div>
            {/each}
        </div>
    </section>

    <section data-setting-anchor="notif-keywords">
        <p
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-1"
        >
            {t("notificationSettings.keywordHighlights")}
        </p>
        <p class="text-xs text-zam-textMuted mb-3">
            {t("notificationSettings.getNotifiedWhenAMessageContains")}
            <span class="font-mono">*</span>
            {t("notificationSettings.and")}
            <span class="font-mono">?</span>
            {t("notificationSettings.areWildcards")}
        </p>
        <form
            class="flex items-center gap-2 mb-2"
            onsubmit={(e) => {
                e.preventDefault();
                addKeyword();
            }}
        >
            <input
                bind:value={newKeyword}
                type="text"
                placeholder={t("notificationSettings.addAKeyword")}
                aria-label={t("notificationSettings.newKeyword")}
                class="flex-1 min-w-0 px-3 py-1.5 rounded text-sm bg-zam-backgroundTertiary text-zam-textPrimary placeholder:text-zam-textMuted focus:outline-none focus:ring-1 focus:ring-zam-accent"
            />
            <button
                type="submit"
                disabled={addPending}
                class="px-3 py-1.5 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50"
                >{t("common.add")}</button
            >
        </form>
        {#if keywordError}
            <p class="text-sm text-zam-danger mb-2">{keywordError}</p>
        {/if}
        {#if keywordRules.length === 0}
            <p class="text-sm text-zam-textMuted italic">
                {t("notificationSettings.noKeywordRulesYet")}
            </p>
        {:else}
            <div class="space-y-1">
                {#each keywordRules as rule (rule.ruleId)}
                    <div
                        class="flex items-center gap-3 py-2 border-b border-zam-divider"
                    >
                        <span
                            class="flex-1 min-w-0 text-sm text-zam-textPrimary font-mono truncate"
                            >{rule.pattern}</span
                        >
                        <OptionSelector
                            value={rule.behavior}
                            options={behaviorOptions}
                            onChange={(b) => changeBehavior(rule.ruleId, b)}
                            ariaLabel={t("notificationSettings.behaviorFor", {
                                pattern: rule.pattern,
                            })}
                        />
                        <ToggleSwitch
                            checked={rule.enabled}
                            onChange={(v) => toggleEnabled(rule.ruleId, v)}
                            label={t("notificationSettings.enable2", {
                                pattern: rule.pattern,
                            })}
                        />
                        <button
                            onclick={() => removeKeyword(rule.ruleId)}
                            disabled={rowPending === rule.ruleId}
                            class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-backgroundSecondary hover:bg-zam-messageHover text-zam-textPrimary transition-colors disabled:opacity-50"
                            >{t("common.delete")}</button
                        >
                    </div>
                {/each}
            </div>
        {/if}
    </section>
</div>
