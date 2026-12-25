<script lang="ts">
    import DisclosureArrow from "$lib/components/ui/DisclosureArrow.svelte";
    import { onDestroy } from "svelte";
    import { intlLocale, t } from "$lib/i18n";
    import {
        createRoom,
        createSpace,
        createDirectMessage,
        hasExistingDirectMessage,
        knockRoom,
        canAddRoomToSpace,
        getRoom,
        retryRoomFollowUp,
        markRoomPendingArrival,
        getOwnUserId,
        getOwnServerName,
        getRoomIdForAlias,
        getRoomPreview,
        mxcToHttp,
    } from "$lib/matrix/client";
    import {
        detachJoin,
        joinsState,
        landInJoinedRoom,
        startJoin,
    } from "$lib/stores/joins.svelte";
    import {
        formatElapsed,
        joinSpeedHint,
        parseJoinAddress,
        readJoinLookup,
        type JoinAddress,
        type JoinLookup,
    } from "$lib/utils/joinProgress";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import type { RoomFollowUp } from "$lib/utils/roomCreationOutcome";
    import { isCryptoAvailable, isRoomEncrypted } from "$lib/matrix/crypto";
    import { shouldOfferKnock, matrixErrorMessage } from "$lib/utils/knock";
    import {
        shouldEncryptNewDm,
        shouldWarnPlaintextDmReuse,
        PLAINTEXT_DM_REUSE_WARNING,
    } from "$lib/utils/roomEncryption";
    import { settingsState } from "$lib/stores/settings.svelte";
    import {
        setActiveRoom,
        setActiveSpace,
        openDraftDm,
    } from "$lib/stores/rooms.svelte";
    import {
        interfaceState,
        openModal,
        closeModal,
    } from "$lib/stores/interface.svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import UserPicker from "$lib/components/ui/UserPicker.svelte";

    type Mode = "create-room" | "create-space" | "create-dm" | "join-room";

    interface Props {
        /** If set, new rooms are created inside this space */
        spaceId?: string;
        /** Called after an action button is clicked (e.g. to close a dropdown) */
        onaction?: () => void;
        /** Called after a room or sub-space is created */
        oncreated?: (roomId: string, parentSpaceId?: string) => void;
        /** Compact "add a space" menu: only Create-space + Join-by-address.
         *  Used by the space-rail "+" so it reads as an add-a-server chooser,
         *  not a full create menu. */
        compact?: boolean;
        /** No buttons, just the dialog, opened through openMode (the
         *  keyboard shortcuts in AppShell). */
        headless?: boolean;
    }
    let {
        spaceId,
        onaction,
        oncreated,
        compact = false,
        headless = false,
    }: Props = $props();

    let mode = $state<Mode | null>(null);
    let overrideSpaceId = $state<string | undefined>(undefined);
    const targetSpaceId = $derived(overrideSpaceId ?? spaceId);
    const isSubspace = $derived(mode === "create-space" && !!targetSpaceId);
    const targetSpaceName = $derived(
        targetSpaceId ? (getRoom(targetSpaceId)?.name ?? "") : "",
    );
    let input1 = $state(""); // room name / space name / user id / room address
    let input2 = $state(""); // room topic / space topic
    let loading = $state(false);
    let error = $state("");
    // Encryption toggle for create-room / create-dm. Only offered when crypto
    // started this session (encrypting a room we can't decrypt is a foot-gun).
    let encrypt = $state(false);
    // Video-room toggle for create-room. Orthogonal to encryption, so it is
    // offered whether or not crypto started this session.
    let videoRoom = $state(false);
    // Create-space: also make a text and a voice room, joinable by the space.
    let starterRooms = $state(true);
    // Room v12 additional creators (create-room only; never a DM).
    let creators = $state<string[]>([]);
    const cryptoReady = isCryptoAvailable();

    // When encryption is requested but an *existing* (plaintext) DM is reused,
    // createDirectMessage deliberately won't retroactively encrypt it. Surface
    // that here instead of silently opening a DM the user asked to encrypt.
    let notice = $state("");
    let noticeRoomId = $state<string | null>(null);

    // A created room whose follow-up write failed (or timed out unconfirmed):
    // the room is real, so we open it and offer a retry of ONLY the failed
    // step. Reporting a failure here would send the user back to the form to
    // create a duplicate (TX-01).
    function surfaceFollowUp(followUp: RoomFollowUp) {
        // Deliberately silent on success — this store is an ERROR surface (red,
        // role="alert"), and a landed follow-up is already visible without it:
        // the DM moves into the DM list, the room appears in the space.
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

    async function startDm(userId: string) {
        error = "";
        notice = "";
        noticeRoomId = null;
        loading = true;
        try {
            const wantEncrypted = shouldEncryptNewDm({
                cryptoReady,
                setting: encrypt,
            });
            // No DM yet: open a draft, created on its first message.
            if (!hasExistingDirectMessage(userId)) {
                openDraftDm(userId, wantEncrypted);
                close();
                return;
            }
            const { roomId, followUp } = await createDirectMessage(
                userId,
                wantEncrypted,
            );
            surfaceFollowUp(followUp);
            // The notice is about REUSING an existing plaintext DM, so it must
            // only fire when one was actually reused. `status === "none"` is
            // exactly that signal: the existing-joined-DM early return is
            // createDirectMessage's ONLY path that skips a follow-up — a fresh
            // creation and a stranded-room reuse both run one and come back
            // "ok" or "failed".
            //
            // Without that gate a freshly created ENCRYPTED DM tripped it too:
            // the SDK's createRoom is a bare POST that stores no Room, so
            // getRoom() is null until /sync and isRoomEncrypted(null) is false.
            // The user got "you already have an unencrypted DM" while the toast
            // said the DM had just been created — and the picker stayed open,
            // the one path on this branch that could still create a second room.
            if (
                shouldWarnPlaintextDmReuse({
                    followUpStatus: followUp.status,
                    wantEncrypted,
                    roomEncrypted: isRoomEncrypted(getRoom(roomId)),
                })
            ) {
                notice = PLAINTEXT_DM_REUSE_WARNING;
                noticeRoomId = roomId;
                loading = false;
                return;
            }
            setActiveRoom(roomId);
            close();
        } catch (e: any) {
            error =
                e?.data?.error ??
                e?.message ??
                t("quickActions.somethingWentWrong");
        } finally {
            loading = false;
        }
    }

    function openNoticeRoom() {
        if (noticeRoomId) {
            setActiveRoom(noticeRoomId);
            close();
        }
    }

    // Knock-to-join flow (join-room mode only)
    let knockOffered = $state(false);
    let knockReason = $state("");
    let knockSent = $state(false);

    function resetKnock() {
        knockOffered = false;
        knockReason = "";
        knockSent = false;
    }

    // Join-room preview: the room summary of the address typed, looked up
    // once typing pauses. `lookup` is null while the answer is on its way.
    const PREVIEW_DELAY_MS = 400;
    let preview = $state<{ address: string; lookup: JoinLookup | null } | null>(
        null,
    );
    let previewTimer: ReturnType<typeof setTimeout> | null = null;
    // Bumped on every input: an answer for an older input is dropped.
    let previewSeq = 0;

    function schedulePreview() {
        if (previewTimer) clearTimeout(previewTimer);
        previewTimer = null;
        previewSeq++;
        preview = null;
        const target = parseJoinAddress(input1);
        if (!target) return;
        const seq = previewSeq;
        previewTimer = setTimeout(() => {
            previewTimer = null;
            void lookUpRoom(target, seq);
        }, PREVIEW_DELAY_MS);
    }

    async function lookUpRoom(target: JoinAddress, seq: number) {
        preview = { address: target.address, lookup: null };
        const [summary, alias] = await Promise.allSettled([
            getRoomPreview(target.address),
            target.kind === "alias"
                ? getRoomIdForAlias(target.address)
                : Promise.resolve(null),
        ]);
        if (seq !== previewSeq) return;
        preview = {
            address: target.address,
            lookup: readJoinLookup(summary, alias),
        };
    }

    const previewRoom = $derived(
        preview?.lookup?.kind === "preview" ? preview.lookup.preview : null,
    );
    const previewName = $derived(
        previewRoom
            ? (previewRoom.name ??
                  previewRoom.canonicalAlias ??
                  preview?.address ??
                  "")
            : "",
    );
    // Locale-formatted: "8,243" reads, "8243" doesn't.
    const previewCount = $derived(
        previewRoom?.memberCount != null
            ? previewRoom.memberCount.toLocaleString(intlLocale())
            : "",
    );
    const alreadyJoined = $derived(previewRoom?.membership === "join");
    const speedHint = $derived.by(() => {
        if (preview?.lookup?.kind !== "preview" || alreadyJoined) return null;
        const { preview: room, servers } = preview.lookup;
        return joinSpeedHint({
            memberCount: room.memberCount,
            ownServerInRoom: servers
                ? servers.includes(getOwnServerName())
                : null,
        });
    });

    // The join this dialog started (its address), shown while it runs and
    // the dialog is attached to it. The store owns the join itself: closing
    // the dialog only detaches it, and it carries on in the room list.
    let joinKey = $state<string | null>(null);
    // Bumped whenever the dialog lets go of a join: a stale submit's outcome
    // must not land or show an error.
    let joinSeq = 0;
    let joinFailed = $state(false);
    const activeJoin = $derived(
        joinKey
            ? joinsState.entries.find(
                  (e) =>
                      e.key === joinKey && e.attached && e.status === "running",
              )
            : undefined,
    );

    /** The dialog closed or went away: hand its join to the room list. */
    function releaseJoin() {
        if (joinKey) detachJoin(joinKey);
        joinKey = null;
        joinSeq++;
        if (previewTimer) clearTimeout(previewTimer);
        previewTimer = null;
        previewSeq++;
    }

    onDestroy(releaseJoin);

    function open(m: Mode, target?: string) {
        onaction?.();
        // Claim first — a same-id handover runs the outgoing close, which nulls mode.
        openModal("quick-actions", () => {
            releaseJoin();
            mode = null;
            overrideSpaceId = undefined;
        });
        mode = m;
        overrideSpaceId = target;
        preview = null;
        joinFailed = false;
        input1 = "";
        input2 = "";
        error = "";
        notice = "";
        noticeRoomId = null;
        // New DMs pre-check the account default; new rooms default off.
        encrypt = m === "create-dm" ? settingsState.encryptNewDms : false;
        videoRoom = false;
        creators = [];
        starterRooms = true;
        resetKnock();
    }

    function close() {
        closeModal();
    }

    export function openMode(m: Mode, targetSpaceId?: string) {
        open(m, targetSpaceId);
    }

    async function submit() {
        if (mode === "join-room") return submitJoin();
        error = "";
        loading = true;
        try {
            if (mode === "create-room") {
                // In a space, anyone in the space can join (restricted join
                // rule), like the starter rooms createSpace makes; outside one
                // createRoom ignores this and the room stays invite-only.
                const created = await createRoom(
                    input1.trim(),
                    input2.trim(),
                    targetSpaceId,
                    cryptoReady && encrypt,
                    videoRoom,
                    !!targetSpaceId,
                    creators,
                );
                surfaceFollowUp(created.followUp);
                oncreated?.(created.roomId, targetSpaceId);
                setActiveRoom(created.roomId);
            } else {
                const parent = targetSpaceId;
                const created = await createSpace(
                    input1.trim(),
                    input2.trim(),
                    !parent && starterRooms,
                    parent,
                    true,
                );
                surfaceFollowUp(created.followUp);
                oncreated?.(created.roomId, parent);
                if (!parent) {
                    // Switch into the new space; claim it first so the landing
                    // chain doesn't treat a not-yet-synced space as gone.
                    markRoomPendingArrival(created.roomId);
                    setActiveSpace(created.roomId);
                }
            }
            close();
        } catch (e: any) {
            error =
                e?.data?.error ??
                e?.message ??
                t("quickActions.somethingWentWrong");
        } finally {
            loading = false;
        }
    }

    async function submitJoin() {
        if (activeJoin) return;
        error = "";
        const target = parseJoinAddress(input1);
        if (!target) {
            error = t("quickActions.enterARoomAddressRoomServer");
            return;
        }
        const room = previewRoom;
        if (room && alreadyJoined) {
            // Nothing to join: open it.
            landInJoinedRoom(room.roomId, room.isSpace);
            close();
            return;
        }
        resetKnock();
        joinFailed = false;
        const seq = ++joinSeq;
        joinKey = target.address;
        const outcome = await startJoin({
            address: target.address,
            via: target.via,
            label: room ? previewName : target.address,
            avatarMxc: room?.avatarMxc,
            memberCount: room?.memberCount,
            roomId: room?.roomId,
            isSpace: room?.isSpace,
            attached: true,
        });
        // Closed (or reopened) meanwhile: the store took over this join.
        if (
            seq !== joinSeq ||
            outcome.status === "abandoned" ||
            !outcome.attached
        )
            return;
        if (outcome.status === "joined") {
            landInJoinedRoom(outcome.roomId, outcome.isSpace);
            close();
            return;
        }
        error = outcome.message;
        joinFailed = true;
        if (shouldOfferKnock(outcome.error, room?.joinRule))
            knockOffered = true;
    }

    async function submitKnock() {
        error = "";
        loading = true;
        try {
            // A pasted link knocks on the room it names, through its servers.
            const target = parseJoinAddress(input1);
            await knockRoom(
                target?.address ?? input1.trim(),
                knockReason,
                target?.via,
            );
            knockSent = true;
        } catch (e) {
            error = matrixErrorMessage(
                e,
                t("quickActions.couldNotSendTheJoinRequest"),
            );
        } finally {
            loading = false;
        }
    }

    function onKeydown(e: KeyboardEvent) {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (mode === "join-room" && knockSent) close();
            else if (mode === "join-room" && knockOffered) submitKnock();
            else if (mode !== "create-dm") submit();
        }
    }
