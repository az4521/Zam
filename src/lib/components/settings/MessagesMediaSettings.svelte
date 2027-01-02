<script lang="ts">
    import Select from "$lib/components/ui/Select.svelte";
    import SettingRow from "$lib/components/settings/SettingRow.svelte";
    import DisclosureArrow from "$lib/components/ui/DisclosureArrow.svelte";
    import {
        MAX_QUICK_REACTIONS,
        RECENT_EMOJI_COUNT_OPTIONS,
    } from "$lib/utils/recentEmoji";
    const QUICK_REACTION_COUNT_OPTIONS = Array.from(
        { length: MAX_QUICK_REACTIONS + 1 },
        (_, n) => n,
    );
    import { t } from "$lib/i18n";
    import OptionSelector from "$lib/components/ui/OptionSelector.svelte";
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";
    import {
        setShowMatrixIds,
        setShowReadReceiptAvatars,
        setShowJoinEvents,
        setHideReadOnlyJoins,
        setShowLeaveEvents,
        setHoldToOpenMessageMenu,
        setSpellCheckEnabled,
        setLinkPreviewsEnabled,
        setSendLinkPreviews,
        setPauseVideoOnScrollOff,
        setAutoplayGifVideos,
        setFaststartVideos,
        setProgressiveJpegs,
        setStripMetadata,
        setRandomizeFileNames,
        setGifsAsGifv,
        setHideEmojiCodes,
        setHideRecentEmoji,
        setRecentEmojiCount,
        setQuickReactionCount,
        setLightboxFitToScreen,
        setDecodeBlurhash,
        setReplyPingDefault,
        setGifDefaultTab,
        setDiscordRefreshServiceUrl,
        setMidiSoundBank,
        settingsState,
    } from "$lib/stores/settings.svelte";
    import {
        globalInviteAvatars,
        globalMediaPreviews,
        setGlobalInviteAvatars,
        setGlobalMediaPreviews,
    } from "$lib/stores/mediaPreview.svelte";
    import type {
        InviteAvatarsValue,
        MediaPreviewsValue,
    } from "$lib/utils/mediaPreviewConfig";
    import { type GifTab } from "$lib/utils/klipy";
    import type { MidiSoundBankChoice } from "$lib/utils/midiSoundBankChoice";
    import {
        canUseSystemSoundBank,
        hasSystemSoundBank,
        resetSoundBank,
    } from "$lib/utils/midiSoundBank";
    import {
        CUSTOM_SOUND_BANK_ACCEPT,
        deleteStoredSoundBank,
        getStoredSoundBankInfo,
        isRiff,
        putStoredSoundBank,
        validateCustomSoundBankFile,
    } from "$lib/utils/customSoundBank";
    import { formatMediaSize } from "$lib/utils/roomMedia";
    import {
        favouritesState,
        importFavouriteGifs,
        setFavouritesEncrypted,
    } from "$lib/stores/favourites.svelte";
    import { privateModeState } from "$lib/matrix/privateAccountData.svelte";
    import { Loader2 } from "lucide-svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import {
        fetchLinkPreview,
        isGifSiteUrl,
    } from "$lib/utils/linkPreviewFetch";
    import {
        discordItemToFavourite,
        discordItemsToFavourites,
        mapWithLimit,
        usableDiscordItems,
        type DiscordFavouriteItem,
    } from "$lib/utils/discordFavourites";
    import { allowsThirdPartyEmbed } from "$lib/utils/linkPreviewPolicy";
    import { sharedProxyKey } from "$lib/utils/telegramProxy";
    import {
        attachmentFavourite,
        attachmentMediaType,
        builtInRefreshServiceUrl,
        copiesByDiscordUrl,
        createHashMatcher,
        effectiveRefreshServiceUrl,
        hashCandidates,
        normaliseRefreshServiceUrl,
        readMediaHashes,
        readUploadedAttachments,
        sha256Hex,
        writeMediaHashes,
        writeUploadedAttachments,
    } from "$lib/utils/discordAttachmentImport";
    import {
        fetchMediaBytes,
        getOwnUserId,
        mxcToHttp,
        uploadContent,
    } from "$lib/matrix/client";

    // Account-wide media previews (m.media_preview_config). Rooms can override
    // this in their settings; invites always follow this value.
    const mediaPreviewOptions: Array<{
        value: MediaPreviewsValue;
        label: string;
    }> = [
        { value: "on", label: t("messagesMediaSettings.mediaPreviewsAlways") },
        {
            value: "private",
            label: t("messagesMediaSettings.mediaPreviewsPrivate"),
        },
        { value: "off", label: t("messagesMediaSettings.mediaPreviewsNever") },
    ];
    const inviteAvatarsOn = $derived(globalInviteAvatars() === "on");
    const onMediaPreviewChange = (value: MediaPreviewsValue) =>
        void setGlobalMediaPreviews(value);
    const onInviteAvatarsChange = (on: boolean) =>
        void setGlobalInviteAvatars((on ? "on" : "off") as InviteAvatarsValue);

    const gifTabOptions: Array<{ value: GifTab; label: string }> = [
        { value: "gifs", label: "GIFs" },
        { value: "favourites", label: t("messagesMediaSettings.favourites") },
    ];

    // Only the desktop app can read the OS's bank; elsewhere the "System"
    // option isn't offered at all. null until checked.
    const systemBankSupported = canUseSystemSoundBank();
    let systemBankAvailable = $state<boolean | null>(
        systemBankSupported ? null : false,
    );
    let customBank = $state<{ name: string; size: number } | null>(null);
    let customBankLoaded = $state(false);
    let bankFileInput = $state<HTMLInputElement | null>(null);
    let bankUploadBusy = $state(false);
    let bankUploadError = $state<string | null>(null);

    // Discord favourites import: only where the desktop app provides the bridge.
    const discordImportAvailable =
        typeof window !== "undefined" && !!window.desktop?.discordFavourites;
    let discordBusy = $state(false);
    // Same cap as a Discord download (electron/discordAttachments.cjs).
    const MAX_HASHED_BYTES = 100 * 1024 * 1024;
    // The refresh service for GIFs uploaded to Discord: the built-in one, or
    // the user's own. Saved only once it is a usable address (or cleared;
    // empty means the built-in one).
    const builtInRefreshService = builtInRefreshServiceUrl();
    let refreshServiceDraft = $state(settingsState.discordRefreshServiceUrl);
    let refreshServiceOpen = $state(
        settingsState.discordRefreshServiceUrl.trim() !== "",
    );
    const refreshServiceInvalid = $derived(
        refreshServiceDraft.trim() !== "" &&
            normaliseRefreshServiceUrl(refreshServiceDraft) === null,
    );
    function onRefreshServiceInput(e: Event) {
        refreshServiceDraft = (e.currentTarget as HTMLInputElement).value;
        if (
            refreshServiceDraft.trim() === "" ||
            normaliseRefreshServiceUrl(refreshServiceDraft) !== null
        )
            setDiscordRefreshServiceUrl(refreshServiceDraft);
    }
    function refreshErrorMessage(error: string, status?: number): string {
        if (error === "unreachable" || error === "bad-proxy-url")
            return t("messagesMediaSettings.discordRefreshUnreachable");
        if (error === "forbidden")
            return t("messagesMediaSettings.discordRefreshForbidden");
        if (error === "rate-limited")
            return t("messagesMediaSettings.discordRefreshRateLimited");
        if (error === "http-error")
            return t("messagesMediaSettings.discordRefreshHttpError", {
                status: status ?? 0,
            });
        return t("messagesMediaSettings.discordRefreshBadResponse");
    }

    // Encrypted favourites are account state, shown live from the server. Turning
    // them off is two-step: the list becomes readable by the homeserver again.
    let confirmingEncryptionOff = $state(false);
    const encryptedOn = $derived(privateModeState.mode === "encrypted");
    const encryptionBusy = $derived(
        privateModeState.switching || privateModeState.mode === "unknown",
    );
    async function setEncryption(enable: boolean) {
        confirmingEncryptionOff = false;
        await setFavouritesEncrypted(enable);
    }
    function onEncryptionToggle(checked: boolean) {
        if (checked) void setEncryption(true);
        else confirmingEncryptionOff = true;
    }
    let discordProgress = $state<{ done: number; total: number } | null>(null);
    let discordOutcome = $state<string | null>(null);
    let discordMounted = true;
    $effect(() => () => {
        discordMounted = false;
    });

    // Checks each Discord link the way the chat previews it, then imports the
    // ones with media. The UI writes are skipped once the row is gone.
    async function importDiscordFavourites() {
        const bridge = window.desktop?.discordFavourites;
        if (!bridge || discordBusy) return;
        discordBusy = true;
        discordOutcome = null;
        discordProgress = null;
        const setOutcome = (msg: string) => {
            if (discordMounted) discordOutcome = msg;
        };
        try {
            const result = await bridge.read();
            if (!result.found) {
                setOutcome(t("messagesMediaSettings.discordImportNotFound"));
                return;
            }
            const items: DiscordFavouriteItem[] = usableDiscordItems(
                result.items,
            );
            const total = items.length;
            const allowEmbeds = allowsThirdPartyEmbed(
                settingsState.linkPreviewMedia,
            );
            // GIFs uploaded to Discord: refresh their links through the
            // refresh service (the user's own, else the built-in one), then
            // copy each file to the homeserver. Without a service they are
            // skipped.
            const userId = getOwnUserId();
            const serviceUrl = effectiveRefreshServiceUrl(
                settingsState.discordRefreshServiceUrl,
                builtInRefreshService,
            );
            const canCopy =
                !!serviceUrl && !!bridge.refresh && !!bridge.download;
            const uploaded = readUploadedAttachments(userId);
            // Copies already in the (synced) favourites: by the Discord link
            // they were imported from, or, for imports from before that link
            // was saved, by the file's hash.
            const bySource = copiesByDiscordUrl(favouritesState.gifs);
            const hashes = readMediaHashes(userId);
            let hashesChanged = false;
            const matchHash = createHashMatcher({
                candidates: hashCandidates(favouritesState.gifs),
                known: hashes,
                fetchHash: async (mxc) => {
                    const httpUrl = mxcToHttp(mxc);
                    if (!httpUrl) throw new Error("bad mxc");
                    return sha256Hex(
                        await fetchMediaBytes(httpUrl, MAX_HASHED_BYTES),
                    );
                },
                onHashed: () => {
                    hashesChanged = true;
                },
            });
            const haveCopy = (url: string) =>
                uploaded.has(url) || bySource.has(url);
            let refreshed: Record<string, string> = {};
            let skippedAttachments = 0;
            let failedAttachments = 0;
            const pending = items
                .filter((i) => i.attachment && !haveCopy(i.url))
                .map((i) => i.url);
            if (serviceUrl && canCopy && pending.length > 0 && bridge.refresh) {
                // Same shared key as the Telegram proxy. Empty sends none.
                const key = sharedProxyKey();
                const r = await bridge.refresh(serviceUrl, pending, key);
                if (r.ok) refreshed = r.refreshed;
                else showErrorToast(refreshErrorMessage(r.error, r.status));
            }
            const sameAccount = () => getOwnUserId() === userId;
            // One attachment: re-use an earlier copy, or download it and
            // upload it unless a favourite already holds the same file.
            const copyAttachment = async (item: DiscordFavouriteItem) => {
                const prior = bySource.get(item.url);
                let mxc = uploaded.get(item.url) ?? prior?.mxc;
                let name: string | undefined;
                let video = prior?.video ?? item.video;
                if (!mxc) {
                    const fresh = refreshed[item.url];
                    if (!fresh || !bridge.download) return null;
                    const file = await bridge.download(fresh);
                    if (!file.ok) return null;
                    const type = attachmentMediaType(
                        file.name,
                        file.contentType,
                    );
                    if (!type) return null;
                    const hash = await sha256Hex(file.data as BufferSource);
                    const match = await matchHash(hash);
                    if (!sameAccount()) throw new Error("account changed");
                    if (match) {
                        mxc = match.mxc;
                        video = match.video;
                    } else {
                        name = file.name;
                        video = type.startsWith("video/");
                        mxc = await uploadContent(
                            new File([file.data as BlobPart], file.name, {
                                type,
                            }),
                        );
                        hashes.set(mxc, hash);
                        hashesChanged = true;
                    }
                    uploaded.set(item.url, mxc);
                    writeUploadedAttachments(userId, uploaded);
                }
                const httpUrl = mxcToHttp(mxc);
                if (!httpUrl) return null;
                return attachmentFavourite({
                    mxc,
                    httpUrl,
                    video,
                    discordUrl: item.url,
                    name,
                    width: item.width,
                    height: item.height,
                });
            };
            if (discordMounted) discordProgress = { done: 0, total };
            let done = 0;
            const built = await mapWithLimit(
                items,
                4,
                async (item) => {
                    if (item.attachment) {
                        if (!canCopy && !haveCopy(item.url)) {
                            skippedAttachments++;
                            return null;
                        }
                        try {
                            const entry = await copyAttachment(item);
                            if (!entry) failedAttachments++;
                            return entry;
                        } catch {
                            failedAttachments++;
                            return null;
                        }
                    }
                    try {
                        const { preview } = await fetchLinkPreview(
                            item.url,
                            allowEmbeds,
                        );
                        return discordItemToFavourite(
                            item,
                            preview,
                            isGifSiteUrl(item.url),
                        );
                    } catch {
                        return null;
                    }
                },
                () => {
                    done++;
                    if (discordMounted) discordProgress = { done, total };
                },
            );
            const entries = built.filter(
                (e): e is NonNullable<typeof e> => e !== null,
            );
            if (hashesChanged && sameAccount())
                writeMediaHashes(userId, hashes);
            if (failedAttachments > 0)
                showErrorToast(
                    t("messagesMediaSettings.discordImportCopyFailed", {
                        count: failedAttachments,
                    }),
                );
            if (!sameAccount()) throw new Error("account changed");
            const skippedDiscord = result.skippedDiscord + skippedAttachments;
            const broken =
                result.invalid +
                (result.items.length - items.length) +
                (total -
                    entries.length -
                    skippedAttachments -
                    failedAttachments);
            const favourites = discordItemsToFavourites(entries, Date.now());
            if (favourites.length === 0) {
                setOutcome(
                    t("messagesMediaSettings.discordImportNoneImportable"),
                );
                return;
            }
            const added = await importFavouriteGifs(favourites);
            if (added === 0) {
                setOutcome(
                    t("messagesMediaSettings.discordImportAllPresent", {
                        count: favourites.length,
                    }),
                );
                return;
            }
            let msg = t("messagesMediaSettings.discordImportSuccess", {
                added,
            });
            if (skippedDiscord + broken > 0)
                msg +=
                    " " +
                    t("messagesMediaSettings.discordImportSkipped", {
                        discord: skippedDiscord,
                        broken,
                    });
            setOutcome(msg);
        } catch (err) {
            console.error("Discord favourites import failed:", err);
            showErrorToast(t("messagesMediaSettings.discordImportFailed"));
        } finally {
            if (discordMounted) {
                discordBusy = false;
                discordProgress = null;
            }
        }
    }

    $effect(() => {
        if (systemBankSupported)
            void hasSystemSoundBank().then(
                (has) => (systemBankAvailable = has),
            );
        void getStoredSoundBankInfo().then((info) => {
            customBank = info;
            customBankLoaded = true;
        });
    });

    // What actually plays: a choice that can't be met falls back to the
    // bundled bank, as utils/midiSoundBank does.
    const effectiveSoundBank = $derived.by((): MidiSoundBankChoice => {
        const choice = settingsState.midiSoundBank;
        if (choice === "system" && systemBankAvailable === false)
            return "bundled";
        if (choice === "custom" && customBankLoaded && !customBank)
            return "bundled";
        return choice;
    });

    const soundBankOptions = $derived<
        Array<{
            value: MidiSoundBankChoice;
            label: string;
            title?: string;
            disabled?: boolean;
        }>
    >([
        ...(systemBankSupported
            ? [
                  {
                      value: "system" as const,
                      label: t("midiSoundBank.system"),
                      title:
                          systemBankAvailable === false
                              ? t("midiSoundBank.noSystemSoundBankFound")
                              : undefined,
                      disabled: systemBankAvailable === false,
                  },
              ]
            : []),
        { value: "bundled", label: t("midiSoundBank.included") },
        { value: "custom", label: t("midiSoundBank.custom") },
    ]);

    function chooseSoundBank(value: MidiSoundBankChoice) {
        bankUploadError = null;
        // No custom bank yet: pick one first; it's selected once stored.
        if (value === "custom" && !customBank) {
            bankFileInput?.click();
            return;
        }
        setMidiSoundBank(value);
    }

    async function handleBankFile(e: Event) {
        const input = e.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        input.value = ""; // allow re-selecting the same filename later
        if (!file) return;
        bankUploadError = null;
        const v = validateCustomSoundBankFile(file);
        if (!v.ok) {
            bankUploadError = v.reason;
            return;
        }
        bankUploadBusy = true;
        try {
            const data = await file.arrayBuffer();
            if (!isRiff(data)) {
                bankUploadError = t("midiSoundBank.notASoundBank");
                return;
            }
            const stored = await putStoredSoundBank({
                name: file.name,
                size: file.size,
                data,
                storedAt: Date.now(),
            });
            if (!stored) {
                bankUploadError = t("midiSoundBank.couldNotSave");
                return;
            }
            customBank = { name: file.name, size: file.size };
            resetSoundBank();
            setMidiSoundBank("custom");
        } catch {
            bankUploadError = t("midiSoundBank.couldNotSave");
        } finally {
            bankUploadBusy = false;
        }
    }

    async function removeCustomBank() {
        bankUploadBusy = true;
        bankUploadError = null;
        await deleteStoredSoundBank();
        customBank = null;
        resetSoundBank();
        if (settingsState.midiSoundBank === "custom")
            setMidiSoundBank("bundled");
        bankUploadBusy = false;
    }
