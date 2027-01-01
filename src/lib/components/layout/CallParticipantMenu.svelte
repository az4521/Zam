<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import {
        isUserIgnored,
        setUserIgnored,
    } from "$lib/stores/softIgnore.svelte";
    import { t } from "$lib/i18n";
    import type { Room } from "matrix-js-sdk";
    import Portal from "$lib/components/ui/Portal.svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import { auth } from "$lib/stores/auth.svelte";
    import {
        roomsState,
        setActiveRoom,
        openDraftDm,
    } from "$lib/stores/rooms.svelte";
    import { showChatView } from "$lib/stores/interface.svelte";
    import { hostBridge } from "$lib/plugins/hostBridge";
    import {
        getMyPowerRank,
        getUserPowerRank,
        getRoomPowerLevels,
        getMemberName,
        kickUser,
        banUser,
        disconnectFromVoice,
        canDisconnectFromVoiceInRoom,
        createDirectMessage,
        hasExistingDirectMessage,
        retryRoomFollowUp,
        getRoom,
        setVoiceInputDevice,
        setVoiceOutputDevice,
        participantHasShareAudio,
        participantFiltersOwnNoise,
    } from "$lib/matrix/client";
    import type { RoomFollowUp } from "$lib/utils/roomCreationOutcome";
    import { voiceDenoiseSupported } from "$lib/audio/voiceDenoiser";
    import { MAX_PARTICIPANT_VOLUME } from "$lib/utils/participantAudio";
    import { menuGates } from "$lib/utils/callMenu";
    import {
        shouldEncryptNewDm,
        shouldWarnPlaintextDmReuse,
        PLAINTEXT_DM_REUSE_WARNING,
    } from "$lib/utils/roomEncryption";
    import {
        settingsState,
        setAudioInputDeviceId,
        setAudioOutputDeviceId,
    } from "$lib/stores/settings.svelte";
    import { isCryptoAvailable, isRoomEncrypted } from "$lib/matrix/crypto";
    import {
        setUserVolume,
        setUserShareVolume,
        setUserSoundVolume,
        setUserLocalMute,
        setUserShareMute,
        setUserDenoise,
        participantAudioFor,
        setUserVideoHidden,
    } from "$lib/stores/voiceCall.svelte";
    import { openProfileCard } from "$lib/stores/profileCard.svelte";
    import {
        isUserBlocked,
        blockUser,
        unblockUser,
    } from "$lib/stores/ignoredUsers.svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import { matrixErrorMessage } from "$lib/utils/knock";
    import { focusTrap } from "$lib/actions/focusTrap";
    import { placeMenu } from "$lib/actions/placeMenu";
    import { dismissOnOutsidePointer } from "$lib/actions/dismissOnOutsidePointer";
    import { Circle, ChevronRight } from "lucide-svelte";
    import { listMediaDevices } from "$lib/audio/devices";
    import { toDeviceOptions } from "$lib/utils/audioDevices";
    import {
        toggleSubmenu,
        activeDeviceLabel,
        type SubmenuSection,
    } from "$lib/utils/callMenuSubmenu";
    import { tick } from "svelte";

    interface Props {
        room: Room;
        userId: string;
        x: number;
        y: number;
        touch?: boolean;
        onClose: () => void;
    }
    let { room, userId, x, y, touch = false, onClose }: Props = $props();

    const isSelf = $derived(userId === auth.userId);

    // Live SDK objects mutate in place — depend on the tick so power-level and
    // membership changes re-derive while the menu is open.
    const name = $derived(
        (void roomsState.roomsTick, getMemberName(room, userId)),
    );
    const gates = $derived.by(() => {
        void roomsState.roomsTick;
        const member = room.getMember(userId);
        // A stale RTC membership can outlive the room membership. A *missing*
        // member means "cannot act", not "level 0" — otherwise we'd offer an
        // admin Kick/Ban entries that only fail server-side. Mirrors
        // UserProfileCard's `!!member` guard; `menuGates` has no such concept,
        // so the check belongs here at the call site.
        if (!member)
            return { canKick: false, canBan: false, canDisconnect: false };
        const pl = getRoomPowerLevels(room);
        return {
            ...menuGates({
                isSelf,
                myLevel: getMyPowerRank(room),
                targetLevel: getUserPowerRank(room, userId),
                kickLevel: pl.kick,
                banLevel: pl.ban,
            }),
            canDisconnect: canDisconnectFromVoiceInRoom(room, userId),
        };
    });
    const audio = $derived(participantAudioFor(userId));
    // Read when the menu opens (or is retargeted): a second slider only
    // matters while they are sharing sound.
    const sharesAudio = $derived(participantHasShareAudio(userId));
    const filtersOwnNoise = $derived(participantFiltersOwnNoise(userId));
    const canDenoise = voiceDenoiseSupported();
    const blocked = $derived(isUserBlocked(userId));
    const ignored = $derived(isUserIgnored(userId));

    // Device enumeration for self audio device switching.
    let mics = $state<{ id: string; label: string }[]>([]);
    let speakers = $state<{ id: string; label: string }[]>([]);
    let openSection = $state<SubmenuSection | null>(null);

    async function loadDevices(): Promise<void> {
        const all = await listMediaDevices();
        mics = toDeviceOptions(all, "audioinput");
        speakers = toDeviceOptions(all, "audiooutput");
    }
    $effect(() => {
        if (isSelf) void loadDevices();
    });

    function pickMic(id: string | null): void {
        setAudioInputDeviceId(id);
        void setVoiceInputDevice(id);
    }
    function pickSpeaker(id: string | null): void {
        setAudioOutputDeviceId(id);
        setVoiceOutputDevice(id);
    }

    // Keyboard navigation helpers for the accordion.
    function getMenuRoot(target: HTMLElement): HTMLElement | null {
        return (
            target.closest("[data-call-menu-root]") || target.closest(".fixed")
        );
    }

    async function handleParentKeydown(
        e: KeyboardEvent,
        section: SubmenuSection,
    ): Promise<void> {
        const key = e.key;
        if (key === "ArrowRight" || key === "ArrowDown") {
            e.preventDefault();
            // Capture the row element BEFORE awaiting: e.currentTarget is null
            // once dispatch finishes, so reading it after `tick()` would throw
            // and the focus-into-submenu would silently never happen.
            const rowEl = e.currentTarget as HTMLElement;
            openSection = section;
            await tick();
            const root = getMenuRoot(rowEl);
            if (root) {
                const first = root.querySelector<HTMLElement>(
                    `[data-submenu-device="${section}"]`,
                );
                first?.focus();
            }
        } else if (key === "ArrowLeft") {
            e.preventDefault();
            openSection = null;
        }
    }

    async function handleDeviceKeydown(
        e: KeyboardEvent,
        section: SubmenuSection,
    ): Promise<void> {
        const key = e.key;
        const root = getMenuRoot(e.currentTarget as HTMLElement);
        if (!root) return;

        if (key === "ArrowDown" || key === "ArrowUp") {
            e.preventDefault();
            const devices = Array.from(
                root.querySelectorAll<HTMLElement>(
                    `[data-submenu-device="${section}"]`,
                ),
            );
            const current = devices.indexOf(e.currentTarget as HTMLElement);
            if (current === -1) return;
            const next =
                key === "ArrowDown"
                    ? Math.min(current + 1, devices.length - 1)
                    : Math.max(current - 1, 0);
            devices[next]?.focus();
        } else if (key === "ArrowLeft") {
            e.preventDefault();
            openSection = null;
            await tick();
            const parent = root.querySelector<HTMLElement>(
                `[data-submenu-parent="${section}"]`,
            );
            parent?.focus();
        }
    }

    // Which act() is in flight, so the menu can disable itself and say so —
    // same idiom as UserProfileCard's `pending`. The menu only closes once the
    // action settles, and creating a DM now waits for the new room to reach the
    // SDK store (up to 15s), so an unguarded second click would run the action
    // twice: two concurrent createDirectMessage calls can both miss the
    // existing-DM check and leave the user with two DM rooms for one contact.
    type MenuAction =
        "message" | "ignore" | "block" | "kick" | "ban" | "disconnect";
    let pending = $state<MenuAction | null>(null);
    // Which moderation action is armed for confirmation — mirrors
    // UserProfileCard's `confirming` flow (UX-07).
    let confirming = $state<"kick" | "ban" | "disconnect" | null>(null);

    // Reset confirming state when the open menu is retargeted to a different
    // participant (the host can swap userId without remounting), so an armed
    // Kick/Ban never carries over to someone else.
    $effect(() => {
        void userId;
        confirming = null;
    });

    // `fallback` may be a thunk so it can read live derived state (e.g. `name`)
    // at failure time rather than capturing it when the handler is built.
    function act(
        id: MenuAction,
        fn: () => Promise<unknown>,
        fallback: string | (() => string),
    ) {
        return async () => {
            // Belt-and-braces with the disabled attribute: this closes the
            // window before Svelte has flushed `pending` to the DOM.
            if (pending !== null) return;
            pending = id;
            try {
                await fn();
            } catch (err) {
                const msg =
                    typeof fallback === "function" ? fallback() : fallback;
                showErrorToast(matrixErrorMessage(err, msg));
            } finally {
                pending = null;
                onClose();
            }
        };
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

    // Open the card BEFORE closing the menu: openProfileCard() measures the
    // anchor's rect, and onClose() unmounts this menu (and its Portal), which
    // would detach the anchor and zero the rect. Ordering is safe because our
    // onClose releases the slot with clearModalIfOwner (a stale-token no-op once
    // the card owns the modal), so it can't shut the freshly-opened card.
    const onProfile = (e: MouseEvent) => {
        const anchor = e.currentTarget as HTMLElement;
        openProfileCard(userId, anchor);
        onClose();
    };
    const onMessage = act(
        "message",
        async () => {
            const wantEncrypted = shouldEncryptNewDm({
                cryptoReady: isCryptoAvailable(),
                setting: settingsState.encryptNewDms,
            });
            // No DM yet: open a draft, created on its first message, rather
            // than inviting someone the user may only have meant to look at.
            if (!hasExistingDirectMessage(userId)) {
                openDraftDm(userId, wantEncrypted);
                return;
            }
            const { roomId, followUp } = await createDirectMessage(
                userId,
                wantEncrypted,
            );
            surfaceFollowUp(followUp);
            if (
                shouldWarnPlaintextDmReuse({
                    followUpStatus: followUp.status,
                    wantEncrypted,
                    roomEncrypted: isRoomEncrypted(getRoom(roomId)),
                })
            ) {
                showErrorToast(PLAINTEXT_DM_REUSE_WARNING);
            }
            setActiveRoom(roomId);
        },
        t("callParticipantMenu.couldNotOpenADirectMessage"),
    );
    const onToggleIgnore = act(
        "ignore",
        async () => setUserIgnored(userId, !ignored),
        t("ignoredUsers.failed"),
    );
    const onToggleBlock = act(
        "block",
        async () => (blocked ? unblockUser(userId) : blockUser(userId)),
        "Could not update the block list",
    );
    // Kick and ban use two-step confirmation: first click arms `confirming`,
    // second click runs the action. Arming one clears the other.
    async function onKick() {
        if (confirming !== "kick") {
            confirming = "kick";
            return;
        }
        await act(
            "kick",
            () => kickUser(room.roomId, userId),
            () => t("callParticipantMenu.couldNotKick", { name }),
        )();
    }
    // Removes them from this voice call only; the room membership stays.
    async function onDisconnect() {
        if (confirming !== "disconnect") {
            confirming = "disconnect";
            return;
        }
        await act(
            "disconnect",
            () => disconnectFromVoice(room.roomId, userId),
            () => t("callParticipantMenu.couldNotDisconnect", { name }),
        )();
    }
    async function onBan() {
        if (confirming !== "ban") {
            confirming = "ban";
            return;
        }
        await act(
            "ban",
            () => banUser(room.roomId, userId),
            () => t("callParticipantMenu.couldNotBan", { name }),
        )();
    }
    const onMention = () => {
        const ctx = { roomId: room.roomId, userId };
        hostBridge.pendingMention = ctx;
        setActiveRoom(room.roomId);
        showChatView();
        // If a composer for this room is already mounted (menu opened from the room
        // list while its chat is showing), insert immediately; the handler clears
        // the queue on success and self-guards on roomId, so this never double-inserts.
        hostBridge.insertMention?.(ctx);
        onClose();
    };
</script>

{#snippet menuItems()}
    <button
        onclick={onProfile}
        class="w-full text-start px-3 py-1.5 text-sm text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors"
        >{t("callParticipantMenu.profile")}</button
    >
    {#if isSelf}
        <div class="w-full h-px bg-zam-divider my-1"></div>

        <!-- Input (Microphone) accordion -->
        <button
            onclick={() => (openSection = toggleSubmenu(openSection, "input"))}
            onmouseenter={touch ? undefined : () => (openSection = "input")}
            onkeydown={(e) => handleParentKeydown(e, "input")}
            aria-expanded={openSection === "input"}
            data-submenu-parent="input"
            class="w-full text-start px-3 py-1.5 text-sm text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors flex items-center gap-2"
        >
            <ChevronRight
                size={14}
                class="transition-transform flex-shrink-0 {openSection ===
                'input'
                    ? 'rotate-90'
                    : 'mirror:-scale-x-100'}"
            />
            <span class="flex-shrink-0">{t("callParticipantMenu.input")}</span>
            <span class="text-xs text-zam-textMuted truncate ms-auto">
                {activeDeviceLabel(mics, settingsState.audioInputDeviceId)}
            </span>
        </button>
        {#if openSection === "input"}
            <button
                onclick={() => pickMic(null)}
                onkeydown={(e) => handleDeviceKeydown(e, "input")}
                aria-pressed={!settingsState.audioInputDeviceId}
                data-submenu-device="input"
                class="w-full text-start px-3 py-1.5 text-sm text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors flex items-center gap-2 ps-6"
            >
                <span class="w-3 flex items-center justify-center">
                    {#if !settingsState.audioInputDeviceId}<Circle
                            size={8}
                            fill="currentColor"
                        />{/if}
                </span>
                {t("common.default")}
            </button>
            {#each mics as m (m.id)}
                <button
                    onclick={() => pickMic(m.id)}
                    onkeydown={(e) => handleDeviceKeydown(e, "input")}
                    aria-pressed={settingsState.audioInputDeviceId === m.id}
                    data-submenu-device="input"
                    class="w-full text-start px-3 py-1.5 text-sm text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors flex items-center gap-2 ps-6"
                >
                    <span class="w-3 flex items-center justify-center">
                        {#if settingsState.audioInputDeviceId === m.id}<Circle
                                size={8}
                                fill="currentColor"
                            />{/if}
                    </span>
                    <span class="truncate">{m.label}</span>
                </button>
            {/each}
        {/if}

        <div class="w-full h-px bg-zam-divider my-1"></div>

        <!-- Output (Speaker) accordion -->
        <button
            onclick={() => (openSection = toggleSubmenu(openSection, "output"))}
            onmouseenter={touch ? undefined : () => (openSection = "output")}
            onkeydown={(e) => handleParentKeydown(e, "output")}
            aria-expanded={openSection === "output"}
            data-submenu-parent="output"
            class="w-full text-start px-3 py-1.5 text-sm text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors flex items-center gap-2"
        >
            <ChevronRight
                size={14}
                class="transition-transform flex-shrink-0 {openSection ===
                'output'
                    ? 'rotate-90'
                    : 'mirror:-scale-x-100'}"
            />
            <span class="flex-shrink-0">{t("callParticipantMenu.output")}</span>
            <span class="text-xs text-zam-textMuted truncate ms-auto">
                {activeDeviceLabel(speakers, settingsState.audioOutputDeviceId)}
            </span>
        </button>
        {#if openSection === "output"}
            <button
                onclick={() => pickSpeaker(null)}
                onkeydown={(e) => handleDeviceKeydown(e, "output")}
                aria-pressed={!settingsState.audioOutputDeviceId}
                data-submenu-device="output"
                class="w-full text-start px-3 py-1.5 text-sm text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors flex items-center gap-2 ps-6"
            >
                <span class="w-3 flex items-center justify-center">
                    {#if !settingsState.audioOutputDeviceId}<Circle
                            size={8}
                            fill="currentColor"
                        />{/if}
                </span>
                {t("common.default")}
            </button>
            {#each speakers as s (s.id)}
                <button
                    onclick={() => pickSpeaker(s.id)}
                    onkeydown={(e) => handleDeviceKeydown(e, "output")}
                    aria-pressed={settingsState.audioOutputDeviceId === s.id}
                    data-submenu-device="output"
                    class="w-full text-start px-3 py-1.5 text-sm text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors flex items-center gap-2 ps-6"
                >
                    <span class="w-3 flex items-center justify-center">
                        {#if settingsState.audioOutputDeviceId === s.id}<Circle
                                size={8}
                                fill="currentColor"
                            />{/if}
                    </span>
                    <span class="truncate">{s.label}</span>
                </button>
            {/each}
        {/if}
    {/if}
    {#if !isSelf}
        <button
            onclick={onMessage}
            disabled={pending !== null}
            class="w-full text-start px-3 py-1.5 text-sm text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors disabled:opacity-50"
            >{pending === "message"
                ? t("callParticipantMenu.opening")
                : t("callParticipantMenu.message")}</button
        >
        <button
            onclick={onMention}
            class="w-full text-start px-3 py-1.5 text-sm text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors"
            >{t("callParticipantMenu.mention")}</button
        >

        <div class="w-full h-px bg-zam-divider my-1"></div>

        <div class="px-3 py-1.5">
            <div class="flex items-center justify-between gap-2">
                <label
                    for="user-volume-{userId}"
                    class="text-xs text-zam-textMuted uppercase font-semibold tracking-wide"
                >
                    {t("callParticipantMenu.userVolume")}
                </label>
                <span
                    class="text-xs text-zam-textMuted tabular-nums flex-shrink-0"
                >
                    {Math.round(audio.volume * 100)}%
                </span>
            </div>
            <input
                id="user-volume-{userId}"
                type="range"
                min="0"
                max={MAX_PARTICIPANT_VOLUME * 100}
                step="1"
                list="user-volume-ticks-{userId}"
                value={Math.round(audio.volume * 100)}
                oninput={(e) =>
                    setUserVolume(userId, e.currentTarget.valueAsNumber / 100)}
                class="w-full mt-1.5 accent-zam-accent"
            />
            <datalist id="user-volume-ticks-{userId}">
                <option value="100"></option>
            </datalist>
        </div>
        <div class="px-3 py-1.5">
            <div class="flex items-center justify-between gap-2">
                <label
                    for="user-sound-volume-{userId}"
                    class="text-xs text-zam-textMuted uppercase font-semibold tracking-wide"
                >
                    {t("callParticipantMenu.soundboardVolume")}
                </label>
                <span
                    class="text-xs text-zam-textMuted tabular-nums flex-shrink-0"
                >
                    {Math.round(audio.soundVolume * 100)}%
                </span>
            </div>
            <input
                id="user-sound-volume-{userId}"
                type="range"
                min="0"
                max={MAX_PARTICIPANT_VOLUME * 100}
                step="1"
                list="user-volume-ticks-{userId}"
                value={Math.round(audio.soundVolume * 100)}
                oninput={(e) =>
                    setUserSoundVolume(
                        userId,
                        e.currentTarget.valueAsNumber / 100,
                    )}
                class="w-full mt-1.5 accent-zam-accent"
            />
        </div>
        {#if sharesAudio}
            <div class="px-3 py-1.5">
                <div class="flex items-center justify-between gap-2">
                    <label
                        for="user-share-volume-{userId}"
                        class="text-xs text-zam-textMuted uppercase font-semibold tracking-wide"
                    >
                        {t("callParticipantMenu.shareVolume")}
                    </label>
                    <span
                        class="text-xs text-zam-textMuted tabular-nums flex-shrink-0"
                    >
                        {Math.round(audio.shareVolume * 100)}%
                    </span>
                </div>
                <input
                    id="user-share-volume-{userId}"
                    type="range"
                    min="0"
                    max={MAX_PARTICIPANT_VOLUME * 100}
                    step="1"
                    list="user-volume-ticks-{userId}"
                    value={Math.round(audio.shareVolume * 100)}
                    oninput={(e) =>
                        setUserShareVolume(
                            userId,
                            e.currentTarget.valueAsNumber / 100,
                        )}
                    class="w-full mt-1.5 accent-zam-accent"
                />
            </div>
        {/if}
        <button
            onclick={() => setUserLocalMute(userId, !audio.muted)}
            aria-pressed={audio.muted}
            class="w-full text-start px-3 py-1.5 text-sm text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors flex items-center gap-2"
        >
            <span class="w-3 flex items-center justify-center">
                {#if audio.muted}<Circle size={8} fill="currentColor" />{/if}
            </span>
            {t("common.mute")}
        </button>
        {#if sharesAudio}
            <button
                onclick={() => setUserShareMute(userId, !audio.shareMuted)}
                aria-pressed={audio.shareMuted}
                class="w-full text-start px-3 py-1.5 text-sm text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors flex items-center gap-2"
            >
                <span class="w-3 flex items-center justify-center">
                    {#if audio.shareMuted}<Circle
                            size={8}
                            fill="currentColor"
                        />{/if}
                </span>
                {t("callParticipantMenu.muteShare")}
            </button>
        {/if}
        {#if canDenoise}
            <button
                onclick={() => setUserDenoise(userId, !audio.denoise)}
                aria-pressed={audio.denoise === true}
                class="w-full text-start px-3 py-1.5 text-sm text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors flex items-center gap-2"
            >
                <span class="w-3 flex items-center justify-center">
                    {#if audio.denoise}<Circle
                            size={8}
                            fill="currentColor"
                        />{/if}
                </span>
                <span class="min-w-0">
                    {t("callParticipantMenu.suppressNoise")}
                    {#if filtersOwnNoise}
                        <span class="block text-xs text-zam-textMuted"
                            >{t(
                                "callParticipantMenu.noiseAlreadyFiltered",
                            )}</span
                        >
                    {/if}
                </span>
            </button>
        {/if}
        <button
            onclick={() => setUserVideoHidden(userId, !audio.videoHidden)}
            aria-pressed={audio.videoHidden}
            class="w-full text-start px-3 py-1.5 text-sm text-zam-textSecondary hover:bg-hover hover:text-zam-textPrimary transition-colors flex items-center gap-2"
        >
            <span class="w-3 flex items-center justify-center">
                {#if audio.videoHidden}<Circle
                        size={8}
                        fill="currentColor"
                    />{/if}
            </span>
            {t("callParticipantMenu.hideVideo")}
        </button>

        <div class="w-full h-px bg-zam-divider my-1"></div>

        <button
            onclick={onToggleIgnore}
            disabled={pending !== null}
            title={t("ignoredUsers.ignoreHint")}
            class="w-full text-start px-3 py-1.5 text-sm text-zam-textPrimary hover:bg-hover transition-colors disabled:opacity-50"
            >{pending === "ignore"
                ? t("common.saving")
                : ignored
                  ? t("common.stopIgnoring")
                  : t("common.ignore")}</button
        >
        <button
            onclick={onToggleBlock}
            title={t("ignoredUsers.blockHint")}
            disabled={pending !== null}
            class="w-full text-start px-3 py-1.5 text-sm text-zam-danger hover:bg-hover transition-colors disabled:opacity-50"
            >{pending === "block"
                ? t("common.saving")
                : blocked
                  ? t("common.unblock")
                  : t("common.block")}</button
        >

        {#if gates.canDisconnect || gates.canKick || gates.canBan}
            <div class="w-full h-px bg-zam-divider my-1"></div>
        {/if}
        {#if gates.canDisconnect}
            <button
                onclick={onDisconnect}
                disabled={pending !== null}
                class="w-full text-start px-3 py-1.5 text-sm text-zam-danger hover:bg-hover transition-colors truncate disabled:opacity-50"
                >{@html renderPlainTextWithTwemoji(
                    pending === "disconnect"
                        ? t("callParticipantMenu.disconnecting")
                        : confirming === "disconnect"
                          ? t("callParticipantMenu.confirmDisconnect", { name })
                          : t("callParticipantMenu.disconnectFromVoice"),
                )}</button
            >
        {/if}
        {#if gates.canKick}
            <button
                onclick={onKick}
                disabled={pending !== null}
                class="w-full text-start px-3 py-1.5 text-sm text-zam-danger hover:bg-hover transition-colors truncate disabled:opacity-50"
                >{@html renderPlainTextWithTwemoji(
                    pending === "kick"
                        ? t("callParticipantMenu.kicking")
                        : confirming === "kick"
                          ? t("callParticipantMenu.confirmKick", { name })
                          : t("callParticipantMenu.kickFromRoom", { name }),
                )}</button
            >
        {/if}
        {#if gates.canBan}
            <button
                onclick={onBan}
                disabled={pending !== null}
                class="w-full text-start px-3 py-1.5 text-sm text-zam-danger hover:bg-hover transition-colors truncate disabled:opacity-50"
                >{@html renderPlainTextWithTwemoji(
                    pending === "ban"
                        ? t("callParticipantMenu.banning")
                        : confirming === "ban"
                          ? t("callParticipantMenu.confirmBan", { name })
                          : t("callParticipantMenu.ban", { name }),
                )}</button
            >
        {/if}
    {/if}
{/snippet}

<Portal>
    {#if touch}
        <BottomSheet {onClose}>
            {@render menuItems()}
        </BottomSheet>
    {:else}
        <div
            use:placeMenu={{ x, y }}
            use:focusTrap={{ onEscape: onClose }}
            use:dismissOnOutsidePointer={{ onDismiss: onClose }}
            data-call-menu-root
            class="fixed z-50 bg-zam-backgroundTertiary border border-zam-divider rounded-lg shadow-xl py-1 min-w-44 max-w-56 overflow-y-auto"
        >
            {@render menuItems()}
        </div>
    {/if}
</Portal>