</script>

<!-- Action buttons -->
{#if !headless}
    <div class="flex flex-col">
        {#if !spaceId && !compact}
            <button
                onclick={() => open("create-dm")}
                class="w-full flex items-center gap-2 pe-2 py-1.5 text-start text-sm text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                style="padding-inline-start: 0.5rem;"
            >
                <svg
                    class="w-4 h-4 flex-shrink-0 opacity-70"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"
                    />
                </svg>
                <span class="flex-1 truncate">{t("quickActions.newDm")}</span>
            </button>
        {/if}
        {#if !compact && (!spaceId || canAddRoomToSpace(spaceId))}
            <button
                onclick={() => open("create-room")}
                class="w-full flex items-center gap-2 pe-2 py-1.5 text-start text-sm text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                style="padding-inline-start: 0.5rem;"
            >
                <svg
                    class="w-4 h-4 flex-shrink-0 opacity-70"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"
                    />
                </svg>
                <span class="flex-1 truncate"
                    >{spaceId
                        ? t("quickActions.createRoomInSpace")
                        : t("quickActions.createNewRoom")}</span
                >
            </button>
        {/if}
        {#if !compact && spaceId && canAddRoomToSpace(spaceId)}
            <button
                onclick={() => open("create-space")}
                class="w-full flex items-center gap-2 pe-2 py-1.5 text-start text-sm text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                style="padding-inline-start: 0.5rem;"
            >
                <svg
                    class="w-4 h-4 flex-shrink-0 opacity-70"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        d="M20 6h-8l-2-2H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-1 8h-3v3h-2v-3h-3v-2h3V9h2v3h3v2z"
                    />
                </svg>
                <span class="flex-1 truncate"
                    >{t("quickActions.createSubspace")}</span
                >
            </button>
        {/if}
        {#if !spaceId}
            <button
                onclick={() => open("create-space")}
                role={compact ? "menuitem" : undefined}
                class="w-full flex items-center gap-2 pe-2 py-1.5 text-start text-sm text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                style="padding-inline-start: 0.5rem;"
            >
                <svg
                    class="w-4 h-4 flex-shrink-0 opacity-70"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"
                    />
                </svg>
                <span class="flex-1 truncate"
                    >{t("quickActions.createNewSpace")}</span
                >
            </button>
            <button
                onclick={() => open("join-room")}
                role={compact ? "menuitem" : undefined}
                class="w-full flex items-center gap-2 pe-2 py-1.5 text-start text-sm text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                style="padding-inline-start: 0.5rem;"
            >
                <svg
                    class="w-4 h-4 flex-shrink-0 opacity-70"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        d="M11 7 9.6 8.4l2.6 2.6H2v2h10.2l-2.6 2.6L11 17l5-5-5-5zm9 12h-8v2h8c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-8v2h8v14z"
                    />
                </svg>
                <span class="flex-1 truncate"
                    >{t("quickActions.joinRoomByAddress")}</span
                >
            </button>
        {/if}
    </div>
{/if}

<!-- Modal -->
<Portal>
    {#if interfaceState.modal === "quick-actions" && mode !== null}
        <ModalDialog
            onClose={close}
            labelledBy="quick-actions-title"
            panelClass="relative bg-zam-background rounded-lg shadow-xl w-full max-w-md mx-4 p-6 flex flex-col gap-4"
            {onKeydown}
        >
            <h2
                id="quick-actions-title"
                class="text-lg font-bold text-zam-textPrimary"
            >
                {#if mode === "create-room"}{targetSpaceName
                        ? t("quickActions.createRoomInNamedSpace", {
                              name: targetSpaceName,
                          })
                        : targetSpaceId
                          ? t("quickActions.createRoomInSpace")
                          : t("quickActions.createARoom")}
                {:else if mode === "create-space"}{isSubspace
                        ? targetSpaceName
                            ? t("quickActions.createSubspaceInNamedSpace", {
                                  name: targetSpaceName,
                              })
                            : t("quickActions.createSubspace")
                        : t("quickActions.createASpace")}
                {:else if mode === "create-dm"}{t(
                        "quickActions.newDirectMessage",
                    )}
                {:else}{t("quickActions.joinARoom")}
                {/if}
            </h2>
            {#if isSubspace}
                <p class="text-xs text-zam-textMuted -mt-2">
                    {t("quickActions.subspaceHint")}
                </p>
            {/if}

            {#if mode === "create-room" || mode === "create-space"}
                <div class="flex flex-col gap-3">
                    <div>
                        <!-- svelte-ignore a11y_label_has_associated_control -->
                        <label
                            class="block text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-1.5"
                        >
                            {isSubspace
                                ? t("quickActions.subspaceName")
                                : mode === "create-space"
                                  ? t("quickActions.spaceName")
                                  : t("quickActions.roomName")}
                        </label>
                        <input
                            bind:value={input1}
                            placeholder={isSubspace
                                ? t("quickActions.mySubspace")
                                : mode === "create-space"
                                  ? t("quickActions.mySpace")
                                  : "my-room"}
                            class="w-full px-3 py-2 bg-zam-backgroundSecondary text-zam-textPrimary placeholder-zam-textMuted rounded border border-zam-divider focus:border-zam-accent focus:outline-none text-sm"
                        />
                    </div>
                    <div>
                        <!-- svelte-ignore a11y_label_has_associated_control -->
                        <label
                            class="block text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-1.5"
                        >
                            {t("common.topic")}
                            <span class="normal-case font-normal"
                                >{t("quickActions.optional")}</span
                            >
                        </label>
                        <input
                            bind:value={input2}
                            placeholder={mode === "create-space"
                                ? t("quickActions.whatSThisSpaceAbout")
                                : t("quickActions.whatSThisRoomAbout")}
                            class="w-full px-3 py-2 bg-zam-backgroundSecondary text-zam-textPrimary placeholder-zam-textMuted rounded border border-zam-divider focus:border-zam-accent focus:outline-none text-sm"
                        />
                    </div>
                    {#if mode === "create-room"}
                        <label class="flex items-start gap-2.5 cursor-pointer">
                            <input
                                type="checkbox"
                                bind:checked={videoRoom}
                                class="mt-0.5 accent-zam-accent"
                            />
                            <span class="text-sm text-zam-textPrimary"
                                >{t("common.videoRoom")}
                                <span class="block text-xs text-zam-textMuted"
                                    >{t(
                                        "quickActions.opensStraightIntoACallMessages",
                                    )}</span
                                ></span
                            >
                        </label>
                    {/if}
                    {#if mode === "create-room"}
                        <details
                            class="rounded border border-zam-divider px-3 py-2"
                        >
                            <summary
                                class="cursor-pointer select-none text-sm text-zam-textPrimary"
                                ><DisclosureArrow />{t(
                                    "quickActions.additionalCreators",
                                )}
                                <span class="text-xs text-zam-textMuted"
                                    >{t("quickActions.optional")}</span
                                ></summary
                            >
                            <div class="mt-2 flex flex-col gap-2">
                                <p class="text-xs text-zam-textMuted">
                                    {t("quickActions.additionalCreatorsHint")}
                                </p>
                                <UserPicker
                                    mode="multi"
                                    bind:selected={creators}
                                    excludeUserIds={[getOwnUserId() ?? ""]}
                                    disabled={loading}
                                />
                            </div>
                        </details>
                    {/if}
                    {#if mode === "create-space" && !targetSpaceId}
                        <label class="flex items-start gap-2.5 cursor-pointer">
                            <input
                                type="checkbox"
                                bind:checked={starterRooms}
                                class="mt-0.5 accent-zam-accent"
                            />
                            <span class="text-sm text-zam-textPrimary"
                                >{t("quickActions.starterRooms")}
                                <span class="block text-xs text-zam-textMuted"
                                    >{t("quickActions.starterRoomsHint")}</span
                                ></span
                            >
                        </label>
                    {/if}
                    {#if mode === "create-room" && cryptoReady}
                        <label class="flex items-start gap-2.5 cursor-pointer">
                            <input
                                type="checkbox"
                                bind:checked={encrypt}
                                class="mt-0.5 accent-zam-accent"
                            />
                            <span class="text-sm text-zam-textPrimary"
                                >{t("quickActions.enableEncryption")}
                                <span class="block text-xs text-zam-textMuted"
                                    >{t(
                                        "quickActions.canTBeTurnedOffLater",
                                    )}</span
                                ></span
                            >
                        </label>
                    {/if}
                </div>
            {:else if mode === "create-dm"}
                <div class="flex flex-col gap-3">
                    <UserPicker
                        mode="single"
                        autofocus
                        disabled={loading}
                        onpick={startDm}
                        placeholder={t("quickActions.findSomeoneToMessage")}
                    />
                    {#if cryptoReady}
                        <label class="flex items-start gap-2.5 cursor-pointer">
                            <input
                                type="checkbox"
                                bind:checked={encrypt}
                                class="mt-0.5 accent-zam-accent"
                            />
                            <span class="text-sm text-zam-textPrimary"
                                >{t("quickActions.encryptThisDm")}
                                <span class="block text-xs text-zam-textMuted"
                                    >{t(
                                        "quickActions.canTBeTurnedOffLater",
                                    )}</span
                                ></span
                            >
                        </label>
                    {/if}
                    {#if notice}
                        <div
                            class="rounded bg-zam-warning/10 border border-zam-warning/30 px-3 py-2 space-y-2"
                        >
                            <p class="text-xs text-zam-warning">
                                {notice}
                            </p>
                            <button
                                onclick={openNoticeRoom}
                                class="px-3 py-1.5 bg-zam-messageHover text-zam-textPrimary rounded text-xs"
                                >{t("quickActions.openTheDm")}</button
                            >
                        </div>
                    {/if}
                </div>
            {:else}
                <div class="flex flex-col gap-3">
                    <div>
                        <!-- svelte-ignore a11y_label_has_associated_control -->
                        <label
                            class="block text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-1.5"
                            >{t("quickActions.roomAddressOrId")}</label
                        >
                        <input
                            bind:value={input1}
                            oninput={() => {
                                resetKnock();
                                error = "";
                                joinFailed = false;
                                schedulePreview();
                            }}
                            disabled={!!activeJoin}
                            placeholder={t("quickActions.roomServerCom")}
                            class="w-full px-3 py-2 bg-zam-backgroundSecondary text-zam-textPrimary placeholder-zam-textMuted rounded border border-zam-divider focus:border-zam-accent focus:outline-none text-sm disabled:opacity-60"
                        />
                    </div>
                    {#if preview}
                        {#if preview.lookup === null}
                            <p class="text-sm text-zam-textMuted">
                                {t("joins.lookingUp")}
                            </p>
                        {:else if preview.lookup.kind === "notFound"}
                            <p class="text-sm text-zam-textMuted">
                                {t("joins.notFound")}
                            </p>
                        {:else if previewRoom}
                            <div
                                class="flex items-start gap-3 rounded border border-zam-divider bg-zam-backgroundSecondary p-3"
                            >
                                <Avatar
                                    src={mxcToHttp(previewRoom.avatarMxc, 64)}
                                    name={previewName}
                                    id={previewRoom.roomId}
                                    size={40}
                                    rounded="xl"
                                />
                                <div class="flex-1 min-w-0">
                                    <div class="flex items-center gap-2">
                                        <span
                                            class="text-sm font-semibold text-zam-textPrimary truncate"
                                            >{previewName}</span
                                        >
                                        {#if previewRoom.isSpace}
                                            <span
                                                class="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-zam-backgroundTertiary text-zam-textMuted flex-shrink-0"
                                                >{t("joins.space")}</span
                                            >
                                        {/if}
                                    </div>
                                    {#if previewRoom.memberCount !== null}
                                        <p class="text-xs text-zam-textMuted">
                                            {t("joins.memberCount", {
                                                count: previewRoom.memberCount,
                                                formatted: previewCount,
                                            })}
                                        </p>
                                    {/if}
                                    {#if previewRoom.topic}
                                        <p
                                            class="mt-1 text-xs text-zam-textSecondary line-clamp-2 break-words"
                                        >
                                            {previewRoom.topic}
                                        </p>
                                    {/if}
                                </div>
                            </div>
                            {#if alreadyJoined}
                                <p class="text-sm text-zam-textSecondary">
                                    {t("joins.alreadyJoined")}
                                </p>
                            {:else if speedHint === "slow"}
                                <p class="text-xs text-zam-warning">
                                    {t("joins.hintSlow", {
                                        name: previewName,
                                        count: previewCount,
                                    })}
                                </p>
                            {:else if speedHint === "maybe"}
                                <p class="text-xs text-zam-warning">
                                    {t("joins.hintMaybe")}
                                </p>
                            {/if}
                        {/if}
                    {/if}
                    {#if activeJoin}
                        <div class="flex flex-col gap-1">
                            <p
                                class="flex items-center gap-2 text-sm text-zam-textPrimary"
                            >
                                <span
                                    class="w-3.5 h-3.5 flex-shrink-0 border-2 border-zam-accent border-t-transparent rounded-full animate-spin"
                                    aria-hidden="true"
                                ></span>
                                <!-- Only the phase is announced; the timer
                                     ticks outside the live region. -->
                                <span aria-live="polite"
                                    >{activeJoin.phase === "loading"
                                        ? t("joins.phaseLoading")
                                        : t("joins.phaseJoining")}</span
                                >
                                <span class="tabular-nums text-zam-textMuted"
                                    >{formatElapsed(
                                        joinsState.now - activeJoin.startedAt,
                                    )}</span
                                >
                            </p>
                            <p class="text-xs text-zam-textMuted">
                                {t("joins.closeHint")}
                            </p>
                        </div>
                    {/if}
                    {#if knockSent}
                        <p class="text-sm text-zam-textSecondary">
                            {t("quickActions.requestSentYouLlBeAble")}
                        </p>
                    {:else if knockOffered}
                        <div>
                            <p class="text-sm text-zam-textMuted mb-1.5">
                                {t("quickActions.youCanTJoinThisRoom")}
                            </p>
                            <input
                                bind:value={knockReason}
                                placeholder={t("common.reasonOptional")}
                                class="w-full px-3 py-2 bg-zam-backgroundSecondary text-zam-textPrimary placeholder-zam-textMuted rounded border border-zam-divider focus:border-zam-accent focus:outline-none text-sm"
                            />
                        </div>
                    {/if}
                </div>
            {/if}

            {#if error}
                <p class="text-sm text-zam-danger" role="alert">{error}</p>
            {/if}

            <div class="flex justify-end gap-2 mt-1">
                <!-- Mid-join this only closes the dialog: the server can't be
                     told to stop a join, so it carries on in the room list. -->
                <button
                    onclick={close}
                    disabled={loading}
                    class="px-4 py-2 rounded text-sm font-medium text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors disabled:opacity-50"
                    >{mode === "join-room" && knockSent
                        ? t("common.close")
                        : mode === "join-room" && activeJoin
                          ? t("joins.continueInBackground")
                          : t("common.cancel")}</button
                >
                {#if mode === "join-room" && knockSent}
                    <!-- Request already sent; nothing left to submit -->
                {:else if mode === "join-room" && knockOffered}
                    <button
                        onclick={submitKnock}
                        disabled={loading || !input1.trim()}
                        class="px-4 py-2 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                        {#if loading}
                            <div
                                class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                            ></div>
                        {/if}
                        {t("quickActions.requestToJoin")}
                    </button>
                {:else if mode !== "create-dm"}
                    <button
                        onclick={submit}
                        disabled={loading || !!activeJoin || !input1.trim()}
                        class="px-4 py-2 rounded text-sm font-semibold bg-zam-accent hover:bg-zam-accentHover text-white transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                        {#if loading}
                            <div
                                class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                            ></div>
                        {/if}
                        {#if mode === "create-room"}{t("quickActions.create")}
                        {:else if mode === "create-space"}{t(
                                "quickActions.create",
                            )}
                        {:else if alreadyJoined}{t("joins.open")}
                        {:else if joinFailed}{t("joins.tryAgain")}
                        {:else}{t("common.join")}
                        {/if}
                    </button>
                {/if}
            </div>
        </ModalDialog>
    {/if}
</Portal>
