<script lang="ts">
    import {
        isUserIgnored,
        setUserIgnored,
    } from "$lib/stores/softIgnore.svelte";
    import { roomLabel } from "$lib/utils/roomLabel";
    import { bannerThumbSize } from "$lib/utils/bannerThumb";
    import { untrack } from "svelte";
    import LoadingMessage from "$lib/components/ui/LoadingMessage.svelte";
    import { t } from "$lib/i18n";
    import { TEMP_IGNORE_DURATIONS_MS } from "$lib/utils/softIgnore";
    import type { Room } from "matrix-js-sdk";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import AvatarViewer from "$lib/components/ui/AvatarViewer.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import RichPresenceCard from "$lib/components/ui/RichPresenceCard.svelte";
    import PowerLevelTagBadge from "$lib/components/ui/PowerLevelTagBadge.svelte";
    import { effectiveRoomTags } from "$lib/stores/powerLevelTags.svelte";
    import {
        tagForPowerLevel,
        type PowerLevelTag,
    } from "$lib/utils/powerLevelTags";
    import { nextRpcExpiry, parseRpcField } from "$lib/utils/richPresence";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import LayerSheet from "$lib/components/ui/LayerSheet.svelte";
    import { dismissOnOutsidePointer } from "$lib/actions/dismissOnOutsidePointer";
    import { focusTrap } from "$lib/actions/focusTrap";
    import { placeMenu } from "$lib/actions/placeMenu";
    import { auth } from "$lib/stores/auth.svelte";
    import {
        interfaceState,
        openAppSettingsTab,
    } from "$lib/stores/interface.svelte";
    import {
        profileCardState,
        closeProfileCard,
    } from "$lib/stores/profileCard.svelte";
    import {
        roomsState,
        setActiveRoom,
        openDraftDm,
    } from "$lib/stores/rooms.svelte";
    import { presenceFor } from "$lib/stores/presence.svelte";
    import {
        isUserBlocked,
        blockUser,
        unblockUser,
    } from "$lib/stores/ignoredUsers.svelte";
    import {
        fetchUserProfile,
        getKnownUserAvatarUrl,
        getKnownUserDisplayName,
        getMemberAvatar,
        fetchMutualRoomIds,
        getMutualRoomsWith,
        getMyPowerRank,
        getUserPowerLevel,
        getUserPowerRank,
        hasImmutableCreatorPower,
        getRoomPowerLevels,
        createDirectMessage,
        hasExistingDirectMessage,
        retryRoomFollowUp,
        kickUser,
        banUser,
        getRoom,
        memberDisplayName,
        mxcToHttp,
        getDirectRoomIds,
    } from "$lib/matrix/client";
    import {
        colourForPreference,
        getCachedProfile,
        nameColourFor,
        requestProfile,
    } from "$lib/stores/profileFields.svelte";
    import {
        PROFILE_FIELDS,
        describeCall,
        formatLocalTime,
        formatStatusMessage,
        isSameStatus,
        parseBanner,
        parseBiography,
        parseCallJoinedTs,
        parseColourPreference,
        parseConnections,
        parsePronouns,
        parseStatus,
        parseTimezone,
        pronounsToText,
        readFieldWithLegacy,
        type ExtendedProfile,
    } from "$lib/utils/extendedProfile";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import type { RoomFollowUp } from "$lib/utils/roomCreationOutcome";
    import {
        presenceDot,
        presenceDotClass,
        presenceLabel,
    } from "$lib/utils/presence";
    import {
        popoutPosition,
        resolveProfileIdentity,
        summarizeMutualRooms,
    } from "$lib/utils/profileCard";
    import {
        shouldEncryptNewDm,
        shouldWarnPlaintextDmReuse,
        PLAINTEXT_DM_REUSE_WARNING,
    } from "$lib/utils/roomEncryption";
    import { settingsState } from "$lib/stores/settings.svelte";
    import {
        isCryptoAvailable,
        getUserTrust,
        getKnownDevices,
        isRoomEncrypted,
        type KnownDevice,
    } from "$lib/matrix/crypto";
    import {
        deviceTrustBadge,
        userTrustBadge,
        type TrustTone,
    } from "$lib/utils/verification";
    import { createStaleGuard } from "$lib/utils/staleGuard";
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import {
        verificationState,
        verifyUser,
    } from "$lib/stores/verification.svelte";
    import { mentionGroupsFor } from "$lib/stores/mentionGroups.svelte";
    import { groupsWithUser } from "$lib/utils/mentionGroups";
    import { pluginRegistry } from "$lib/stores/plugins.svelte";
    import { pluginMount } from "$lib/plugins/pluginMount";
    import { visibleUserActions } from "$lib/plugins/pluginMembers";
    import type { UserActionItem } from "$lib/plugins/types";

    interface Props {
        /** The room the card was opened from. Absent only with `preview`. */
        room?: Room;
        /**
         * Draw the signed-in user's card inline, from a draft profile, as the
         * account settings preview: no popover, no room, no owner actions.
         */
        preview?: {
            profile: ExtendedProfile;
            displayName: string;
            avatarSrc: string | null;
        };
    }

    let { room, preview }: Props = $props();

    const open = $derived(
        interfaceState.modal === "profile-card" &&
            profileCardState.userId !== null,
    );
    const userId = $derived(
        preview ? (auth.userId ?? "") : (profileCardState.userId ?? ""),
    );
    const isSelf = $derived(userId === auth.userId);
    // Context handed to plugin profile sections and action buttons.
    const pluginCtx = $derived({
        userId,
        roomId: room?.roomId ?? "",
        isSelf,
    });
    // Plugin profile sections and action buttons. Re-derived on every registry
    // mutation (tick) and when the card retargets. Actions are filtered by the
    // same `when` rule the helper applies, mapped back to their entries for keys.
    const profileSections = $derived.by(() => {
        void pluginRegistry.tick;
        return [...pluginRegistry.profileSections];
    });
    const pluginActions = $derived.by(() => {
        void pluginRegistry.tick;
        const entries = [...pluginRegistry.userActions];
        const visible = new Set<UserActionItem>(
            visibleUserActions(
                entries.map((e) => e.value),
                pluginCtx,
            ),
        );
        return entries.filter((e) => visible.has(e.value));
    });

    // Live SDK objects mutate in place — depend on the ticks so kicks/bans,
    // membership and presence changes re-render the open card.
    const member = $derived(
        (void roomsState.roomsTick,
        room && userId ? room.getMember(userId) : null),
    );
    // The room's tag for this member's power level (creators have their own
    // label, so no badge there).
    const memberTag = $derived.by((): PowerLevelTag | null => {
        void roomsState.roomsTick;
        if (!room || !member || hasImmutableCreatorPower(room, member.userId)) {
            return null;
        }
        const info = effectiveRoomTags(room.roomId);
        return (
            tagForPowerLevel(info.tags, getUserPowerLevel(room, member.userId))
                ?.tag ?? null
        );
    });
    let fetchedProfile = $state<{
        userId: string;
        displayName: string | null;
        avatarMxc: string | null;
    } | null>(null);
    $effect(() => {
        if (!open || preview || !userId || member) {
            untrack(() => {
                if (fetchedProfile && fetchedProfile.userId !== userId)
                    fetchedProfile = null;
            });
            return;
        }
        const target = userId;
        let stale = false;
        void fetchUserProfile(target).then((p) => {
            if (!stale) {
                fetchedProfile = {
                    userId: target,
                    displayName: p.displayName,
                    avatarMxc: p.avatarMxc,
                };
            }
        });
        return () => {
            stale = true;
        };
    });

    const fetchedForUser = $derived(
        fetchedProfile && fetchedProfile.userId === userId
            ? fetchedProfile
            : null,
    );

    // Extended profile (MSC4133 and friends). Hidden for banned users, as
    // MSC4440 recommends, so a ban also silences their self-description.
    // A minute is as stale as rich presence may be when a card opens.
    $effect(() => {
        if (userId) requestProfile(userId, 60_000, "card");
    });
    const extended = $derived(
        preview
            ? preview.profile
            : member?.membership === "ban"
              ? undefined
              : getCachedProfile(userId),
    );
    const identity = $derived(
        resolveProfileIdentity({
            userId,
            memberDisplayName:
                (void roomsState.roomsTick,
                member ? memberDisplayName(member) : null),
            memberAvatarSrc:
                (void roomsState.roomsTick,
                room && userId ? getMemberAvatar(room, userId) : null),
            extendedDisplayName:
                typeof extended?.displayname === "string"
                    ? extended.displayname
                    : null,
            extendedAvatarSrc:
                typeof extended?.avatar_url === "string" && extended.avatar_url
                    ? mxcToHttp(extended.avatar_url)
                    : null,
            fetchedDisplayName: fetchedForUser?.displayName ?? null,
            fetchedAvatarSrc: fetchedForUser?.avatarMxc
                ? mxcToHttp(fetchedForUser.avatarMxc)
                : null,
            knownDisplayName:
                (void roomsState.roomsTick,
                userId ? getKnownUserDisplayName(userId) : null),
            knownAvatarSrc:
                (void roomsState.roomsTick,
                userId ? getKnownUserAvatarUrl(userId) : null),
        }),
    );
    const displayName = $derived(
        preview ? preview.displayName.trim() || userId : identity.displayName,
    );
    const avatarSrc = $derived(
        preview ? preview.avatarSrc : identity.avatarSrc,
    );
    const presence = $derived(userId ? presenceFor(userId) : null);
    const dotState = $derived(presence?.state ?? "offline");
    const field = (key: keyof typeof PROFILE_FIELDS) =>
        readFieldWithLegacy(extended, PROFILE_FIELDS[key]);
    // The picture opened full size, if any. This component outlives the card, so
    // closing the card or showing someone else's drops it.
    let viewedAvatar = $state<string | null>(null);
    $effect(() => {
        void open;
        void userId;
        viewedAvatar = null;
    });

    // Rendered 288 x 64 CSS px (h-16); sized by devicePixelRatio (issue #75).
    const bannerSrc = $derived.by(() => {
        const px = bannerThumbSize(288, 64, globalThis.devicePixelRatio);
        return mxcToHttp(
            parseBanner(field("banner")),
            px.width,
            px.height,
            "scale",
        );
    });
    const pronouns = $derived(pronounsToText(parsePronouns(field("pronouns"))));
    const status = $derived(parseStatus(field("status")));
    // Rich presence (MSC4544): what they are doing now. Entries lapse at their
    // expiry, when the profile is fetched again to find any successor.
    let rpcNow = $state(Date.now());
    const rpcEntries = $derived(
        member?.membership === "ban" ? [] : parseRpcField(field("rpc"), rpcNow),
    );
    $effect(() => {
        const next = nextRpcExpiry(rpcEntries);
        if (next === null || !userId) return;
        const target = userId;
        const timer = setTimeout(
            () => {
                rpcNow = Date.now();
                requestProfile(target, 0, "card");
            },
            Math.max(1000, next - Date.now() + 500),
        );
        return () => clearTimeout(timer);
    });
    const callText = $derived.by(() => {
        const joined = parseCallJoinedTs(field("call"));
        return joined === null ? null : describeCall(joined, Date.now());
    });
    const bio = $derived(parseBiography(field("biography")).trim());
    const timezone = $derived(parseTimezone(field("timezone")));
    const localTime = $derived(
        timezone ? formatLocalTime(timezone, new Date()) : null,
    );
    const connections = $derived(parseConnections(field("connections")));
    const nameColour = $derived(
        preview
            ? colourForPreference(
                  parseColourPreference(field("usernameColour")),
              )
            : nameColourFor(userId),
    );

    // The local member lists only know who has been seen this session, so ask
    // the server as well.
    let serverMutual = $state.raw<{ userId: string; ids: string[] } | null>(
        null,
    );
    $effect(() => {
        const id = userId;
        if (!id || isSelf || preview) return;
        let cancelled = false;
        void fetchMutualRoomIds(id).then((ids) => {
            if (!cancelled && ids) serverMutual = { userId: id, ids };
        });
        return () => (cancelled = true);
    });

    const mutual = $derived.by(() => {
        void roomsState.roomsTick;
        if (!userId || isSelf) return { shown: [], moreCount: 0, total: 0 };
        const rooms = getMutualRoomsWith(
            userId,
            serverMutual?.userId === userId ? serverMutual.ids : [],
        );
        const directIds = getDirectRoomIds();
        return {
            ...summarizeMutualRooms(
                rooms.map((r) => ({
                    id: r.roomId,
                    name: r.name,
                    label: roomLabel(r.name, directIds.has(r.roomId)),
                })),
            ),
            total: rooms.length,
        };
    });

    // Mention groups (own room, then parent spaces) that list this user, shown
    // like Discord roles. Empty hides the section.
    const userMentionGroups = $derived.by(() => {
        void roomsState.roomsTick;
        return room
            ? groupsWithUser(mentionGroupsFor(room.roomId), userId)
            : [];
    });

    const myPowerRank = $derived(
        (void roomsState.roomsTick, room ? getMyPowerRank(room) : 0),
    );
    const pl = $derived(
        (void roomsState.roomsTick, room ? getRoomPowerLevels(room) : null),
    );
    // Ranks, not levels: a creator acts on any admin, nobody acts on a creator.
    const canActOnTarget = $derived(
        !isSelf &&
            !!room &&
            !!member &&
            myPowerRank > getUserPowerRank(room, member.userId),
    );
    const canKickTarget = $derived(
        canActOnTarget && !!pl && myPowerRank >= pl.kick,
    );
    const canBanTarget = $derived(
        canActOnTarget && !!pl && myPowerRank >= pl.ban,
    );
    const blocked = $derived(isUserBlocked(userId));
    const ignored = $derived(isUserIgnored(userId));

    let pending = $state<
        null | "message" | "ignore" | "block" | "kick" | "ban" | "verify"
    >(null);
    let confirming = $state<null | "kick" | "ban">(null);
    let errorMsg = $state<string | null>(null);
    // Duration choices for Ignore. `ms: null` is until turned off.
    let ignorePickerOpen = $state(false);
    let ignoreButton = $state<HTMLButtonElement | null>(null);
    const [hourMs, eightHoursMs, dayMs, weekMs] = TEMP_IGNORE_DURATIONS_MS;
    const ignoreDurationChoices: { label: string; ms: number | null }[] = [
        { label: t("liveLocation.n1Hour"), ms: hourMs },
        { label: t("liveLocation.n8Hours"), ms: eightHoursMs },
        { label: t("ignoredUsers.oneDay"), ms: dayMs },
        { label: t("ignoredUsers.oneWeek"), ms: weekMs },
        { label: t("ignoredUsers.untilTurnedOff"), ms: null },
    ];
    let copied = $state(false);
    let copyTimeout: ReturnType<typeof setTimeout> | undefined;

    // Verification trust (Layer 1). Reloaded on retarget and whenever a
    // verification completes (verificationTick).
    let userTrust = $state<{
        isVerified: boolean;
        needsApproval?: boolean;
        known?: boolean;
    } | null>(null);
    const trustBadge = $derived(
        !isSelf && userId && isCryptoAvailable()
            ? userTrustBadge(userTrust)
            : null,
    );

    // The card retargets in place — clicking another avatar swaps
    // profileCardState.userId without remounting — so a slow response can land
    // on the wrong person. Trust and the action buttons get separate guards:
    // they run concurrently and neither should supersede the other.
    const trustRequests = createStaleGuard();
    const actionRequests = createStaleGuard();
    const deviceRequests = createStaleGuard();

    // Their sessions as this session's crypto knows them: the ones our
    // messages are encrypted for. Loaded on first expand (it can mean a keys
    // download), and again after a verification finishes.
    let sessionsOpen = $state(false);
    let devices = $state<KnownDevice[] | null>(null);
    let devicesLoading = $state(false);
    let devicesError = $state(false);

    async function loadDevices(refresh = false) {
        if (!userId || !isCryptoAvailable()) return;
        const target = userId;
        devicesLoading = true;
        devicesError = false;
        const outcome = await deviceRequests.run(() =>
            getKnownDevices(target, { refresh }),
        );
        if (outcome.status === "stale" || target !== userId) return;
        devicesLoading = false;
        if (outcome.status === "ok" && outcome.value) devices = outcome.value;
        else devicesError = true;
    }

    function toggleSessions() {
        sessionsOpen = !sessionsOpen;
        if (sessionsOpen && devices === null) void loadDevices();
    }

    const toneClass = (tone: TrustTone) =>
        tone === "verified"
            ? "bg-zam-online/20 text-zam-online"
            : tone === "warning"
              ? "bg-zam-warning/20 text-zam-warning"
              : "bg-zam-messageHover text-zam-textMuted";

    async function loadTrust() {
        userTrust = null;
        if (isSelf || !userId || !isCryptoAvailable()) return;
        const target = userId;
        const outcome = await trustRequests.run(() => getUserTrust(target));
        // A late verdict for a user the card is no longer showing would paint
        // one person's verification badge onto another's.
        if (outcome.status !== "ok" || target !== userId) return;
        userTrust = outcome.value;
    }

    // Reset transient state whenever the card retargets or closes. Cancelling
    // the guards is what stops the previous target's in-flight responses from
    // writing into the state we just cleared.
    //
    // (Item 10 carried an equivalent ad-hoc `cardGeneration` counter here; it
    // is dropped in favour of the shared createStaleGuard, which the block and
    // kick/ban handlers on this card already use. Two mechanisms for one job
    // is how one of them rots.)
    $effect(() => {
        void profileCardState.userId;
        trustRequests.cancel();
        actionRequests.cancel();
        deviceRequests.cancel();
        sessionsOpen = false;
        devices = null;
        devicesLoading = false;
        devicesError = false;
        pending = null;
        confirming = null;
        ignorePickerOpen = false;
        errorMsg = null;
        copied = false;
        loadTrust();
    });

    // Refresh trust when a verification finishes (tick bumps on Done).
    $effect(() => {
        void verificationState.verificationTick;
        loadTrust();
        if (untrack(() => devices !== null)) void loadDevices();
    });

    async function startVerifyUser() {
        pending = "verify";
        errorMsg = null;
        // verifyUser -> startUserVerification creates a DM if there isn't one,
        // so this can sit for up to 15s while the card retargets. The guard is
        // what stops A's error landing on B's card or clearing B's pending.
        const target = userId;
        const outcome = await actionRequests.run(() => verifyUser(target));
        if (outcome.status === "stale") return;
        pending = null;
        if (outcome.status === "error") {
            errorMsg =
                outcome.error instanceof Error
                    ? outcome.error.message
                    : t("userProfileCard.couldNotStartVerification");
        }
    }

    // Position: measured card size against the stored anchor, viewport-clamped.
    let innerWidth = $state(0);
    let innerHeight = $state(0);
    let cardW = $state(0);
    let cardH = $state(0);
    const position = $derived.by(() => {
        const anchor = profileCardState.anchor;
        if (!anchor) return { left: 0, top: 0 };
        return popoutPosition(
            anchor,
            { width: cardW || 288, height: cardH || 380 },
            { width: innerWidth, height: innerHeight },
            undefined,
            profileCardState.placement,
        );
    });
    const asSheet = $derived(!preview && interfaceState.isTouchscreen);
    // In the sheet the banner tucks up under the grab handle (BottomSheet's
    // pt-2 + handle + mb-2 = 1.25rem) and the avatar rings match the sheet's
    // surface instead of the desktop card's.
    // Dividers only on desktop; in the sheet the space between sections is enough.
    const sectionClass = $derived(
        asSheet ? "mt-3" : "mt-3 pt-3 border-t border-zam-divider",
    );
    const actionSize = $derived(
        asSheet ? "flex-1 min-w-0 h-9 px-2 truncate" : "w-full px-3 py-1.5",
    );
    const quietAction = $derived(
        asSheet
            ? "bg-zam-backgroundSecondary text-zam-danger hover:bg-hover"
            : "bg-zam-backgroundTertiary",
    );
    const bannerPull = $derived(asSheet ? "-mt-5" : "");
    const ringColor = $derived(
        asSheet
            ? "border-zam-backgroundTertiary"
            : "border-zam-backgroundSecondary",
    );

    function editOwnProfile() {
        // openAppSettingsTab claims the modal slot, closing this card.
        openAppSettingsTab("account");
    }

    // Plugin action buttons (zam.members.addAction). The helper's try/catch
    // covers synchronous throws; a rejected promise is caught here.
    function runPluginAction(action: UserActionItem) {
        try {
            Promise.resolve(action.onSelect(pluginCtx)).catch((e) =>
                console.error("[zam] members.addAction onSelect threw", e),
            );
        } catch (e) {
            console.error("[zam] members.addAction onSelect threw", e);
        }
    }

    async function copyUserId() {
        try {
            await navigator.clipboard.writeText(userId);
            copied = true;
            clearTimeout(copyTimeout);
            copyTimeout = setTimeout(() => (copied = false), 1500);
        } catch {
            errorMsg = t("userProfileCard.couldNotCopyToClipboard");
        }
    }

    // A created room whose follow-up write failed (or timed out unconfirmed):
    // the room is real, so we open it and offer a retry of ONLY the failed
    // step. Reporting a failure here would send the user back to the form to
    // create a duplicate (TX-01).
    function surfaceFollowUp(followUp: RoomFollowUp) {
        // Deliberately silent on success — this store is an ERROR surface (red,
        // role="alert"), and a landed follow-up is already visible without it:
        // the DM moves into the DM list.
        if (followUp.status === "none" || followUp.status === "ok") return;
        const task = followUp.task;
        showErrorToast(followUp.message, {
            label: t("common.retry"),
            // retryRoomFollowUp is bounded, so a retry into a wedged sync comes
            // back as its own "unconfirmed" toast instead of hanging forever
            // with the affordance already expired.
            run: () => void retryRoomFollowUp(task).then(surfaceFollowUp),
        });
    }

    async function openDM() {
        pending = "message";
        errorMsg = null;
        const target = userId;
        // Captured inside the work callback, NOT from the outcome: `run`
        // reports "stale" however a superseded call settled, so reading the
        // room id off the outcome would silently drop the navigation when the
        // card is dismissed or retargeted mid-create. master navigated
        // unconditionally and the room exists either way — the user asked for
        // this person's DM, so take them there. Only the card-local state is
        // gated on staleness.
        let createdRoomId: string | undefined;
        const wantEncrypted = shouldEncryptNewDm({
            cryptoReady: isCryptoAvailable(),
            setting: settingsState.encryptNewDms,
        });
        // No DM yet: open a draft, created on its first message, rather than
        // creating the room (and inviting them) just for looking.
        if (!hasExistingDirectMessage(target)) {
            pending = null;
            closeProfileCard();
            openDraftDm(target, wantEncrypted);
            return;
        }
        let followUpStatus = "none";
        const outcome = await actionRequests.run(async () => {
            const { roomId, followUp } = await createDirectMessage(
                target,
                wantEncrypted,
            );
            // Surfaced inside the callback, so it reports even on the stale
            // path: a failed m.direct write is an account-level outcome, not a
            // property of this card's request.
            surfaceFollowUp(followUp);
            createdRoomId = roomId;
            followUpStatus = followUp.status;
        });
        if (createdRoomId !== undefined) {
            // Warn BEFORE navigating away (the toast survives the unmount).
            if (
                shouldWarnPlaintextDmReuse({
                    followUpStatus,
                    wantEncrypted,
                    roomEncrypted: isRoomEncrypted(getRoom(createdRoomId)),
                })
            ) {
                showErrorToast(PLAINTEXT_DM_REUSE_WARNING);
            }
            closeProfileCard();
            setActiveRoom(createdRoomId);
        }
        if (outcome.status === "stale") return;
        // Cleared on the success path too: master's `finally` always cleared
        // it, and the card is not remounted on close, so a skipped clear would
        // leave the button spinning the next time this card opens.
        pending = null;
        if (outcome.status === "error") {
            errorMsg =
                outcome.error instanceof Error
                    ? outcome.error.message
                    : t("userProfileCard.couldNotOpenDm");
        }
    }

    /**
     * Ignore for `durationMs` (omitted: until turned off), or stop when they
     * are already ignored. A temporary ignore ends by itself.
     */
    async function toggleIgnore(durationMs?: number) {
        pending = "ignore";
        errorMsg = null;
        ignorePickerOpen = false;
        const target = userId;
        const wasIgnored = ignored;
        const until =
            durationMs === undefined ? undefined : Date.now() + durationMs;
        const outcome = await actionRequests.run(() =>
            setUserIgnored(target, !wasIgnored, until),
        );
        if (outcome.status === "stale") return;
        pending = null;
        if (outcome.status === "error") errorMsg = t("ignoredUsers.failed");
    }

    async function toggleBlock() {
        pending = "block";
        errorMsg = null;
        const target = userId;
        const wasBlocked = blocked;
        const outcome = await actionRequests.run(() =>
            wasBlocked ? unblockUser(target) : blockUser(target),
        );
        if (outcome.status === "stale") return;
        pending = null;
        if (outcome.status === "error") {
            errorMsg =
                outcome.error instanceof Error
                    ? outcome.error.message
                    : "Could not update block list";
        }
    }

    async function doModeration(action: "kick" | "ban") {
        if (confirming !== action) {
            confirming = action;
            return;
        }
        pending = action;
        errorMsg = null;
        if (!room) return;
        const target = userId;
        const targetRoomId = room.roomId;
        const outcome = await actionRequests.run(() =>
            action === "kick"
                ? kickUser(targetRoomId, target)
                : banUser(targetRoomId, target),
        );
        if (outcome.status === "ok") {
            // See openDM: master's `finally` always cleared this and the card
            // is not remounted on close.
            pending = null;
            closeProfileCard();
            return;
        }
        if (outcome.status === "stale") return;
        pending = null;
        confirming = null;
        errorMsg =
            outcome.error instanceof Error
                ? outcome.error.message
                : action === "kick"
                  ? t("userProfileCard.couldNotKick")
                  : t("userProfileCard.couldNotBan");
    }
