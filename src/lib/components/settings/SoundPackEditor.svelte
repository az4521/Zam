<script lang="ts">
    import ConfirmDialog from "$lib/components/ui/ConfirmDialog.svelte";
    import Select from "$lib/components/ui/Select.svelte";
    import { t } from "$lib/i18n";
    import type { Room } from "matrix-js-sdk";
    import { untrack } from "svelte";
    import { Play, X } from "lucide-svelte";
    import EmojiPicker from "$lib/components/ui/EmojiPicker.svelte";
    import SoundEmojiGlyph from "$lib/components/ui/SoundEmojiGlyph.svelte";
    import {
        USER_SOUND_PACK_NAME,
        addRoomSound,
        addUserSound,
        audioDuration,
        canEditRoomSounds,
        deleteRoomSoundPack,
        encodeSoundForUpload,
        getManageableSoundPacks,
        getUserSounds,
        importSoundsToUserPack,
        normalizedSoundFile,
        removeRoomSound,
        removeUserSound,
        renameRoomSound,
        renameUserSound,
        replaceSoundFiles,
        setSoundPackGlobal,
        uploadSoundFile,
    } from "$lib/matrix/soundboard";
    import { captureClient, ownedClient } from "$lib/matrix/runtime";
    import { fetchMediaBytes, mxcToHttp } from "$lib/matrix/media";
    import { decodeSoundFile } from "$lib/audio/soundEncode";
    import {
        needsReencode,
        type SoundFileReplacement,
    } from "$lib/utils/soundVolume";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { showErrorToast, showToast } from "$lib/stores/toasts.svelte";
    import RenameInline from "$lib/components/ui/RenameInline.svelte";
    import PackUploadForm from "$lib/components/ui/PackUploadForm.svelte";
    import {
        MAX_SOUND_BYTES,
        MAX_SOUND_SECONDS,
        isValidSoundName,
        normalizeSoundEmoji,
        normalizeSoundName,
        soundFileProblem,
        soundNameFromText,
        type Sound,
        type SoundPack,
    } from "$lib/utils/soundboard";

    interface Props {
        /** A room or space to edit the packs of; the user's own pack when
         *  absent. */
        room?: Room;
    }
    let { room }: Props = $props();

    let packs = $state<SoundPack[]>([]);
    let selectedKey = $state("");
    let newPackName = $state("");
    let uploading = $state(false);
    let pending = $state<string | null>(null);
    let error = $state("");
    let notice = $state("");

    // The emoji for the picked sound, chosen beside the name.
    let stagedEmoji = $state("");
    let stagedPicker = $state(false);

    // The sound whose emoji picker is open, as `soundKey(pack, sound)`.
    let emojiEditKey = $state<string | null>(null);
    // The sound whose name is being edited, as `soundKey(pack, sound)`.
    let renamingKey = $state<string | null>(null);

    const canCreate = $derived(room ? canEditRoomSounds(room) : true);
    const editablePacks = $derived(packs.filter((pack) => pack.editable));
    const canAdd = $derived(!room || canCreate || editablePacks.length > 0);
    // The pack a new sound goes into: the chosen one, or the name typed for a
    // new pack.
    const targetKey = $derived(
        selectedKey === "__new" ? newPackName.trim() : selectedKey,
    );
    const extraError = $derived(
        room && !targetKey ? t("soundboard.enterAPackName") : "",
    );
    const takenNames = $derived(
        (room
            ? packs.find((pack) => pack.stateKey === selectedKey)?.sounds
            : packs[0]?.sounds
        )?.map((sound) => sound.name) ?? [],
    );

    function load() {
        packs = room
            ? getManageableSoundPacks(room)
            : [
                  {
                      id: "user",
                      name: USER_SOUND_PACK_NAME,
                      editable: true,
                      sounds: getUserSounds(),
                  },
              ];
        if (
            room &&
            selectedKey !== "__new" &&
            !editablePacks.some((pack) => pack.stateKey === selectedKey)
        ) {
            selectedKey = editablePacks[0]?.stateKey ?? "__new";
        }
    }

    $effect(() => {
        void room;
        void roomsState.roomsTick;
        // load() reads what it writes; keep that out of the effect's deps.
        untrack(() => load());
    });

    /** Checks a picked file against the sound limits, so a problem shows when
     *  the file is picked rather than after the upload. A file over the upload
     *  size is accepted when it decodes: it is re-encoded to fit on upload. */
    async function checkSoundFile(file: File): Promise<string | null> {
        const problem = soundFileProblem(file);
        if (problem === "notAudio") return t("soundboard.notAudio");
        const duration = await audioDuration(file);
        if (duration === null) return t("soundboard.unreadable");
        if (duration > MAX_SOUND_SECONDS)
            return t("soundboard.tooLong", { seconds: MAX_SOUND_SECONDS });
        if (problem === "tooBig") {
            try {
                await decodeSoundFile(file);
            } catch {
                return t("soundboard.unreadable");
            }
        }
        return null;
    }

    /** Upload the picked file and add it. The typed name becomes the shortcode;
     *  when that had to change, the typed text is kept as the description. The
     *  gain (1 for none) is baked into a re-encoded copy; the original goes up
     *  unchanged when the gain is 1 and it fits. */
    async function addFile(file: File, typed: string, gain = 1) {
        const cleaned = normalizeSoundName(typed);
        const wanted = soundNameFromText(cleaned);
        const body = cleaned !== wanted ? cleaned : undefined;
        const emoji = normalizeSoundEmoji(stagedEmoji);
        const stateKey = targetKey;
        const upload = needsReencode(gain, file.size, MAX_SOUND_BYTES)
            ? await encodeSoundForUpload(file, wanted, gain)
            : file;
        const { mxcUrl, info } = await uploadSoundFile(upload);
        if (room) {
            const packName =
                packs.find((pack) => pack.stateKey === stateKey)?.name ||
                stateKey;
            await addRoomSound(
                room,
                stateKey,
                wanted,
                mxcUrl,
                packName,
                info,
                body,
                emoji,
            );
            selectedKey = stateKey;
        } else {
            await addUserSound(wanted, mxcUrl, info, body, emoji);
        }
        stagedEmoji = "";
        stagedPicker = false;
        newPackName = "";
        roomsState.roomsTick++;
        load();
    }

    function soundKey(pack: SoundPack, sound: Sound): string {
        return `${pack.id}:${sound.name}`;
    }

    function toggleEmojiEdit(pack: SoundPack, sound: Sound) {
        const key = soundKey(pack, sound);
        emojiEditKey = emojiEditKey === key ? null : key;
    }

    /** Replace a sound's emoji (undefined clears it). Re-adding under the same
     *  name keeps the rest of the entry. */
    async function setSoundEmoji(
        pack: SoundPack,
        sound: Sound,
        emoji: string | undefined,
    ) {
        pending = soundKey(pack, sound);
        error = "";
        notice = "";
        try {
            if (room && pack.stateKey !== undefined)
                await addRoomSound(
                    room,
                    pack.stateKey,
                    sound.name,
                    sound.mxcUrl,
                    pack.name,
                    sound.info,
                    sound.body,
                    emoji,
                );
            else
                await addUserSound(
                    sound.name,
                    sound.mxcUrl,
                    sound.info,
                    sound.body,
                    emoji,
                );
            emojiEditKey = null;
            roomsState.roomsTick++;
            load();
        } catch (err) {
            error = (err as Error)?.message ?? t("soundboard.emojiFailed");
        } finally {
            pending = null;
        }
    }

    /** Rename a sound. The new name shows at once; a failure puts the old one
     *  back and says why. The room's copy is re-read after the event syncs
     *  back, so the optimistic name is not reverted in between. */
    async function saveRename(pack: SoundPack, sound: Sound, typed: string) {
        const next = normalizeSoundName(typed);
        if (pending !== null) return;
        if (next === sound.name) {
            renamingKey = null;
            return;
        }
        if (!isValidSoundName(next)) {
            showErrorToast(t("soundboard.badName"));
            return;
        }
        if (pack.sounds.some((other) => other.name === next)) {
            showErrorToast(t("common.nameTaken"));
            return;
        }
        const before = packs;
        const key = soundKey(pack, sound);
        pending = `${key}:rename`;
        error = "";
        packs = packs.map((p) =>
            p.id === pack.id
                ? {
                      ...p,
                      sounds: p.sounds
                          .map((s) =>
                              s.name === sound.name ? { ...s, name: next } : s,
                          )
                          .sort((a, b) => a.name.localeCompare(b.name)),
                  }
                : p,
        );
        renamingKey = null;
        try {
            if (room && pack.stateKey !== undefined)
                await renameRoomSound(room, pack.stateKey, sound.name, next);
            else await renameUserSound(sound.name, next);
            setTimeout(() => {
                roomsState.roomsTick++;
            }, 600);
        } catch (err) {
            packs = before;
            showErrorToast((err as Error)?.message ?? t("common.renameFailed"));
        } finally {
            pending = null;
        }
    }

    async function remove(pack: SoundPack, sound: Sound) {
        pending = `${pack.id}:${sound.name}`;
        error = "";
        notice = "";
        try {
            if (room && pack.stateKey !== undefined)
                await removeRoomSound(room, pack.stateKey, sound.name);
            else await removeUserSound(sound.name);
            roomsState.roomsTick++;
            load();
        } catch (err) {
            error = (err as Error)?.message ?? t("soundboard.removeFailed");
        } finally {
            pending = null;
        }
    }

    let question = $state<{
        kind: "delete" | "normalize";
        pack: SoundPack;
    } | null>(null);

    async function deletePack(pack: SoundPack) {
        if (!room || pack.stateKey === undefined) return;
        pending = `${pack.id}:pack`;
        error = "";
        try {
            await deleteRoomSoundPack(room, pack.stateKey);
            roomsState.roomsTick++;
            load();
        } catch (err) {
            error = (err as Error)?.message ?? t("soundboard.removeFailed");
        } finally {
            pending = null;
        }
    }

    async function toggleGlobal(pack: SoundPack) {
        if (!pack.roomId || pack.stateKey === undefined) return;
        pending = `${pack.id}:global`;
        error = "";
        notice = "";
        try {
            await setSoundPackGlobal(pack.roomId, pack.stateKey, !pack.global);
            roomsState.roomsTick++;
            load();
        } catch (err) {
            error = (err as Error)?.message ?? t("soundboard.globalFailed");
        } finally {
            pending = null;
        }
    }

    // The pack being normalized and its progress. Null when no run is going.
    let normalizing = $state<{
        packId: string;
        done: number;
        total: number;
    } | null>(null);
    // Read across the run's awaits, so a plain object: `stop` ends the run
    // after the current sound, and the unmount cleanup sets it too.
    const normalizeRun = { stop: false };

    $effect(() => () => {
        normalizeRun.stop = true;
    });

    function stopNormalizing() {
        normalizeRun.stop = true;
    }

    /** Re-encodes every sound of an editable pack whose loudness is 1 dB or
     *  more off the target, then writes the pack once. The run is in the
     *  background so the rest of settings stays usable. Stop, or leaving the
     *  page, keeps the sounds done so far. */
    async function normalizePack(pack: SoundPack) {
        if (!pack.editable || normalizing || uploading) return;
        let owner: ReturnType<typeof captureClient>;
        try {
            owner = captureClient();
        } catch (err) {
            showErrorToast(
                (err as Error)?.message ?? t("soundboard.normalizeFailed"),
            );
            return;
        }
        const roomForPack =
            room && pack.stateKey !== undefined ? room : undefined;
        error = "";
        notice = "";
        normalizeRun.stop = false;
        normalizing = { packId: pack.id, done: 0, total: pack.sounds.length };
        const replacements = new Map<string, SoundFileReplacement>();
        let skipped = 0;
        let failed = 0;
        for (const sound of pack.sounds) {
            if (normalizeRun.stop || !ownedClient(owner)) break;
            try {
                const http = mxcToHttp(sound.mxcUrl);
                if (!http) throw new Error(t("soundboard.unreadable"));
                const bytes = await fetchMediaBytes(http, MAX_SOUND_BYTES);
                const upload = await normalizedSoundFile(
                    new Blob([bytes], { type: sound.info?.mimetype }),
                    sound.name,
                );
                if (!upload) {
                    skipped++;
                } else {
                    const { mxcUrl, info } = await uploadSoundFile(upload);
                    replacements.set(sound.name, {
                        fromMxc: sound.mxcUrl,
                        mxcUrl,
                        info,
                    });
                }
            } catch {
                failed++;
            }
            if (normalizing)
                normalizing = { ...normalizing, done: normalizing.done + 1 };
        }
        const stopped = normalizeRun.stop;
        let changed = 0;
        try {
            if (replacements.size > 0 && ownedClient(owner)) {
                const applied = await replaceSoundFiles(
                    owner,
                    roomForPack,
                    roomForPack ? pack.stateKey : undefined,
                    replacements,
                );
                changed = applied.length;
                roomsState.roomsTick++;
                load();
            }
            const key = stopped
                ? "soundboard.normalizeStopped"
                : "soundboard.normalizeDone";
            showToast(t(key, { changed, skipped, failed }), {
                tone: "accent",
            });
        } catch (err) {
            showErrorToast(
                (err as Error)?.message ?? t("soundboard.normalizeFailed"),
            );
        } finally {
            normalizing = null;
            normalizeRun.stop = false;
        }
    }

    /** A stored duration (milliseconds) as seconds, e.g. "2.4s". */
    function formatDuration(ms: number): string {
        return `${Math.round(ms / 100) / 10}s`;
    }

    async function addToMine(sounds: Sound[]) {
        error = "";
        notice = "";
        try {
            const added = await importSoundsToUserPack(sounds);
            notice =
                added.length > 0
                    ? t("soundboard.addedToYours", { count: added.length })
                    : t("soundboard.alreadyYours");
            roomsState.roomsTick++;
        } catch (err) {
            error = (err as Error)?.message ?? t("soundboard.uploadFailed");
        }
    }

    let preview: HTMLAudioElement | null = null;
    async function previewSound(sound: Sound) {
        error = "";
        try {
            const url = mxcToHttp(sound.mxcUrl);
            if (!url) return;
            const bytes = await fetchMediaBytes(url, MAX_SOUND_BYTES);
            preview?.pause();
            if (preview) URL.revokeObjectURL(preview.src);
            preview = new Audio(
                URL.createObjectURL(
                    new Blob([bytes], { type: sound.info?.mimetype }),
                ),
            );
            await preview.play();
        } catch {
            error = t("soundboard.previewFailed");
        }
    }
