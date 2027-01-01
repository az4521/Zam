<script lang="ts">
    import SettingRow from "$lib/components/settings/SettingRow.svelte";
    import { t } from "$lib/i18n";
    // Settings > Keybinds: every keyboard shortcut, Discord's defaults, and
    // a recorder to change them. Push to talk / push to mute also take a bare
    // modifier or a mouse side button.
    import { onDestroy } from "svelte";
    import {
        KEYBIND_CATEGORIES,
        KEYBIND_DEFS,
        bindingAllowed,
        eventToBinding,
        isModifierKey,
        eventKey,
        mouseButtonKey,
        isKeybindAction,
        type Binding,
        type KeybindAction,
    } from "$lib/keybinds/keybinds";
    import { keybindCategoryLabel, keybindLabel } from "$lib/keybinds/labels";
    import {
        bindingFor,
        isDefaultBinding,
        keybindsState,
        resetAllKeybinds,
        resetKeybind,
        setGlobalVoiceKeybinds,
        setKeybind,
    } from "$lib/stores/keybinds.svelte";
    import {
        globalHotkeysState,
        configureGlobalShortcuts,
        requestGlobalHotkeyPermission,
    } from "$lib/keybinds/desktopHotkeys.svelte";
    import { GLOBAL_ACTIONS } from "$lib/keybinds/globalHotkeys";
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";
    import { refreshMicGate } from "$lib/stores/voiceCall.svelte";
    import { setPushToTalk } from "$lib/stores/settings.svelte";
    import { RotateCcw, X } from "lucide-svelte";
    import KeyCaps from "$lib/components/keybinds/KeyCaps.svelte";
    import { Capacitor } from "@capacitor/core";

    let recordingId = $state<KeybindAction | null>(null);
    /** A modifier pressed on its own while recording a hold action. */
    let pendingModifier: string | null = null;
    let notice = $state("");

    const groups = $derived.by(() => {
        void keybindsState.overrides;
        return KEYBIND_CATEGORIES.map((c) => ({
            category: c,
            rows: KEYBIND_DEFS.filter((d) => d.category === c).map((d) => ({
                def: d,
                binding: bindingFor(d.id),
                isDefault: isDefaultBinding(d.id),
            })),
        }));
    });

    /** A voice action on a mouse button, which the Wayland portal can't
     *  bind. */
    const hasMouseVoiceBinding = $derived.by(() => {
        void keybindsState.overrides;
        return GLOBAL_ACTIONS.some((id) =>
            bindingFor(id)?.key.startsWith("mouse"),
        );
    });

    /** Whether the mouse's side button goes back or forward: not in the
     *  Android and iOS apps, nor once push to talk or push to mute took it. */
    function mouseNavigates(key: string): boolean {
        return (
            !Capacitor.isNativePlatform() &&
            !KEYBIND_DEFS.some((d) => d.hold && bindingFor(d.id)?.key === key)
        );
    }

    function hint(id: KeybindAction): string | null {
        if (id === "pushToTalk") return t("keybinds.pushToTalkHint");
        if (id === "pushToMute") return t("keybinds.pushToMuteHint");
        if (id === "navigateBack" && mouseNavigates("mouse4"))
            return t("keybinds.navigateBackHint");
        if (id === "navigateForward" && mouseNavigates("mouse5"))
            return t("keybinds.navigateForwardHint");
        return null;
    }

    function isHold(id: KeybindAction): boolean {
        return !!KEYBIND_DEFS.find((d) => d.id === id)?.hold;
    }

    function startRecording(id: KeybindAction) {
        stopRecording();
        recordingId = id;
        pendingModifier = null;
        notice = "";
        keybindsState.recording = true;
        // Capture phase, so nothing else in the app sees the keys.
        window.addEventListener("keydown", onRecordKeydown, true);
        window.addEventListener("keyup", onRecordKeyup, true);
        window.addEventListener("mousedown", onRecordMouse, true);
    }

    function stopRecording() {
        window.removeEventListener("keydown", onRecordKeydown, true);
        window.removeEventListener("keyup", onRecordKeyup, true);
        window.removeEventListener("mousedown", onRecordMouse, true);
        recordingId = null;
        pendingModifier = null;
        keybindsState.recording = false;
    }

    onDestroy(stopRecording);

    function commit(id: KeybindAction, b: Binding | null) {
        const cleared = setKeybind(id, b);
        if (id === "pushToTalk") {
            // Binding a key switches push to talk on, as the hint says.
            if (b) setPushToTalk(true);
            refreshMicGate();
        }
        notice = cleared.length
            ? t("keybinds.removedFrom", {
                  actions: cleared.map(keybindLabel).join(", "),
              })
            : "";
        stopRecording();
    }

    function onRecordKeydown(e: KeyboardEvent) {
        const id = recordingId;
        if (!id) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;
        const key = eventKey(e);
        // Escape on its own cancels; with a modifier it's a binding.
        if (
            key === "escape" &&
            !e.ctrlKey &&
            !e.altKey &&
            !e.metaKey &&
            !e.shiftKey
        ) {
            stopRecording();
            return;
        }
        if (isModifierKey(key)) {
            pendingModifier = key;
            return;
        }
        pendingModifier = null;
        const b = eventToBinding(e);
        if (bindingAllowed(b, isHold(id))) commit(id, b);
    }

    function onRecordKeyup(e: KeyboardEvent) {
        const id = recordingId;
        if (!id) return;
        e.preventDefault();
        e.stopPropagation();
        // A modifier pressed and released on its own: hold actions take it.
        const key = eventKey(e);
        if (pendingModifier && key === pendingModifier && isHold(id)) {
            commit(id, {
                ctrl: false,
                shift: false,
                alt: false,
                meta: false,
                key,
            });
        }
        pendingModifier = null;
    }

    function onRecordMouse(e: MouseEvent) {
        const id = recordingId;
        if (!id || !isHold(id)) return;
        const key = mouseButtonKey(e.button);
        if (!key) return;
        e.preventDefault();
        e.stopPropagation();
        commit(id, {
            ctrl: false,
            shift: false,
            alt: false,
            meta: false,
            key,
        });
    }

    function clear(id: KeybindAction) {
        commit(id, null);
    }

    function reset(id: KeybindAction) {
        resetKeybind(id);
        if (id === "pushToTalk") refreshMicGate();
        notice = "";
    }

    function resetAll() {
        stopRecording();
        resetAllKeybinds();
        refreshMicGate();
        notice = "";
    }
