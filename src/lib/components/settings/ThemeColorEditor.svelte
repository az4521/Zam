<script lang="ts">
    import { t } from "$lib/i18n";
    import { onDestroy, untrack } from "svelte";
    import { Pencil, TriangleAlert, X } from "lucide-svelte";
    import {
        settingsState,
        setActivePreset,
        saveCustomPreset,
        deleteCustomPreset,
        forkActivePreset,
        activeBase,
        getPresetColors,
        renameCustomPreset,
        setInterfaceScale,
        setMessageTextScale,
        setMessageFont,
        uploadCustomFont,
        removeCustomFont,
    } from "$lib/stores/settings.svelte";
    import { applyThemeColors } from "$lib/utils/theme";
    import { activateSharedPreset } from "$lib/utils/themeCodeApply";
    import { uploadThemeFont } from "$lib/matrix/themeFont";
    import {
        THEME_CSS_MAX,
        sanitizeThemeCss,
        themeCssWasChanged,
    } from "$lib/utils/themeCss";
    import { themeFontStatus } from "$lib/utils/themeFontStatus.svelte";
    import {
        THEME_FONT_PREVIEW_FAMILY,
        removeFontFace,
        swapFontFace,
        themeFontFileCheck,
        type ThemeFont,
        type ThemeFontProblem,
    } from "$lib/utils/themeFont";
    import {
        THEME_TOKENS,
        resolveEffectiveColors,
        paletteContrastWarnings,
        type ThemeColors,
        type ThemeTokenKey,
    } from "$lib/utils/themePalette";
    import {
        MESSAGE_FONTS,
        messageFontFamily,
        type MessageFontKey,
        INTERFACE_SCALE_MIN,
        INTERFACE_SCALE_MAX,
        INTERFACE_SCALE_STEP,
        INTERFACE_SCALE_DEFAULT,
        MESSAGE_TEXT_SCALE_MIN,
        MESSAGE_TEXT_SCALE_MAX,
        MESSAGE_TEXT_SCALE_STEP,
        MESSAGE_TEXT_SCALE_DEFAULT,
    } from "$lib/utils/messageDisplay";
    import {
        encodeThemePreset,
        decodeThemePreset,
    } from "$lib/utils/themeShare";
    import {
        orderedPresetNames,
        isBuiltinPreset,
        defaultActivePresetName,
        resolveActivePreset,
    } from "$lib/utils/themePreset";

    /** A preset's look; the deployment's own theme is not in themePresets. */
    const lookOf = (name: string) =>
        resolveActivePreset(name, settingsState.themePresets);

    // Current edit state
    let draft = $state<ThemeColors>({
        ...getPresetColors(settingsState.activePreset),
    });
    /** The theme CSS as shown in the editor. Saved on blur, shared with the
     *  theme code, and applied while the preset is active. */
    let themeCss = $state(lookOf(settingsState.activePreset).css ?? "");
    let saveNameInput = $state("");
    let importText = $state("");
    let importError = $state("");
    let copied = $state(false);
    let renamingName = $state<string | null>(null);
    let renameValue = $state("");
    let fontFileInput = $state<HTMLInputElement | null>(null);
    let fontUploadError = $state<string | null>(null);
    let fontUploadBusy = $state(false);
    let deletePending = $state<string | null>(null);
    // Theme font: a picked file is staged here and uploaded only when the
    // theme is saved (the pick-then-confirm rule of PackUploadForm).
    let stagedFont = $state<{
        name: string;
        mimetype: string;
        bytes: ArrayBuffer;
    } | null>(null);
    let themeFontError = $state<string | null>(null);
    let themeFontBusy = $state(false);
    let themeFontInput = $state<HTMLInputElement | null>(null);
    /** The FontFace behind the staged preview line; not a reactive value. */
    let previewFace: FontFace | null = null;

    async function handleFontFile(e: Event) {
        const input = e.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        input.value = ""; // allow re-selecting the same filename later
        if (!file) return;
        fontUploadError = null;
        fontUploadBusy = true;
        const res = await uploadCustomFont(file);
        fontUploadBusy = false;
        if (!res.ok) fontUploadError = res.reason;
    }

    async function handleRemoveFont() {
        fontUploadBusy = true;
        fontUploadError = null;
        await removeCustomFont();
        fontUploadBusy = false;
    }

    const activePresetName = $derived(
        isBuiltinPreset(settingsState.activePreset) ||
            settingsState.themePresets[settingsState.activePreset]
            ? settingsState.activePreset
            : defaultActivePresetName(),
    );
    $effect(() => {
        const name = activePresetName;
        draft = untrack(() => ({ ...getPresetColors(name) }));
        themeCss = untrack(() => lookOf(name).css ?? "");
    });
    const activeIsBuiltin = $derived(isBuiltinPreset(activePresetName));
    const activeFont = $derived<ThemeFont | null>(
        lookOf(activePresetName).font ?? null,
    );
    /** The repo theme the active preset was installed from, if any. */
    const activeSource = $derived(
        settingsState.themePresets[activePresetName]?.source ?? null,
    );
    const allPresetNames = $derived(
        orderedPresetNames(settingsState.themePresets),
    );
    const currentBase = $derived(activeBase());

    const effective = $derived(resolveEffectiveColors(currentBase, draft));
    const warnings = $derived(paletteContrastWarnings(effective));

    function setColor(key: ThemeTokenKey, value: string) {
        if (activeIsBuiltin) return; // Built-ins are read-only
        draft = { ...draft, [key]: value };
        // Live-update the active custom preset
        saveCustomPreset(activePresetName, currentBase, draft);
        applyThemeColors(draft);
    }

    function resetColor(key: ThemeTokenKey) {
        if (activeIsBuiltin) return;
        const updated = { ...draft };
        delete updated[key];
        draft = updated;
        saveCustomPreset(activePresetName, currentBase, draft);
        applyThemeColors(draft);
    }

    function selectPreset(name: string) {
        setActivePreset(name);
        draft = { ...getPresetColors(name) };
        themeCss = lookOf(name).css ?? "";
        clearStagedFont();
    }

    function clearStagedFont() {
        removeFontFace(previewFace);
        previewFace = null;
        stagedFont = null;
        themeFontError = null;
    }

    function themeFontProblemText(problem: ThemeFontProblem): string {
        if (problem === "large") return t("themeColorEditor.fontTooLarge");
        if (problem === "empty") return t("themeColorEditor.fontNotAFont");
        return t("themeColorEditor.fontUnsupportedType");
    }

    /** Check and stage a picked font file. Nothing is uploaded here. */
    async function handleThemeFontFile(e: Event) {
        const input = e.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        input.value = ""; // allow re-selecting the same file later
        if (!file) return;
        themeFontError = null;
        const check = themeFontFileCheck({
            name: file.name,
            size: file.size,
            type: file.type,
        });
        if (!check.ok) {
            themeFontError = themeFontProblemText(check.problem);
            return;
        }
        themeFontBusy = true;
        try {
            const bytes = await file.arrayBuffer();
            // Validates by loading the face; a bad file leaves the old preview.
            previewFace = await swapFontFace(
                previewFace,
                THEME_FONT_PREVIEW_FAMILY,
                bytes,
            );
            stagedFont = {
                name: check.displayName,
                mimetype: check.mimetype,
                bytes,
            };
        } catch {
            themeFontError = t("themeColorEditor.fontNotAFont");
        } finally {
            themeFontBusy = false;
        }
    }

    /** Upload a staged font to the user's media repo. Throws on failure. */
    async function uploadStagedFont(staged: {
        name: string;
        mimetype: string;
        bytes: ArrayBuffer;
    }): Promise<ThemeFont> {
        const mxc = await uploadThemeFont(staged.bytes, staged.mimetype);
        return { mxc, name: staged.name, mimetype: staged.mimetype };
    }

    /** Save the staged font onto the active custom preset. */
    async function handleSaveThemeFont() {
        const staged = stagedFont;
        if (!staged || activeIsBuiltin) return;
        // Capture the target first: the user may switch presets mid-upload.
        const name = activePresetName;
        const base = currentBase;
        const colors = draft;
        const css = themeCss;
        themeFontBusy = true;
        themeFontError = null;
        try {
            const font = await uploadStagedFont(staged);
            saveCustomPreset(name, base, colors, font, css);
            clearStagedFont();
        } catch {
            themeFontError = t("themeColorEditor.fontUploadFailed");
        } finally {
            themeFontBusy = false;
        }
    }

    /** Drop the staged font and remove the active preset's font. */
    function handleRemoveThemeFont() {
        clearStagedFont();
        if (activeFont && !activeIsBuiltin) {
            saveCustomPreset(activePresetName, currentBase, draft, null);
        }
    }

    /** Save the theme CSS onto the active custom preset (on blur, like a colour). */
    function handleThemeCssSave() {
        if (activeIsBuiltin) return;
        // Incomplete CSS (an unclosed brace mid-edit) sanitises to nothing:
        // keep it in the box unsaved rather than wipe the stored copy.
        if (themeCss.trim() && !sanitizeThemeCss(themeCss)) return;
        saveCustomPreset(
            activePresetName,
            currentBase,
            draft,
            undefined,
            themeCss,
        );
    }

    function handleDelete(name: string) {
        deletePending = null;
        deleteCustomPreset(name);
    }

    async function handleSave() {
        const name = saveNameInput.trim();
        if (!name) return;
        // A staged font is uploaded now, as part of saving the theme. Without
        // one, saving keeps whatever font this name already has.
        let font: ThemeFont | undefined;
        const staged = stagedFont;
        if (staged) {
            themeFontBusy = true;
            themeFontError = null;
            try {
                font = await uploadStagedFont(staged);
            } catch {
                themeFontError = t("themeColorEditor.fontUploadFailed");
                return;
            } finally {
                themeFontBusy = false;
            }
        }
        try {
            saveCustomPreset(name, currentBase, draft, font, themeCss);
            setActivePreset(name);
            saveNameInput = "";
            clearStagedFont();
        } catch (err) {
            importError =
                err instanceof Error
                    ? err.message
                    : t("themeColorEditor.cannotSavePreset");
            setTimeout(() => {
                importError = "";
            }, 3000);
        }
    }

    async function handleCopy() {
        try {
            await navigator.clipboard.writeText(
                encodeThemePreset({
                    name: activePresetName || undefined,
                    base: currentBase,
                    colors: draft,
                    font: activeFont ?? undefined,
                    css: themeCss || undefined,
                }),
            );
            copied = true;
            setTimeout(() => {
                copied = false;
            }, 2000);
        } catch {
            // Permission denied or insecure context - do nothing
        }
    }

    async function handleImport() {
        const p = decodeThemePreset(importText);
        if (p === null) {
            importError = t("themeColorEditor.notAValidThemeCode");
        } else {
            try {
                // Same never-overwrite rule as the chat chip: an identical
                // preset is reused, otherwise the first free "Name N" is used.
                // A font is copied to this server before the save.
                await activateSharedPreset(p);
                draft = { ...p.colors };
                themeCss = p.css ?? "";
                importError = "";
                importText = "";
            } catch (err) {
                importError =
                    err instanceof Error
                        ? err.message
                        : t("themeColorEditor.cannotImportPreset");
            }
        }
    }

    function handleDuplicate() {
        if (!activeIsBuiltin) return;
        const copyName = t("themeColorEditor.copy", { activePresetName });
        forkActivePreset(copyName, draft);
        setActivePreset(copyName);
        draft = { ...getPresetColors(copyName) };
    }

    function startRename(name: string) {
        renamingName = name;
        renameValue = name;
    }

    function commitRename() {
        if (renamingName === null) return;
        const oldName = renamingName;
        const newName = renameValue.trim();
        renamingName = null;

        if (!newName || newName === oldName) {
            // Empty or unchanged - just cancel
            return;
        }

        const success = renameCustomPreset(oldName, newName);
        if (!success) {
            // Collision or invalid - keep editing
            renamingName = oldName;
        }
    }

    function cancelRename() {
        renamingName = null;
        renameValue = "";
    }

    function focus(el: HTMLElement) {
        el.focus();
    }

    onDestroy(() => {
        clearStagedFont();
        // Restore active preset's colors on unmount
        const activeColors = getPresetColors(settingsState.activePreset);
        applyThemeColors(
            Object.keys(activeColors).length > 0 ? activeColors : null,
        );
    });