</script>

<div class="space-y-4">
    {#if canAdd}
        <section class="space-y-2">
            <h3
                class="block text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
            >
                {t("soundboard.add")}
            </h3>
            <p class="text-xs text-zam-textMuted">
                {t("soundboard.limits", {
                    seconds: MAX_SOUND_SECONDS,
                    kb: Math.round(MAX_SOUND_BYTES / 1024),
                })}
            </p>
            <PackUploadForm
                kind="sound"
                {takenNames}
                nameLabel={t("soundboard.name")}
                namePlaceholder={t("soundboard.name")}
                disabled={!!room && editablePacks.length === 0 && !canCreate}
                bind:uploading
                checkFile={checkSoundFile}
                {extraError}
                onAdd={addFile}
            >
                {#snippet leading()}
                    {#if room}
                        <div class="grid gap-2 min-w-0">
                            <Select
                                label={t("soundboard.pack")}
                                class="w-full"
                                bind:value={selectedKey}
                                disabled={uploading}
                            >
                                {#each editablePacks as pack (pack.id)}
                                    <option value={pack.stateKey}
                                        >{pack.name}</option
                                    >
                                {/each}
                                {#if canCreate}
                                    <option value="__new"
                                        >{t("soundboard.newPack")}</option
                                    >
                                {/if}
                            </Select>
                            {#if selectedKey === "__new"}
                                <input
                                    enterkeyhint="done"
                                    bind:value={newPackName}
                                    disabled={uploading}
                                    placeholder={t("soundboard.packName")}
                                    class="field min-w-0"
                                />
                            {/if}
                        </div>
                    {/if}
                {/snippet}
                {#snippet extra()}
                    <div class="flex items-center gap-2">
                        <span
                            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
                        >
                            {t("soundboard.emoji")}
                        </span>
                        <button
                            type="button"
                            onclick={() => (stagedPicker = !stagedPicker)}
                            disabled={uploading}
                            aria-expanded={stagedPicker}
                            aria-label={t("soundboard.emoji")}
                            class="min-w-[2.5rem] px-2 py-1 rounded bg-zam-backgroundSecondary hover:bg-zam-messageHover disabled:opacity-50"
                        >
                            {#if stagedEmoji}
                                <span class="inline-flex align-middle"
                                    ><SoundEmojiGlyph
                                        emoji={stagedEmoji}
                                        size={20}
                                    /></span
                                >
                            {:else}
                                <span class="text-xs text-zam-textMuted"
                                    >{t("soundboard.noEmoji")}</span
                                >
                            {/if}
                        </button>
                        {#if stagedEmoji}
                            <button
                                type="button"
                                onclick={() => (stagedEmoji = "")}
                                disabled={uploading}
                                class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-50"
                            >
                                {t("soundboard.clearEmoji")}
                            </button>
                        {/if}
                    </div>
                    {#if stagedPicker}
                        <EmojiPicker
                            onSelect={(picked) => (stagedEmoji = picked)}
                            onSelectCustom={(picked) =>
                                (stagedEmoji = picked.mxcUrl)}
                            onClose={() => (stagedPicker = false)}
                        />
                    {/if}
                {/snippet}
            </PackUploadForm>
        </section>
    {/if}

    {#if error}<p class="text-sm text-zam-danger">{error}</p>{/if}
    {#if notice}<p class="text-sm text-zam-textMuted">{notice}</p>{/if}

    <div class="space-y-3">
        {#each packs as pack (pack.id)}
            <div class="rounded bg-zam-raised overflow-hidden">
                <div
                    class="flex items-center gap-2 px-3 py-2 border-b border-zam-divider"
                >
                    <div class="min-w-0 flex-1">
                        <p
                            class="text-sm font-semibold text-zam-textPrimary truncate"
                        >
                            {pack.name}
                        </p>
                        {#if pack.sourceName}
                            <p class="text-xs text-zam-textMuted truncate">
                                {pack.inherited
                                    ? t("soundboard.inheritedFrom", {
                                          sourceName: pack.sourceName,
                                      })
                                    : pack.sourceName}
                            </p>
                        {/if}
                    </div>
                    {#if room}
                        <button
                            onclick={() => toggleGlobal(pack)}
                            disabled={pending === `${pack.id}:global`}
                            aria-pressed={!!pack.global}
                            title={t("soundboard.useEverywhereHint")}
                            class="px-2 py-1 rounded text-xs hover:bg-zam-messageHover disabled:opacity-50 {pack.global
                                ? 'text-zam-accent font-semibold'
                                : 'text-zam-textPrimary'}"
                        >
                            {pack.global
                                ? t("soundboard.usedEverywhere")
                                : t("soundboard.useEverywhere")}
                        </button>
                        <button
                            onclick={() => addToMine(pack.sounds)}
                            class="px-2 py-1 rounded text-xs text-zam-textPrimary hover:bg-zam-messageHover"
                        >
                            {t("soundboard.addToMine")}
                        </button>
                        {#if pack.editable}
                            <button
                                onclick={() =>
                                    (question = { kind: "delete", pack })}
                                disabled={pending === `${pack.id}:pack`}
                                class="px-2 py-1 rounded text-xs text-zam-danger hover:bg-zam-messageHover disabled:opacity-50"
                            >
                                {t("soundboard.deletePack")}
                            </button>
                        {/if}
                    {/if}
                    {#if pack.editable && pack.sounds.length > 0}
                        {#if normalizing?.packId === pack.id}
                            <span class="text-xs text-zam-textMuted">
                                {t("soundboard.normalizeProgress", {
                                    done: normalizing.done,
                                    total: normalizing.total,
                                })}
                            </span>
                            <button
                                onclick={stopNormalizing}
                                class="px-2 py-1 rounded text-xs text-zam-textPrimary hover:bg-zam-messageHover"
                            >
                                {t("soundboard.normalizeStop")}
                            </button>
                        {:else}
                            <button
                                onclick={() =>
                                    (question = { kind: "normalize", pack })}
                                disabled={normalizing !== null || uploading}
                                class="px-2 py-1 rounded text-xs text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-50"
                            >
                                {t("soundboard.normalize")}
                            </button>
                        {/if}
                    {/if}
                </div>
                <div class="space-y-1 p-2">
                    {#each pack.sounds as sound (sound.name)}
                        <div
                            class="flex items-center gap-3 p-2 rounded bg-zam-backgroundSecondary"
                        >
                            <button
                                onclick={() => previewSound(sound)}
                                class="p-2 rounded-full text-zam-textPrimary hover:bg-zam-messageHover"
                                title={t("soundboard.preview")}
                                aria-label={t("soundboard.preview")}
                            >
                                <Play size={14} aria-hidden="true" />
                            </button>
                            {#if pack.editable && renamingKey === soundKey(pack, sound)}
                                <RenameInline
                                    value={sound.name}
                                    label={t("common.rename")}
                                    busy={pending !== null}
                                    onSave={(name) =>
                                        saveRename(pack, sound, name)}
                                    onCancel={() => (renamingKey = null)}
                                />
                            {:else}
                                <div class="flex-1 min-w-0">
                                    <p
                                        class="text-sm font-medium text-zam-textPrimary truncate"
                                        title={sound.body}
                                    >
                                        {#if sound.emoji}<span
                                                class="me-1 inline-flex align-text-bottom"
                                                aria-hidden="true"
                                                ><SoundEmojiGlyph
                                                    emoji={sound.emoji}
                                                /></span
                                            >{/if}{sound.name}
                                    </p>
                                    {#if sound.info?.duration !== undefined}
                                        <p class="text-xs text-zam-textMuted">
                                            {formatDuration(
                                                sound.info.duration,
                                            )}
                                        </p>
                                    {/if}
                                </div>
                            {/if}
                            {#if room}
                                <button
                                    onclick={() => addToMine([sound])}
                                    class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover"
                                >
                                    {t("soundboard.addToMine")}
                                </button>
                            {/if}
                            {#if pack.editable}
                                <button
                                    onclick={() =>
                                        (renamingKey = soundKey(pack, sound))}
                                    disabled={pending !== null}
                                    class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-50"
                                >
                                    {t("common.rename")}
                                </button>
                                <button
                                    onclick={() => toggleEmojiEdit(pack, sound)}
                                    disabled={pending === soundKey(pack, sound)}
                                    aria-expanded={emojiEditKey ===
                                        soundKey(pack, sound)}
                                    class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-50"
                                >
                                    {t("soundboard.editEmoji")}
                                </button>
                                <button
                                    onclick={() => remove(pack, sound)}
                                    disabled={pending ===
                                        `${pack.id}:${sound.name}`}
                                    class="p-1 rounded text-zam-textMuted hover:text-zam-danger hover:bg-zam-messageHover disabled:opacity-50"
                                    title={t("soundboard.remove")}
                                    aria-label={t("soundboard.remove")}
                                >
                                    <X size={14} aria-hidden="true" />
                                </button>
                            {/if}
                        </div>
                        {#if pack.editable && emojiEditKey === soundKey(pack, sound)}
                            <div class="space-y-2 px-2 pb-2">
                                {#if sound.emoji}
                                    <button
                                        type="button"
                                        onclick={() =>
                                            setSoundEmoji(
                                                pack,
                                                sound,
                                                undefined,
                                            )}
                                        disabled={pending ===
                                            soundKey(pack, sound)}
                                        class="px-2 py-1 rounded text-xs text-zam-danger hover:bg-zam-messageHover disabled:opacity-50"
                                    >
                                        {t("soundboard.clearEmoji")}
                                    </button>
                                {/if}
                                <EmojiPicker
                                    onSelect={(picked) =>
                                        setSoundEmoji(pack, sound, picked)}
                                    onSelectCustom={(picked) =>
                                        setSoundEmoji(
                                            pack,
                                            sound,
                                            picked.mxcUrl,
                                        )}
                                    onClose={() => (emojiEditKey = null)}
                                />
                            </div>
                        {/if}
                    {/each}
                    {#if pack.sounds.length === 0}
                        <p class="text-sm text-zam-textMuted text-center py-2">
                            {t("soundboard.noSounds")}
                        </p>
                    {/if}
                </div>
            </div>
        {/each}
    </div>
</div>

{#if question}
    {@const { kind, pack } = question}
    {#if kind === "delete"}
        <ConfirmDialog
            danger
            title={t("common.deleteNamed", { name: pack.name })}
            message={t("soundboard.deletePackDetail")}
            confirmLabel={t("soundboard.deletePack")}
            onConfirm={() => void deletePack(pack)}
            onClose={() => (question = null)}
        />
    {:else}
        <ConfirmDialog
            title={t("soundboard.normalizeTitle", { name: pack.name })}
            message={t("soundboard.normalizeDetail")}
            confirmLabel={t("soundboard.normalize")}
            onConfirm={() => void normalizePack(pack)}
            onClose={() => (question = null)}
        />
    {/if}
{/if}
