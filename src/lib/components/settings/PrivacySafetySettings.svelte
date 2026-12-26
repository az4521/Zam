<script lang="ts">
    import SettingRow from "$lib/components/settings/SettingRow.svelte";
    import { t } from "$lib/i18n";
    import OptionSelector from "$lib/components/ui/OptionSelector.svelte";
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";
    import BlockedUsersSettings from "$lib/components/settings/BlockedUsersSettings.svelte";
    import HiddenStickerSendersSettings from "$lib/components/settings/HiddenStickerSendersSettings.svelte";
    import {
        setPrivateReadReceipts,
        setSendTypingIndicators,
        setEditHistoryMode,
        setHideNotificationBody,
        setStreamerMode,
        setHideFromCapture,
        notificationBodyHidden,
        setLinkPreviewMedia,
        setGifPickerMedia,
        setIndexEncryptedRooms,
        setPauseIndexOnMetered,
        setBackgroundHistoryPrefetch,
        settingsState,
    } from "$lib/stores/settings.svelte";
    import type { LinkPreviewMedia } from "$lib/utils/linkPreviewPolicy";
    import type { EditHistoryMode } from "$lib/utils/editRedaction";
    import type { GifPickerMedia } from "$lib/utils/gifPickerMedia";
    import {
        updateServiceWorkerNotificationPrivacy,
        startEventIndex,
        deleteEventIndex,
        refreshPrefetchPlan,
    } from "$lib/matrix/client";
    import { historyPrefetchAvailable } from "$lib/matrix/historyPrefetch";
    import { syncNativeNotificationPrivacy } from "$lib/nativeSession";
    import { captureProtectionSupported } from "$lib/desktopCapture";
    import { mirrorReceiptPrivacy } from "$lib/receiptPrivacySync";
    import { auth } from "$lib/stores/auth.svelte";
    import {
        inviteBlockingState,
        setInvitesBlockedOptimistic,
    } from "$lib/stores/inviteBlocking.svelte";

    const editHistoryOptions: Array<{
        value: EditHistoryMode;
        label: string;
        title: string;
    }> = [
        {
            value: "full",
            label: t("privacySafetySettings.editHistoryFull"),
            title: t("privacySafetySettings.editHistoryFullHint"),
        },
        {
            value: "latest",
            label: t("privacySafetySettings.editHistoryLatest"),
            title: t("privacySafetySettings.editHistoryLatestHint"),
        },
        {
            value: "hidden",
            label: t("privacySafetySettings.editHistoryHidden"),
            title: t("privacySafetySettings.editHistoryHiddenHint"),
        },
    ];

    const linkPreviewOptions: Array<{
        value: LinkPreviewMedia;
        label: string;
        title: string;
    }> = [
        {
            value: "all",
            label: t("privacySafetySettings.all"),
            title: t("privacySafetySettings.loadPreviewMediaFromWhereverIt"),
        },
        {
            value: "proxied",
            label: t("privacySafetySettings.homeserverOnly"),
            title: t("privacySafetySettings.onlyLoadPreviewMediaYourOwn"),
        },
        {
            value: "none",
            label: t("privacySafetySettings.off"),
            title: t(
                "privacySafetySettings.neverLoadPreviewMediaAutomatically",
            ),
        },
    ];

    const gifPickerOptions: Array<{
        value: GifPickerMedia;
        label: string;
        title: string;
    }> = [
        {
            value: "direct",
            label: t("privacySafetySettings.gifPickerDirect"),
            title: t("privacySafetySettings.gifPickerDirectTitle"),
        },
        {
            value: "homeserver",
            label: t("privacySafetySettings.gifPickerHomeserver"),
            title: t("privacySafetySettings.gifPickerHomeserverTitle"),
        },
    ];

    function onToggleHideNotificationBody(value: boolean) {
        setHideNotificationBody(value);
        pushNotificationPrivacy();
    }

    function onToggleStreamerMode(value: boolean) {
        setStreamerMode(value);
        pushNotificationPrivacy();
    }

    function pushNotificationPrivacy() {
        // The service worker and the Android FCM service each keep their own
        // copy of this flag — they cannot read localStorage.
        const hidden = notificationBodyHidden();
        updateServiceWorkerNotificationPrivacy(hidden);
        syncNativeNotificationPrivacy(hidden).catch(() => {});
    }

    function onToggleIndexEncryptedRooms(value: boolean) {
        setIndexEncryptedRooms(value);
        if (value) startEventIndex();
        else if (auth.userId && auth.deviceId)
            void deleteEventIndex(auth.userId, auth.deviceId);
    }

    function onTogglePauseIndexOnMetered(value: boolean) {
        setPauseIndexOnMetered(value);
        refreshPrefetchPlan();
    }

    function onToggleBackgroundHistoryPrefetch(value: boolean) {
        setBackgroundHistoryPrefetch(value);
        refreshPrefetchPlan();
    }

    function onTogglePrivateReadReceipts(value: boolean) {
        setPrivateReadReceipts(value);
        // The service worker and the Android notification actions each keep
        // their own copy for quick mark-read.
        mirrorReceiptPrivacy();
    }
</script>