</script>

<div class="flex flex-col gap-6">
    <section>
        <div class="flex items-start gap-3">
            <p class="flex-1 text-sm text-zam-textMuted">
                {t("keybinds.intro")}
            </p>
            <button
                type="button"
                onclick={resetAll}
                class="button button-secondary flex-shrink-0"
                >{t("keybinds.resetAll")}</button
            >
        </div>
        {#if notice}
            <p class="mt-2 text-xs text-zam-warning" role="status">
                {notice}
            </p>
        {/if}
    </section>

    {#each groups as g (g.category)}
        <section data-setting-anchor="keybinds-{g.category}">
            <p class="section-heading mb-2">
                {keybindCategoryLabel(g.category)}
            </p>
            {#if g.category === "voice" && globalHotkeysState.status}
                {@const status = globalHotkeysState.status}
                {#if status.state === "wayland"}
                    <SettingRow
                        title={t("keybinds.globalVoice")}
                        hint={t("keybinds.globalWayland")}
                    />
                {:else}
                    <SettingRow
                        title={t("keybinds.globalVoice")}
                        hint={status.backend === "portal"
                            ? t("keybinds.globalPortalHint")
                            : t("keybinds.globalVoiceHint")}
                    >
                        {#snippet details()}
                            {#if keybindsState.globalVoice && status.state === "permission"}
                                <div
                                    class="mt-2 flex flex-wrap items-center gap-2"
                                    role="status"
                                >
                                    <p
                                        class="flex-1 min-w-[12rem] text-xs text-zam-warning"
                                    >
                                        {t("keybinds.globalPermission")}
                                    </p>
                                    <button
                                        type="button"
                                        onclick={() =>
                                            void requestGlobalHotkeyPermission()}
                                        class="button button-secondary"
                                        >{t(
                                            "keybinds.globalOpenSettings",
                                        )}</button
                                    >
                                </div>
                            {:else if keybindsState.globalVoice && status.state === "error"}
                                <p
                                    class="mt-2 text-xs text-zam-warning"
                                    role="status"
                                >
                                    {t(
                                        status.backend === "portal"
                                            ? "keybinds.globalPortalError"
                                            : "keybinds.globalError",
                                        { error: status.error ?? "" },
                                    )}
                                </p>
                            {:else if keybindsState.globalVoice && status.state === "active" && status.backend === "portal"}
                                <div
                                    class="mt-2 flex flex-col gap-1"
                                    role="status"
                                >
                                    <p class="text-xs text-zam-textMuted">
                                        {t("keybinds.globalPortalAssigned")}
                                    </p>
                                    {#each status.shortcuts ?? [] as s (s.id)}
                                        <p class="text-xs text-zam-textPrimary">
                                            {isKeybindAction(s.id)
                                                ? keybindLabel(s.id)
                                                : s.id}:
                                            <span
                                                class={s.trigger
                                                    ? "font-medium"
                                                    : "text-zam-textMuted"}
                                                >{s.trigger ||
                                                    t("keybinds.notSet")}</span
                                            >
                                        </p>
                                    {/each}
                                    {#if hasMouseVoiceBinding}
                                        <p class="text-xs text-zam-warning">
                                            {t("keybinds.globalPortalMouse")}
                                        </p>
                                    {/if}
                                    {#if status.configurable}
                                        <button
                                            type="button"
                                            onclick={configureGlobalShortcuts}
                                            class="button button-secondary self-start mt-1"
                                            >{t(
                                                "keybinds.globalPortalConfigure",
                                            )}</button
                                        >
                                    {/if}
                                </div>
                            {/if}
                        {/snippet}
                        <ToggleSwitch
                            checked={keybindsState.globalVoice}
                            onChange={setGlobalVoiceKeybinds}
                            label={t("keybinds.globalVoice")}
                        />
                    </SettingRow>
                {/if}
            {/if}
            {#each g.rows as row (row.def.id)}
                {@const id = row.def.id}
                {@const recording = recordingId === id}
                <div class="setting-row group gap-1">
                    <div class="flex-1 min-w-0 pe-2">
                        <p class="text-sm text-zam-textPrimary">
                            {keybindLabel(id)}
                        </p>
                        {#if hint(id)}
                            <p class="text-xs text-zam-textMuted">
                                {hint(id)}
                            </p>
                        {/if}
                    </div>
                    {#if !row.isDefault}
                        <button
                            type="button"
                            onclick={() => reset(id)}
                            title={t("keybinds.reset")}
                            aria-label={t("keybinds.resetFor", {
                                action: keybindLabel(id),
                            })}
                            class="icon-button flex-shrink-0 p-1.5"
                        >
                            <RotateCcw size={16} />
                        </button>
                    {/if}
                    {#if row.binding}
                        <button
                            type="button"
                            onclick={() => clear(id)}
                            title={t("keybinds.clear")}
                            aria-label={t("keybinds.clearFor", {
                                action: keybindLabel(id),
                            })}
                            class="icon-button flex-shrink-0 p-1.5 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 touch:opacity-100"
                        >
                            <X size={16} />
                        </button>
                    {/if}
                    <button
                        type="button"
                        onclick={() =>
                            recording ? stopRecording() : startRecording(id)}
                        aria-label={t("keybinds.changeFor", {
                            action: keybindLabel(id),
                        })}
                        aria-pressed={recording}
                        class="row-control flex-shrink-0 {recording
                            ? 'ring-1 ring-zam-accent'
                            : ''}"
                    >
                        {#if recording}
                            <span class="text-zam-accent"
                                >{isHold(id)
                                    ? t("keybinds.pressKeyOrButton")
                                    : t("keybinds.pressKey")}</span
                            >
                        {:else if row.binding}
                            <KeyCaps binding={row.binding} />
                        {:else}
                            <span class="text-zam-textMuted"
                                >{t("keybinds.notSet")}</span
                            >
                        {/if}
                    </button>
                </div>
            {/each}
        </section>
    {/each}
</div>