</script>

<svelte:window bind:innerWidth bind:innerHeight />

{#snippet cardBody()}
    <!-- Banner -->
    {#if bannerSrc}
        <img
            src={bannerSrc}
            alt=""
            class="h-16 w-full object-cover bg-zam-accent {bannerPull}"
        />
    {:else}
        <div class="h-16 bg-zam-accent {bannerPull}"></div>
    {/if}

    <div class="px-4 pb-4">
        <!-- Avatar overlapping the banner -->
        <div class="relative -mt-8 mb-2 w-fit">
            <div class="rounded-full border-4 {ringColor}">
                <button
                    type="button"
                    disabled={!avatarSrc}
                    onclick={() => (viewedAvatar = avatarSrc)}
                    aria-label={displayName}
                    class="block rounded-full enabled:cursor-zoom-in"
                >
                    <Avatar
                        src={avatarSrc}
                        name={displayName}
                        id={userId}
                        size={64}
                    />
                </button>
            </div>
            <div
                title={presenceLabel(dotState)}
                class="absolute bottom-1 end-1 w-4 h-4 {presenceDotClass(
                    presenceDot(dotState),
                )} rounded-full border-2 {ringColor}"
            ></div>
        </div>

        <div class="flex items-center gap-1.5 min-w-0">
            <p
                class="font-bold text-zam-textPrimary truncate"
                style:color={nameColour}
            >
                {@html renderPlainTextWithTwemoji(displayName)}
            </p>
            {#if trustBadge}
                <span
                    class="flex-shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase {trustBadge.tone ===
                    'verified'
                        ? 'bg-zam-online/20 text-zam-online'
                        : trustBadge.tone === 'warning'
                          ? 'bg-zam-warning/20 text-zam-warning'
                          : 'bg-zam-messageHover text-zam-textMuted'}"
                    >{trustBadge.label}</span
                >
            {/if}
        </div>
        <div class="flex items-center gap-1 min-w-0">
            <p class="text-xs text-zam-textMuted truncate select-text">
                {userId}
            </p>
            <button
                onclick={copyUserId}
                class="flex-shrink-0 p-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover transition-colors"
                title={t("userProfileCard.copyUserId")}
            >
                {#if copied}
                    <span class="text-xs text-zam-online"
                        >{t("userProfileCard.copied")}</span
                    >
                {:else}
                    <svg
                        class="w-3.5 h-3.5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                        ><path
                            d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"
                        /></svg
                    >
                {/if}
            </button>
        </div>
        {#if pronouns}
            <p class="text-xs text-zam-textSecondary truncate">
                {@html renderPlainTextWithTwemoji(pronouns)}
            </p>
        {/if}
        {#if status}
            <p class="mt-1 text-xs text-zam-textSecondary truncate">
                {@html renderPlainTextWithTwemoji(formatStatusMessage(status))}
            </p>
        {/if}
        {#if !status && callText}
            <p class="mt-1 text-xs text-zam-textSecondary truncate">
                {callText}
            </p>
        {/if}
        {#if presence?.statusMsg && !isSameStatus(presence.statusMsg, status)}
            <p class="mt-1 text-xs text-zam-textSecondary truncate">
                {@html renderPlainTextWithTwemoji(presence.statusMsg)}
            </p>
        {/if}
        {#if rpcEntries.length > 0}
            <RichPresenceCard entries={rpcEntries} />
        {/if}
        {#if bio}
            <p
                class="mt-2 text-xs text-zam-textSecondary whitespace-pre-wrap break-words select-text max-h-24 overflow-y-auto"
            >
                {@html renderPlainTextWithTwemoji(bio)}
            </p>
        {/if}
        <!-- Plugin profile sections (zam.members.addProfileSection). Left
             out of the preview: they are handed a room id there is none of. -->
        {#each preview ? [] : profileSections as entry (entry.entryId)}
            {#key `${entry.entryId}:${userId}`}
                <div
                    class="mt-2"
                    data-zam-plugin={entry.pluginId}
                    use:pluginMount={(el) => entry.value.render(el, pluginCtx)}
                ></div>
            {/key}
        {/each}
        {#if localTime}
            <p class="mt-2 text-xs text-zam-textMuted">
                {t("userProfileCard.localTime", { localTime, timezone })}
            </p>
        {/if}
        {#if connections.length > 0}
            <ul class="mt-2 space-y-0.5">
                {#each connections as link (link.uri)}
                    <li class="text-xs truncate">
                        <a
                            href={link.uri}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            style="color: var(--zam-link, var(--zam-accent-text))"
                            class="hover:underline"
                            >{link.description || link.uri}</a
                        >
                    </li>
                {/each}
            </ul>
        {/if}
        {#if member && room}
            <p
                class="mt-1 text-xs text-zam-textMuted flex flex-wrap items-center gap-1"
            >
                <span>
                    {(void roomsState.roomsTick,
                    hasImmutableCreatorPower(room, member.userId))
                        ? t("userProfileCard.powerLevelCreator")
                        : t("userProfileCard.powerLevel", {
                              level: getUserPowerLevel(room, member.userId),
                          })}
                </span>
                {#if memberTag}
                    <PowerLevelTagBadge tag={memberTag} />
                {/if}
            </p>
        {/if}
        {#if !member && !isSelf}
            <p class="mt-1 text-xs text-zam-textMuted">
                {t("userProfileCard.notAMemberOfThisRoom")}
            </p>
        {/if}

        {#if userMentionGroups.length > 0}
            <div class={sectionClass}>
                <p
                    class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-1"
                >
                    {t("userProfileCard.mentionGroups")}
                </p>
                <ul class="flex flex-wrap gap-1">
                    {#each userMentionGroups as group (group.handle)}
                        <li
                            class="max-w-full inline-flex items-center gap-1 rounded-full bg-zam-backgroundTertiary px-2 py-0.5 text-[11px] text-zam-textSecondary"
                            title="@{group.handle}"
                        >
                            <span class="truncate">{group.name}</span>
                            <span class="flex-shrink-0 text-zam-textMuted"
                                >@{group.handle}</span
                            >
                        </li>
                    {/each}
                </ul>
            </div>
        {/if}

        {#if !isSelf && mutual.total > 0}
            <div class={sectionClass}>
                <p
                    class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-1"
                >
                    {t("userProfileCard.mutualRooms", {
                        total: mutual.total,
                    })}
                </p>
                {#each mutual.shown as mutualRoom (mutualRoom.id)}
                    <p class="text-xs text-zam-textSecondary truncate">
                        {mutualRoom.label}
                    </p>
                {/each}
                {#if mutual.moreCount > 0}
                    <p class="text-xs text-zam-textMuted">
                        {t("userProfileCard.more", {
                            moreCount: mutual.moreCount,
                        })}
                    </p>
                {/if}
            </div>
        {/if}

        {#if isCryptoAvailable()}
            <div class={sectionClass}>
                <div class="flex items-center gap-1">
                    <button
                        onclick={toggleSessions}
                        aria-expanded={sessionsOpen}
                        class="flex-1 flex items-center gap-1 min-w-0 text-start text-xs font-semibold text-zam-textMuted uppercase tracking-wide hover:text-zam-textPrimary transition-colors"
                    >
                        <svg
                            class="w-3 h-3 flex-shrink-0 transition-transform {sessionsOpen
                                ? 'rotate-90'
                                : 'rtl:rotate-180'}"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                            aria-hidden="true"
                        >
                            <path
                                fill-rule="evenodd"
                                d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.17 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z"
                                clip-rule="evenodd"
                            />
                        </svg>
                        <span class="truncate"
                            >{devices
                                ? t("userProfileCard.sessionsCount", {
                                      total: devices.length,
                                  })
                                : t("userProfileCard.sessions")}</span
                        >
                    </button>
                    {#if sessionsOpen}
                        <button
                            onclick={() => loadDevices(true)}
                            disabled={devicesLoading}
                            title={t("userProfileCard.refreshSessions")}
                            aria-label={t("userProfileCard.refreshSessions")}
                            class="icon-button flex-shrink-0 p-1"
                        >
                            <svg
                                class="w-3.5 h-3.5 {devicesLoading
                                    ? 'animate-spin'
                                    : ''}"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                                aria-hidden="true"
                            >
                                <path
                                    fill-rule="evenodd"
                                    d="M15.312 11.424a5.5 5.5 0 0 1-9.201 2.466l-.312-.311h2.433a.75.75 0 0 0 0-1.5H3.989a.75.75 0 0 0-.75.75v4.242a.75.75 0 0 0 1.5 0v-2.43l.31.31a7 7 0 0 0 11.712-3.138.75.75 0 0 0-1.449-.39Zm1.23-3.723a.75.75 0 0 0 .219-.53V2.929a.75.75 0 0 0-1.5 0V5.36l-.31-.31A7 7 0 0 0 3.239 8.188a.75.75 0 1 0 1.448.389A5.5 5.5 0 0 1 13.89 6.11l.311.31h-2.432a.75.75 0 0 0 0 1.5h4.243a.75.75 0 0 0 .53-.219Z"
                                    clip-rule="evenodd"
                                />
                            </svg>
                        </button>
                    {/if}
                </div>
                {#if sessionsOpen}
                    {#if devices === null && devicesLoading}
                        <LoadingMessage size="xs" class="mt-1" />
                    {:else if devicesError && devices === null}
                        <p class="mt-1 text-xs text-zam-danger">
                            {t("userProfileCard.couldNotLoadSessions")}
                        </p>
                    {:else if devices && devices.length === 0}
                        <p class="mt-1 text-xs text-zam-warning">
                            {t("userProfileCard.noKnownSessions")}
                        </p>
                    {:else if devices}
                        <ul class="mt-1 space-y-1 max-h-40 overflow-y-auto">
                            {#each devices as device (device.deviceId)}
                                {@const badge = device.keysChanged
                                    ? {
                                          label: t(
                                              "userProfileCard.keysChanged",
                                          ),
                                          tone: "warning" as const,
                                      }
                                    : deviceTrustBadge(device, {
                                          flagUnsigned: true,
                                      })}
                                <li class="flex items-center gap-2 min-w-0">
                                    <div class="flex-1 min-w-0">
                                        <p
                                            class="text-xs text-zam-textSecondary truncate"
                                        >
                                            {device.displayName ||
                                                device.deviceId}
                                        </p>
                                        {#if device.displayName}
                                            <p
                                                class="text-[10px] font-mono text-zam-textMuted truncate"
                                            >
                                                {device.deviceId}
                                            </p>
                                        {/if}
                                    </div>
                                    <span
                                        class="flex-shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase {toneClass(
                                            badge.tone,
                                        )}">{badge.label}</span
                                    >
                                </li>
                            {/each}
                        </ul>
                        {#if devices.some((d) => d.keysChanged)}
                            <p class="mt-1 text-xs text-zam-warning">
                                {t("userProfileCard.keysChangedHint")}
                            </p>
                        {/if}
                        {#if devicesError}
                            <p class="mt-1 text-xs text-zam-danger">
                                {t("userProfileCard.couldNotLoadSessions")}
                            </p>
                        {/if}
                    {/if}
                {/if}
            </div>
        {/if}

        {#if !isSelf}
            <div
                class="{sectionClass} flex flex-col {asSheet
                    ? 'gap-2'
                    : 'gap-1.5'}"
            >
                <!-- Two rows of buttons on phones, one below the other on desktop. -->
                <div class={asSheet ? "flex gap-2" : "contents"}>
                    <button
                        onclick={openDM}
                        disabled={pending !== null}
                        class="{actionSize} rounded bg-zam-accent hover:bg-zam-accentHover text-white text-sm font-semibold transition-colors disabled:opacity-50"
                    >
                        {pending === "message"
                            ? t("userProfileCard.opening")
                            : t("userProfileCard.message")}
                    </button>
                    {#if trustBadge && trustBadge.tone !== "verified"}
                        <button
                            onclick={startVerifyUser}
                            disabled={pending !== null}
                            class="{actionSize} rounded text-sm font-semibold transition-colors disabled:opacity-50 {asSheet
                                ? 'bg-zam-backgroundSecondary text-zam-textPrimary'
                                : 'bg-zam-backgroundTertiary hover:bg-hover text-zam-textPrimary'}"
                        >
                            {pending === "verify"
                                ? t("common.starting")
                                : t("userProfileCard.verifyUser")}
                        </button>
                    {/if}
                </div>
                <div class={asSheet ? "flex gap-2" : "contents"}>
                    <button
                        bind:this={ignoreButton}
                        onclick={() =>
                            ignored
                                ? toggleIgnore()
                                : (ignorePickerOpen = !ignorePickerOpen)}
                        aria-haspopup={ignored ? undefined : "menu"}
                        aria-expanded={ignored ? undefined : ignorePickerOpen}
                        disabled={pending !== null}
                        title={t("ignoredUsers.ignoreHint")}
                        class="{actionSize} {quietAction} rounded hover:bg-hover text-sm font-semibold transition-colors disabled:opacity-50 {asSheet
                            ? ''
                            : 'text-zam-textPrimary'}"
                    >
                        {pending === "ignore"
                            ? t("common.saving")
                            : ignored
                              ? t("common.stopIgnoring")
                              : t("common.ignore")}
                    </button>
                    <button
                        onclick={toggleBlock}
                        disabled={pending !== null}
                        title={t("ignoredUsers.blockHint")}
                        class="{actionSize} {quietAction} rounded hover:bg-hover text-sm font-semibold transition-colors disabled:opacity-50 {asSheet
                            ? ''
                            : blocked
                              ? 'text-zam-textPrimary'
                              : 'text-zam-danger'}"
                    >
                        {pending === "block"
                            ? t("common.saving")
                            : blocked
                              ? t("common.unblock")
                              : t("common.block")}
                    </button>
                    {#if canKickTarget || canBanTarget}
                        <div class={asSheet ? "contents" : "flex gap-1.5"}>
                            {#if canKickTarget}
                                <button
                                    onclick={() => doModeration("kick")}
                                    disabled={pending !== null}
                                    class="{actionSize} {quietAction} rounded text-sm {asSheet
                                        ? ''
                                        : 'hover:bg-zam-warning/20 text-zam-warning'} font-semibold transition-colors disabled:opacity-50"
                                >
                                    {pending === "kick"
                                        ? t("userProfileCard.kicking")
                                        : confirming === "kick"
                                          ? t("userProfileCard.confirmKick")
                                          : t("userProfileCard.kick")}
                                </button>
                            {/if}
                            {#if canBanTarget}
                                <button
                                    onclick={() => doModeration("ban")}
                                    disabled={pending !== null}
                                    class="{actionSize} {quietAction} rounded text-sm {asSheet
                                        ? ''
                                        : 'hover:bg-zam-danger/20 text-zam-danger'} font-semibold transition-colors disabled:opacity-50"
                                >
                                    {pending === "ban"
                                        ? t("userProfileCard.banning")
                                        : confirming === "ban"
                                          ? t("userProfileCard.confirmBan")
                                          : t("userProfileCard.ban")}
                                </button>
                            {/if}
                        </div>
                    {/if}
                </div>
            </div>
        {/if}

        {#if isSelf && !preview}
            <!-- Same card others see, plus what only the owner can do. -->
            <div
                class="{sectionClass} flex flex-col {asSheet
                    ? 'gap-2'
                    : 'gap-1.5'}"
            >
                <button
                    onclick={editOwnProfile}
                    class="w-full px-3 py-1.5 rounded bg-zam-accent hover:bg-zam-accentHover text-white text-sm font-semibold transition-colors"
                >
                    {t("userProfileCard.editProfile")}
                </button>
            </div>
        {/if}

        {#if pluginActions.length > 0 && !preview}
            <div
                class="{sectionClass} flex flex-col {asSheet
                    ? 'gap-2'
                    : 'gap-1.5'}"
            >
                {#each pluginActions as entry (entry.entryId)}
                    <button
                        onclick={() => runPluginAction(entry.value)}
                        data-zam-plugin={entry.pluginId}
                        class="w-full px-3 py-1.5 rounded bg-zam-backgroundTertiary hover:bg-hover text-zam-textPrimary text-sm font-semibold transition-colors"
                    >
                        {String(entry.value.label)}
                    </button>
                {/each}
            </div>
        {/if}

        {#if errorMsg}
            <p class="mt-2 text-xs text-zam-danger">{errorMsg}</p>
        {/if}
    </div>
{/snippet}

{#snippet ignoreChoices()}
    {#each ignoreDurationChoices as choice (choice.label)}
        <button
            role="menuitem"
            onclick={() => toggleIgnore(choice.ms ?? undefined)}
            class="menu-row w-full text-start text-zam-textPrimary hover:bg-hover transition-colors {asSheet
                ? 'min-h-11'
                : ''}"
        >
            {choice.label}
        </button>
    {/each}
{/snippet}

{#if preview}
    <!-- data-zam-profile-card: a stable hook for plugins that draw on the
         card (plugin profile sections are left out of the preview). -->
    <div
        data-zam-profile-card="preview"
        class="bg-zam-backgroundSecondary border border-zam-divider shadow-xl overflow-hidden w-72 max-w-full rounded-lg"
    >
        {@render cardBody()}
    </div>
{:else if open}
    {#if asSheet}
        <Portal>
            <BottomSheet banner onClose={closeProfileCard}>
                {@render cardBody()}
            </BottomSheet>
        </Portal>
    {:else}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div class="fixed inset-0 z-40" onclick={closeProfileCard}></div>
        <div
            bind:clientWidth={cardW}
            bind:clientHeight={cardH}
            class="z-50 bg-zam-backgroundSecondary border border-zam-divider shadow-xl overflow-hidden fixed w-72 rounded-lg"
            style="left: {position.left}px; top: {position.top}px;"
        >
            {@render cardBody()}
        </div>
    {/if}
{/if}

{#if open && !preview && ignorePickerOpen && !ignored && ignoreButton}
    {#if asSheet}
        <LayerSheet
            title={t("ignoredUsers.ignoreFor")}
            onClose={() => (ignorePickerOpen = false)}
        >
            <div role="menu" class="pb-1">{@render ignoreChoices()}</div>
        </LayerSheet>
    {:else}
        <!-- Beside the button, so the card keeps its height. -->
        {@const rect = ignoreButton.getBoundingClientRect()}
        <Portal>
            <div
                role="menu"
                tabindex="-1"
                aria-label={t("ignoredUsers.ignoreFor")}
                use:placeMenu={{ x: rect.right + 4, y: rect.top }}
                use:focusTrap={{ onEscape: () => (ignorePickerOpen = false) }}
                use:dismissOnOutsidePointer={{
                    onDismiss: () => (ignorePickerOpen = false),
                    ignore: ignoreButton,
                }}
                class="fixed z-[60] bg-zam-backgroundTertiary border border-zam-divider rounded-lg shadow-xl py-1 w-44"
            >
                <p class="menu-heading text-xs text-zam-textMuted">
                    {t("ignoredUsers.ignoreFor")}
                </p>
                {@render ignoreChoices()}
            </div>
        </Portal>
    {/if}
{/if}

{#if viewedAvatar && (open || preview)}
    <AvatarViewer
        src={viewedAvatar}
        alt={displayName}
        id={userId}
        onClose={() => (viewedAvatar = null)}
    />
{/if}
