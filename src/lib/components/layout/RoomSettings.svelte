<script lang="ts">
    import DisclosureArrow from "$lib/components/ui/DisclosureArrow.svelte";
    import { t } from "$lib/i18n";
    import { isInviteBlockedError } from "$lib/utils/inviteBlocking";
    import type { Room, RoomMember } from "matrix-js-sdk";
    import { tick, untrack } from "svelte";
    import { pluginRegistry } from "$lib/stores/plugins.svelte";
    import { pluginMount } from "$lib/plugins/pluginMount";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import InvitePanel from "./InvitePanel.svelte";
    import RoomAuditLog from "./RoomAuditLog.svelte";
    import NicknameSection from "./NicknameSection.svelte";
    import ImagePackEditor from "./ImagePackEditor.svelte";
    import MentionGroupsSettings from "./MentionGroupsSettings.svelte";
    import SoundPackEditor from "$lib/components/settings/SoundPackEditor.svelte";
    import {
        canInviteToRoom,
        getMyPowerLevel,
        getMyPowerRank,
        getUserPowerLevel,
        getUserPowerRank,
        hasImmutableCreatorPower,
        getRoomPowerLevels,
        getThreadNameLevel,
        setRoomPowerLevels,
        setUserPowerLevel,
        holdSlidingSyncRoom,
        ensureRoomFullState,
        isUsingSlidingSync,
        inviteUser,
        kickUser,
        banUser,
        unbanUser,
        getBannedMembers,
        getKnockingMembers,
        getMemberKnockReason,
        setRoomName,
        setRoomTopic,
        setRoomAvatar,
        uploadContent,
        canEditPowerLevelTags,
        setRoomPowerLevelTags,
        getJoinRule,
        setJoinRule,
        getDirectParentSpaceIds,
        setRestrictedJoinRule,
        getRoom,
        getHistoryVisibility,
        setHistoryVisibility,
        getGuestAccess,
        setGuestAccess,
        getRoomDirectoryVisibility,
        setRoomDirectoryVisibility,
        getLocalRoomAliases,
        createRoomAlias,
        deleteRoomAlias,
        getCanonicalAliasContent,
        setCanonicalAliasContent,
        getOwnServerName,
        getSpaceChildren,
        setSpaceChildOrder,
        removeSpaceChild,
        setSpaceChildSuggested,
        getRoomMembers,
        getRoomStateAvatar,
        getRoomTopic,
        enableRoomEncryption,
        mxcToHttp,
        upgradeRoomToVersion,
        getOwnUserId,
        getRoomVersionCapability,
        type SpaceChildEntry,
        memberDisplayName,
        getServerAclContent,
        getRoomPolicyServer,
        setServerAcl,
        isRoomStateHealed,
        getRoomNotificationSetting,
        setRoomNotificationSetting,
        getParentSpaceIds,
        getRoomsInSpace,
        getSpaceChildIds,
        type RoomNotificationSetting,
        type CustomEmoji,
    } from "$lib/matrix/client";
    import {
        getRestrictedJoinState,
        RESTRICTED_JOIN_RULE,
    } from "$lib/utils/joinRules";
    import {
        buildAlias,
        buildCanonicalAliasContent,
        canonicalAliasContentAfterRemoval,
        sortAliasesForDisplay,
        validateAliasLocalpart,
        type CanonicalAliasContent,
    } from "$lib/utils/roomAliases";
    import { parseMutePowerLevelInput } from "$lib/utils/mutePowerLevel";
    import { roomVersionHasImmutableCreators } from "$lib/utils/powerLevels";
    import {
        applyEventsDiff,
        customEventTypes,
        eventsMapEqual,
        isLockedByEncryption,
        rowState,
        validateCustomType,
        visibleEntries,
        withRowLevel,
        type CustomTypeError,
        type PermGroup,
    } from "$lib/utils/permissionCatalog";
    import { getRoomUpgradeState } from "$lib/utils/roomUpgrade";
    import UserPicker from "$lib/components/ui/UserPicker.svelte";
    import { THREAD_NAME_POWER_LEVEL_KEY } from "$lib/utils/threadName";
    import {
        parseServerAcl,
        hasServerAcl,
        validateServerAcl,
        parseServerListInput,
        serverListToText,
        DEFAULT_SERVER_ACL,
        type ServerAcl,
    } from "$lib/utils/serverAcl";
    import {
        roomSettingsNavView,
        roomSettingsTabs,
        roomSettingsTabLabel,
        type RoomSettingsTab,
    } from "$lib/utils/roomSettingsNav";
    import { roomStateTrustBadge } from "$lib/utils/roomStateTrust";
    import { focusTrap } from "$lib/actions/focusTrap";
    import {
        ChevronDown,
        ChevronRight,
        ArrowLeft,
        Circle,
        TriangleAlert,
        Smile,
    } from "lucide-svelte";

    import { discardRoomSession, isRoomEncrypted } from "$lib/matrix/crypto";
    import {
        getEnableEncryptionState,
        matchesEnableEncryptionConfirmation,
        ENABLE_ENCRYPTION_CONFIRM_PHRASE,
        ENABLE_ENCRYPTION_WARNING,
    } from "$lib/utils/roomEncryption";
    import { auth } from "$lib/stores/auth.svelte";
    import {
        interfaceState,
        openSubPage,
        clearSubPageIfOwner,
    } from "$lib/stores/interface.svelte";
    import { roomsState, setActiveRoom } from "$lib/stores/rooms.svelte";
    import {
        settingsState,
        setReceiptOverride,
    } from "$lib/stores/settings.svelte";
    import {
        globalMediaPreviews,
        roomMediaPreviewsOverride,
        setRoomMediaPreviews,
    } from "$lib/stores/mediaPreview.svelte";
    import type { MediaPreviewsValue } from "$lib/utils/mediaPreviewConfig";
    import {
        isRoomReceiptPrivate,
        type ReceiptOverride,
    } from "$lib/utils/receiptPrivacy";
    import {
        blockUser,
        unblockUser,
        isUserBlocked,
    } from "$lib/stores/ignoredUsers.svelte";
    import { mapWithConcurrency } from "$lib/utils/async";
    import { collectSpaceAndDescendantRoomIds } from "$lib/utils/spaceNotifications";
    import { nextActiveIndex } from "$lib/utils/listboxNavigation";
    import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";
    import PowerLevelTagBadge from "$lib/components/ui/PowerLevelTagBadge.svelte";
    import EmojiPicker from "$lib/components/ui/EmojiPicker.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import {
        acquirePowerLevelTags,
        effectiveRoomTags,
    } from "$lib/stores/powerLevelTags.svelte";
    import {
        safeTagColor,
        sortedTagLevels,
        tagForPowerLevel,
        type PowerLevelTag,
        type PowerLevelTags,
    } from "$lib/utils/powerLevelTags";

    interface Props {
        room: Room;
        onClose: () => void;
        onUpdate?: () => void;
    }

    let { room, onClose, onUpdate }: Props = $props();

    // null = "nothing drilled into yet": the mobile category list, or the
    // desktop default panel. Kept across a viewport change in both directions
    // so resizing/rotating never loses the user's place.
    let selectedTab = $state<RoomSettingsTab | null>(null);

    const isSpace = $derived(room.isSpaceRoom());

    // Plugin tabs (zam.room.addSettingsTab) this room gets, after Zam's own.
    const pluginTabEntries = $derived(
        (void pluginRegistry.tick,
        pluginRegistry.roomSettingsTabs.filter((e) => {
            try {
                return e.value.when?.({ roomId: room.roomId, isSpace }) ?? true;
            } catch (err) {
                console.error("[zam] room settings tab when() threw", err);
                return false;
            }
        })),
    );
    const pluginTabs = $derived(
        pluginTabEntries.map((e) => ({
            id: `plugin:${e.entryId}` as RoomSettingsTab,
            label: String(e.value.label),
        })),
    );

    const view = $derived(
        roomSettingsNavView({
            isMobile: interfaceState.isMobile,
            isSpace,
            selectedTab,
            pluginTabs,
            auditLog: canViewAuditLog(),
        }),
    );

    const activePluginTab = $derived(
        pluginTabEntries.find((e) => activeTab === `plugin:${e.entryId}`) ??
            null,
    );

    // The tab whose panel is on screen, or null on the mobile category list
    // where no panel is mounted. The lazy-load effects below gate on this, so
    // sitting on the list must not kick off a fetch.
    const activeTab = $derived<RoomSettingsTab | null>(
        view.mode === "list" ? null : view.tab,
    );

    // Stable identity: it is the ownership token for the sub-page slot, so it
    // must NOT be recreated on every render. It resets local state ONLY — it
    // runs from inside the store's own close/supersede paths, so reaching back
    // into the store here would pop the wrong owner.
    function goBackToList() {
        selectedTab = null;
        showInvite = false;
    }

    // Reactive: re-derives after any push-rule write (getter reads
    // pushRulesState.revision; the setter bumps it).
    const notifSetting = $derived<RoomNotificationSetting>(
        getRoomNotificationSetting(room.roomId),
    );
    let notifSaving = $state(false);

    // Media previews: this room's override, or null to follow the account value.
    const mediaPreviewOverride = $derived<MediaPreviewsValue | null>(
        roomMediaPreviewsOverride(room.roomId),
    );
    function mediaPreviewLabel(value: MediaPreviewsValue): string {
        if (value === "private")
            return t("messagesMediaSettings.mediaPreviewsPrivate");
        if (value === "off")
            return t("messagesMediaSettings.mediaPreviewsNever");
        return t("messagesMediaSettings.mediaPreviewsAlways");
    }
    function onRoomMediaPreviewsChange(event: Event) {
        const raw = (event.currentTarget as HTMLSelectElement).value;
        const value =
            raw === "on" || raw === "private" || raw === "off" ? raw : null;
        void setRoomMediaPreviews(room.roomId, value);
    }

    // Read receipts: this room's (or space's) override of the account default.
    const receiptChoice = $derived<ReceiptOverride | null>(
        settingsState.receiptOverrides[room.roomId] ?? null,
    );
    // What "Default" resolves to here: the account setting, or a parent
    // space's override. Ignores this room's own choice, so the label stays put
    // while the user flips between options.
    const inheritedReceiptsPrivate = $derived.by(() => {
        const { [room.roomId]: _own, ...others } =
            settingsState.receiptOverrides;
        return isRoomReceiptPrivate(
            room.roomId,
            getParentSpaceIds(room.roomId),
            others,
            settingsState.privateReadReceipts,
        );
    });
    const RECEIPT_CHOICES = $derived<
        readonly [ReceiptOverride | null, string, string][]
    >([
        [
            null,
            t("common.default"),
            inheritedReceiptsPrivate
                ? t("roomSettings.readReceiptsDefaultHide")
                : t("roomSettings.readReceiptsDefaultShare"),
        ],
        [
            "public",
            t("roomSettings.readReceiptsShare"),
            t("roomSettings.readReceiptsShareDesc"),
        ],
        [
            "private",
            t("roomSettings.readReceiptsHide"),
            t("roomSettings.readReceiptsHideDesc"),
        ],
    ]);

    const NOTIF_LEVELS: readonly [RoomNotificationSetting, string, string][] = [
        [
            "default",
            t("common.default"),
            t("roomSettings.useYourGlobalNotificationSettings"),
        ],
        [
            "all",
            t("roomSettings.allMessages"),
            t("roomSettings.notifyForEveryMessage"),
        ],
        [
            "mentions",
            t("roomSettings.mentionsOnly"),
            t("roomSettings.notifyOnlyForMentionsAndKeywords"),
        ],
        ["mute", t("common.mute"), t("roomSettings.neverNotify")],
    ];

    async function applyNotification(setting: RoomNotificationSetting) {
        if (notifSaving) return;
        notifSaving = true;
        try {
            if (isSpace) {
                const ids = collectSpaceAndDescendantRoomIds(room.roomId, {
                    roomsInSpace: (id) =>
                        getRoomsInSpace(id).map((r) => r.roomId),
                    childSpaceIds: (id) =>
                        getSpaceChildIds(id).filter(
                            (cid) => getRoom(cid)?.isSpaceRoom() ?? false,
                        ),
                });
                await mapWithConcurrency(ids, 4, (id) =>
                    setRoomNotificationSetting(id, setting),
                );
            } else {
                await setRoomNotificationSetting(room.roomId, setting);
            }
        } catch (err) {
            showErrorToast(
                err instanceof Error
                    ? err.message
                    : t("roomSettings.failedToUpdateNotifications"),
            );
        } finally {
            notifSaving = false;
        }
    }

    // Arrow-key roving over the notification radiogroup (the ARIA radio pattern).
    // Only the checked radio is a tab stop; arrows move FOCUS between radios,
    // Space/Enter (native <button>) still commits the selection. Focus-only —
    // NOT selection-follows-focus — so a keypress never fires the push-rule
    // network write (APG allows this when selection has a surprising side
    // effect). Left/Right mirror Up/Down; Home/End jump to the ends; wraps.
    function onNotifKeydown(e: KeyboardEvent) {
        const key =
            e.key === "ArrowRight"
                ? "ArrowDown"
                : e.key === "ArrowLeft"
                  ? "ArrowUp"
                  : e.key;
        if (
            key !== "ArrowDown" &&
            key !== "ArrowUp" &&
            key !== "Home" &&
            key !== "End"
        )
            return;
        const radios = Array.from(
            (
                e.currentTarget as HTMLElement
            ).querySelectorAll<HTMLButtonElement>('[role="radio"]'),
        );
        if (radios.length === 0) return;
        const from = radios.findIndex((el) => el === document.activeElement);
        const next = nextActiveIndex(from, radios.length, key);
        if (next < 0) return;
        e.preventDefault();
        radios[next].focus();
    }

    // Register the mobile sub-page with the central dismiss stack so Escape and
    // the hardware back button pop it before closing the whole dialog.
    //
    // `openSubPage` READS `interfaceState.subPageClose` (to supersede a previous
    // owner) as well as writing it. Untracked, that read becomes a dependency of
    // this effect while the write invalidates it → the teardown clears the slot,
    // the body re-claims it, forever: `effect_update_depth_exceeded`. `untrack`
    // keeps the slot out of the dependency set, so the tracked dependencies are
    // exactly what `view` reads — isMobile, isSpace and selectedTab — none of
    // which `openSubPage` writes, so there is no loop.
    $effect(() => {
        if (view.mode !== "detail") return;
        untrack(() => openSubPage(goBackToList));
        return () => clearSubPageIfOwner(goBackToList);
    });

    // Plain `let`, not `$state`: these are transition bookkeeping, not view
    // data. Reading them inside the effect below must register no dependency
    // (and `bind:this` writing a `$state` ref would retrigger it). Nothing
    // renders from them, so the non-reactivity the warning describes is the
    // whole point.
    // svelte-ignore non_reactive_update
    let backButtonEl: HTMLButtonElement | null = null;
    // Only index 0 is ever read, and it is always "general" — the tab set has
    // the same length for a room and a space, but not the same members, so an
    // index means different things in the two shapes.
    let categoryEls: HTMLButtonElement[] = [];
    let sidebarEls: Record<string, HTMLButtonElement | null> = {};
    let lastMode: string | null = null;

    // EVERY mode change destroys the element that had focus — drilling in,
    // backing out, and crossing the 768px breakpoint in either direction —
    // dropping focus to <body>, outside the focus trap, where the trap's
    // node-level keydown never fires and Tab escapes to the app shell behind
    // the modal. So re-anchor focus on every change, including into "desktop"
    // (never on first mount: focusTrap's rAF owns that). Writes no reactive
    // state, so it cannot retrigger itself.
    $effect(() => {
        const mode = view.mode;
        // Free: the effect already depends on `view`, so reading a second
        // property off the same object registers nothing new.
        const tab = mode === "list" ? null : view.tab;
        if (lastMode === null || lastMode === mode) {
            lastMode = mode;
            return;
        }
        lastMode = mode;
        // After the DOM is patched — `bind:this` has not necessarily landed yet.
        void tick().then(() => {
            if (mode === "detail") backButtonEl?.focus();
            else if (mode === "list") categoryEls[0]?.focus();
            else if (tab) sidebarEls[tab]?.focus();
        });
    });

    const myPowerLevel = $derived(
        (void roomsState.roomsTick, getMyPowerLevel(room)),
    );
    // Rank decides who may act on whom (creators outrank admins); the level is
    // still the ceiling for hand-typed levels.
    const myPowerRank = $derived(
        (void roomsState.roomsTick, getMyPowerRank(room)),
    );
    const pl = $derived((void roomsState.roomsTick, getRoomPowerLevels(room)));
    const threadNameLevel = $derived(
        (void roomsState.roomsTick, getThreadNameLevel(room)),
    );
    // Sliding sync only gives the viewed room full state; the room list (and
    // so a space, which is never "viewed") lacks power levels and members.
    // Hold the room while its settings are open (members, live updates), and
    // fetch the missing state directly: some servers never send state that a
    // widened subscription newly asks for.
    $effect(() => holdSlidingSyncRoom(room.roomId));
    let stateFetched = $state(false);
    let stateLoadError = $state("");
    function loadFullState() {
        stateLoadError = "";
        ensureRoomFullState(room)
            .then(() => {
                stateFetched = true;
                // setStateEvents mutates the Room in place; re-derive readers.
                roomsState.roomsTick++;
            })
            .catch((e) => {
                stateLoadError = e?.message ?? t("roomSettings.failed");
            });
    }
    $effect(() => {
        void room.roomId;
        untrack(() => {
            stateFetched = false;
            loadFullState();
        });
    });
    // Until the state is in, `pl` is the all-zero no-event fallback and
    // history visibility / guest access / server ACL read as their defaults:
    // show loading rather than wrong values that a save would then write.
    // Classic /sync has full state, so it is always loaded.
    const stateLoaded = $derived(!isUsingSlidingSync() || stateFetched);
    const canEditState = $derived(myPowerLevel >= pl.state_default);
    // May create a pack: new ones go under m.room.image_pack, or under
    // im.ponies.room_emotes when only that level is ours (packWriteTypes).
    const canEditEmojis = $derived(
        ["m.room.image_pack", "im.ponies.room_emotes"].some(
            (type) => myPowerLevel >= (pl.events?.[type] ?? pl.state_default),
        ),
    );
    // Publishing an address is gated by the power level for the canonical-alias
    // EVENT, not bare state_default — Element's default PL content ships
    // `state_default: 100` with `m.room.canonical_alias: 50`, so a moderator who
    // may publish would otherwise be shown nothing at all.
    const canSetCanonicalAlias = $derived(
        myPowerLevel >=
            (pl.events?.["m.room.canonical_alias"] ?? pl.state_default),
    );
    const canKick = $derived(myPowerLevel >= pl.kick);
    const canBan = $derived(myPowerLevel >= pl.ban);
    // Audit log: visible from the room's kick or ban level, whichever is lower.
    // Gated on loaded state so the zero fallback levels cannot show it early.
    function canViewAuditLog(): boolean {
        return stateLoaded && myPowerLevel >= Math.min(pl.kick, pl.ban);
    }

    // ── Members tab: inline invite ─────────────────────────────────────────────
    let showInvite = $state(false);
    const canInvite = $derived(
        (void roomsState.roomsTick, canInviteToRoom(room.roomId)),
    );

    // ── Security tab: encryption ───────────────────────────────────────────────
    // Depend on roomsTick: the Room mutates in place when the m.room.encryption
    // state event lands, so the status flips without reopening the modal.
    const encrypted = $derived(
        (void roomsState.roomsTick, isRoomEncrypted(room)),
    );
    const encState = $derived(
        getEnableEncryptionState({
            alreadyEncrypted: encrypted,
            myPowerLevel,
            powerLevels: pl,
        }),
    );
    let encShowConfirm = $state(false);
    let encConfirmInput = $state("");
    let encEnabling = $state(false);
    let encError = $state("");

    // SEC-M5: flag rooms whose state was healed out-of-band (server-fetched, not
    // synced). roomsTick so the banner appears/clears after a heal without reload.
    const stateTrust = $derived(
        (void roomsState.roomsTick,
        roomStateTrustBadge(isRoomStateHealed(room.roomId))),
    );

    let roomKeyResetting = $state(false);
    let roomKeyResetDone = $state(false);
    let roomKeyResetError = $state("");

    async function doResetRoomKey() {
        roomKeyResetting = true;
        roomKeyResetDone = false;
        roomKeyResetError = "";
        try {
            await discardRoomSession(room.roomId);
            roomKeyResetDone = true;
        } catch (e) {
            roomKeyResetError =
                e instanceof Error
                    ? e.message
                    : t("roomSettings.couldNotResetRoomKey");
        } finally {
            roomKeyResetting = false;
        }
    }

    async function doEnableEncryption() {
        if (!matchesEnableEncryptionConfirmation(encConfirmInput)) return;
        encEnabling = true;
        encError = "";
        try {
            await enableRoomEncryption(room.roomId);
            roomsState.roomsTick++;
            encShowConfirm = false;
            encConfirmInput = "";
        } catch (e: any) {
            encError =
                e?.data?.error ??
                e?.message ??
                t("roomSettings.failedToEnableEncryption");
        } finally {
            encEnabling = false;
        }
    }

    // ── General tab ────────────────────────────────────────────────────────────
    let nameInput = $state(untrack(() => room.name ?? ""));
    let topicInput = $state(untrack(() => getRoomTopic(room) ?? ""));
    let avatarUploading = $state(false);
    let generalSaving = $state(false);
    let generalError = $state("");
    let generalSuccess = $state(false);
    let idCopied = $state(false);
    let idCopiedTimeout: ReturnType<typeof setTimeout> | undefined;

    const currentAvatarUrl = $derived(getRoomStateAvatar(room));

    async function copyRoomId() {
        try {
            await navigator.clipboard.writeText(room.roomId);
            idCopied = true;
            clearTimeout(idCopiedTimeout);
            idCopiedTimeout = setTimeout(() => (idCopied = false), 1500);
        } catch {
            // Clipboard denied — fail silently, matching the app's other copy affordances.
        }
    }

    async function saveGeneral() {
        generalError = "";
        generalSaving = true;
        try {
            const promises: Promise<void>[] = [];
            if (nameInput.trim() && nameInput.trim() !== room.name) {
                promises.push(setRoomName(room.roomId, nameInput.trim()));
            }
            const currentTopic = getRoomTopic(room) ?? "";
            if (topicInput !== currentTopic) {
                promises.push(setRoomTopic(room.roomId, topicInput));
            }
            await Promise.all(promises);
            generalSuccess = true;
            setTimeout(() => (generalSuccess = false), 2000);
        } catch (e: any) {
            generalError = e?.message ?? t("roomSettings.failedToSave");
        } finally {
            generalSaving = false;
        }
    }

    async function handleAvatarUpload(e: Event) {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        avatarUploading = true;
        generalError = "";
        try {
            const mxcUrl = await uploadContent(file);
            await setRoomAvatar(room.roomId, mxcUrl);
        } catch (err: any) {
            generalError = err?.message ?? t("roomSettings.uploadFailed");
        } finally {
            avatarUploading = false;
        }
    }

    // ── General tab: Advanced → room upgrade ───────────────────────────────────
    // The room-version capability is server-global; load it once when General
    // opens (mirrors the Access-tab dirLoaded pattern). Skipped for spaces
    // (upgrade is gated to non-space rooms in v1).
    let roomVersionCap = $state<{
        default: string;
        available: string[];
    } | null>(null);

    $effect(() => {
        if (activeTab !== "general" || roomVersionCap || isSpace) return;
        untrack(() => {
            getRoomVersionCapability()
                .then((cap) => (roomVersionCap = cap))
                .catch(() => (roomVersionCap = { default: "", available: [] }));
        });
    });

    // Tick-dependent so power/version refresh on sync (the reactivity landmine).
    const tombstoneLevel = $derived(
        pl.events?.["m.room.tombstone"] ?? pl.state_default,
    );
    const upgradeState = $derived(
        (void roomsState.roomsTick,
        getRoomUpgradeState({
            currentVersion: room.getVersion(),
            defaultVersion: roomVersionCap?.default ?? "",
            availableVersions: roomVersionCap?.available ?? [],
            myPowerLevel,
            tombstonePowerLevel: tombstoneLevel,
        })),
    );

    let upgradeShowConfirm = $state(false);
    let upgrading = $state(false);
    let upgradeError = $state("");
    // Room v12 additional creators, offered only when the target version has
    // immutable creators (see the confirm step below).
    let upgradeCreators = $state<string[]>([]);

    async function doUpgradeRoom() {
        upgrading = true;
        upgradeError = "";
        try {
            const target = upgradeState.recommendedVersion;
            const newRoomId = await upgradeRoomToVersion(
                room.roomId,
                target,
                roomVersionHasImmutableCreators(target) ? upgradeCreators : [],
            );
            upgradeShowConfirm = false;
            onClose();
            setActiveRoom(newRoomId);
        } catch (e: any) {
            upgradeError =
                e?.data?.error ??
                e?.message ??
                t("roomSettings.failedToUpgradeRoom");
        } finally {
            upgrading = false;
        }
    }

    // The room prop can swap under a mounted dialog, so an upgrade confirm or
    // error opened for one room must not carry into the next. Depend only on
    // room.roomId; write inside untrack so the reset cannot retrigger itself
    // (the effect-update-depth landmine).
    $effect(() => {
        void room.roomId;
        untrack(() => {
            upgradeShowConfirm = false;
            upgrading = false;
            upgradeError = "";
            upgradeCreators = [];
        });
    });

    // ── Access tab ─────────────────────────────────────────────────────────────
    let joinRule = $state(untrack(() => getJoinRule(room)));
    let historyVisibility = $state(untrack(() => getHistoryVisibility(room)));
    let guestAccessAllowed = $state(
        untrack(() => getGuestAccess(room) === "can_join"),
    );
    // Same re-seed as the Permissions tab (see stateLoaded): saveAccess writes
    // any field that differs from live state, so a default seeded before the
    // real value arrived would be written back on an unrelated save.
    let accessSeed = untrack(() => ({
        historyVisibility: getHistoryVisibility(room),
        guestAccessAllowed: getGuestAccess(room) === "can_join",
    }));
    $effect(() => {
        if (!stateLoaded) return;
        untrack(() => {
            if (
                historyVisibility !== accessSeed.historyVisibility ||
                guestAccessAllowed !== accessSeed.guestAccessAllowed
            )
                return;
            accessSeed = {
                historyVisibility: getHistoryVisibility(room),
                guestAccessAllowed: getGuestAccess(room) === "can_join",
            };
            historyVisibility = accessSeed.historyVisibility;
            guestAccessAllowed = accessSeed.guestAccessAllowed;
        });
    });
    let accessSaving = $state(false);
    let accessError = $state("");
    let accessSuccess = $state(false);

    const parentSpaceIds = $derived(
        (void roomsState.roomsTick, getDirectParentSpaceIds(room.roomId)),
    );
    const restrictedJoin = $derived(
        getRestrictedJoinState({
            roomVersion: room.getVersion(),
            parentSpaceIds,
            canEditState,
        }),
    );
    const parentSpaceNames = $derived(
        parentSpaceIds
            .map((id) => getRoom(id)?.name)
            .filter((n): n is string => !!n)
            .join(", "),
    );

    async function saveAccess() {
        accessError = "";
        accessSaving = true;
        try {
            const promises: Promise<void>[] = [];
            if (joinRule === RESTRICTED_JOIN_RULE) {
                promises.push(
                    setRestrictedJoinRule(room.roomId, parentSpaceIds),
                );
            } else if (joinRule !== getJoinRule(room)) {
                promises.push(setJoinRule(room.roomId, joinRule));
            }
            if (historyVisibility !== getHistoryVisibility(room))
                promises.push(
                    setHistoryVisibility(room.roomId, historyVisibility),
                );
            const nextGuestAccess = guestAccessAllowed
                ? "can_join"
                : "forbidden";
            if (nextGuestAccess !== getGuestAccess(room))
                promises.push(setGuestAccess(room.roomId, nextGuestAccess));
            await Promise.all(promises);
            accessSuccess = true;
            setTimeout(() => (accessSuccess = false), 2000);
        } catch (e: any) {
            accessError = e?.message ?? t("roomSettings.failedToSave");
        } finally {
            accessSaving = false;
        }
    }

    // ── Access tab: server ACL (m.room.server_acl) ────────────────────────────
    const myServerName = $derived(
        (auth.userId ?? "").split(":").slice(1).join(":"),
    );
    const aclContent = $derived(
        (void roomsState.roomsTick, getServerAclContent(room)),
    );
    const aclPresent = $derived(hasServerAcl(aclContent));
    // Read-only MSC4284 policy server. Re-read on roomsTick so a late-arriving
    // policy event shows up; the room may not be the one being viewed.
    const policyServer = $derived(
        (void roomsState.roomsTick, getRoomPolicyServer(room.roomId)),
    );
    // Power level for the m.room.server_acl EVENT (falls back to state_default),
    // mirroring canSetCanonicalAlias.
    const canEditServerAcl = $derived(
        myPowerLevel >= (pl.events?.["m.room.server_acl"] ?? pl.state_default),
    );
    let aclAllowText = $state("");
    let aclDenyText = $state("");
    let aclAllowIp = $state(true);
    let aclSaving = $state(false);
    let aclError = $state("");
    let aclSuccess = $state(false);
    // Seed the editable fields from the live ACL whenever the room (or its ACL) changes.
    $effect(() => {
        const parsed = parseServerAcl(aclContent);
        aclAllowText = serverListToText(
            aclPresent ? parsed.allow : DEFAULT_SERVER_ACL.allow,
        );
        aclDenyText = serverListToText(
            aclPresent ? parsed.deny : DEFAULT_SERVER_ACL.deny,
        );
        aclAllowIp = aclPresent
            ? parsed.allowIpLiterals
            : DEFAULT_SERVER_ACL.allowIpLiterals;
    });
    const aclDraft = $derived<ServerAcl>({
        allow: parseServerListInput(aclAllowText),
        deny: parseServerListInput(aclDenyText),
        allowIpLiterals: aclAllowIp,
    });
    const aclWarnings = $derived(
        validateServerAcl(aclDraft, myServerName).warnings,
    );

    async function saveServerAcl() {
        aclError = "";
        aclSaving = true;
        try {
            await setServerAcl(room, aclDraft);
            aclSuccess = true;
            setTimeout(() => (aclSuccess = false), 2000);
        } catch (e: any) {
            aclError = e?.message ?? t("roomSettings.failedToSaveServerAcl");
        } finally {
            aclSaving = false;
        }
    }

    // ── Access tab: directory visibility (separate server call) ─────────────────
    let dirVisibility = $state<"public" | "private">("private");
    let dirLoaded = $state(false);
    let dirSaving = $state(false);
    let dirError = $state("");

    $effect(() => {
        if (activeTab !== "access" || dirLoaded) return;
        getRoomDirectoryVisibility(room.roomId)
            .then((v) => {
                dirVisibility = v;
                dirLoaded = true;
            })
            .catch(() => (dirLoaded = true));
    });

    async function toggleDirVisibility(next: "public" | "private") {
        if (dirSaving || next === dirVisibility) return;
        dirSaving = true;
        dirError = "";
        const prev = dirVisibility;
        dirVisibility = next;
        try {
            await setRoomDirectoryVisibility(room.roomId, next);
        } catch (e: any) {
            dirVisibility = prev;
            dirError =
                e?.data?.error ??
                e?.message ??
                t("roomSettings.couldNotChangeVisibility");
        } finally {
            dirSaving = false;
        }
    }

    // ── Access tab: published addresses (separate directory calls) ─────────────
    let localAliases = $state<string[]>([]);
    let aliasesLoaded = $state(false);
    // Adding a local alias only appends to `localAliases` and never touches the
    // canonical-alias state, so it gets its own busy flag: a slow directory add
    // no longer freezes Remove / Set-main (and vice-versa). Remove + Set-main
    // both mutate `canonicalContent`, so they stay serialized on `aliasBusy`.
    let addAliasBusy = $state(false);
    let aliasBusy = $state(false);
    let aliasError = $state("");
    let newAliasLocalpart = $state("");
    let canonicalContent = $state<CanonicalAliasContent>({});
    let mainAliasChoice = $state("");
    const ownServer = getOwnServerName();

    const canonicalAlias = $derived(canonicalContent.alias ?? null);
    const sortedAliases = $derived(
        sortAliasesForDisplay(localAliases, canonicalAlias),
    );
    const newAliasCheck = $derived(
        validateAliasLocalpart(
            newAliasLocalpart.trim(),
            ownServer,
            localAliases,
        ),
    );
    /** Is the picked main address different from the one actually published? */
    const mainAliasDirty = $derived(
        mainAliasChoice !== (canonicalContent.alias ?? ""),
    );
    /**
     * Choices for the main-address select. The published alias may not be one
     * of OUR local mappings — it can live on another homeserver, or another
     * admin may have deleted the local mapping out of band. Carry it as an
     * extra option so it is at least visible and clearable. `sortedAliases` is
     * already deduplicated, and it is only prepended when genuinely absent.
     */
    const mainAliasOptions = $derived(
        canonicalAlias && !sortedAliases.includes(canonicalAlias)
            ? [canonicalAlias, ...sortedAliases]
            : sortedAliases,
    );

    $effect(() => {
        if (activeTab !== "access" || aliasesLoaded) return;
        // Read the state event into a local first: assigning `canonicalContent`
        // and then READING it back here would make this effect depend on a
        // value it writes every run, and the `aliasesLoaded` guard only closes
        // once the async load settles — that gap is an effect_update_depth
        // trap. The local keeps `canonicalContent` write-only in here.
        const content = getCanonicalAliasContent(room);
        canonicalContent = content;
        mainAliasChoice = content.alias ?? "";
        getLocalRoomAliases(room.roomId)
            .then((a) => {
                localAliases = a;
                aliasesLoaded = true;
            })
            .catch((e: any) => {
                aliasError =
                    e?.data?.error ??
                    e?.message ??
                    t("roomSettings.couldNotLoadThisRoomS");
                aliasesLoaded = true;
            });
    });

    async function addAlias() {
        const localpart = newAliasLocalpart.trim();
        if (addAliasBusy || !newAliasCheck.valid) return;
        addAliasBusy = true;
        aliasError = "";
        const alias = buildAlias(localpart, ownServer);
        try {
            await createRoomAlias(alias, room.roomId);
            localAliases = [...localAliases, alias];
            newAliasLocalpart = "";
        } catch (e: any) {
            aliasError =
                e?.data?.error ??
                e?.message ??
                t("roomSettings.couldNotAddThatAddress");
        } finally {
            addAliasBusy = false;
        }
    }

    async function removeAlias(alias: string) {
        if (aliasBusy) return;
        aliasBusy = true;
        aliasError = "";
        try {
            // Unpublish first: a canonical alias pointing at a deleted mapping
            // advertises an address nobody can resolve.
            const next = canonicalAliasContentAfterRemoval(
                canonicalContent,
                alias,
            );
            // Refuse the whole removal when this address is still the canonical/
            // alt address and we lack permission to unpublish it — deleting the
            // mapping alone would strand m.room.canonical_alias on a dead address.
            if (next && !canSetCanonicalAlias) {
                aliasError = t("roomSettings.thisAddressIsPublishedAsOne");
                return;
            }
            if (next) {
                await setCanonicalAliasContent(room.roomId, next);
                canonicalContent = next;
                mainAliasChoice = next.alias ?? "";
                roomsState.roomsTick++;
            }
            await deleteRoomAlias(alias);
            localAliases = localAliases.filter((a) => a !== alias);
            // Drop a pending (unsaved) pick of the address we just deleted:
            // it would vanish from the options, rendering the select blank
            // while Set stayed enabled — one click from publishing a mapping
            // that no longer exists. Snap back to what is actually published.
            if (mainAliasChoice === alias)
                mainAliasChoice = canonicalContent.alias ?? "";
        } catch (e: any) {
            aliasError =
                e?.data?.error ??
                e?.message ??
                t("roomSettings.couldNotRemoveThatAddress");
        } finally {
            aliasBusy = false;
        }
    }

    async function saveMainAlias() {
        const choice = mainAliasChoice || null;
        if (aliasBusy || choice === (canonicalContent.alias ?? null)) return;
        aliasBusy = true;
        aliasError = "";
        const prev = canonicalContent;
        try {
            const next = buildCanonicalAliasContent({
                alias: choice,
                altAliases: canonicalContent.alt_aliases ?? [],
            });
            await setCanonicalAliasContent(room.roomId, next);
            canonicalContent = next;
            roomsState.roomsTick++;
        } catch (e: any) {
            canonicalContent = prev;
            mainAliasChoice = prev.alias ?? "";
            aliasError =
                e?.data?.error ??
                e?.message ??
                t("roomSettings.couldNotSetTheMainAddress");
        } finally {
            aliasBusy = false;
        }
    }

    // ── Permissions tab ────────────────────────────────────────────────────────
    const PERM_GROUP_ORDER: PermGroup[] = ["messages", "calls", "room"];
    const PERM_GROUP_LABEL_KEYS: Record<PermGroup, string> = {
        messages: "roomSettings.perm.groupMessages",
        calls: "roomSettings.perm.groupCalls",
        room: "roomSettings.perm.groupRoom",
    };
    const CUSTOM_TYPE_ERROR_KEYS: Record<CustomTypeError, string> = {
        empty: "roomSettings.perm.customTypeEmpty",
        invalid: "roomSettings.perm.customTypeInvalid",
        tooLong: "roomSettings.perm.customTypeTooLong",
        exists: "roomSettings.perm.customTypeExists",
    };
    let plBan = $state(untrack(() => pl.ban));
    let plKick = $state(untrack(() => pl.kick));
    let plRedact = $state(untrack(() => pl.redact));
    let plInvite = $state(untrack(() => pl.invite));
    let plEventsDefault = $state(untrack(() => pl.events_default));
    let plStateDefault = $state(untrack(() => pl.state_default));
    let plUsersDefault = $state(untrack(() => pl.users_default));
    let plThreadName = $state(untrack(() => threadNameLevel));
    // Per-event-type levels (the power-levels `events` map). Catalog rows and
    // custom types edit this draft; save rebases the edits onto the live map.
    let plEvents = $state<Record<string, number>>(
        untrack(() => ({ ...pl.events })),
    );
    let customTypeDraft = $state("");
    let customLevelDraft = $state(untrack(() => plEventsDefault));
    let customError = $state<CustomTypeError | null>(null);

    // Catch-all levels, read from the DRAFT so inherited rows follow live edits.
    const permDefaults = $derived({
        events_default: plEventsDefault,
        state_default: plStateDefault,
    });
    const permGroups = $derived(
        PERM_GROUP_ORDER.map((group) => ({
            group,
            entries: visibleEntries(isSpace).filter((e) => e.group === group),
        })),
    );
    const customTypes = $derived(customEventTypes(plEvents));

    // Frozen snapshot of the levels the editor was seeded with, so a Save can
    // tell whether the user actually changed anything. Without this guard,
    // saving in a room that has NO m.room.power_levels event would materialize a
    // full PL event out of the defaults even on a no-op save.
    let permInitial = untrack(() => ({
        ban: pl.ban,
        kick: pl.kick,
        redact: pl.redact,
        invite: pl.invite,
        events_default: pl.events_default,
        state_default: pl.state_default,
        users_default: pl.users_default,
        threadName: threadNameLevel,
        events: { ...pl.events } as Record<string, number>,
    }));
    // Re-seed once the real levels arrive (see stateLoaded), unless the user has
    // already started editing.
    $effect(() => {
        if (!stateLoaded) return;
        untrack(() => {
            const fresh = {
                ban: pl.ban,
                kick: pl.kick,
                redact: pl.redact,
                invite: pl.invite,
                events_default: pl.events_default,
                state_default: pl.state_default,
                users_default: pl.users_default,
                threadName: threadNameLevel,
                events: { ...pl.events } as Record<string, number>,
            };
            const untouched =
                plBan === permInitial.ban &&
                plKick === permInitial.kick &&
                plRedact === permInitial.redact &&
                plInvite === permInitial.invite &&
                plEventsDefault === permInitial.events_default &&
                plStateDefault === permInitial.state_default &&
                plUsersDefault === permInitial.users_default &&
                plThreadName === permInitial.threadName &&
                eventsMapEqual(plEvents, permInitial.events);
            if (!untouched) return;
            permInitial = fresh;
            plBan = fresh.ban;
            plKick = fresh.kick;
            plRedact = fresh.redact;
            plInvite = fresh.invite;
            plEventsDefault = fresh.events_default;
            plStateDefault = fresh.state_default;
            plUsersDefault = fresh.users_default;
            plThreadName = fresh.threadName;
            plEvents = { ...fresh.events };
        });
    });
    let permSaving = $state(false);
    let permError = $state("");
    let permSuccess = $state(false);

    function addCustomType() {
        const err = validateCustomType(customTypeDraft, plEvents);
        customError = err;
        if (err) return;
        plEvents = { ...plEvents, [customTypeDraft.trim()]: customLevelDraft };
        customTypeDraft = "";
        customLevelDraft = plEventsDefault;
        customError = null;
    }

    function removeCustomType(type: string) {
        const next = { ...plEvents };
        delete next[type];
        plEvents = next;
    }

    async function savePermissions() {
        permError = "";
        // No-op save guard: if nothing changed, don't write a PL event (which,
        // in a room with none, would create one from the defaults).
        const threadNameChanged = plThreadName !== permInitial.threadName;
        const eventsChanged = !eventsMapEqual(plEvents, permInitial.events);
        const changed =
            plBan !== permInitial.ban ||
            plKick !== permInitial.kick ||
            plRedact !== permInitial.redact ||
            plInvite !== permInitial.invite ||
            plEventsDefault !== permInitial.events_default ||
            plStateDefault !== permInitial.state_default ||
            plUsersDefault !== permInitial.users_default ||
            threadNameChanged ||
            eventsChanged;
        if (!changed) {
            permSuccess = true;
            setTimeout(() => (permSuccess = false), 2000);
            return;
        }
        permSaving = true;
        try {
            const updated: Parameters<typeof setRoomPowerLevels>[1] = {
                ban: plBan,
                kick: plKick,
                redact: plRedact,
                invite: plInvite,
                events_default: plEventsDefault,
                state_default: plStateDefault,
                users_default: plUsersDefault,
            };
            // setRoomPowerLevels replaces `events` wholesale, so the edits are
            // rebased onto the LIVE map (pl is roomsTick-derived) to keep every
            // type the user did not touch.
            const savedEvents = eventsChanged
                ? applyEventsDiff(permInitial.events, plEvents, pl.events)
                : null;
            if (savedEvents) updated.events = savedEvents;
            // Likewise: most rooms inherit the default and never carry this key.
            if (threadNameChanged) {
                updated[THREAD_NAME_POWER_LEVEL_KEY] = plThreadName;
            }
            await setRoomPowerLevels(room, updated);
            if (savedEvents) plEvents = savedEvents;
            // Re-baseline on success so a second save is a no-op.
            permInitial = {
                ban: plBan,
                kick: plKick,
                redact: plRedact,
                invite: plInvite,
                events_default: plEventsDefault,
                state_default: plStateDefault,
                users_default: plUsersDefault,
                threadName: plThreadName,
                events: { ...plEvents },
            };
            permSuccess = true;
            setTimeout(() => (permSuccess = false), 2000);
        } catch (e: any) {
            permError = e?.message ?? t("roomSettings.failedToSave");
        } finally {
            permSaving = false;
        }
    }

    // ── Members tab ────────────────────────────────────────────────────────────
    let memberSearch = $state("");
    let showBanned = $state(false);
    let memberActionPending = $state<string | null>(null);
    let memberError = $state("");
    let plDrafts = $state<Record<string, string>>({});
    let reasonInputs = $state<Record<string, string>>({});
    let showReasonFor = $state<string | null>(null);

    // Depend on roomsTick (bumped every sync + on membership changes) so the
    // list and power-level badges refresh after a kick/ban/role change echoes
    // back from the server, rather than only when the modal is reopened.
    const allMembers = $derived(
        (void roomsState.roomsTick, getRoomMembers(room)),
    );
    const bannedMembers = $derived(
        (void roomsState.roomsTick, getBannedMembers(room)),
    );
    const knockingMembers = $derived(
        (void roomsState.roomsTick, getKnockingMembers(room)),
    );
    // A moderator who can approve (invite) OR deny (kick) a knock; tick so the
    // section shows/hides live on a promote/demote.
    const canModerateKnocks = $derived(
        (void roomsState.roomsTick, canInvite || canKick),
    );

    const filteredMembers = $derived(
        allMembers
            .filter(
                (m) =>
                    !memberSearch ||
                    m.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
                    m.userId.toLowerCase().includes(memberSearch.toLowerCase()),
            )
            .sort((a, b) => {
                // Rank, highest first. Subtraction would be NaN for two
                // Infinity creators, so compare explicitly.
                const ra = getUserPowerRank(room, a.userId);
                const rb = getUserPowerRank(room, b.userId);
                if (ra !== rb) return ra > rb ? -1 : 1;
                return a.name.localeCompare(b.name);
            }),
    );

    async function doKick(userId: string) {
        memberActionPending = userId;
        memberError = "";
        try {
            await kickUser(room.roomId, userId, reasonInputs[userId]);
            showReasonFor = null;
        } catch (e: any) {
            memberError = e?.message ?? t("roomSettings.failed");
        } finally {
            memberActionPending = null;
        }
    }

    async function doBan(userId: string) {
        memberActionPending = userId;
        memberError = "";
        try {
            await banUser(room.roomId, userId, reasonInputs[userId]);
            showReasonFor = null;
        } catch (e: any) {
            memberError = e?.message ?? t("roomSettings.failed");
        } finally {
            memberActionPending = null;
        }
    }

    async function doToggleBlock(userId: string) {
        memberActionPending = userId;
        memberError = "";
        try {
            if (isUserBlocked(userId)) await unblockUser(userId);
            else await blockUser(userId);
        } catch (e: any) {
            memberError = e?.message ?? t("roomSettings.failed");
        } finally {
            memberActionPending = null;
        }
    }

    async function doUnban(userId: string) {
        memberActionPending = userId;
        memberError = "";
        try {
            await unbanUser(room.roomId, userId);
        } catch (e: any) {
            memberError = e?.message ?? t("roomSettings.failed");
        } finally {
            memberActionPending = null;
        }
    }

    async function doApproveKnock(userId: string) {
        memberActionPending = userId;
        memberError = "";
        try {
            await inviteUser(room.roomId, userId);
        } catch (e: any) {
            memberError = isInviteBlockedError(e)
                ? t("inviteBlocking.userNotAccepting", { user: userId })
                : (e?.message ?? t("roomSettings.failed"));
        } finally {
            memberActionPending = null;
        }
    }

    async function doDenyKnock(userId: string) {
        memberActionPending = userId;
        memberError = "";
        try {
            await kickUser(room.roomId, userId);
        } catch (e: any) {
            memberError = e?.message ?? t("roomSettings.failed");
        } finally {
            memberActionPending = null;
        }
    }

    async function doSetPowerLevel(member: RoomMember, level: number) {
        memberActionPending = member.userId;
        memberError = "";
        try {
            await setUserPowerLevel(room, member.userId, level);
        } catch (e: any) {
            memberError = e?.message ?? t("roomSettings.failed");
        } finally {
            memberActionPending = null;
        }
    }

    // The name of the room's tag covering `level` (its own tags, or the
    // defaults when the room has none). Levels no tag covers fall back to
    // Muted for negatives and Member otherwise.
    function plLabel(level: number): string {
        const resolved = tagForPowerLevel(
            effectiveRoomTags(room.roomId).tags,
            level,
        );
        if (resolved) return resolved.tag.name;
        if (level < 0) return t("roomSettings.muted");
        return t("roomSettings.member");
    }

    // ── Role tags editor (MSC3949) ─────────────────────────────────────────────
    interface RoleTagRow {
        key: number;
        level: string;
        name: string;
        color: string;
        icon: string;
        iconInfo?: Record<string, unknown>;
    }
    let roleTagSeq = 0;
    let roleTagRows = $state<RoleTagRow[]>([]);
    let roleTagsDirty = $state(false);
    let roleTagsSaving = $state(false);
    let roleTagsUsingDefaults = $state(false);
    let roleTagIconBusy = $state<number | null>(null);
    const canEditTags = $derived(
        (void roomsState.roomsTick, canEditPowerLevelTags(room.roomId)),
    );

    function roleTagRowFromTag(level: number, tag: PowerLevelTag): RoleTagRow {
        return {
            key: ++roleTagSeq,
            level: String(level),
            name: tag.name,
            color: tag.color ?? "",
            icon: tag.icon?.key ?? "",
            iconInfo: tag.icon?.info,
        };
    }

    // Replace the editor rows with the room's current tags (or the defaults).
    function seedRoleTagRows(): void {
        const info = effectiveRoomTags(room.roomId);
        roleTagRows = sortedTagLevels(info.tags).map((level) =>
            roleTagRowFromTag(level, info.tags[level]),
        );
        roleTagsUsingDefaults = !info.custom;
        roleTagsDirty = false;
    }

    // Reseed on room switch; reseed on tag changes only while the editor has
    // no unsaved edits, so an incoming change never discards typing.
    $effect(() => {
        void room.roomId;
        untrack(() => seedRoleTagRows());
    });
    $effect(() => {
        const release = acquirePowerLevelTags(room.roomId);
        return release;
    });
    $effect(() => {
        void effectiveRoomTags(room.roomId);
        untrack(() => {
            if (!roleTagsDirty) seedRoleTagRows();
        });
    });

    // Options for a member's role select: the room's tag levels the actor may
    // grant (at or below their own level), plus Muted (-1). A current level
    // no tag covers is still listed, so the select never shows a wrong value.
    function roleSelectOptions(
        myLevel: number,
        currentLevel: number,
    ): { level: number; label: string }[] {
        const tags = effectiveRoomTags(room.roomId).tags;
        const levels = new Set<number>();
        for (const level of sortedTagLevels(tags)) {
            if (level <= myLevel) levels.add(level);
        }
        levels.add(-1);
        levels.add(currentLevel);
        return [...levels]
            .sort((a, b) => b - a)
            .map((level) => {
                const tag = tags[level];
                if (tag) {
                    return { level, label: `${tag.name} (${level})` };
                }
                if (level === -1) {
                    return { level, label: t("roomSettings.muted1") };
                }
                return {
                    level,
                    label: t("roomSettings.customLevel", { level }),
                };
            });
    }

    function updateRoleTag(key: number, patch: Partial<RoleTagRow>): void {
        roleTagRows = roleTagRows.map((r) =>
            r.key === key ? { ...r, ...patch } : r,
        );
        roleTagsDirty = true;
    }

    function addRoleTag(): void {
        const used = new Set(roleTagRows.map((r) => Number(r.level)));
        let level = 0;
        while (used.has(level)) level++;
        roleTagRows = [
            ...roleTagRows,
            {
                key: ++roleTagSeq,
                level: String(level),
                name: "",
                color: "",
                icon: "",
            },
        ];
        roleTagsDirty = true;
    }

    function removeRoleTag(key: number): void {
        roleTagRows = roleTagRows.filter((r) => r.key !== key);
        roleTagsDirty = true;
    }

    // Emoji picker for a row's icon. One open at a time: `roleTagPickerKey` is
    // the row it is showing under, or null. It is a local popover rather than
    // an interfaceState modal, because the settings dialog already holds the
    // modal slot and opening another modal would close it. It is portalled to
    // <body> with fixed positioning, since the settings pane scrolls and would
    // clip it.
    const ROLE_TAG_PICKER_HEIGHT = 480; // px, picker height for placement
    const ROLE_TAG_PICKER_WIDTH = 416;
    let roleTagPickerKey = $state<number | null>(null);
    let roleTagPickerPos = $state({ left: 0, top: 0 });

    function toggleRoleTagPicker(row: RoleTagRow, e: MouseEvent): void {
        if (roleTagPickerKey === row.key) {
            roleTagPickerKey = null;
            return;
        }
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const below =
            window.innerHeight - rect.bottom >= ROLE_TAG_PICKER_HEIGHT + 8;
        const top = below
            ? rect.bottom + 4
            : Math.max(8, rect.top - 4 - ROLE_TAG_PICKER_HEIGHT);
        const left = Math.max(
            8,
            Math.min(rect.left, window.innerWidth - ROLE_TAG_PICKER_WIDTH - 8),
        );
        roleTagPickerPos = { left, top };
        roleTagPickerKey = row.key;
    }

    function pickRoleTagEmoji(key: number, emoji: string): void {
        updateRoleTag(key, { icon: emoji, iconInfo: undefined });
        roleTagPickerKey = null;
    }

    function pickRoleTagCustomEmoji(key: number, emoji: CustomEmoji): void {
        updateRoleTag(key, { icon: emoji.mxcUrl, iconInfo: emoji.info });
        roleTagPickerKey = null;
    }

    // Outside click closes the picker. The button wrapper (and the picker it
    // holds) carries data-role-tag-emoji, so its own clicks are not "outside".
    $effect(() => {
        if (roleTagPickerKey === null) return;
        const onDown = (e: PointerEvent) => {
            if (
                e.target instanceof Element &&
                e.target.closest("[data-role-tag-emoji]")
            )
                return;
            roleTagPickerKey = null;
        };
        // The popover is fixed, so scrolling the pane under it or resizing
        // would leave it detached from its button: close it instead.
        const onScroll = (e: Event) => {
            if (
                e.target instanceof Element &&
                e.target.closest("[data-role-tag-emoji]")
            )
                return;
            roleTagPickerKey = null;
        };
        const onResize = () => (roleTagPickerKey = null);
        document.addEventListener("pointerdown", onDown);
        document.addEventListener("scroll", onScroll, true);
        window.addEventListener("resize", onResize);
        return () => {
            document.removeEventListener("pointerdown", onDown);
            document.removeEventListener("scroll", onScroll, true);
            window.removeEventListener("resize", onResize);
        };
    });

    async function handleRoleTagIconUpload(
        row: RoleTagRow,
        e: Event,
    ): Promise<void> {
        const input = e.target as HTMLInputElement;
        const file = input.files?.[0];
        input.value = "";
        if (!file) return;
        roleTagIconBusy = row.key;
        try {
            const mxcUrl = await uploadContent(file);
            updateRoleTag(row.key, {
                icon: mxcUrl,
                iconInfo: file.type
                    ? { mimetype: file.type, size: file.size }
                    : { size: file.size },
            });
        } catch (err: any) {
            showErrorToast(err?.message ?? t("roomSettings.uploadFailed"));
        } finally {
            roleTagIconBusy = null;
        }
    }

    async function saveRoleTags(): Promise<void> {
        const tags: PowerLevelTags = {};
        for (const row of roleTagRows) {
            const levelText = row.level.trim();
            const level = Number(levelText);
            if (levelText === "" || !Number.isSafeInteger(level)) {
                showErrorToast(t("roomSettings.roleTagLevelInvalid"));
                return;
            }
            const name = row.name.trim();
            if (name === "") {
                showErrorToast(t("roomSettings.roleTagNameRequired"));
                return;
            }
            if (Object.prototype.hasOwnProperty.call(tags, level)) {
                showErrorToast(
                    t("roomSettings.roleTagDuplicateLevel", { level }),
                );
                return;
            }
            const tag: PowerLevelTag = { name };
            const color = safeTagColor(row.color);
            if (color !== undefined) tag.color = color;
            const iconKey = row.icon.trim();
            if (iconKey !== "") {
                tag.icon = row.iconInfo
                    ? { key: iconKey, info: row.iconInfo }
                    : { key: iconKey };
            }
            tags[level] = tag;
        }
        roleTagsSaving = true;
        try {
            await setRoomPowerLevelTags(room.roomId, tags);
            roleTagsDirty = false;
            showToast(t("roomSettings.roleTagsSaved"));
        } catch (err: any) {
            showErrorToast(
                t("roomSettings.roleTagsSaveFailed", {
                    error: err?.message ?? String(err),
                }),
            );
        } finally {
            roleTagsSaving = false;
        }
    }

    // ── Rooms tab (spaces only) ────────────────────────────────────────────────
    let spaceChildren = $state<SpaceChildEntry[]>([]);
    let roomsError = $state("");
    let roomActionPending = $state<string | null>(null);
    let orderEdits = $state<Record<string, string>>({});

    function sortChildren(children: SpaceChildEntry[]) {
        return [...children].sort((a, b) => {
            if (a.order && b.order) return a.order.localeCompare(b.order);
            if (a.order) return -1;
            if (b.order) return 1;
            return a.name.localeCompare(b.name);
        });
    }

    function loadChildren() {
        const hierarchyMap = new Map(
            roomsState.spaceHierarchy.map((r) => [r.roomId, r]),
        );
        const children = getSpaceChildren(room).map((c) => {
            const h = hierarchyMap.get(c.roomId);
            return {
                ...c,
                name: c.isJoined ? c.name : (h?.name ?? c.name),
                avatarUrl: c.isJoined
                    ? c.avatarUrl
                    : (h?.avatarUrl ?? c.avatarUrl),
            };
        });
        spaceChildren = sortChildren(children);
        // Reset input values to match current server state
        orderEdits = Object.fromEntries(
            spaceChildren.map((c) => [c.roomId, c.order]),
        );
    }

    $effect(() => {
        const tab = activeTab;
        const space = isSpace;
        untrack(() => {
            if (tab === "rooms" && space) {
                orderEdits = {}; // reset so loadChildren sets fresh values
                loadChildren();
            }
        });
    });

    async function saveOrder(child: SpaceChildEntry) {
        roomActionPending = child.roomId;
        roomsError = "";
        try {
            const newOrder = orderEdits[child.roomId] ?? "";
            await setSpaceChildOrder(
                room.roomId,
                child.roomId,
                newOrder,
                child.via,
            );
            // Update child's order directly and re-sort (server state may not have synced yet)
            spaceChildren = sortChildren(
                spaceChildren.map((c) =>
                    c.roomId === child.roomId ? { ...c, order: newOrder } : c,
                ),
            );
            onUpdate?.();
        } catch (e: any) {
            roomsError = e?.message ?? t("roomSettings.failed");
        } finally {
            roomActionPending = null;
        }
    }

    async function doRemoveChild(child: SpaceChildEntry) {
        roomActionPending = child.roomId;
        roomsError = "";
        try {
            await removeSpaceChild(room.roomId, child.roomId);
            spaceChildren = spaceChildren.filter(
                (c) => c.roomId !== child.roomId,
            );
            onUpdate?.();
        } catch (e: any) {
            roomsError = e?.message ?? t("roomSettings.failed");
        } finally {
            roomActionPending = null;
        }
    }

    async function toggleSuggested(child: SpaceChildEntry) {
        roomActionPending = child.roomId;
        roomsError = "";
        try {
            const next = !child.suggested;
            await setSpaceChildSuggested(room.roomId, child.roomId, next);
            spaceChildren = spaceChildren.map((c) =>
                c.roomId === child.roomId ? { ...c, suggested: next } : c,
            );
            onUpdate?.();
        } catch (e) {
            roomsError =
                e instanceof Error
                    ? e.message
                    : t("roomSettings.failedToUpdateSuggestion");
        } finally {
            roomActionPending = null;
        }
    }

    const tabs = $derived(
        roomSettingsTabs({ isSpace, pluginTabs, auditLog: canViewAuditLog() }),
    );