</script>

<div>
    <p
        class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-3"
    >
        {t("themeColorEditor.themeColors")}
    </p>

    <!-- Top control row: Save | Import [Copy] -->
    <div class="flex flex-col gap-3 mb-4 pb-4 border-b border-zam-divider">
        <!-- Save section -->
        <div>
            <span class="text-xs text-zam-textMuted mb-1 block"
                >{t("common.save")}</span
            >
            <div class="flex items-center gap-2">
                <input
                    type="text"
                    bind:value={saveNameInput}
                    placeholder={t("themeColorEditor.presetName")}
                    class="flex-1 px-2.5 py-1.5 rounded bg-zam-backgroundTertiary text-sm text-zam-textPrimary border border-zam-divider focus:border-zam-accent outline-none"
                />
                <button
                    type="button"
                    class="px-3 py-1.5 rounded bg-zam-accent text-sm text-white hover:bg-zam-accent/90 disabled:opacity-50 transition-colors"
                    disabled={saveNameInput.trim() === ""}
                    onclick={handleSave}
                >
                    {t("themeColorEditor.savePreset")}
                </button>
            </div>
        </div>

        <!-- Import + Copy section -->
        <div>
            <span class="text-xs text-zam-textMuted mb-1 block"
                >{t("themeColorEditor.import")}</span
            >
            <div class="flex items-center gap-2">
                <input
                    type="text"
                    bind:value={importText}
                    placeholder={t("themeColorEditor.pasteThemeCode")}
                    class="flex-1 px-2.5 py-1.5 rounded bg-zam-backgroundTertiary text-sm text-zam-textPrimary border {importError
                        ? 'border-zam-danger'
                        : 'border-zam-divider focus:border-zam-accent'} outline-none"
                />
                <button
                    type="button"
                    class="px-3 py-1.5 rounded bg-zam-accent text-sm text-white hover:bg-zam-accent/90 disabled:opacity-50 transition-colors"
                    disabled={importText.trim() === ""}
                    onclick={handleImport}
                >
                    {t("themeColorEditor.import")}
                </button>
                <button
                    type="button"
                    class="px-3 py-1.5 rounded bg-zam-backgroundSecondary text-sm text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                    onclick={handleCopy}
                    title={t("themeColorEditor.copyCurrentPresetToClipboard")}
                >
                    {copied ? t("themeColorEditor.copied") : t("common.copy")}
                </button>
            </div>
        </div>
    </div>

    {#if importError}
        <p class="text-xs text-zam-danger mb-3">{importError}</p>
    {/if}

    <!-- Presets list -->
    <div class="mb-4">
        <p class="text-sm text-zam-textPrimary mb-2">
            {t("themeColorEditor.presets")}
        </p>
        <div class="flex flex-col gap-1">
            {#each allPresetNames as name (name)}
                {@const isBuiltin = isBuiltinPreset(name)}
                {@const isActive = name === activePresetName}
                {@const isRenaming = renamingName === name}
                <div
                    class="flex items-center gap-2 px-3 py-2 rounded {isActive
                        ? 'bg-zam-accent/20 border border-zam-accent'
                        : 'border border-zam-divider hover:bg-zam-messageHover'} transition-colors {isRenaming
                        ? ''
                        : 'cursor-pointer'}"
                    onclick={(e) => {
                        if (isRenaming) return;
                        // A click on a control in the row (rename ✎ / delete) must
                        // not also activate the preset. stopPropagation on those
                        // buttons is unreliable with Svelte's event delegation, so
                        // guard here on the actual click target.
                        if ((e.target as HTMLElement).closest("button")) return;
                        selectPreset(name);
                    }}
                    role="button"
                    tabindex={isRenaming ? -1 : 0}
                    onkeydown={(e) => {
                        // Enter/Space only activates when the ROW is focused. Keys
                        // typed in the rename input (a descendant) bubble here after
                        // commitRename has cleared the renaming flag, which would
                        // otherwise select the preset — ignore those.
                        if ((e.target as HTMLElement).closest("input, button"))
                            return;
                        if (
                            !isRenaming &&
                            (e.key === "Enter" || e.key === " ")
                        ) {
                            e.preventDefault();
                            selectPreset(name);
                        }
                    }}
                >
                    {#if isRenaming}
                        <input
                            type="text"
                            bind:value={renameValue}
                            class="flex-1 px-2 py-1 rounded bg-zam-backgroundTertiary text-sm text-zam-textPrimary border border-zam-accent outline-none"
                            onblur={commitRename}
                            onkeydown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    commitRename();
                                } else if (e.key === "Escape") {
                                    e.preventDefault();
                                    cancelRename();
                                }
                            }}
                            use:focus
                        />
                        <button
                            type="button"
                            class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                            onpointerdown={(e) => {
                                // pointerdown fires before the input's blur, and
                                // preventDefault keeps focus so onblur→commitRename
                                // never runs — otherwise "Cancel" would save.
                                e.preventDefault();
                                e.stopPropagation();
                                cancelRename();
                            }}
                        >
                            {t("common.cancel")}
                        </button>
                    {:else}
                        <span class="flex-1 text-sm text-zam-textPrimary"
                            >{name}</span
                        >
                        {#if isBuiltin}
                            <span
                                class="px-2 py-0.5 rounded bg-zam-backgroundTertiary text-xs text-zam-textMuted"
                                >{t("common.default")}</span
                            >
                        {:else if deletePending === name}
                            <span class="text-xs text-zam-textMuted"
                                >{t("themeColorEditor.delete")}</span
                            >
                            <button
                                type="button"
                                class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                                onclick={(e) => {
                                    e.stopPropagation();
                                    deletePending = null;
                                }}
                            >
                                {t("common.cancel")}
                            </button>
                            <button
                                type="button"
                                class="px-2 py-1 rounded text-xs text-white bg-zam-danger hover:bg-zam-dangerHover transition-colors"
                                aria-label={t(
                                    "themeColorEditor.confirmDelete",
                                    { name },
                                )}
                                onclick={(e) => {
                                    e.stopPropagation();
                                    handleDelete(name);
                                }}
                            >
                                {t("common.delete")}
                            </button>
                        {:else}
                            <button
                                type="button"
                                class="px-2 py-1 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                                onclick={(e) => {
                                    e.stopPropagation();
                                    startRename(name);
                                }}
                                title={t("themeColorEditor.rename")}
                            >
                                <Pencil size={12} />
                            </button>
                            <button
                                type="button"
                                class="px-2 py-1 rounded text-xs text-zam-danger hover:bg-zam-danger hover:text-white transition-colors"
                                aria-label={t("themeColorEditor.delete2", {
                                    name,
                                })}
                                onclick={(e) => {
                                    e.stopPropagation();
                                    deletePending = name;
                                }}
                            >
                                {t("common.delete")}
                            </button>
                        {/if}
                    {/if}
                </div>
            {/each}
        </div>
    </div>

    {#if activeSource}
        <p
            class="text-xs text-zam-textMuted mb-3"
            title={t("themeRepo.updateHint", { version: activeSource.version })}
        >
            {t("themeColorEditor.fromRepo", {
                repo: activeSource.repo,
                version: activeSource.version,
            })}
        </p>
    {/if}

    {#if activeIsBuiltin}
        <div
            class="mb-4 p-3 rounded bg-zam-backgroundTertiary border border-zam-divider"
        >
            <p class="text-sm text-zam-textPrimary mb-2">
                {t("themeColorEditor.builtInPresetsAreReadOnly")}
            </p>
            <button
                type="button"
                class="px-3 py-1.5 rounded bg-zam-accent text-sm text-white hover:bg-zam-accent/90 transition-colors"
                onclick={handleDuplicate}
            >
                {t("themeColorEditor.duplicateToCustomize")}
            </button>
        </div>
    {/if}

    <!-- Color pickers (grouped) -->
    <div class="mb-4">
        <p class="text-sm text-zam-textPrimary mb-3">
            {t("themeColorEditor.colors")}
        </p>

        <!-- Backgrounds -->
        <div class="mb-4">
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
            >
                {t("themeColorEditor.backgrounds")}
            </p>
            <div class="flex flex-col gap-2">
                {#each THEME_TOKENS.filter( (t) => ["background", "backgroundSecondary", "backgroundTertiary", "backgroundHover", "backgroundSelected", "backgroundRaised", "backgroundRaisedInSheet"].includes(t.key) ) as token}
                    <div
                        class="flex items-center gap-2 py-2 border-b border-zam-divider"
                    >
                        <span class="flex-1 text-sm text-zam-textPrimary"
                            >{token.label}</span
                        >
                        <input
                            type="color"
                            value={effective[token.key]}
                            oninput={(e) =>
                                setColor(token.key, e.currentTarget.value)}
                            disabled={activeIsBuiltin}
                            class="w-10 h-8 rounded {activeIsBuiltin
                                ? 'opacity-60 cursor-not-allowed'
                                : 'cursor-pointer'}"
                        />
                        <span class="text-xs text-zam-textMuted font-mono w-20"
                            >{effective[token.key]}</span
                        >
                        <button
                            type="button"
                            class="px-2 py-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-30 transition-colors"
                            onclick={() => resetColor(token.key)}
                            disabled={activeIsBuiltin}
                            title={t("themeColorEditor.resetToDefault")}
                        >
                            <X size={14} />
                        </button>
                    </div>
                {/each}
            </div>
        </div>

        <!-- Text -->
        <div class="mb-4">
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
            >
                {t("themeColorEditor.text")}
            </p>
            <div class="flex flex-col gap-2">
                {#each THEME_TOKENS.filter( (t) => ["textPrimary", "textSecondary", "textMuted"].includes(t.key) ) as token}
                    <div
                        class="flex items-center gap-2 py-2 border-b border-zam-divider"
                    >
                        <span class="flex-1 text-sm text-zam-textPrimary"
                            >{token.label}</span
                        >
                        <input
                            type="color"
                            value={effective[token.key]}
                            oninput={(e) =>
                                setColor(token.key, e.currentTarget.value)}
                            disabled={activeIsBuiltin}
                            class="w-10 h-8 rounded {activeIsBuiltin
                                ? 'opacity-60 cursor-not-allowed'
                                : 'cursor-pointer'}"
                        />
                        <span class="text-xs text-zam-textMuted font-mono w-20"
                            >{effective[token.key]}</span
                        >
                        <button
                            type="button"
                            class="px-2 py-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-30 transition-colors"
                            onclick={() => resetColor(token.key)}
                            disabled={activeIsBuiltin}
                            title={t("themeColorEditor.resetToDefault")}
                        >
                            <X size={14} />
                        </button>
                    </div>
                {/each}
            </div>
        </div>

        <!-- Accents & semantics -->
        <div class="mb-4">
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
            >
                {t("themeColorEditor.accentsSemantics")}
            </p>
            <div class="flex flex-col gap-2">
                {#each THEME_TOKENS.filter( (t) => ["accent", "link", "danger", "positive", "warning", "buttonSecondary", "switchOff"].includes(t.key) ) as token}
                    <div
                        class="flex items-center gap-2 py-2 border-b border-zam-divider"
                    >
                        <span class="flex-1 text-sm text-zam-textPrimary"
                            >{token.label}</span
                        >
                        <input
                            type="color"
                            value={effective[token.key]}
                            oninput={(e) =>
                                setColor(token.key, e.currentTarget.value)}
                            disabled={activeIsBuiltin}
                            class="w-10 h-8 rounded {activeIsBuiltin
                                ? 'opacity-60 cursor-not-allowed'
                                : 'cursor-pointer'}"
                        />
                        <span class="text-xs text-zam-textMuted font-mono w-20"
                            >{effective[token.key]}</span
                        >
                        <button
                            type="button"
                            class="px-2 py-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-30 transition-colors"
                            onclick={() => resetColor(token.key)}
                            disabled={activeIsBuiltin}
                            title={t("themeColorEditor.resetToDefault")}
                        >
                            <X size={14} />
                        </button>
                    </div>
                {/each}
            </div>
        </div>

        <!-- Presence -->
        <div class="mb-4">
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
            >
                {t("themeColorEditor.presence")}
            </p>
            <div class="flex flex-col gap-2">
                {#each THEME_TOKENS.filter( (t) => ["online", "idle", "dnd", "offline"].includes(t.key) ) as token}
                    <div
                        class="flex items-center gap-2 py-2 border-b border-zam-divider"
                    >
                        <span class="flex-1 text-sm text-zam-textPrimary"
                            >{token.label}</span
                        >
                        <input
                            type="color"
                            value={effective[token.key]}
                            oninput={(e) =>
                                setColor(token.key, e.currentTarget.value)}
                            disabled={activeIsBuiltin}
                            class="w-10 h-8 rounded {activeIsBuiltin
                                ? 'opacity-60 cursor-not-allowed'
                                : 'cursor-pointer'}"
                        />
                        <span class="text-xs text-zam-textMuted font-mono w-20"
                            >{effective[token.key]}</span
                        >
                        <button
                            type="button"
                            class="px-2 py-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-30 transition-colors"
                            onclick={() => resetColor(token.key)}
                            disabled={activeIsBuiltin}
                            title={t("themeColorEditor.resetToDefault")}
                        >
                            <X size={14} />
                        </button>
                    </div>
                {/each}
            </div>
        </div>

        <!-- Details -->
        <div class="mb-4">
            <p
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-2"
            >
                {t("themeColorEditor.details")}
            </p>
            <div class="flex flex-col gap-2">
                {#each THEME_TOKENS.filter( (t) => ["divider", "mention", "spoilerBackground", "ownBubbleBackground"].includes(t.key) ) as token}
                    <div
                        class="flex items-center gap-2 py-2 border-b border-zam-divider"
                    >
                        <span class="flex-1 text-sm text-zam-textPrimary"
                            >{token.label}</span
                        >
                        <input
                            type="color"
                            value={effective[token.key]}
                            oninput={(e) =>
                                setColor(token.key, e.currentTarget.value)}
                            disabled={activeIsBuiltin}
                            class="w-10 h-8 rounded {activeIsBuiltin
                                ? 'opacity-60 cursor-not-allowed'
                                : 'cursor-pointer'}"
                        />
                        <span class="text-xs text-zam-textMuted font-mono w-20"
                            >{effective[token.key]}</span
                        >
                        <button
                            type="button"
                            class="px-2 py-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-30 transition-colors"
                            onclick={() => resetColor(token.key)}
                            disabled={activeIsBuiltin}
                            title={t("themeColorEditor.resetToDefault")}
                        >
                            <X size={14} />
                        </button>
                    </div>
                {/each}
            </div>
        </div>
    </div>

    <!-- Theme font: carried in the theme code, saved to the user's own server -->
    <div class="mb-4 pb-4 border-b border-zam-divider">
        <p class="text-sm text-zam-textPrimary">
            {t("themeColorEditor.themeFont")}
        </p>
        <p class="text-xs text-zam-textMuted mb-2">
            {t("themeColorEditor.themeFontHint")}
        </p>
        <input
            bind:this={themeFontInput}
            type="file"
            accept=".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf"
            class="hidden"
            onchange={handleThemeFontFile}
        />
        <div class="flex flex-wrap items-center gap-2">
            <button
                type="button"
                class="px-3 py-1.5 rounded bg-zam-backgroundSecondary text-sm text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-50 transition-colors"
                onclick={() => themeFontInput?.click()}
                disabled={activeIsBuiltin || themeFontBusy}
            >
                {t("themeColorEditor.chooseFont")}
            </button>
            {#if stagedFont}
                <button
                    type="button"
                    class="px-3 py-1.5 rounded bg-zam-accent text-sm text-white hover:bg-zam-accent/90 disabled:opacity-50 transition-colors"
                    onclick={handleSaveThemeFont}
                    disabled={activeIsBuiltin || themeFontBusy}
                >
                    {t("themeColorEditor.saveFont")}
                </button>
            {/if}
            {#if stagedFont || activeFont}
                <button
                    type="button"
                    class="px-2 py-1 rounded text-xs text-zam-danger hover:bg-zam-danger hover:text-white disabled:opacity-50 transition-colors"
                    onclick={handleRemoveThemeFont}
                    disabled={activeIsBuiltin || themeFontBusy}
                >
                    {t("themeColorEditor.removeFont")}
                </button>
            {/if}
        </div>
        {#if stagedFont}
            <p class="mt-1 text-xs text-zam-textMuted">
                {t("themeColorEditor.fontReadyToSave", {
                    name: stagedFont.name,
                })}
            </p>
        {:else if activeFont}
            <p class="mt-1 text-xs text-zam-textMuted">
                {t("themeColorEditor.fontInUse", { name: activeFont.name })}
            </p>
        {/if}
        {#if activeFont && themeFontStatus.error}
            <p class="mt-1 text-xs text-zam-danger">
                {t("themeColorEditor.fontUnavailable", {
                    reason: themeFontStatus.error,
                })}
            </p>
        {/if}
        {#if themeFontError}
            <p class="mt-1 text-xs text-zam-danger">{themeFontError}</p>
        {/if}
        <p
            class="mt-3 text-zam-textPrimary"
            style="font-size: 0.875rem;{stagedFont
                ? ` font-family: "${THEME_FONT_PREVIEW_FAMILY}", sans-serif;`
                : ''}"
        >
            {t("themeColorEditor.theQuickBrownFoxJumpsOver")}
        </p>
    </div>

    <!-- Theme CSS: carried in the theme code and synced with the theme -->
    {#if !activeIsBuiltin}
        <div class="mb-4 pb-4 border-b border-zam-divider">
            <p class="text-sm text-zam-textPrimary">
                {t("themeColorEditor.themeCss")}
            </p>
            <textarea
                class="mt-2 w-full min-h-40 rounded border border-zam-divider bg-zam-backgroundTertiary p-2 font-mono text-xs text-zam-textPrimary focus:outline-none focus:ring-2 focus:ring-zam-accent"
                spellcheck="false"
                autocapitalize="off"
                autocomplete="off"
                dir="ltr"
                maxlength={THEME_CSS_MAX}
                aria-label={t("themeColorEditor.themeCss")}
                bind:value={themeCss}
                onchange={handleThemeCssSave}
            ></textarea>
            <p class="mt-1 text-xs text-zam-textMuted">
                {t("themeColorEditor.themeCssHint")}
            </p>
            <p class="mt-1 text-xs text-zam-textMuted">
                {t("themeColorEditor.themeCssRecovery")}
            </p>
            {#if themeCssWasChanged(themeCss)}
                <p class="mt-1 text-xs text-zam-danger">
                    {t("themeColorEditor.themeCssRemoved")}
                </p>
            {/if}
        </div>
    {/if}

    <!-- Contrast warnings -->
    {#if warnings.length > 0}
        <div class="mb-4">
            <p class="text-sm text-zam-textPrimary mb-2">
                {t("themeColorEditor.contrastWarnings")}
            </p>
            <div class="flex flex-col gap-1">
                {#each warnings as warning}
                    <p class="text-xs text-zam-danger">
                        <TriangleAlert
                            size={12}
                            class="inline-block align-[-2px] mr-1"
                        />{warning.label}: {warning.ratio}:1
                    </p>
                {/each}
            </div>
        </div>
    {/if}

    <!-- Message display -->
    <div class="mt-6 pt-4 border-t border-zam-divider">
        <p class="text-sm font-semibold text-zam-textPrimary">
            {t("themeColorEditor.messageDisplay")}
        </p>
        <p class="text-xs text-zam-textMuted mb-3">
            {t("themeColorEditor.savedOnThisDeviceOnlyNot")}
        </p>

        <div class="flex items-center justify-between mb-1">
            <label
                class="block text-sm text-zam-textPrimary"
                for="interface-scale-range"
            >
                {t("themeColorEditor.interfaceScale", {
                    percent: settingsState.interfaceScale,
                })}
            </label>
            <button
                type="button"
                class="px-2 py-0.5 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                onclick={() => setInterfaceScale(INTERFACE_SCALE_DEFAULT)}
            >
                {t("themeColorEditor.resetToDefault")}
            </button>
        </div>
        <input
            id="interface-scale-range"
            type="range"
            min={INTERFACE_SCALE_MIN}
            max={INTERFACE_SCALE_MAX}
            step={INTERFACE_SCALE_STEP}
            class="w-full accent-zam-accent"
            value={settingsState.interfaceScale}
            oninput={(e) => setInterfaceScale(Number(e.currentTarget.value))}
        />
        <p class="mt-1 text-xs text-zam-textMuted">
            {t("themeColorEditor.scalesAllTextAndSpacingAcross")}
        </p>

        <div class="flex items-center justify-between mt-4 mb-1">
            <label
                class="block text-sm text-zam-textPrimary"
                for="message-text-scale-range"
            >
                {t("themeColorEditor.messageTextScale", {
                    percent: settingsState.messageTextScale,
                })}
            </label>
            <button
                type="button"
                class="px-2 py-0.5 rounded text-xs text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors"
                onclick={() => setMessageTextScale(MESSAGE_TEXT_SCALE_DEFAULT)}
            >
                {t("themeColorEditor.resetToDefault")}
            </button>
        </div>
        <input
            id="message-text-scale-range"
            type="range"
            min={MESSAGE_TEXT_SCALE_MIN}
            max={MESSAGE_TEXT_SCALE_MAX}
            step={MESSAGE_TEXT_SCALE_STEP}
            class="w-full accent-zam-accent"
            value={settingsState.messageTextScale}
            oninput={(e) => setMessageTextScale(Number(e.currentTarget.value))}
        />
        <p class="mt-1 text-xs text-zam-textMuted">
            {t("themeColorEditor.messageTextScaleHint")}
        </p>

        <label
            class="block text-sm text-zam-textPrimary mt-4 mb-1"
            for="msg-font-select"
        >
            {t("themeColorEditor.font")}
        </label>
        <select
            id="msg-font-select"
            class="input-dark rounded px-2 py-1 w-full"
            value={settingsState.messageFont}
            onchange={(e) =>
                setMessageFont(e.currentTarget.value as MessageFontKey)}
        >
            {#each MESSAGE_FONTS as f (f.key)}
                <option value={f.key}>{f.label}</option>
            {/each}
            {#if settingsState.customFontName}
                <option value="custom"
                    >{t("themeColorEditor.custom", {
                        customFontName: settingsState.customFontName,
                    })}</option
                >
            {/if}
        </select>
        <input
            bind:this={fontFileInput}
            type="file"
            accept=".woff2,.ttf,.otf"
            class="hidden"
            onchange={handleFontFile}
        />
        <div class="mt-2 flex flex-wrap items-center gap-2">
            <button
                type="button"
                class="px-3 py-1.5 rounded bg-zam-backgroundSecondary text-sm text-zam-textPrimary hover:bg-zam-messageHover disabled:opacity-50 transition-colors"
                onclick={() => fontFileInput?.click()}
                disabled={fontUploadBusy}
            >
                {settingsState.customFontName
                    ? t("themeColorEditor.replaceCustomFont")
                    : t("themeColorEditor.uploadCustomFont")}
            </button>
            {#if settingsState.customFontName}
                <button
                    type="button"
                    class="px-2 py-1 rounded text-xs text-zam-danger hover:bg-zam-danger hover:text-white disabled:opacity-50 transition-colors"
                    onclick={handleRemoveFont}
                    disabled={fontUploadBusy}
                >
                    {t("common.remove")}
                </button>
            {/if}
        </div>
        {#if fontUploadError}
            <p class="mt-1 text-xs text-zam-danger">{fontUploadError}</p>
        {/if}
        <p class="mt-1 text-xs text-zam-textMuted">
            {t("themeColorEditor.woff2TtfOrOtfUpTo")}
        </p>

        <p
            class="mt-3 text-zam-textPrimary"
            style="font-size: 0.875rem; font-family: {messageFontFamily(
                settingsState.messageFont,
            ) ?? 'inherit'};"
        >
            {t("themeColorEditor.theQuickBrownFoxJumpsOver")}
        </p>
    </div>
</div>
