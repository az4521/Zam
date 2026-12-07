<script lang="ts">
    import { t } from "$lib/i18n";
    import { onMount } from "svelte";
    import type { Room } from "matrix-js-sdk";
    import Portal from "$lib/components/ui/Portal.svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import { scale } from "svelte/transition";
    import { motionOK } from "$lib/utils/motionPreference";
    import { focusTrap } from "$lib/actions/focusTrap";
    import { dismissOnOutsidePointer } from "$lib/actions/dismissOnOutsidePointer";
    import { openModal, clearModalIfOwner } from "$lib/stores/interface.svelte";
    import {
        addHeardSoundToUserPack,
        getAvailableSoundPacks,
        getUserSounds,
        importSoundsToUserPack,
    } from "$lib/matrix/soundboard";
    import type { HeardSound } from "$lib/utils/joinSound";
    import { playSoundboardSound } from "$lib/matrix/client";
    import { auth } from "$lib/stores/auth.svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import {
        participantAudioFor,
        setUserSoundVolume,
        voiceCallState,
    } from "$lib/stores/voiceCall.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import { MAX_SOUND_VOLUME, type Sound } from "$lib/utils/soundboard";
    import SoundEmojiGlyph from "$lib/components/ui/SoundEmojiGlyph.svelte";

    interface Props {
        room: Room;
        x: number;
        y: number;
        touch?: boolean;
        onClose: () => void;
    }
    let { room, x, y, touch = false, onClose }: Props = $props();

    const packs = $derived.by(() => {
        void roomsState.roomsTick;
        return getAvailableSoundPacks(room);
    });
    const myId = $derived(auth.userId ?? "");
    const myLevel = $derived.by(() => {
        void settingsState.participantAudio;
        return participantAudioFor(myId).soundVolume;
    });
    let failed = $state(false);
    /** Media already in the user's own pack, which gets no "add" button. */
    const mine = $derived.by(() => {
        void roomsState.roomsTick;
        return new Set(getUserSounds().map((s) => s.mxcUrl));
    });
    const heard = $derived(
        voiceCallState.heardSounds.filter((s) => !mine.has(s.mxcUrl)),
    );
    let notice = $state("");
    let adding = $state<string | null>(null);

    async function addToMine(mxcUrl: string, copy: () => Promise<unknown>) {
        adding = mxcUrl;
        notice = "";
        try {
            await copy();
            roomsState.roomsTick++;
            notice = t("soundboard.addedToYours", { count: 1 });
        } catch (err) {
            notice = (err as Error)?.message || t("soundboard.copyFailed");
        } finally {
            adding = null;
        }
    }
    const addPackSound = (sound: Sound) =>
        addToMine(sound.mxcUrl, () => importSoundsToUserPack([sound]));
    const addHeardSound = (sound: HeardSound) =>
        addToMine(sound.mxcUrl, () => addHeardSoundToUserPack(sound));

    onMount(() => {
        const token = openModal("soundboard", onClose);
        return () => {
            clearModalIfOwner(token);
        };
    });

    async function play(sound: Sound) {
        failed = !(await playSoundboardSound(sound));
    }

    // Same placement as ScreenShareQualityPopover: clamp into the viewport and
    // flip up when the anchor sits near the bottom edge.
    function positionMenu(node: HTMLElement, pos: { x: number; y: number }) {
        let raf = 0;
        function place(p: { x: number; y: number }) {
            node.style.visibility = "hidden";
            node.style.left = "0px";
            node.style.top = "0px";
            node.style.maxHeight = "";
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => {
                const vw = window.innerWidth;
                const vh = window.innerHeight;
                const w = node.offsetWidth;
                const h = node.offsetHeight;
                let left = Math.min(p.x, vw - w - 4);
                if (left < 4) left = 4;
                let top = p.y;
                if (top + h > vh - 4) top = p.y - h;
                if (top < 4) top = 4;
                const maxH = vh - top - 4;
                if (h > maxH) node.style.maxHeight = maxH + "px";
                node.style.left = left + "px";
                node.style.top = top + "px";
                node.style.visibility = "";
            });
        }
        place(pos);
        return {
            update(next: { x: number; y: number }) {
                place(next);
            },
            destroy() {
                cancelAnimationFrame(raf);
            },
        };
    }
</script>