</script>

<div class="space-y-6">
    <section data-setting-anchor="cust-messages">
        <p class="section-heading mb-3">
            {t("messagesMediaSettings.messages")}
        </p>
        <SettingRow
            title={t("messagesMediaSettings.showMatrixIds")}
            hint={t("messagesMediaSettings.showFullMatrixIdsLikeUser")}
        >
            <ToggleSwitch
                checked={settingsState.showMatrixIds}
                onChange={setShowMatrixIds}
                label={t("messagesMediaSettings.showMatrixIds")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.readReceiptAvatars")}
            hint={t("messagesMediaSettings.showWhoHasReadEachMessage")}
        >
            <ToggleSwitch
                checked={settingsState.showReadReceiptAvatars}
                onChange={setShowReadReceiptAvatars}
                label={t("messagesMediaSettings.readReceiptAvatars")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.showJoinEvents")}
            hint={t("messagesMediaSettings.showJoinEventsDesc")}
        >
            <ToggleSwitch
                checked={settingsState.showJoinEvents}
                onChange={setShowJoinEvents}
                label={t("messagesMediaSettings.showJoinEvents")}
            />
        </SettingRow>
        {#if settingsState.showJoinEvents}
            <SettingRow
                title={t("messagesMediaSettings.hideReadOnlyJoins")}
                hint={t("messagesMediaSettings.hideReadOnlyJoinsDesc")}
            >
                <ToggleSwitch
                    checked={settingsState.hideReadOnlyJoins}
                    onChange={setHideReadOnlyJoins}
                    label={t("messagesMediaSettings.hideReadOnlyJoins")}
                />
            </SettingRow>
        {/if}
        <SettingRow
            title={t("messagesMediaSettings.showLeaveEvents")}
            hint={t("messagesMediaSettings.showLeaveEventsDesc")}
        >
            <ToggleSwitch
                checked={settingsState.showLeaveEvents}
                onChange={setShowLeaveEvents}
                label={t("messagesMediaSettings.showLeaveEvents")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.holdToOpenMessageMenu")}
            hint={t("messagesMediaSettings.onTouchDevicesOpenAMessage")}
        >
            <ToggleSwitch
                checked={settingsState.holdToOpenMessageMenu}
                onChange={setHoldToOpenMessageMenu}
                label={t("messagesMediaSettings.holdToOpenMessageMenu")}
            />
        </SettingRow>
    </section>

    <section data-setting-anchor="cust-writing">
        <p class="section-heading mb-3">
            {t("messagesMediaSettings.writing")}
        </p>
        <SettingRow
            title={t("messagesMediaSettings.pingOnReply")}
            hint={t("messagesMediaSettings.pingOnReplyDescription")}
        >
            <ToggleSwitch
                checked={settingsState.replyPingDefault}
                onChange={setReplyPingDefault}
                label={t("messagesMediaSettings.pingOnReply")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.checkSpelling")}
            hint={t("messagesMediaSettings.underlineMisspelledWordsAnd")}
        >
            <ToggleSwitch
                checked={settingsState.spellCheckEnabled}
                onChange={setSpellCheckEnabled}
                label={t("messagesMediaSettings.checkSpelling")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.hideEmojiCodes")}
            hint={t("messagesMediaSettings.hideEmojiCodesDesc")}
        >
            <ToggleSwitch
                checked={settingsState.hideEmojiCodes}
                onChange={setHideEmojiCodes}
                label={t("messagesMediaSettings.hideEmojiCodes")}
            />
        </SettingRow>
    </section>

    <section data-setting-anchor="cust-emoji">
        <p class="section-heading mb-3">
            {t("messagesMediaSettings.emojiReactions")}
        </p>
        <SettingRow
            title={t("messagesMediaSettings.quickReactions")}
            hint={t("messagesMediaSettings.quickReactionsDescription")}
        >
            <Select
                label={t("messagesMediaSettings.quickReactions")}
                variant="row"
                value={settingsState.quickReactionCount}
                onchange={(e) =>
                    setQuickReactionCount(Number(e.currentTarget.value))}
            >
                {#each QUICK_REACTION_COUNT_OPTIONS as n (n)}
                    <option value={n}
                        >{n === 0
                            ? t("messagesMediaSettings.quickReactionsOff")
                            : n}</option
                    >
                {/each}
            </Select>
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.hideRecentEmoji")}
            hint={t("messagesMediaSettings.hideRecentEmojiDescription")}
        >
            <ToggleSwitch
                checked={settingsState.hideRecentEmoji}
                onChange={setHideRecentEmoji}
                label={t("messagesMediaSettings.hideRecentEmoji")}
            />
        </SettingRow>
        {#if !settingsState.hideRecentEmoji}
            <SettingRow
                title={t("messagesMediaSettings.recentEmojiCount")}
                hint={t("messagesMediaSettings.recentEmojiCountDescription")}
            >
                <Select
                    label={t("messagesMediaSettings.recentEmojiCount")}
                    variant="row"
                    value={settingsState.recentEmojiCount}
                    onchange={(e) =>
                        setRecentEmojiCount(Number(e.currentTarget.value))}
                >
                    {#each RECENT_EMOJI_COUNT_OPTIONS as n (n)}
                        <option value={n}>{n}</option>
                    {/each}
                </Select>
            </SettingRow>
        {/if}
    </section>

    <section data-setting-anchor="cust-previews">
        <p class="section-heading mb-3">
            {t("messagesMediaSettings.previews")}
        </p>
        <SettingRow
            title={t("messagesMediaSettings.linkPreviews")}
            hint={t("messagesMediaSettings.whenOffNoLinkPreviewIs")}
        >
            <ToggleSwitch
                checked={settingsState.linkPreviewsEnabled}
                onChange={setLinkPreviewsEnabled}
                label={t("messagesMediaSettings.linkPreviews")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.sendLinkPreviews")}
            hint={t("messagesMediaSettings.sendLinkPreviewsDescription")}
        >
            <ToggleSwitch
                checked={settingsState.sendLinkPreviews}
                onChange={setSendLinkPreviews}
                label={t("messagesMediaSettings.sendLinkPreviews")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.mediaPreviews")}
            hint={t("messagesMediaSettings.mediaPreviewsDescription")}
        >
            <OptionSelector
                collapse
                value={globalMediaPreviews()}
                options={mediaPreviewOptions}
                onChange={onMediaPreviewChange}
                ariaLabel={t("messagesMediaSettings.mediaPreviews")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.inviteAvatars")}
            hint={t("messagesMediaSettings.inviteAvatarsDescription")}
        >
            <ToggleSwitch
                checked={inviteAvatarsOn}
                onChange={onInviteAvatarsChange}
                label={t("messagesMediaSettings.inviteAvatars")}
            />
        </SettingRow>
    </section>

    <section data-setting-anchor="cust-viewing">
        <p class="section-heading mb-3">
            {t("messagesMediaSettings.viewingMedia")}
        </p>
        <SettingRow
            title={t("messagesMediaSettings.autoplayGifVideos")}
            hint={t("messagesMediaSettings.autoplayGifVideosDescription")}
        >
            <ToggleSwitch
                checked={settingsState.autoplayGifVideos}
                onChange={setAutoplayGifVideos}
                label={t("messagesMediaSettings.autoplayGifVideos")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.pauseVideosOffScreen")}
            hint={t("messagesMediaSettings.pauseAPlayingVideoWhenIt")}
        >
            <ToggleSwitch
                checked={settingsState.pauseVideoOnScrollOff}
                onChange={setPauseVideoOnScrollOff}
                label={t("messagesMediaSettings.pauseVideosOffScreen")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.fitImagesToScreen")}
            hint={t("messagesMediaSettings.fitImagesToScreenDescription")}
        >
            <ToggleSwitch
                checked={settingsState.lightboxFitToScreen}
                onChange={setLightboxFitToScreen}
                label={t("messagesMediaSettings.fitImagesToScreen")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.blurredPreviews")}
            hint={t("messagesMediaSettings.blurredPreviewsDescription")}
        >
            <ToggleSwitch
                checked={settingsState.decodeBlurhash}
                onChange={setDecodeBlurhash}
                label={t("messagesMediaSettings.blurredPreviews")}
            />
        </SettingRow>
    </section>

    <section data-setting-anchor="cust-sending">
        <p class="section-heading mb-3">
            {t("messagesMediaSettings.sendingMedia")}
        </p>
        <SettingRow
            title={t("messagesMediaSettings.sendVideosThatStreamFaster")}
            hint={t("messagesMediaSettings.rearrangeMp4VideosYouSend")}
        >
            <ToggleSwitch
                checked={settingsState.faststartVideos}
                onChange={setFaststartVideos}
                label={t("messagesMediaSettings.sendVideosThatStreamFaster")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.sendPhotosThatAppearSooner")}
            hint={t("messagesMediaSettings.rewriteJpegPhotosYouSend")}
        >
            <ToggleSwitch
                checked={settingsState.progressiveJpegs}
                onChange={setProgressiveJpegs}
                label={t("messagesMediaSettings.sendPhotosThatAppearSooner")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.sendGifsAsGifv")}
            hint={t("messagesMediaSettings.sendGifsAsGifvDescription")}
        >
            <ToggleSwitch
                checked={settingsState.gifsAsGifv}
                onChange={setGifsAsGifv}
                label={t("messagesMediaSettings.sendGifsAsGifv")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.removeLocationAndMetadata")}
            hint={t("messagesMediaSettings.stripMetadataDescription")}
        >
            {#snippet details()}
                <p class="mt-1 text-xs font-semibold text-zam-danger">
                    {t("messagesMediaSettings.stripMetadataWarning")}
                </p>
            {/snippet}
            <ToggleSwitch
                checked={settingsState.stripMetadata}
                onChange={setStripMetadata}
                label={t("messagesMediaSettings.removeLocationAndMetadata")}
            />
        </SettingRow>
        <SettingRow
            title={t("messagesMediaSettings.randomizeFileNames")}
            hint={t("messagesMediaSettings.randomizeFileNamesDescription")}
        >
            <ToggleSwitch
                checked={settingsState.randomizeFileNames}
                onChange={setRandomizeFileNames}
                label={t("messagesMediaSettings.randomizeFileNames")}
            />
        </SettingRow>
    </section>

    <section data-setting-anchor="cust-gifs">
        <p class="section-heading mb-3">
            {t("common.gifs")}
        </p>
        <SettingRow
            title={t("messagesMediaSettings.defaultTab")}
            hint={t("messagesMediaSettings.whichTabTheGifPickerOpens")}
        >
            <OptionSelector
                collapse
                value={settingsState.gifDefaultTab}
                options={gifTabOptions}
                onChange={setGifDefaultTab}
                ariaLabel={t("messagesMediaSettings.defaultGifTab")}
            />
        </SettingRow>
        <SettingRow
            title={t("privateData.toggleLabel")}
            hint={t("privateData.toggleHelp")}
        >
            {#snippet details()}
                {#if confirmingEncryptionOff}
                    <p class="text-xs text-zam-textPrimary mt-1" role="alert">
                        {t("privateData.offWarning")}
                    </p>
                {/if}
            {/snippet}
            {#if confirmingEncryptionOff}
                <div class="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        class="button button-secondary"
                        onclick={() => (confirmingEncryptionOff = false)}
                        >{t("common.cancel")}</button
                    >
                    <button
                        type="button"
                        class="button button-secondary"
                        onclick={() => setEncryption(false)}
                        disabled={encryptionBusy}
                        >{t("privateData.turnOff")}</button
                    >
                </div>
            {:else}
                <div class="flex items-center gap-2 shrink-0">
                    {#if encryptionBusy}
                        <Loader2
                            size={16}
                            class="animate-spin text-zam-accent"
                        />
                    {/if}
                    <div
                        class:opacity-50={encryptionBusy}
                        class:pointer-events-none={encryptionBusy}
                        aria-disabled={encryptionBusy}
                    >
                        <ToggleSwitch
                            checked={encryptedOn}
                            onChange={onEncryptionToggle}
                            label={t("privateData.toggleLabel")}
                        />
                    </div>
                </div>
            {/if}
        </SettingRow>
        {#if discordImportAvailable}
            <SettingRow
                title={t("messagesMediaSettings.discordImportTitle")}
                hint={t("messagesMediaSettings.discordImportDescription")}
            >
                {#snippet details()}
                    {#if discordBusy && discordProgress}
                        <p
                            class="text-xs text-zam-textMuted"
                            aria-live="polite"
                        >
                            {t("messagesMediaSettings.discordImportChecking", {
                                done: discordProgress.done,
                                total: discordProgress.total,
                            })}
                        </p>
                    {:else if discordOutcome}
                        <p
                            class="text-xs text-zam-textMuted"
                            aria-live="polite"
                        >
                            {discordOutcome}
                        </p>
                    {/if}
                {/snippet}
                <button
                    type="button"
                    class="button button-secondary"
                    onclick={importDiscordFavourites}
                    disabled={discordBusy}
                >
                    {discordBusy
                        ? t("messagesMediaSettings.discordImportBusy")
                        : t("messagesMediaSettings.discordImportButton")}
                </button>
            </SettingRow>
            {#snippet refreshServiceField()}
                <label
                    class="text-sm text-zam-textPrimary"
                    for="discord-refresh-service"
                    >{t(
                        "messagesMediaSettings.discordRefreshServiceTitle",
                    )}</label
                >
                <p class="text-xs text-zam-textMuted">
                    {builtInRefreshService
                        ? t(
                              "messagesMediaSettings.discordRefreshServiceDescriptionBuiltIn",
                          )
                        : t(
                              "messagesMediaSettings.discordRefreshServiceDescription",
                          )}
                </p>
                <input
                    enterkeyhint="done"
                    id="discord-refresh-service"
                    type="url"
                    value={refreshServiceDraft}
                    oninput={onRefreshServiceInput}
                    disabled={discordBusy}
                    spellcheck="false"
                    autocomplete="off"
                    autocapitalize="off"
                    placeholder={builtInRefreshService ??
                        "https://refresh.example.com"}
                    aria-invalid={refreshServiceInvalid}
                    class="mt-2 w-full px-2.5 py-1.5 rounded bg-zam-backgroundTertiary text-sm text-zam-textPrimary border {refreshServiceInvalid
                        ? 'border-zam-danger'
                        : 'border-zam-divider focus:border-zam-accent'} outline-none disabled:opacity-50"
                />
                {#if refreshServiceInvalid}
                    <p class="mt-1.5 text-xs text-zam-danger" role="alert">
                        {t(
                            "messagesMediaSettings.discordRefreshServiceInvalid",
                        )}
                    </p>
                {/if}
            {/snippet}
            {#if builtInRefreshService}
                <!-- A built-in service is compiled in: the own-service field
                     is tucked away, open only when one is already entered. -->
                <details
                    class="py-2"
                    open={refreshServiceOpen}
                    ontoggle={(event) => {
                        refreshServiceOpen = event.currentTarget.open;
                    }}
                >
                    <summary
                        class=" text-xs text-zam-textMuted hover:text-zam-textPrimary"
                        ><DisclosureArrow />{t(
                            "messagesMediaSettings.discordRefreshServiceUseOwn",
                        )}</summary
                    >
                    <div class="pt-2">
                        {@render refreshServiceField()}
                    </div>
                </details>
            {:else}
                <div class="py-2">
                    {@render refreshServiceField()}
                </div>
            {/if}
        {/if}
    </section>

    <section data-setting-anchor="cust-midi">
        <p class="section-heading mb-3">
            {t("midiSoundBank.midi")}
        </p>
        <SettingRow
            title={t("midiSoundBank.soundBank")}
            hint={t("midiSoundBank.theInstrumentSoundsUsedTo")}
        >
            <OptionSelector
                collapse
                value={effectiveSoundBank}
                options={soundBankOptions}
                onChange={chooseSoundBank}
                ariaLabel={t("midiSoundBank.soundBank")}
            />
        </SettingRow>
        {#if systemBankSupported && systemBankAvailable === false}
            <p class="text-xs text-zam-textMuted">
                {t("midiSoundBank.noSystemSoundBankFound")}
            </p>
        {/if}
        <input
            bind:this={bankFileInput}
            type="file"
            accept={CUSTOM_SOUND_BANK_ACCEPT}
            class="hidden"
            onchange={handleBankFile}
        />
        {#if customBank || effectiveSoundBank === "custom"}
            <div class="mt-2 flex flex-wrap items-center gap-2">
                {#if customBank}
                    <span
                        class="min-w-0 truncate text-sm text-zam-textPrimary"
                        title={customBank.name}
                    >
                        {customBank.name}
                        <span class="text-xs text-zam-textMuted"
                            >({formatMediaSize(customBank.size)})</span
                        >
                    </span>
                {/if}
                <button
                    type="button"
                    class="button button-secondary"
                    onclick={() => bankFileInput?.click()}
                    disabled={bankUploadBusy}
                >
                    {customBank
                        ? t("midiSoundBank.chooseAnotherFile")
                        : t("midiSoundBank.chooseFile")}
                </button>
                {#if customBank}
                    <button
                        type="button"
                        class="px-2 py-1 rounded text-xs text-zam-danger hover:bg-hover disabled:opacity-50 transition-colors"
                        onclick={removeCustomBank}
                        disabled={bankUploadBusy}
                    >
                        {t("common.remove")}
                    </button>
                {/if}
            </div>
        {/if}
        {#if bankUploadBusy}
            <p class="mt-1 text-xs text-zam-textMuted">
                {t("midiSoundBank.saving")}
            </p>
        {/if}
        {#if bankUploadError}
            <p class="mt-1 text-xs text-zam-danger">{bankUploadError}</p>
        {/if}
        <p class="mt-1 text-xs text-zam-textMuted">
            {t("midiSoundBank.sf2Sf3OrDlsUpTo")}
        </p>
    </section>
</div>