</script>

{#snippet stateLoading()}
    {#if stateLoadError}
        <p class="text-sm text-zam-danger">
            {stateLoadError}
        </p>
        <button
            onclick={loadFullState}
            class="mt-2 px-4 py-2 bg-zam-accent hover:bg-zam-accentHover text-white rounded font-medium text-sm transition-colors"
            >{t("common.retry")}</button
        >
    {:else}
        <p class="text-sm text-zam-textMuted">
            {t("common.loading")}
        </p>
    {/if}
{/snippet}

<div class="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4">
    <button
        type="button"
        aria-label={t("roomSettings.closeSettings")}
        class="absolute inset-0 bg-black/60"
        onclick={onClose}
    ></button>
    <!-- No `onEscape` on purpose: focusTrap's node-level keydown fires BEFORE
         <svelte:window onkeydown> reaches AppShell, so an onEscape here would
         close the whole dialog on the first Escape and the mobile sub-page could
         never be popped. Escape is owned by AppShell.dismissTopmost(). -->
    <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="room-settings-title"
        class="relative z-10 bg-zam-backgroundSecondary rounded-none md:rounded-xl shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden h-[100dvh] md:h-[85dvh]"
        use:focusTrap
    >
        <!-- Header. On a mobile sub-page the close button is replaced by a back
             arrow and the title names the category. -->
        <div
            class="flex items-center gap-2 px-6 py-4 border-b border-zam-divider flex-shrink-0"
        >
            {#if view.mode === "detail"}
                <button
                    bind:this={backButtonEl}
                    onclick={goBackToList}
                    aria-label={t("roomSettings.backToSettings")}
                    class="-ms-2 p-1.5 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors flex-shrink-0"
                >
                    <ArrowLeft class="mirror:-scale-x-100" size={20} />
                </button>
            {/if}
            <h2
                id="room-settings-title"
                class="text-lg font-bold text-zam-textPrimary min-w-0 truncate flex-1"
            >
                {#if view.mode === "detail"}
                    <!-- This heading IS the dialog's accessible name
                         (aria-labelledby), and on a sub-page the visible text is
                         only the category — so name the room for screen readers
                         without repeating it on screen. -->
                    <span class="sr-only">{`${room.name} - `}</span
                    >{roomSettingsTabLabel(view.tab, pluginTabs)}
                {:else}
                    {t("roomSettings.settings", { name: room.name })}
                {/if}
            </h2>
            <button
                onclick={onClose}
                aria-label={t("roomSettings.closeSettings")}
                class="p-1.5 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors flex-shrink-0"
            >
                <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"
                    ><path
                        d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                    /></svg
                >
            </button>
        </div>

        {#if view.mode === "list"}
            <!-- Mobile root: drill-down category list. -->
            <nav class="flex-1 overflow-y-auto py-2">
                {#each tabs as tab, i (tab.id)}
                    <button
                        bind:this={categoryEls[i]}
                        onclick={() => {
                            selectedTab = tab.id;
                            showInvite = false;
                        }}
                        class="w-full flex items-center justify-between gap-3 px-6 py-3.5 text-start text-base font-medium text-zam-textPrimary hover:bg-zam-messageHover active:bg-zam-messageHover transition-colors"
                    >
                        <span class="min-w-0 truncate">{tab.label}</span>
                        <ChevronRight
                            size={20}
                            aria-hidden="true"
                            class="mirror:-scale-x-100 flex-shrink-0 text-zam-textMuted"
                        />
                    </button>
                {/each}
            </nav>
        {:else}
            <div class="flex flex-row flex-1 min-h-0">
                {#if view.mode === "desktop"}
                    <!-- Desktop: category sidebar beside the active panel. -->
                    <nav
                        class="flex flex-col flex-shrink-0 w-40 gap-0.5 border-e border-zam-divider px-2 py-3 min-h-0 overflow-y-auto overscroll-contain"
                    >
                        {#each tabs as tab (tab.id)}
                            <button
                                bind:this={sidebarEls[tab.id]}
                                onclick={() => {
                                    selectedTab = tab.id;
                                    showInvite = false;
                                }}
                                class="flex-shrink-0 w-full whitespace-nowrap text-start px-3 py-2 rounded text-sm font-medium transition-colors"
                                class:bg-zam-messageHover={activeTab === tab.id}
                                class:text-zam-textPrimary={activeTab ===
                                    tab.id}
                                class:text-zam-textMuted={activeTab !== tab.id}
                                >{tab.label}</button
                            >
                        {/each}
                    </nav>
                {/if}

                <!-- Tab content -->
                <div class="flex-1 overflow-y-auto p-4 md:p-6 min-w-0">
                    {#if stateTrust.unverified}
                        <div
                            class="mb-4 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-zam-textPrimary"
                            role="note"
                            title={stateTrust.tooltip}
                        >
                            <p class="font-semibold text-amber-400">
                                {stateTrust.label}
                            </p>
                            <p class="mt-1 text-zam-textMuted">
                                {stateTrust.tooltip}
                            </p>
                        </div>
                    {/if}

                    <!-- ── Plugin tab ────────────────────────────────────── -->
                    {#if activePluginTab}
                        {@const tab = activePluginTab}
                        {#key `${tab.entryId}:${room.roomId}`}
                            <div
                                data-zam-plugin={tab.pluginId}
                                use:pluginMount={(el) =>
                                    tab.value.render(el, {
                                        roomId: room.roomId,
                                        isSpace,
                                    })}
                            ></div>
                        {/key}
                        <!-- ── General ─────────────────────────────────────────── -->
                    {:else if activeTab === "general"}
                        <div class="space-y-5">
                            <!-- Avatar -->
                            <div>
                                <p
                                    class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
                                >
                                    {t("roomSettings.roomAvatar")}
                                </p>
                                <div class="flex items-center gap-4">
                                    <div
                                        class="w-16 h-16 rounded-full bg-zam-backgroundTertiary overflow-hidden flex-shrink-0 flex items-center justify-center"
                                    >
                                        {#if currentAvatarUrl}
                                            <img
                                                src={currentAvatarUrl}
                                                alt=""
                                                class="w-full h-full object-cover"
                                            />
                                        {:else}
                                            <span
                                                class="text-2xl font-bold text-zam-textMuted"
                                                >{room.name?.[0]?.toUpperCase() ??
                                                    "#"}</span
                                            >
                                        {/if}
                                    </div>
                                    {#if canEditState}
                                        <label
                                            class="cursor-pointer px-3 py-1.5 rounded bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary text-sm font-medium transition-colors {avatarUploading
                                                ? 'opacity-50 pointer-events-none'
                                                : ''}"
                                        >
                                            {avatarUploading
                                                ? t("common.uploading")
                                                : t("common.uploadImage")}
                                            <input
                                                type="file"
                                                accept="image/*"
                                                class="hidden"
                                                onchange={handleAvatarUpload}
                                                disabled={avatarUploading}
                                            />
                                        </label>
                                    {/if}
                                </div>
                            </div>

                            <!-- Name -->
                            <div>
                                <label
                                    for="room-settings-name"
                                    class="block text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-1.5"
                                    >{t("roomSettings.roomName")}</label
                                >
                                <input
                                    id="room-settings-name"
                                    bind:value={nameInput}
                                    disabled={!canEditState}
                                    class="w-full bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2 outline-none border border-transparent focus:border-zam-accent/50 disabled:opacity-50"
                                />
                            </div>

                            <!-- Topic -->
                            <div>
                                <label
                                    for="room-settings-topic"
                                    class="block text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-1.5"
                                    >{t("common.topic")}</label
                                >
                                <textarea
                                    id="room-settings-topic"
                                    bind:value={topicInput}
                                    disabled={!canEditState}
                                    rows="3"
                                    class="w-full bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2 outline-none border border-transparent focus:border-zam-accent/50 resize-none disabled:opacity-50"
                                ></textarea>
                            </div>

                            {#if generalError}<p
                                    class="text-sm text-zam-danger"
                                >
                                    {generalError}
                                </p>{/if}
                            {#if canEditState}
                                <button
                                    onclick={saveGeneral}
                                    disabled={generalSaving}
                                    class="px-4 py-2 bg-zam-accent hover:bg-zam-accentHover text-white rounded font-medium text-sm transition-colors disabled:opacity-50"
                                    >{generalSaving
                                        ? t("common.saving")
                                        : generalSuccess
                                          ? t("roomSettings.saved")
                                          : t(
                                                "roomSettings.saveChanges",
                                            )}</button
                                >
                            {/if}

                            <NicknameSection roomId={room.roomId} {isSpace} />
                            <div
                                class="pt-4 mt-2 border-t border-zam-backgroundTertiary space-y-3"
                            >
                                <p
                                    class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                                >
                                    {t("roomSettings.advanced")}
                                </p>

                                <!-- Room / Space ID (read-only, copyable) -->
                                <div>
                                    <p
                                        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-1.5"
                                    >
                                        {isSpace
                                            ? t("roomSettings.spaceId")
                                            : t("roomSettings.roomId")}
                                    </p>
                                    <div class="flex items-center gap-2">
                                        <code
                                            class="flex-1 min-w-0 select-all truncate bg-zam-backgroundTertiary text-zam-textPrimary text-xs font-mono rounded px-3 py-2 streamer-hide"
                                            title={room.roomId}
                                            >{room.roomId}</code
                                        >
                                        <button
                                            onclick={copyRoomId}
                                            class="flex-shrink-0 px-3 py-2 rounded bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary text-sm font-medium transition-colors"
                                            >{idCopied
                                                ? t("roomSettings.copied")
                                                : t("common.copy")}</button
                                        >
                                    </div>
                                </div>

                                {#if !isSpace && roomVersionCap}
                                    <div class="space-y-2">
                                        <p class="text-xs text-zam-textMuted">
                                            {t("roomSettings.roomVersionV", {
                                                getVersion: room.getVersion(),
                                            })}
                                        </p>
                                        {#if upgradeState.isCurrentLatest || !upgradeState.available}
                                            <p
                                                class="text-sm text-zam-textMuted"
                                            >
                                                {upgradeState.reason}
                                            </p>
                                        {:else if !upgradeShowConfirm}
                                            <button
                                                onclick={() => {
                                                    upgradeShowConfirm = true;
                                                    upgradeError = "";
                                                }}
                                                class="px-4 py-2 bg-zam-danger hover:opacity-90 text-white rounded font-medium text-sm transition-colors"
                                                >{t(
                                                    "roomSettings.upgradeRoom",
                                                )}</button
                                            >
                                        {:else}
                                            <div class="space-y-2">
                                                <p
                                                    class="text-sm text-zam-textPrimary"
                                                >
                                                    {t(
                                                        "roomSettings.thisCreatesANewRoomOn",
                                                        {
                                                            recommendedVersion:
                                                                upgradeState.recommendedVersion,
                                                        },
                                                    )}
                                                </p>
                                                {#if roomVersionHasImmutableCreators(upgradeState.recommendedVersion)}
                                                    <details
                                                        class="rounded border border-zam-divider px-3 py-2"
                                                    >
                                                        <summary
                                                            class="cursor-pointer select-none text-sm text-zam-textPrimary"
                                                            ><DisclosureArrow
                                                            />{t(
                                                                "roomSettings.additionalCreators",
                                                            )}
                                                            <span
                                                                class="text-xs text-zam-textMuted"
                                                                >{t(
                                                                    "quickActions.optional",
                                                                )}</span
                                                            ></summary
                                                        >
                                                        <div
                                                            class="mt-2 flex flex-col gap-2"
                                                        >
                                                            <p
                                                                class="text-xs text-zam-textMuted"
                                                            >
                                                                {t(
                                                                    "roomSettings.additionalCreatorsHint",
                                                                )}
                                                            </p>
                                                            <UserPicker
                                                                mode="multi"
                                                                bind:selected={
                                                                    upgradeCreators
                                                                }
                                                                excludeUserIds={[
                                                                    getOwnUserId() ??
                                                                        "",
                                                                ]}
                                                                disabled={upgrading}
                                                            />
                                                        </div>
                                                    </details>
                                                {/if}
                                                {#if upgradeError}<p
                                                        class="text-sm text-zam-danger"
                                                    >
                                                        {upgradeError}
                                                    </p>{/if}
                                                <div class="flex gap-2">
                                                    <button
                                                        onclick={doUpgradeRoom}
                                                        disabled={upgrading}
                                                        class="px-4 py-2 bg-zam-danger hover:opacity-90 text-white rounded font-medium text-sm transition-colors disabled:opacity-50"
                                                        >{upgrading
                                                            ? t(
                                                                  "roomSettings.upgrading",
                                                              )
                                                            : t(
                                                                  "roomSettings.upgradeRoom2",
                                                              )}</button
                                                    >
                                                    <button
                                                        onclick={() => {
                                                            upgradeShowConfirm = false;
                                                            upgradeError = "";
                                                            upgradeCreators =
                                                                [];
                                                        }}
                                                        disabled={upgrading}
                                                        class="px-4 py-2 rounded text-sm font-medium text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors disabled:opacity-50"
                                                        >{t(
                                                            "common.cancel",
                                                        )}</button
                                                    >
                                                </div>
                                            </div>
                                        {/if}
                                    </div>
                                {/if}
                            </div>
                        </div>

                        <!-- ── Access ──────────────────────────────────────────── -->
                    {:else if activeTab === "access"}
                        {#if !stateLoaded}
                            {@render stateLoading()}
                        {:else}
                            <div class="space-y-5">
                                <div>
                                    <p
                                        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
                                    >
                                        {t("roomSettings.whoCanJoin")}
                                    </p>
                                    <div class="space-y-1.5">
                                        {#each [["invite", "Invite only - members must be invited"], ["knock", "Knock - users can request to join"], ["public", "Public - anyone can join"]] as [value, label]}
                                            <label
                                                class="flex items-center gap-2.5 cursor-pointer {!canEditState
                                                    ? 'opacity-50 pointer-events-none'
                                                    : ''}"
                                            >
                                                <input
                                                    type="radio"
                                                    bind:group={joinRule}
                                                    {value}
                                                    class="accent-zam-accent"
                                                />
                                                <span
                                                    class="text-sm text-zam-textPrimary"
                                                    >{label}</span
                                                >
                                            </label>
                                        {/each}
                                        <label
                                            class="flex items-center gap-2.5 cursor-pointer {!restrictedJoin.available
                                                ? 'opacity-50 pointer-events-none'
                                                : ''}"
                                        >
                                            <input
                                                type="radio"
                                                bind:group={joinRule}
                                                value={RESTRICTED_JOIN_RULE}
                                                disabled={!restrictedJoin.available}
                                                class="accent-zam-accent"
                                            />
                                            <span
                                                class="text-sm text-zam-textPrimary"
                                                >{parentSpaceNames
                                                    ? t(
                                                          "roomSettings.spaceMembersAnyoneInCanJoin",
                                                          { parentSpaceNames },
                                                      )
                                                    : t(
                                                          "roomSettings.spaceMembersAnyoneInTheParent",
                                                      )}</span
                                            >
                                        </label>
                                        {#if restrictedJoin.reason}
                                            <p
                                                class="text-xs text-zam-textMuted ms-6"
                                            >
                                                {restrictedJoin.reason}
                                            </p>
                                        {/if}
                                    </div>
                                </div>

                                <div>
                                    <p
                                        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
                                    >
                                        {t("roomSettings.messageHistory")}
                                    </p>
                                    <div class="space-y-1.5">
                                        {#each [["world_readable", "Anyone (including guests)"], ["shared", "Anyone once joined"], ["invited", "Members since invited"], ["joined", "Members since joining"]] as [value, label]}
                                            <label
                                                class="flex items-center gap-2.5 cursor-pointer {!canEditState
                                                    ? 'opacity-50 pointer-events-none'
                                                    : ''}"
                                            >
                                                <input
                                                    type="radio"
                                                    bind:group={
                                                        historyVisibility
                                                    }
                                                    {value}
                                                    class="accent-zam-accent"
                                                />
                                                <span
                                                    class="text-sm text-zam-textPrimary"
                                                    >{label}</span
                                                >
                                            </label>
                                        {/each}
                                    </div>
                                </div>

                                <div>
                                    <p
                                        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
                                    >
                                        {t("roomSettings.guestAccess")}
                                    </p>
                                    <label
                                        class="flex items-center gap-2.5 cursor-pointer {!canEditState
                                            ? 'opacity-50 pointer-events-none'
                                            : ''}"
                                    >
                                        <input
                                            type="checkbox"
                                            bind:checked={guestAccessAllowed}
                                            disabled={!canEditState}
                                            class="accent-zam-accent"
                                        />
                                        <span
                                            class="text-sm text-zam-textPrimary"
                                            >{t(
                                                "roomSettings.allowGuestsToJoinWithoutAn",
                                            )}</span
                                        >
                                    </label>
                                    <p class="text-xs text-zam-textMuted mt-1">
                                        {t(
                                            "roomSettings.guestsAreAnonymousAccountsTheHomeserver",
                                        )}
                                    </p>
                                </div>

                                <div>
                                    <p
                                        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
                                    >
                                        {t("roomSettings.discoverability")}
                                    </p>
                                    <label
                                        class="flex items-center gap-2.5 cursor-pointer {!canEditState ||
                                        dirSaving
                                            ? 'opacity-50 pointer-events-none'
                                            : ''}"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={dirVisibility === "public"}
                                            onchange={(e) =>
                                                toggleDirVisibility(
                                                    e.currentTarget.checked
                                                        ? "public"
                                                        : "private",
                                                )}
                                            disabled={!canEditState ||
                                                dirSaving ||
                                                !dirLoaded}
                                            class="accent-zam-accent"
                                        />
                                        <span
                                            class="text-sm text-zam-textPrimary"
                                            >{isSpace
                                                ? t(
                                                      "roomSettings.listThisSpaceInTheServerDirectory",
                                                  )
                                                : t(
                                                      "roomSettings.listThisRoomInTheServerDirectory",
                                                  )}</span
                                        >
                                    </label>
                                    <p class="text-xs text-zam-textMuted mt-1">
                                        {isSpace
                                            ? t(
                                                  "roomSettings.listsTheSpaceByIdBeingFound",
                                              )
                                            : t(
                                                  "roomSettings.listsTheRoomByIdBeingFound",
                                              )}
                                    </p>
                                    {#if dirError}<p
                                            class="text-sm text-zam-danger mt-1"
                                        >
                                            {dirError}
                                        </p>{/if}
                                </div>

                                <div>
                                    <p
                                        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
                                    >
                                        {t("roomSettings.addresses")}
                                    </p>
                                    <p class="text-xs text-zam-textMuted mb-2">
                                        {isSpace
                                            ? t(
                                                  "roomSettings.aPublishedAddressLetsPeopleFindSpace",
                                              )
                                            : t(
                                                  "roomSettings.aPublishedAddressLetsPeopleFindRoom",
                                              )}
                                    </p>
                                    {#if !aliasesLoaded}
                                        <p class="text-xs text-zam-textMuted">
                                            {t("roomSettings.loadingAddresses")}
                                        </p>
                                    {:else}
                                        {#if sortedAliases.length === 0}
                                            {#if !aliasError}
                                                <p
                                                    class="text-xs text-zam-textMuted"
                                                >
                                                    {t(
                                                        "roomSettings.noAddressesYet",
                                                    )}
                                                </p>
                                            {/if}
                                        {:else}
                                            <ul class="space-y-1">
                                                {#each sortedAliases as alias (alias)}
                                                    <li
                                                        class="flex items-center gap-2 min-w-0"
                                                    >
                                                        <span
                                                            class="text-sm text-zam-textPrimary font-mono truncate"
                                                            title={alias}
                                                            >{alias}</span
                                                        >
                                                        {#if alias === canonicalAlias}
                                                            <span
                                                                class="shrink-0 text-[10px] uppercase tracking-wide bg-zam-accent text-white rounded px-1.5 py-0.5"
                                                                >{t(
                                                                    "roomSettings.main",
                                                                )}</span
                                                            >
                                                        {/if}
                                                        <button
                                                            onclick={() =>
                                                                removeAlias(
                                                                    alias,
                                                                )}
                                                            disabled={aliasBusy}
                                                            aria-label={t(
                                                                "roomSettings.remove",
                                                                { alias },
                                                            )}
                                                            class="ms-auto shrink-0 text-xs text-zam-danger hover:underline disabled:opacity-50"
                                                            >{t(
                                                                "common.remove",
                                                            )}</button
                                                        >
                                                    </li>
                                                {/each}
                                            </ul>
                                        {/if}

                                        {#if canSetCanonicalAlias && mainAliasOptions.length > 0}
                                            <div
                                                class="flex items-end gap-1.5 mt-3 min-w-0"
                                            >
                                                <label class="flex-1 min-w-0">
                                                    <span
                                                        class="block text-xs text-zam-textMuted mb-1"
                                                        >{t(
                                                            "roomSettings.mainAddress",
                                                        )}</span
                                                    >
                                                    <select
                                                        bind:value={
                                                            mainAliasChoice
                                                        }
                                                        disabled={aliasBusy}
                                                        class="w-full px-2 py-1.5 bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded border border-zam-divider disabled:opacity-50"
                                                    >
                                                        <option value=""
                                                            >{t(
                                                                "roomSettings.noMainAddress",
                                                            )}</option
                                                        >
                                                        {#each mainAliasOptions as alias (alias)}
                                                            <option
                                                                value={alias}
                                                                >{alias}</option
                                                            >
                                                        {/each}
                                                    </select>
                                                </label>
                                                <button
                                                    onclick={saveMainAlias}
                                                    disabled={aliasBusy ||
                                                        !mainAliasDirty}
                                                    class="shrink-0 px-3 py-1.5 bg-zam-accent hover:bg-zam-accentHover text-white rounded text-sm font-medium transition-colors disabled:opacity-50"
                                                    >{t(
                                                        "roomSettings.set",
                                                    )}</button
                                                >
                                            </div>
                                        {/if}

                                        <div
                                            class="flex items-center gap-1.5 mt-3"
                                        >
                                            <span
                                                class="text-sm text-zam-textMuted shrink-0"
                                                >#</span
                                            >
                                            <input
                                                type="text"
                                                bind:value={newAliasLocalpart}
                                                placeholder={t(
                                                    "roomSettings.myRoom",
                                                )}
                                                disabled={addAliasBusy}
                                                onkeydown={(e) => {
                                                    if (
                                                        e.key === "Enter" &&
                                                        !e.shiftKey &&
                                                        !e.ctrlKey &&
                                                        !e.altKey &&
                                                        !e.metaKey
                                                    ) {
                                                        e.preventDefault();
                                                        addAlias();
                                                    }
                                                }}
                                                class="flex-1 min-w-0 px-2 py-1.5 bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded border border-zam-divider disabled:opacity-50"
                                            />
                                            <span
                                                class="text-sm text-zam-textMuted shrink-0 max-w-[40%] truncate"
                                                title={ownServer}
                                                >:{ownServer}</span
                                            >
                                            <button
                                                onclick={addAlias}
                                                disabled={addAliasBusy ||
                                                    !ownServer ||
                                                    !newAliasCheck.valid}
                                                class="shrink-0 px-3 py-1.5 bg-zam-accent hover:bg-zam-accentHover text-white rounded text-sm font-medium transition-colors disabled:opacity-50"
                                                >{t("common.add")}</button
                                            >
                                        </div>
                                        {#if newAliasLocalpart.trim() && newAliasCheck.reason}
                                            <p
                                                class="text-xs text-zam-danger mt-1"
                                            >
                                                {newAliasCheck.reason}
                                            </p>
                                        {/if}
                                    {/if}
                                    {#if aliasError}<p
                                            class="text-sm text-zam-danger mt-1"
                                        >
                                            {aliasError}
                                        </p>{/if}
                                </div>

                                {#if accessError}<p
                                        class="text-sm text-zam-danger"
                                    >
                                        {accessError}
                                    </p>{/if}
                                {#if canEditState}
                                    <button
                                        onclick={saveAccess}
                                        disabled={accessSaving}
                                        class="px-4 py-2 bg-zam-accent hover:bg-zam-accentHover text-white rounded font-medium text-sm transition-colors disabled:opacity-50"
                                        >{accessSaving
                                            ? t("common.saving")
                                            : accessSuccess
                                              ? t("roomSettings.saved")
                                              : t(
                                                    "roomSettings.saveChanges",
                                                )}</button
                                    >
                                {/if}

                                <div>
                                    <p
                                        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
                                    >
                                        {t("roomSettings.serverAccessControl")}
                                    </p>
                                    <p class="text-xs text-zam-textMuted mb-3">
                                        {t(
                                            "roomSettings.controlWhichHomeserversMayParticipateIn",
                                        )} <code>*</code>
                                        {t("roomSettings.matchesAnyCharacters")}
                                        <code>?</code>
                                        {t(
                                            "roomSettings.matchesOneDeniedServersAreRemoved",
                                        )}
                                    </p>

                                    {#if !aclPresent}
                                        <p
                                            class="text-xs text-zam-textMuted mb-3"
                                        >
                                            {t(
                                                "roomSettings.noServerAclIsSetAll",
                                            )}
                                        </p>
                                    {/if}

                                    <label
                                        for="acl-allow"
                                        class="block text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-1"
                                        >{t(
                                            "roomSettings.allowedServersOnePerLine",
                                        )}</label
                                    >
                                    <textarea
                                        id="acl-allow"
                                        bind:value={aclAllowText}
                                        rows="3"
                                        disabled={!canEditServerAcl}
                                        placeholder="*"
                                        class="w-full bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2 outline-none border border-transparent focus:border-zam-accent/50 disabled:opacity-50 font-mono"
                                    ></textarea>

                                    <label
                                        for="acl-deny"
                                        class="block text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-1 mt-3"
                                        >{t(
                                            "roomSettings.deniedServersOnePerLine",
                                        )}</label
                                    >
                                    <textarea
                                        id="acl-deny"
                                        bind:value={aclDenyText}
                                        rows="3"
                                        disabled={!canEditServerAcl}
                                        class="w-full bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2 outline-none border border-transparent focus:border-zam-accent/50 disabled:opacity-50 font-mono"
                                    ></textarea>

                                    <label
                                        class="flex items-center gap-2 mt-3 text-sm text-zam-textPrimary"
                                    >
                                        <input
                                            type="checkbox"
                                            bind:checked={aclAllowIp}
                                            disabled={!canEditServerAcl}
                                            class="accent-zam-accent"
                                        />
                                        {t(
                                            "roomSettings.allowServersIdentifiedByARaw",
                                        )}
                                    </label>

                                    {#if aclWarnings.length > 0}
                                        <div class="mt-3 space-y-1">
                                            {#each aclWarnings as w}
                                                <p
                                                    class="text-sm text-zam-danger"
                                                >
                                                    <TriangleAlert
                                                        size={14}
                                                        class="inline-block align-[-2px]"
                                                    />
                                                    {w}
                                                </p>
                                            {/each}
                                        </div>
                                    {/if}
                                    {#if aclError}<p
                                            class="text-sm text-zam-danger mt-2"
                                        >
                                            {aclError}
                                        </p>{/if}

                                    {#if canEditServerAcl}
                                        <button
                                            onclick={saveServerAcl}
                                            disabled={aclSaving}
                                            class="mt-3 px-4 py-2 bg-zam-accent hover:bg-zam-accentHover text-white rounded font-medium text-sm transition-colors disabled:opacity-50"
                                            >{aclSaving
                                                ? t("common.saving")
                                                : aclSuccess
                                                  ? t("roomSettings.saved")
                                                  : t(
                                                        "roomSettings.saveServerAcl",
                                                    )}</button
                                        >
                                    {:else}
                                        <p
                                            class="text-xs text-zam-textMuted mt-2"
                                        >
                                            {t(
                                                "roomSettings.youDoNotHavePermissionTo",
                                            )}
                                        </p>
                                    {/if}
                                </div>

                                <div>
                                    <p
                                        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
                                    >
                                        {t("roomSettings.policyServer")}
                                    </p>
                                    <p class="text-sm text-zam-textPrimary">
                                        {policyServer
                                            ? policyServer.via
                                            : t(
                                                  "roomSettings.policyServerNone",
                                              )}
                                    </p>
                                    {#if policyServer}
                                        <p
                                            class="text-xs text-zam-textMuted mt-1"
                                        >
                                            {t("roomSettings.policyServerHint")}
                                        </p>
                                    {/if}
                                </div>
                            </div>
                        {/if}

                        <!-- ── Notifications ───────────────────────────────── -->
                    {:else if activeTab === "notifications"}
                        <div class="space-y-5">
                            <div>
                                <p
                                    class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
                                >
                                    {t("common.notifications")}
                                </p>
                                <p class="text-xs text-zam-textMuted mb-3">
                                    {isSpace
                                        ? t(
                                              "roomSettings.chooseHowThisSpaceNotifiesYou",
                                          )
                                        : t(
                                              "roomSettings.chooseHowThisRoomNotifiesYou",
                                          )}{#if isSpace}{" "}{t(
                                            "roomSettings.appliesToTheSpaceAndAll",
                                        )}{/if}
                                </p>
                                <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
                                <div
                                    class="flex flex-col gap-1"
                                    role="radiogroup"
                                    aria-label={t(
                                        "roomSettings.notificationLevel",
                                    )}
                                    tabindex="-1"
                                    onkeydown={onNotifKeydown}
                                >
                                    {#each NOTIF_LEVELS as [val, label, desc] (val)}
                                        <button
                                            type="button"
                                            role="radio"
                                            aria-checked={notifSetting === val}
                                            tabindex={notifSetting === val
                                                ? 0
                                                : -1}
                                            disabled={notifSaving}
                                            onclick={() =>
                                                applyNotification(val)}
                                            class="w-full text-start px-3 py-2 rounded flex items-start gap-3 transition-colors hover:bg-zam-messageHover disabled:opacity-60"
                                            class:bg-zam-messageHover={notifSetting ===
                                                val}
                                        >
                                            <span
                                                class="mt-0.5 w-3 flex items-center justify-center flex-shrink-0 text-zam-accent"
                                            >
                                                {#if notifSetting === val}<Circle
                                                        size={8}
                                                        fill="currentColor"
                                                    />{/if}
                                            </span>
                                            <span class="min-w-0">
                                                <span
                                                    class="block text-sm font-medium text-zam-textPrimary"
                                                    >{label}</span
                                                >
                                                <span
                                                    class="block text-xs text-zam-textMuted"
                                                    >{desc}</span
                                                >
                                            </span>
                                        </button>
                                    {/each}
                                </div>
                            </div>
                            <div>
                                <p
                                    class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
                                >
                                    {t("roomSettings.readReceipts")}
                                </p>
                                <p class="text-xs text-zam-textMuted mb-3">
                                    {isSpace
                                        ? t(
                                              "roomSettings.readReceiptsSpaceHelp",
                                          )
                                        : t(
                                              "roomSettings.readReceiptsRoomHelp",
                                          )}
                                </p>
                                <div
                                    class="flex flex-col gap-1"
                                    role="radiogroup"
                                    aria-label={t("roomSettings.readReceipts")}
                                >
                                    {#each RECEIPT_CHOICES as [val, label, desc] (val ?? "default")}
                                        <button
                                            type="button"
                                            role="radio"
                                            aria-checked={receiptChoice === val}
                                            onclick={() =>
                                                setReceiptOverride(
                                                    room.roomId,
                                                    val,
                                                )}
                                            class="w-full text-start px-3 py-2 rounded flex items-start gap-3 transition-colors hover:bg-zam-messageHover"
                                            class:bg-zam-messageHover={receiptChoice ===
                                                val}
                                        >
                                            <span
                                                class="mt-0.5 w-3 flex items-center justify-center flex-shrink-0 text-zam-accent"
                                            >
                                                {#if receiptChoice === val}<Circle
                                                        size={8}
                                                        fill="currentColor"
                                                    />{/if}
                                            </span>
                                            <span class="min-w-0">
                                                <span
                                                    class="block text-sm font-medium text-zam-textPrimary"
                                                    >{label}</span
                                                >
                                                <span
                                                    class="block text-xs text-zam-textMuted"
                                                    >{desc}</span
                                                >
                                            </span>
                                        </button>
                                    {/each}
                                </div>
                            </div>
                            <div>
                                <p
                                    class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
                                >
                                    {t("roomSettings.mediaPreviews")}
                                </p>
                                <select
                                    value={mediaPreviewOverride ?? "default"}
                                    onchange={onRoomMediaPreviewsChange}
                                    aria-label={t("roomSettings.mediaPreviews")}
                                    class="w-full px-2 py-1.5 bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded border border-zam-divider"
                                >
                                    <option value="default"
                                        >{t(
                                            "roomSettings.mediaPreviewsDefault",
                                            {
                                                label: mediaPreviewLabel(
                                                    globalMediaPreviews(),
                                                ),
                                            },
                                        )}</option
                                    >
                                    <option value="on"
                                        >{mediaPreviewLabel("on")}</option
                                    >
                                    <option value="private"
                                        >{mediaPreviewLabel("private")}</option
                                    >
                                    <option value="off"
                                        >{mediaPreviewLabel("off")}</option
                                    >
                                </select>
                            </div>
                        </div>

                        <!-- ── Security ────────────────────────────────────────── -->
                    {:else if activeTab === "security"}
                        <div class="space-y-5">
                            <div>
                                <p
                                    class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
                                >
                                    {t("roomSettings.encryption")}
                                </p>
                                <span
                                    class="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase {encrypted
                                        ? 'bg-zam-accent/20 text-zam-accent'
                                        : 'bg-zam-messageHover text-zam-textMuted'}"
                                    >{encrypted
                                        ? t("roomSettings.encrypted")
                                        : t("roomSettings.notEncrypted")}</span
                                >
                                <p class="text-xs text-zam-textMuted mt-2">
                                    {#if encrypted}
                                        {t(
                                            "roomSettings.messagesInThisRoomAreEnd",
                                        )}
                                    {:else}
                                        {ENABLE_ENCRYPTION_WARNING}
                                    {/if}
                                </p>
                            </div>

                            {#if encrypted}
                                <div>
                                    <p
                                        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
                                    >
                                        {t("roomSettings.roomKey")}
                                    </p>
                                    <p class="text-xs text-zam-textMuted mb-2">
                                        {t("roomSettings.resetRoomKeyHint")}
                                    </p>
                                    <button
                                        onclick={doResetRoomKey}
                                        disabled={roomKeyResetting}
                                        class="px-4 py-2 bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary rounded font-medium text-sm transition-colors disabled:opacity-50"
                                        >{t(
                                            "roomSettings.resetRoomKey",
                                        )}</button
                                    >
                                    {#if roomKeyResetDone}
                                        <p class="text-sm text-zam-online mt-2">
                                            {t("crypto.roomKeyDiscarded")}
                                        </p>
                                    {/if}
                                    {#if roomKeyResetError}
                                        <p class="text-sm text-zam-danger mt-2">
                                            {roomKeyResetError}
                                        </p>
                                    {/if}
                                </div>
                            {/if}

                            {#if !encrypted}
                                {#if !encState.canEnable}
                                    <p class="text-sm text-zam-textMuted">
                                        {encState.reason}
                                    </p>
                                {:else if !encShowConfirm}
                                    <button
                                        onclick={() => {
                                            encShowConfirm = true;
                                            encConfirmInput = "";
                                            encError = "";
                                        }}
                                        class="px-4 py-2 bg-zam-accent hover:bg-zam-accentHover text-white rounded font-medium text-sm transition-colors"
                                        >{t(
                                            "roomSettings.enableEncryption",
                                        )}</button
                                    >
                                {:else}
                                    <div class="space-y-2">
                                        <label
                                            for="room-settings-enc-confirm"
                                            class="block text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                                            >{t("roomSettings.typeToConfirm", {
                                                ENABLE_ENCRYPTION_CONFIRM_PHRASE,
                                            })}</label
                                        >
                                        <input
                                            id="room-settings-enc-confirm"
                                            bind:value={encConfirmInput}
                                            placeholder={ENABLE_ENCRYPTION_CONFIRM_PHRASE}
                                            class="w-full bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2 outline-none border border-transparent focus:border-zam-accent/50"
                                        />
                                        {#if encError}<p
                                                class="text-sm text-zam-danger"
                                            >
                                                {encError}
                                            </p>{/if}
                                        <div class="flex gap-2">
                                            <button
                                                onclick={doEnableEncryption}
                                                disabled={encEnabling ||
                                                    !matchesEnableEncryptionConfirmation(
                                                        encConfirmInput,
                                                    )}
                                                class="px-4 py-2 bg-zam-danger hover:opacity-90 text-white rounded font-medium text-sm transition-colors disabled:opacity-50"
                                                >{encEnabling
                                                    ? t("roomSettings.enabling")
                                                    : t(
                                                          "roomSettings.enableEncryption",
                                                      )}</button
                                            >
                                            <button
                                                onclick={() => {
                                                    encShowConfirm = false;
                                                    encConfirmInput = "";
                                                    encError = "";
                                                }}
                                                disabled={encEnabling}
                                                class="px-4 py-2 rounded text-sm font-medium text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors disabled:opacity-50"
                                                >{t("common.cancel")}</button
                                            >
                                        </div>
                                    </div>
                                {/if}
                            {/if}
                        </div>

                        <!-- ── Permissions ─────────────────────────────────────── -->
                    {:else if activeTab === "permissions"}
                        <div class="space-y-4">
                            {#snippet levelInput(
                                value: number,
                                onChange: (v: number) => void,
                                disabled: boolean,
                            )}
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    {value}
                                    oninput={(e) =>
                                        onChange(
                                            Number(
                                                (e.target as HTMLInputElement)
                                                    .value,
                                            ),
                                        )}
                                    {disabled}
                                    class="w-16 bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-2 py-1 outline-none border border-transparent focus:border-zam-accent/50 text-center disabled:opacity-50"
                                />
                            {/snippet}
                            {#snippet scalarRow(
                                label: string,
                                value: number,
                                onChange: (v: number) => void,
                                hint: string | null,
                            )}
                                <div class="space-y-1">
                                    <div
                                        class="flex flex-wrap items-center gap-x-3 gap-y-2"
                                    >
                                        <span
                                            class="text-sm text-zam-textPrimary"
                                            >{label}</span
                                        >
                                        <div
                                            class="ml-auto flex items-center gap-2"
                                        >
                                            {@render levelInput(
                                                value,
                                                onChange,
                                                !canEditState,
                                            )}
                                            <span
                                                class="text-xs text-zam-textMuted w-16"
                                                >{plLabel(value)}</span
                                            >
                                        </div>
                                    </div>
                                    {#if hint}
                                        <p
                                            class="text-[11px] text-zam-textMuted"
                                        >
                                            {hint}
                                        </p>
                                    {/if}
                                </div>
                            {/snippet}

                            <p class="text-xs text-zam-textMuted">
                                {t(
                                    "roomSettings.powerLevelRequiredForEachAction",
                                )}
                            </p>
                            {#if !stateLoaded}
                                {@render stateLoading()}
                            {:else}
                                {#if encrypted && !isSpace}
                                    <p
                                        class="text-xs text-zam-textMuted italic"
                                    >
                                        {t("roomSettings.perm.encryptedNote")}
                                    </p>
                                {/if}

                                {#each permGroups as { group, entries } (group)}
                                    {#if entries.length > 0}
                                        <div class="space-y-3">
                                            <h4
                                                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                                            >
                                                {t(
                                                    PERM_GROUP_LABEL_KEYS[
                                                        group
                                                    ] as any,
                                                )}
                                            </h4>
                                            {#each entries as entry (entry.id)}
                                                {@const rs = rowState(
                                                    plEvents,
                                                    entry,
                                                    permDefaults,
                                                )}
                                                {@const locked =
                                                    isLockedByEncryption(
                                                        entry,
                                                        encrypted,
                                                    )}
                                                <div class="space-y-1">
                                                    <div
                                                        class="flex flex-wrap items-center gap-x-3 gap-y-2"
                                                        class:opacity-60={locked}
                                                    >
                                                        <span
                                                            class="text-sm text-zam-textPrimary"
                                                            title={entry.types
                                                                .map(
                                                                    ([type]) =>
                                                                        type,
                                                                )
                                                                .join(", ")}
                                                            >{t(
                                                                entry.labelKey as any,
                                                            )}</span
                                                        >
                                                        {#if !locked}
                                                            {#if rs.inherited}
                                                                <span
                                                                    class="text-[11px] text-zam-textMuted"
                                                                    >{t(
                                                                        "roomSettings.perm.inherited",
                                                                    )}</span
                                                                >
                                                            {/if}
                                                            {#if rs.mixed}
                                                                <span
                                                                    class="text-[11px] text-zam-textMuted italic"
                                                                    title={t(
                                                                        "roomSettings.perm.mixedHint",
                                                                    )}
                                                                    >{t(
                                                                        "roomSettings.perm.mixed",
                                                                    )}</span
                                                                >
                                                            {/if}
                                                            {#if !rs.inherited && canEditState}
                                                                <button
                                                                    type="button"
                                                                    class="text-[11px] text-zam-accent hover:underline"
                                                                    onclick={() =>
                                                                        (plEvents =
                                                                            withRowLevel(
                                                                                plEvents,
                                                                                entry,
                                                                                null,
                                                                            ))}
                                                                    >{t(
                                                                        "roomSettings.perm.useDefault",
                                                                    )}</button
                                                                >
                                                            {/if}
                                                        {/if}
                                                        <div
                                                            class="ml-auto flex items-center gap-2"
                                                        >
                                                            {@render levelInput(
                                                                rs.level,
                                                                (v) =>
                                                                    (plEvents =
                                                                        withRowLevel(
                                                                            plEvents,
                                                                            entry,
                                                                            v,
                                                                        )),
                                                                !canEditState ||
                                                                    locked,
                                                            )}
                                                            <span
                                                                class="text-xs text-zam-textMuted w-16"
                                                                >{plLabel(
                                                                    rs.level,
                                                                )}</span
                                                            >
                                                        </div>
                                                    </div>
                                                    {#if locked}
                                                        <p
                                                            class="text-[11px] text-zam-textMuted"
                                                        >
                                                            {t(
                                                                "roomSettings.perm.encryptedLocked",
                                                            )}
                                                        </p>
                                                    {/if}
                                                </div>
                                            {/each}
                                        </div>
                                    {/if}
                                {/each}

                                <div class="space-y-3">
                                    <h4
                                        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                                    >
                                        {t("roomSettings.perm.groupModeration")}
                                    </h4>
                                    {@render scalarRow(
                                        t("roomSettings.perm.invite"),
                                        plInvite,
                                        (v) => (plInvite = v),
                                        null,
                                    )}
                                    {@render scalarRow(
                                        t("roomSettings.perm.kick"),
                                        plKick,
                                        (v) => (plKick = v),
                                        null,
                                    )}
                                    {@render scalarRow(
                                        t("roomSettings.perm.ban"),
                                        plBan,
                                        (v) => (plBan = v),
                                        null,
                                    )}
                                    {@render scalarRow(
                                        t("roomSettings.perm.redactOthers"),
                                        plRedact,
                                        (v) => (plRedact = v),
                                        null,
                                    )}
                                    {@render scalarRow(
                                        t("roomSettings.perm.usersDefault"),
                                        plUsersDefault,
                                        (v) => (plUsersDefault = v),
                                        null,
                                    )}
                                    {#if !isSpace}
                                        {@render scalarRow(
                                            t("roomSettings.nameAnyThread"),
                                            plThreadName,
                                            (v) => (plThreadName = v),
                                            null,
                                        )}
                                    {/if}
                                </div>

                                <div class="space-y-3">
                                    <h4
                                        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                                    >
                                        {t("roomSettings.perm.groupDefaults")}
                                    </h4>
                                    {@render scalarRow(
                                        t("roomSettings.perm.eventsDefault"),
                                        plEventsDefault,
                                        (v) => (plEventsDefault = v),
                                        t(
                                            "roomSettings.perm.eventsDefaultHint",
                                        ),
                                    )}
                                    {@render scalarRow(
                                        t("roomSettings.perm.stateDefault"),
                                        plStateDefault,
                                        (v) => (plStateDefault = v),
                                        t("roomSettings.perm.stateDefaultHint"),
                                    )}
                                </div>

                                <div class="space-y-3">
                                    <h4
                                        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                                    >
                                        {t("roomSettings.perm.groupCustom")}
                                    </h4>
                                    <p class="text-xs text-zam-textMuted">
                                        {t("roomSettings.perm.customHint")}
                                    </p>
                                    {#each customTypes as type (type)}
                                        <div
                                            class="flex flex-wrap items-center gap-x-3 gap-y-2"
                                        >
                                            <span
                                                class="font-mono text-xs text-zam-textPrimary break-all min-w-0"
                                                >{type}</span
                                            >
                                            <div
                                                class="ml-auto flex items-center gap-2"
                                            >
                                                {@render levelInput(
                                                    plEvents[type],
                                                    (v) =>
                                                        (plEvents = {
                                                            ...plEvents,
                                                            [type]: v,
                                                        }),
                                                    !canEditState,
                                                )}
                                                <span
                                                    class="text-xs text-zam-textMuted w-16"
                                                    >{plLabel(
                                                        plEvents[type],
                                                    )}</span
                                                >
                                                {#if canEditState}
                                                    <button
                                                        type="button"
                                                        class="text-[11px] text-zam-textMuted hover:text-zam-danger hover:underline"
                                                        onclick={() =>
                                                            removeCustomType(
                                                                type,
                                                            )}
                                                        >{t(
                                                            "roomSettings.perm.removeCustom",
                                                        )}</button
                                                    >
                                                {/if}
                                            </div>
                                        </div>
                                    {/each}
                                    {#if canEditState}
                                        <div class="space-y-1">
                                            <div
                                                class="flex flex-wrap items-center gap-2"
                                            >
                                                <input
                                                    type="text"
                                                    value={customTypeDraft}
                                                    placeholder={t(
                                                        "roomSettings.perm.customTypePlaceholder",
                                                    )}
                                                    oninput={(e) => {
                                                        customTypeDraft = (
                                                            e.target as HTMLInputElement
                                                        ).value;
                                                        customError = null;
                                                    }}
                                                    onkeydown={(e) => {
                                                        if (e.key === "Enter") {
                                                            e.preventDefault();
                                                            addCustomType();
                                                        }
                                                    }}
                                                    class="flex-1 min-w-0 font-mono text-sm bg-zam-backgroundTertiary text-zam-textPrimary rounded px-2 py-1 outline-none border border-transparent focus:border-zam-accent/50"
                                                />
                                                {@render levelInput(
                                                    customLevelDraft,
                                                    (v) =>
                                                        (customLevelDraft = v),
                                                    false,
                                                )}
                                                <button
                                                    type="button"
                                                    onclick={addCustomType}
                                                    class="px-3 py-1 bg-zam-backgroundTertiary hover:bg-zam-accent/20 text-zam-textPrimary text-sm rounded transition-colors"
                                                    >{t(
                                                        "roomSettings.perm.addCustom",
                                                    )}</button
                                                >
                                            </div>
                                            {#if customError}
                                                <p
                                                    class="text-xs text-zam-danger"
                                                >
                                                    {t(
                                                        CUSTOM_TYPE_ERROR_KEYS[
                                                            customError
                                                        ] as any,
                                                    )}
                                                </p>
                                            {/if}
                                        </div>
                                    {/if}
                                </div>

                                {#if permError}<p
                                        class="text-sm text-zam-danger"
                                    >
                                        {permError}
                                    </p>{/if}
                                {#if canEditState}
                                    <button
                                        onclick={savePermissions}
                                        disabled={permSaving}
                                        class="px-4 py-2 bg-zam-accent hover:bg-zam-accentHover text-white rounded font-medium text-sm transition-colors disabled:opacity-50"
                                        >{permSaving
                                            ? t("common.saving")
                                            : permSuccess
                                              ? t("roomSettings.saved")
                                              : t(
                                                    "roomSettings.saveChanges",
                                                )}</button
                                    >
                                {/if}
                            {/if}
                        </div>

                        <!-- ── Role tags (MSC3949) ─────────────────────────────── -->
                        <div
                            class="space-y-3 mt-6 pt-6 border-t border-zam-divider"
                        >
                            <div class="space-y-1">
                                <h4
                                    class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                                >
                                    {t("roomSettings.roleTags")}
                                </h4>
                                <p class="text-xs text-zam-textMuted">
                                    {t("roomSettings.roleTagsHint")}
                                </p>
                                {#if roleTagsUsingDefaults}
                                    <p
                                        class="text-xs text-zam-textMuted italic"
                                    >
                                        {t(
                                            "roomSettings.roleTagsUsingDefaults",
                                        )}
                                    </p>
                                {/if}
                            </div>

                            {#each roleTagRows as row (row.key)}
                                {@const imageIcon =
                                    row.icon.startsWith("mxc://")}
                                <div
                                    class="flex flex-wrap items-center gap-2 p-2 rounded bg-zam-backgroundTertiary"
                                >
                                    <input
                                        type="number"
                                        step="1"
                                        aria-label={t(
                                            "roomSettings.roleTagLevel",
                                        )}
                                        title={t("roomSettings.roleTagLevel")}
                                        value={row.level}
                                        oninput={(e) =>
                                            updateRoleTag(row.key, {
                                                level: (
                                                    e.currentTarget as HTMLInputElement
                                                ).value,
                                            })}
                                        disabled={!canEditTags ||
                                            roleTagsSaving}
                                        class="w-16 bg-zam-backgroundSecondary text-zam-textPrimary text-sm rounded px-2 py-1 outline-none border border-transparent focus:border-zam-accent/50 text-center disabled:opacity-50"
                                    />
                                    <input
                                        type="text"
                                        maxlength="64"
                                        placeholder={t(
                                            "roomSettings.roleTagName",
                                        )}
                                        aria-label={t(
                                            "roomSettings.roleTagName",
                                        )}
                                        value={row.name}
                                        oninput={(e) =>
                                            updateRoleTag(row.key, {
                                                name: (
                                                    e.currentTarget as HTMLInputElement
                                                ).value,
                                            })}
                                        disabled={!canEditTags ||
                                            roleTagsSaving}
                                        class="flex-1 min-w-[8rem] bg-zam-backgroundSecondary text-zam-textPrimary text-sm rounded px-2 py-1 outline-none border border-transparent focus:border-zam-accent/50 disabled:opacity-50"
                                    />
                                    <div class="flex items-center gap-1">
                                        <input
                                            type="color"
                                            aria-label={t(
                                                "roomSettings.roleTagColor",
                                            )}
                                            title={t(
                                                "roomSettings.roleTagColor",
                                            )}
                                            value={row.color || "#808080"}
                                            oninput={(e) =>
                                                updateRoleTag(row.key, {
                                                    color: (
                                                        e.currentTarget as HTMLInputElement
                                                    ).value,
                                                })}
                                            disabled={!canEditTags ||
                                                roleTagsSaving}
                                            class="w-9 h-8 rounded cursor-pointer bg-transparent border border-zam-divider disabled:opacity-50"
                                        />
                                        <button
                                            type="button"
                                            onclick={() =>
                                                updateRoleTag(row.key, {
                                                    color: "",
                                                })}
                                            disabled={!canEditTags ||
                                                !row.color ||
                                                roleTagsSaving}
                                            class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors disabled:opacity-40"
                                            >{t(
                                                "roomSettings.roleTagClearColor",
                                            )}</button
                                        >
                                    </div>
                                    <div class="flex items-center gap-1">
                                        {#if row.icon}
                                            <PowerLevelTagBadge
                                                tag={{
                                                    name: row.name || "?",
                                                    icon: {
                                                        key: row.icon,
                                                        info: row.iconInfo,
                                                    },
                                                }}
                                                showName={false}
                                                size="md"
                                            />
                                        {/if}
                                        <div
                                            class="relative"
                                            data-role-tag-emoji
                                        >
                                            <button
                                                type="button"
                                                onclick={(e) =>
                                                    toggleRoleTagPicker(row, e)}
                                                disabled={!canEditTags ||
                                                    roleTagsSaving}
                                                aria-label={t(
                                                    "roomSettings.roleTagPickEmoji",
                                                )}
                                                title={t(
                                                    "roomSettings.roleTagPickEmoji",
                                                )}
                                                aria-expanded={roleTagPickerKey ===
                                                    row.key}
                                                class="px-2 py-1 rounded text-xs bg-zam-backgroundSecondary hover:bg-zam-messageHover text-zam-textPrimary transition-colors disabled:opacity-50"
                                            >
                                                <Smile size={16} />
                                            </button>
                                            {#if roleTagPickerKey === row.key}
                                                <Portal>
                                                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                                                    <div
                                                        class="fixed z-[1000]"
                                                        data-role-tag-emoji
                                                        style:left="{roleTagPickerPos.left}px"
                                                        style:top="{roleTagPickerPos.top}px"
                                                        onkeydown={(e) => {
                                                            // Escape closes just
                                                            // this picker, not the
                                                            // settings dialog.
                                                            if (
                                                                e.key ===
                                                                "Escape"
                                                            )
                                                                e.stopPropagation();
                                                        }}
                                                    >
                                                        <EmojiPicker
                                                            {room}
                                                            onSelect={(emoji) =>
                                                                pickRoleTagEmoji(
                                                                    row.key,
                                                                    emoji,
                                                                )}
                                                            onSelectCustom={(
                                                                emoji,
                                                            ) =>
                                                                pickRoleTagCustomEmoji(
                                                                    row.key,
                                                                    emoji,
                                                                )}
                                                            onClose={() =>
                                                                (roleTagPickerKey =
                                                                    null)}
                                                        />
                                                    </div>
                                                </Portal>
                                            {/if}
                                        </div>
                                        <input
                                            type="text"
                                            maxlength="256"
                                            placeholder={t(
                                                "roomSettings.roleTagIcon",
                                            )}
                                            aria-label={t(
                                                "roomSettings.roleTagIcon",
                                            )}
                                            value={imageIcon ? "" : row.icon}
                                            oninput={(e) =>
                                                updateRoleTag(row.key, {
                                                    icon: (
                                                        e.currentTarget as HTMLInputElement
                                                    ).value,
                                                    iconInfo: undefined,
                                                })}
                                            disabled={!canEditTags ||
                                                roleTagsSaving ||
                                                imageIcon}
                                            class="w-28 bg-zam-backgroundSecondary text-zam-textPrimary text-sm rounded px-2 py-1 outline-none border border-transparent focus:border-zam-accent/50 disabled:opacity-50"
                                        />
                                        <label
                                            class="px-2 py-1 rounded text-xs bg-zam-backgroundSecondary hover:bg-zam-messageHover text-zam-textPrimary cursor-pointer transition-colors {!canEditTags ||
                                            roleTagsSaving ||
                                            roleTagIconBusy !== null
                                                ? 'opacity-50 pointer-events-none'
                                                : ''}"
                                            >{roleTagIconBusy === row.key
                                                ? t("common.uploading")
                                                : t(
                                                      "roomSettings.roleTagUploadIcon",
                                                  )}
                                            <input
                                                type="file"
                                                accept="image/*"
                                                class="hidden"
                                                onchange={(e) =>
                                                    handleRoleTagIconUpload(
                                                        row,
                                                        e,
                                                    )}
                                                disabled={!canEditTags ||
                                                    roleTagsSaving ||
                                                    roleTagIconBusy !== null}
                                            />
                                        </label>
                                        {#if row.icon}
                                            <button
                                                type="button"
                                                onclick={() =>
                                                    updateRoleTag(row.key, {
                                                        icon: "",
                                                        iconInfo: undefined,
                                                    })}
                                                disabled={!canEditTags ||
                                                    roleTagsSaving}
                                                class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors disabled:opacity-40"
                                                >{t(
                                                    "roomSettings.roleTagRemoveIcon",
                                                )}</button
                                            >
                                        {/if}
                                    </div>
                                    {#if canEditTags}
                                        <button
                                            type="button"
                                            onclick={() =>
                                                removeRoleTag(row.key)}
                                            disabled={roleTagsSaving}
                                            class="ms-auto px-2 py-1 rounded text-xs text-zam-danger hover:bg-zam-messageHover transition-colors disabled:opacity-40"
                                            >{t(
                                                "roomSettings.removeRoleTag",
                                            )}</button
                                        >
                                    {/if}
                                </div>
                            {/each}

                            {#if canEditTags}
                                <div class="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onclick={addRoleTag}
                                        disabled={roleTagsSaving}
                                        class="px-3 py-1.5 rounded text-sm font-medium bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary transition-colors disabled:opacity-50"
                                        >{t("roomSettings.addRoleTag")}</button
                                    >
                                    <button
                                        type="button"
                                        onclick={saveRoleTags}
                                        disabled={roleTagsSaving}
                                        class="px-4 py-2 bg-zam-accent hover:bg-zam-accentHover text-white rounded font-medium text-sm transition-colors disabled:opacity-50"
                                        >{roleTagsSaving
                                            ? t("common.saving")
                                            : t(
                                                  "roomSettings.saveRoleTags",
                                              )}</button
                                    >
                                </div>
                            {/if}
                        </div>

                        <!-- ── Members ─────────────────────────────────────────── -->
                    {:else if activeTab === "members"}
                        {#if showInvite}
                            <div class="space-y-3">
                                <InvitePanel
                                    roomId={room.roomId}
                                    onClose={() => (showInvite = false)}
                                />
                            </div>
                        {:else}
                            <div class="space-y-3">
                                <div class="flex items-center gap-3">
                                    {#if canInvite}
                                        <button
                                            onclick={() => (showInvite = true)}
                                            class="px-3 py-1.5 rounded text-sm font-medium bg-zam-accent hover:bg-zam-accentHover text-white transition-colors"
                                            >{t("roomSettings.invite")}</button
                                        >
                                    {/if}
                                    <input
                                        bind:value={memberSearch}
                                        placeholder={t(
                                            "roomSettings.searchMembers",
                                        )}
                                        class="flex-1 bg-zam-backgroundTertiary text-zam-textPrimary placeholder-zam-textMuted text-sm rounded px-3 py-1.5 outline-none border border-transparent focus:border-zam-accent/50"
                                    />
                                    {#if canBan}
                                        <button
                                            onclick={() =>
                                                (showBanned = !showBanned)}
                                            class="px-3 py-1.5 rounded text-sm font-medium transition-colors {showBanned
                                                ? 'bg-zam-danger text-white'
                                                : 'bg-zam-backgroundTertiary text-zam-textMuted hover:text-zam-textPrimary'}"
                                            >{t("roomSettings.banned", {
                                                length: bannedMembers.length,
                                            })}</button
                                        >
                                    {/if}
                                </div>

                                {#if memberError}<p
                                        class="text-sm text-zam-danger"
                                    >
                                        {memberError}
                                    </p>{/if}

                                {#if canModerateKnocks && knockingMembers.length > 0}
                                    <div class="space-y-1">
                                        <p
                                            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                                        >
                                            {t(
                                                "roomSettings.pendingJoinRequests",
                                                {
                                                    length: knockingMembers.length,
                                                },
                                            )}
                                        </p>
                                        {#each knockingMembers as member (member.userId)}
                                            {@const reason =
                                                getMemberKnockReason(member)}
                                            <div
                                                class="rounded bg-zam-backgroundTertiary overflow-hidden"
                                            >
                                                <div
                                                    class="flex items-center gap-3 p-2"
                                                >
                                                    <Avatar
                                                        src={mxcToHttp(
                                                            member.getMxcAvatarUrl(),
                                                        )}
                                                        name={member.name}
                                                        id={member.userId}
                                                        size={28}
                                                    />
                                                    <div class="flex-1 min-w-0">
                                                        <p
                                                            class="text-sm font-medium text-zam-textPrimary truncate"
                                                        >
                                                            {memberDisplayName(
                                                                member,
                                                            )}
                                                        </p>
                                                        {#if settingsState.showMatrixIds}
                                                            <p
                                                                class="text-xs text-zam-textMuted truncate"
                                                            >
                                                                {member.userId}
                                                            </p>
                                                        {/if}
                                                    </div>
                                                    <div
                                                        class="flex gap-2 flex-shrink-0"
                                                    >
                                                        {#if canKick}
                                                            <button
                                                                onclick={() =>
                                                                    doDenyKnock(
                                                                        member.userId,
                                                                    )}
                                                                disabled={memberActionPending ===
                                                                    member.userId}
                                                                class="px-2.5 py-1 rounded text-xs font-semibold text-zam-textMuted hover:text-white hover:bg-zam-danger border border-zam-divider hover:border-zam-danger transition-colors disabled:opacity-50"
                                                                >{t(
                                                                    "roomSettings.deny",
                                                                )}</button
                                                            >
                                                        {/if}
                                                        {#if canInvite}
                                                            <button
                                                                onclick={() =>
                                                                    doApproveKnock(
                                                                        member.userId,
                                                                    )}
                                                                disabled={memberActionPending ===
                                                                    member.userId}
                                                                class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50"
                                                                >{t(
                                                                    "roomSettings.approve",
                                                                )}</button
                                                            >
                                                        {/if}
                                                    </div>
                                                </div>
                                                {#if reason}
                                                    <div
                                                        class="px-3 pb-2 -mt-1 text-xs text-zam-textMuted break-words"
                                                    >
                                                        "{reason}"
                                                    </div>
                                                {/if}
                                            </div>
                                        {/each}
                                    </div>
                                {/if}

                                {#if showBanned}
                                    <!-- Banned members -->
                                    <div class="space-y-1">
                                        {#each bannedMembers as member (member.userId)}
                                            <div
                                                class="flex items-center gap-3 p-2 rounded bg-zam-backgroundTertiary"
                                            >
                                                <Avatar
                                                    src={mxcToHttp(
                                                        member.getMxcAvatarUrl(),
                                                    )}
                                                    name={member.name}
                                                    id={member.userId}
                                                    size={28}
                                                />
                                                <div class="flex-1 min-w-0">
                                                    <p
                                                        class="text-sm font-medium text-zam-textPrimary truncate"
                                                    >
                                                        {memberDisplayName(
                                                            member,
                                                        )}
                                                    </p>
                                                    {#if settingsState.showMatrixIds}
                                                        <p
                                                            class="text-xs text-zam-textMuted truncate"
                                                        >
                                                            {member.userId}
                                                        </p>
                                                    {/if}
                                                </div>
                                                {#if canBan}
                                                    <button
                                                        onclick={() =>
                                                            doUnban(
                                                                member.userId,
                                                            )}
                                                        disabled={memberActionPending ===
                                                            member.userId}
                                                        class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-backgroundSecondary hover:bg-zam-messageHover text-zam-textPrimary transition-colors disabled:opacity-50"
                                                        >{t(
                                                            "roomSettings.unban",
                                                        )}</button
                                                    >
                                                {/if}
                                            </div>
                                        {/each}
                                        {#if bannedMembers.length === 0}<p
                                                class="text-sm text-zam-textMuted text-center py-4"
                                            >
                                                {t(
                                                    "roomSettings.noBannedMembers",
                                                )}
                                            </p>{/if}
                                    </div>
                                {:else}
                                    <!-- Active members -->
                                    <div class="space-y-1">
                                        {#each filteredMembers as member (member.userId)}
                                            {@const isSelf =
                                                member.userId === auth.userId}
                                            <!-- roomsTick: the SDK member object is
                                                 reused across syncs, so nothing else
                                                 re-runs this after a level change. -->
                                            {@const memberPl =
                                                (void roomsState.roomsTick,
                                                getUserPowerLevel(
                                                    room,
                                                    member.userId,
                                                ))}
                                            {@const memberRank =
                                                (void roomsState.roomsTick,
                                                getUserPowerRank(
                                                    room,
                                                    member.userId,
                                                ))}
                                            {@const isCreatorMember =
                                                (void roomsState.roomsTick,
                                                hasImmutableCreatorPower(
                                                    room,
                                                    member.userId,
                                                ))}
                                            {@const canActOnMember =
                                                !isSelf &&
                                                myPowerRank > memberRank}
                                            {@const plResult =
                                                parseMutePowerLevelInput(
                                                    plDrafts[member.userId] ??
                                                        String(memberPl),
                                                    myPowerLevel,
                                                )}
                                            <div
                                                class="rounded bg-zam-backgroundTertiary overflow-hidden"
                                            >
                                                <div
                                                    class="flex items-center gap-3 p-2"
                                                >
                                                    <Avatar
                                                        src={mxcToHttp(
                                                            member.getMxcAvatarUrl(),
                                                        )}
                                                        name={member.name}
                                                        id={member.userId}
                                                        size={28}
                                                    />
                                                    <div class="flex-1 min-w-0">
                                                        <p
                                                            class="text-sm font-medium text-zam-textPrimary truncate"
                                                        >
                                                            {memberDisplayName(
                                                                member,
                                                            )}{isSelf
                                                                ? t(
                                                                      "roomSettings.you",
                                                                  )
                                                                : ""}
                                                        </p>
                                                        {#if settingsState.showMatrixIds}
                                                            <p
                                                                class="text-xs text-zam-textMuted truncate"
                                                            >
                                                                {member.userId}
                                                            </p>
                                                        {/if}
                                                    </div>
                                                    <span
                                                        class="text-xs text-zam-textMuted flex-shrink-0"
                                                        >{isCreatorMember
                                                            ? t(
                                                                  "roomSettings.creatorLabel",
                                                              )
                                                            : `${plLabel(memberPl)} (${memberPl})`}</span
                                                    >
                                                    {#if !isSelf}
                                                        <button
                                                            onclick={() =>
                                                                (showReasonFor =
                                                                    showReasonFor ===
                                                                    member.userId
                                                                        ? null
                                                                        : member.userId)}
                                                            class="p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                                                            title={t(
                                                                "common.actions",
                                                            )}
                                                        >
                                                            <svg
                                                                class="w-4 h-4"
                                                                fill="currentColor"
                                                                viewBox="0 0 24 24"
                                                                ><path
                                                                    d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"
                                                                /></svg
                                                            >
                                                        </button>
                                                    {/if}
                                                </div>
                                                {#if showReasonFor === member.userId && !isSelf}
                                                    <div
                                                        class="px-3 pb-3 pt-1 border-t border-zam-divider space-y-2"
                                                    >
                                                        {#if canActOnMember && (canKick || canBan)}
                                                            <input
                                                                bind:value={
                                                                    reasonInputs[
                                                                        member
                                                                            .userId
                                                                    ]
                                                                }
                                                                placeholder={t(
                                                                    "common.reasonOptional",
                                                                )}
                                                                class="w-full bg-zam-backgroundSecondary text-zam-textPrimary placeholder-zam-textMuted text-xs rounded px-2 py-1.5 outline-none border border-transparent focus:border-zam-accent/50"
                                                            />
                                                        {/if}
                                                        <div
                                                            class="flex flex-wrap gap-2"
                                                        >
                                                            {#if !isCreatorMember && (myPowerLevel >= 100 || myPowerRank > memberRank)}
                                                                <select
                                                                    aria-label={t(
                                                                        "roomSettings.setRole",
                                                                    )}
                                                                    value={String(
                                                                        memberPl,
                                                                    )}
                                                                    onchange={(
                                                                        e,
                                                                    ) =>
                                                                        doSetPowerLevel(
                                                                            member,
                                                                            Number(
                                                                                (
                                                                                    e.target as HTMLSelectElement
                                                                                )
                                                                                    .value,
                                                                            ),
                                                                        )}
                                                                    disabled={memberActionPending ===
                                                                        member.userId}
                                                                    class="px-2 py-1 rounded text-xs bg-zam-backgroundSecondary text-zam-textPrimary border border-zam-divider disabled:opacity-50"
                                                                >
                                                                    {#each roleSelectOptions(myPowerLevel, memberPl) as opt (opt.level)}
                                                                        <option
                                                                            value={String(
                                                                                opt.level,
                                                                            )}
                                                                            >{opt.label}</option
                                                                        >
                                                                    {/each}
                                                                </select>
                                                                <input
                                                                    type="number"
                                                                    min="-1"
                                                                    max={myPowerLevel}
                                                                    value={plDrafts[
                                                                        member
                                                                            .userId
                                                                    ] ??
                                                                        String(
                                                                            memberPl,
                                                                        )}
                                                                    oninput={(
                                                                        e,
                                                                    ) =>
                                                                        (plDrafts[
                                                                            member.userId
                                                                        ] =
                                                                            e.currentTarget.value)}
                                                                    disabled={memberActionPending ===
                                                                        member.userId}
                                                                    class="w-16 px-2 py-1 rounded text-xs bg-zam-backgroundSecondary text-zam-textPrimary border border-zam-divider disabled:opacity-50"
                                                                />
                                                                <button
                                                                    onclick={() =>
                                                                        doSetPowerLevel(
                                                                            member,
                                                                            plResult.value!,
                                                                        )}
                                                                    disabled={!plResult.ok ||
                                                                        memberActionPending ===
                                                                            member.userId}
                                                                    class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-backgroundSecondary hover:bg-zam-messageHover text-zam-textPrimary transition-colors disabled:opacity-50"
                                                                    >{t(
                                                                        "roomSettings.set",
                                                                    )}</button
                                                                >
                                                                {#if !plResult.ok}
                                                                    <p
                                                                        class="text-xs text-zam-danger w-full"
                                                                    >
                                                                        {plResult.error}
                                                                    </p>
                                                                {/if}
                                                            {/if}
                                                            {#if canActOnMember && canKick}
                                                                <button
                                                                    onclick={() =>
                                                                        doKick(
                                                                            member.userId,
                                                                        )}
                                                                    disabled={memberActionPending ===
                                                                        member.userId}
                                                                    class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-backgroundSecondary hover:bg-zam-warning/20 text-zam-warning transition-colors disabled:opacity-50"
                                                                    >{t(
                                                                        "roomSettings.kick",
                                                                    )}</button
                                                                >
                                                            {/if}
                                                            {#if canActOnMember && canBan}
                                                                <button
                                                                    onclick={() =>
                                                                        doBan(
                                                                            member.userId,
                                                                        )}
                                                                    disabled={memberActionPending ===
                                                                        member.userId}
                                                                    class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-backgroundSecondary hover:bg-zam-danger/20 text-zam-danger transition-colors disabled:opacity-50"
                                                                    >{t(
                                                                        "roomSettings.ban",
                                                                    )}</button
                                                                >
                                                            {/if}
                                                            {#if isUserBlocked(member.userId)}
                                                                <button
                                                                    onclick={() =>
                                                                        doToggleBlock(
                                                                            member.userId,
                                                                        )}
                                                                    disabled={memberActionPending ===
                                                                        member.userId}
                                                                    class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-backgroundSecondary hover:bg-zam-messageHover text-zam-textPrimary transition-colors disabled:opacity-50"
                                                                    >{t(
                                                                        "common.unblock",
                                                                    )}</button
                                                                >
                                                            {:else}
                                                                <button
                                                                    onclick={() =>
                                                                        doToggleBlock(
                                                                            member.userId,
                                                                        )}
                                                                    disabled={memberActionPending ===
                                                                        member.userId}
                                                                    title={t(
                                                                        "roomSettings.hideThisUserSMessagesEverywhere",
                                                                    )}
                                                                    class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-backgroundSecondary hover:bg-zam-danger/20 text-zam-danger transition-colors disabled:opacity-50"
                                                                    >{t(
                                                                        "common.block",
                                                                    )}</button
                                                                >
                                                            {/if}
                                                        </div>
                                                    </div>
                                                {/if}
                                            </div>
                                        {/each}
                                    </div>
                                {/if}
                            </div>
                        {/if}

                        <!-- ── Audit log ───────────────────────────────────────── -->
                    {:else if activeTab === "audit"}
                        <RoomAuditLog roomId={room.roomId} {isSpace} />

                        <!-- ── Rooms (space only) ──────────────────────────────── -->
                    {:else if activeTab === "rooms"}
                        <div class="space-y-3">
                            <p class="text-xs text-zam-textMuted">
                                {t("roomSettings.setThe")}
                                <code
                                    class="font-mono bg-zam-backgroundTertiary px-1 rounded"
                                    >order</code
                                >
                                {t("roomSettings.fieldOnEachChildRoomTo")}
                            </p>
                            {#if roomsError}<p class="text-sm text-zam-danger">
                                    {roomsError}
                                </p>{/if}
                            <div class="space-y-1.5">
                                {#each spaceChildren as child (child.roomId)}
                                    <div
                                        class="flex items-center gap-3 p-2 rounded bg-zam-backgroundTertiary"
                                    >
                                        <div
                                            class="w-7 h-7 rounded-full bg-zam-backgroundSecondary flex-shrink-0 overflow-hidden flex items-center justify-center text-xs font-bold text-zam-textMuted"
                                        >
                                            {#if child.avatarUrl}
                                                <img
                                                    src={child.avatarUrl}
                                                    alt=""
                                                    class="w-full h-full object-cover"
                                                />
                                            {:else}
                                                {child.name[0]?.toUpperCase() ??
                                                    "#"}
                                            {/if}
                                        </div>
                                        <div class="flex-1 min-w-0">
                                            <p
                                                class="text-sm font-medium text-zam-textPrimary truncate"
                                            >
                                                {child.name}
                                            </p>
                                            <p
                                                class="text-xs text-zam-textMuted truncate"
                                            >
                                                {child.roomId}
                                            </p>
                                        </div>
                                        {#if child.suggested}
                                            <span
                                                class="text-xs font-semibold text-zam-accent bg-zam-accent/10 rounded px-2 py-0.5 flex-shrink-0"
                                                >{t(
                                                    "roomSettings.suggested",
                                                )}</span
                                            >
                                        {/if}
                                        {#if canEditState}
                                            <button
                                                type="button"
                                                onclick={() =>
                                                    toggleSuggested(child)}
                                                disabled={roomActionPending ===
                                                    child.roomId}
                                                class="px-2.5 py-1 rounded text-xs font-semibold {child.suggested
                                                    ? 'text-zam-textMuted hover:text-zam-textPrimary'
                                                    : 'text-zam-accent hover:underline'} transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                title={child.suggested
                                                    ? t(
                                                          "roomSettings.removeSuggestedHint",
                                                      )
                                                    : t(
                                                          "roomSettings.markAsSuggested",
                                                      )}
                                                >{child.suggested
                                                    ? t(
                                                          "roomSettings.unsuggest",
                                                      )
                                                    : t(
                                                          "roomSettings.suggest",
                                                      )}</button
                                            >
                                        {/if}
                                        {#if canEditState}
                                            <input
                                                bind:value={
                                                    orderEdits[child.roomId]
                                                }
                                                placeholder={t(
                                                    "roomSettings.order",
                                                )}
                                                class="w-24 bg-zam-backgroundSecondary text-zam-textPrimary placeholder-zam-textMuted text-xs rounded px-2 py-1 outline-none border border-transparent focus:border-zam-accent/50 font-mono"
                                            />
                                            <button
                                                onclick={() => saveOrder(child)}
                                                disabled={roomActionPending ===
                                                    child.roomId ||
                                                    (orderEdits[child.roomId] ??
                                                        "") === child.order}
                                                class="px-2.5 py-1 rounded text-xs font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                >{roomActionPending ===
                                                child.roomId
                                                    ? "…"
                                                    : t(
                                                          "roomSettings.set",
                                                      )}</button
                                            >
                                            <button
                                                onclick={() =>
                                                    doRemoveChild(child)}
                                                disabled={roomActionPending ===
                                                    child.roomId}
                                                class="p-1 rounded text-zam-textMuted hover:text-zam-danger hover:bg-zam-messageHover transition-colors disabled:opacity-50"
                                                title={t(
                                                    "roomSettings.removeFromSpace",
                                                )}
                                            >
                                                <svg
                                                    class="w-4 h-4"
                                                    fill="currentColor"
                                                    viewBox="0 0 24 24"
                                                    ><path
                                                        d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                                                    /></svg
                                                >
                                            </button>
                                        {/if}
                                    </div>
                                {/each}
                                {#if spaceChildren.length === 0}<p
                                        class="text-sm text-zam-textMuted text-center py-4"
                                    >
                                        {t("roomSettings.noChildRooms")}
                                    </p>{/if}
                            </div>
                        </div>

                        <!-- ── Emotes ──────────────────────────────────────────── -->
                    {:else if activeTab === "emotes"}
                        <ImagePackEditor
                            {room}
                            canEdit={canEditEmojis}
                            {onUpdate}
                        />
                        <section class="mt-8 space-y-3">
                            <h2
                                class="text-lg font-semibold text-zam-textPrimary"
                            >
                                {t("soundboard.title")}
                            </h2>
                            <SoundPackEditor {room} />
                        </section>

                        <!-- ── Mention groups ──────────────────────────────────── -->
                    {:else if activeTab === "mentionGroups"}
                        <MentionGroupsSettings roomId={room.roomId} {isSpace} />
                    {/if}
                </div>
            </div>
        {/if}
    </div>
</div>