{#snippet plusIcon()}
    <svg
        viewBox="0 0 16 16"
        class="h-3 w-3"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        aria-hidden="true"
    >
        <path d="M8 3v10M3 8h10" />
    </svg>
{/snippet}

{#snippet body()}
    <div class="space-y-3">
        <div>
            <div class="flex items-center justify-between gap-2">
                <label
                    for="soundboard-own-volume"
                    class="text-xs text-zam-textMuted uppercase font-semibold tracking-wide"
                >
                    {t("soundboard.yourVolume")}
                </label>
                <span class="text-xs text-zam-textMuted tabular-nums">
                    {Math.round(myLevel * 100)}%
                </span>
            </div>
            <input
                id="soundboard-own-volume"
                type="range"
                min="0"
                max={MAX_SOUND_VOLUME * 100}
                step="1"
                value={Math.round(myLevel * 100)}
                oninput={(e) =>
                    setUserSoundVolume(
                        myId,
                        e.currentTarget.valueAsNumber / 100,
                    )}
                class="w-full mt-1.5 accent-zam-accent"
            />
        </div>
        {#if failed}
            <p class="text-xs text-zam-danger">
                {t("soundboard.sendFailed")}
            </p>
        {/if}
        {#if notice}
            <p class="text-xs text-zam-textMuted" role="status">{notice}</p>
        {/if}
        {#if heard.length > 0}
            <section class="space-y-1.5">
                <h3
                    class="text-xs text-zam-textMuted uppercase font-semibold tracking-wide truncate"
                >
                    {t("soundboard.heardInCall")}
                </h3>
                <div class="flex flex-wrap gap-1.5">
                    {#each heard as sound (sound.mxcUrl)}
                        <div
                            class="flex max-w-full items-center rounded bg-zam-backgroundSecondary text-sm text-zam-textPrimary"
                        >
                            <button
                                type="button"
                                onclick={() =>
                                    play({
                                        name: sound.name,
                                        mxcUrl: sound.mxcUrl,
                                    })}
                                title={sound.name}
                                class="max-w-[10rem] truncate pl-3 pr-2 py-1.5 rounded-l hover:bg-zam-accent hover:text-white transition-colors"
                            >
                                {#if sound.emoji}<span
                                        class="me-1 inline-flex align-text-bottom"
                                        aria-hidden="true"
                                        ><SoundEmojiGlyph
                                            emoji={sound.emoji}
                                        /></span
                                    >{/if}{sound.name}
                            </button>
                            <button
                                type="button"
                                onclick={() => addHeardSound(sound)}
                                disabled={adding === sound.mxcUrl}
                                title={t("soundboard.addToMySoundboard")}
                                aria-label={t("soundboard.addToMineNamed", {
                                    name: sound.name,
                                })}
                                class="px-2 py-1.5 rounded-r border-l border-zam-divider hover:bg-zam-accent hover:text-white transition-colors disabled:opacity-50"
                            >
                                {@render plusIcon()}
                            </button>
                        </div>
                    {/each}
                </div>
            </section>
        {/if}
        {#each packs as pack (pack.id)}
            <section class="space-y-1.5">
                <h3
                    class="text-xs text-zam-textMuted uppercase font-semibold tracking-wide truncate"
                >
                    {pack.name}
                </h3>
                <div class="flex flex-wrap gap-1.5">
                    {#each pack.sounds as sound (sound.name)}
                        <div class="relative group max-w-full">
                            {#if sound.emoji}
                                <button
                                    type="button"
                                    onclick={() => play(sound)}
                                    title={sound.body ?? sound.name}
                                    aria-label={sound.name}
                                    class="flex w-16 max-w-full flex-col items-center gap-0.5 px-1 py-1.5 rounded bg-zam-backgroundSecondary hover:bg-zam-accent hover:text-white text-zam-textPrimary transition-colors"
                                >
                                    <span
                                        class="flex leading-none"
                                        aria-hidden="true"
                                        ><SoundEmojiGlyph
                                            emoji={sound.emoji}
                                            size={30}
                                            maxTextWidth={56}
                                        /></span
                                    >
                                    <span
                                        class="max-w-full truncate text-[11px] leading-tight"
                                        aria-hidden="true">{sound.name}</span
                                    >
                                </button>
                            {:else}
                                <button
                                    type="button"
                                    onclick={() => play(sound)}
                                    title={sound.body ?? sound.name}
                                    class="max-w-full truncate px-3 py-1.5 rounded bg-zam-backgroundSecondary hover:bg-zam-accent hover:text-white text-sm text-zam-textPrimary transition-colors"
                                >
                                    {sound.name}
                                </button>
                            {/if}
                            {#if pack.id !== "user" && !mine.has(sound.mxcUrl)}
                                <button
                                    type="button"
                                    onclick={() => addPackSound(sound)}
                                    disabled={adding === sound.mxcUrl}
                                    title={t("soundboard.addToMySoundboard")}
                                    aria-label={t("soundboard.addToMineNamed", {
                                        name: sound.name,
                                    })}
                                    class="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-zam-divider bg-zam-backgroundTertiary text-zam-textPrimary shadow hover:bg-zam-accent hover:text-white transition-opacity disabled:opacity-50 {touch
                                        ? ''
                                        : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100'}"
                                >
                                    {@render plusIcon()}
                                </button>
                            {/if}
                        </div>
                    {/each}
                </div>
            </section>
        {/each}
        {#if packs.length === 0}
            <p class="text-sm text-zam-textMuted">
                {t("soundboard.empty")}
            </p>
        {/if}
    </div>
{/snippet}

<Portal>
    {#if touch}
        <BottomSheet {onClose}>
            <div class="p-4">{@render body()}</div>
        </BottomSheet>
    {:else}
        <div
            use:positionMenu={{ x, y }}
            use:focusTrap={{ onEscape: onClose }}
            use:dismissOnOutsidePointer={{ onDismiss: onClose }}
            in:scale|global={{
                start: 0.92,
                opacity: 0,
                duration: motionOK() ? 120 : 0,
            }}
            class="fixed z-50 w-80 rounded-lg bg-zam-backgroundTertiary border border-zam-divider shadow-xl p-3 overflow-y-auto"
            role="dialog"
            aria-label={t("soundboard.title")}
        >
            {@render body()}
        </div>
    {/if}
</Portal>