<div class="space-y-6">
    <section data-setting-anchor="notif-privacy">
        <p
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
        >
            {t("privacySafetySettings.privacy")}
        </p>
        <SettingRow
            title={t("privacySafetySettings.streamerMode")}
            hint={t("privacySafetySettings.streamerModeHint")}
        >
            <ToggleSwitch
                checked={settingsState.streamerMode}
                onChange={onToggleStreamerMode}
                label={t("privacySafetySettings.streamerMode")}
            />
        </SettingRow>
        {#if captureProtectionSupported()}
            <SettingRow
                title={t("privacySafetySettings.hideFromCapture")}
                hint={t("privacySafetySettings.hideFromCaptureHint")}
            >
                <ToggleSwitch
                    checked={settingsState.hideFromCapture}
                    onChange={setHideFromCapture}
                    label={t("privacySafetySettings.hideFromCapture")}
                />
            </SettingRow>
        {/if}
        <SettingRow
            title={t("privacySafetySettings.privateReadReceipts")}
            hint={t("privacySafetySettings.hideYourReadReceiptsFromOther")}
        >
            <ToggleSwitch
                checked={settingsState.privateReadReceipts}
                onChange={onTogglePrivateReadReceipts}
                label={t("privacySafetySettings.privateReadReceipts")}
            />
        </SettingRow>
        <SettingRow
            title={t("privacySafetySettings.sendTypingIndicators")}
            hint={t("privacySafetySettings.letOthersInARoomSee")}
        >
            <ToggleSwitch
                checked={settingsState.sendTypingIndicators}
                onChange={setSendTypingIndicators}
                label={t("privacySafetySettings.sendTypingIndicators")}
            />
        </SettingRow>
        <div class="setting-row block">
            <span
                id="edit-history-label"
                class="block text-sm text-zam-textPrimary"
                >{t("privacySafetySettings.editHistory")}</span
            >
            <div
                class="mt-2 space-y-1.5"
                role="radiogroup"
                aria-labelledby="edit-history-label"
            >
                {#each editHistoryOptions as option (option.value)}
                    <label class="flex items-start gap-2.5 cursor-pointer">
                        <input
                            type="radio"
                            name="edit-history-mode"
                            class="mt-1 accent-zam-accent"
                            checked={settingsState.editHistoryMode ===
                                option.value}
                            onchange={() => setEditHistoryMode(option.value)}
                        />
                        <span class="flex-1 min-w-0">
                            <span class="block text-sm text-zam-textPrimary"
                                >{option.label}</span
                            >
                            <span class="block text-xs text-zam-textMuted"
                                >{option.title}</span
                            >
                        </span>
                    </label>
                {/each}
            </div>
        </div>
        <SettingRow
            title={t("privacySafetySettings.indexEncryptedRooms")}
            hint={t("privacySafetySettings.indexEncryptedRoomsHint")}
        >
            <ToggleSwitch
                checked={settingsState.indexEncryptedRooms}
                onChange={onToggleIndexEncryptedRooms}
                label={t("privacySafetySettings.indexEncryptedRooms")}
            />
        </SettingRow>
        {#if settingsState.indexEncryptedRooms}
            <SettingRow
                title={t("privacySafetySettings.pauseIndexOnMetered")}
                hint={t("privacySafetySettings.pauseIndexOnMeteredHint")}
            >
                <ToggleSwitch
                    checked={settingsState.pauseIndexOnMetered}
                    onChange={onTogglePauseIndexOnMetered}
                    label={t("privacySafetySettings.pauseIndexOnMetered")}
                />
            </SettingRow>
            {#if historyPrefetchAvailable()}
                <SettingRow
                    title={t("privacySafetySettings.backgroundHistoryPrefetch")}
                    hint={t(
                        "privacySafetySettings.backgroundHistoryPrefetchHint",
                    )}
                >
                    <ToggleSwitch
                        checked={settingsState.backgroundHistoryPrefetch}
                        onChange={onToggleBackgroundHistoryPrefetch}
                        label={t(
                            "privacySafetySettings.backgroundHistoryPrefetch",
                        )}
                    />
                </SettingRow>
            {/if}
        {/if}
        <SettingRow
            title={t("privacySafetySettings.hideMessageTextInNotifications")}
            hint={t("privacySafetySettings.notificationsOnThisDeviceSayWho")}
        >
            <ToggleSwitch
                checked={settingsState.hideNotificationBody}
                onChange={onToggleHideNotificationBody}
                label={t(
                    "privacySafetySettings.hideMessageTextInNotifications",
                )}
            />
        </SettingRow>
        <SettingRow
            title={t("privacySafetySettings.linkPreviewMedia")}
            hint={t("privacySafetySettings.previewImagesAndVideosUsuallyCome")}
        >
            <OptionSelector
                collapse
                value={settingsState.linkPreviewMedia}
                options={linkPreviewOptions}
                onChange={setLinkPreviewMedia}
                ariaLabel={t("privacySafetySettings.linkPreviewMedia")}
            />
        </SettingRow>
        <SettingRow
            title={t("privacySafetySettings.gifPickerMedia")}
            hint={t("privacySafetySettings.gifPickerMediaHint")}
        >
            <OptionSelector
                collapse
                value={settingsState.gifPickerMedia}
                options={gifPickerOptions}
                onChange={setGifPickerMedia}
                ariaLabel={t("privacySafetySettings.gifPickerMedia")}
            />
        </SettingRow>
    </section>

    <section data-setting-anchor="block-invites">
        <SettingRow
            title={t("inviteBlocking.blockAllInvites")}
            hint={inviteBlockingState.support === "none"
                ? t("inviteBlocking.blockAllInvitesHintClient")
                : t("inviteBlocking.blockAllInvitesHintServer")}
        >
            <ToggleSwitch
                checked={inviteBlockingState.blocked}
                onChange={setInvitesBlockedOptimistic}
                label={t("inviteBlocking.blockAllInvites")}
            />
        </SettingRow>
    </section>

    <h3
        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
    >
        {t("privacySafetySettings.blockedUsers")}
    </h3>
    <BlockedUsersSettings />

    <h3
        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
    >
        {t("privacySafetySettings.hiddenStickerSenders")}
    </h3>
    <HiddenStickerSendersSettings />
</div>
