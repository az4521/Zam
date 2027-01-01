<script lang="ts">
    import Select from "$lib/components/ui/Select.svelte";
    import SettingRow from "$lib/components/settings/SettingRow.svelte";
    import { LOCALES, getLocale, setLocale, t, type Locale } from "$lib/i18n";
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";
    import ThemeColorEditor from "$lib/components/settings/ThemeColorEditor.svelte";
    import OptionSelector from "$lib/components/ui/OptionSelector.svelte";
    import {
        setRightAlignOwnBubbles,
        setBubbleAllMessages,
        setFloatingComposer,
        setHighlightMentions,
        setShowNameColours,
        setTimeClock,
        setDateStyle,
        setCustomDatePattern,
        setAlwaysAbsolute,
        setReduceMotion,
        setKeepSidebarOpen,
        setRoomListStyle,
        setRoomPictureSize,
        isClassicRoomList,
        setSplitHomeDms,
        setHideEmptyHome,
        setHomeShowsAllRooms,
        setHideMutedUnread,
        setSpaceClickOverview,
        type RoomListStyle,
        type RoomPictureSize,
        settingsState,
    } from "$lib/stores/settings.svelte";
    import {
        previewDatePattern,
        type TimeClock,
        type DateStyle,
    } from "$lib/utils/timeFormat";

    const timeOptions: Array<{ value: TimeClock; label: string }> = [
        { value: "12h", label: t("appearanceSettings.12Hour") },
        { value: "24h", label: t("appearanceSettings.24Hour") },
    ];
    const dateOptions: Array<{ value: DateStyle; label: string }> = [
        { value: "default", label: t("common.default") },
        { value: "iso", label: "ISO" },
        { value: "dmy", label: "D/M/Y" },
        { value: "mdy", label: "M/D/Y" },
        { value: "custom", label: t("appearanceSettings.custom") },
    ];

    const roomListOptions: Array<{ value: RoomListStyle; label: string }> = [
        { value: "channels", label: t("appearanceSettings.roomListChannels") },
        { value: "classic", label: t("appearanceSettings.roomListClassic") },
        {
            value: "classic-names",
            label: t("appearanceSettings.roomListClassicNames"),
        },
    ];
    const pictureSizeOptions: Array<{ value: RoomPictureSize; label: string }> =
        [
            { value: "large", label: t("appearanceSettings.roomPictureLarge") },
            {
                value: "medium",
                label: t("appearanceSettings.roomPictureMedium"),
            },
            { value: "small", label: t("appearanceSettings.roomPictureSmall") },
        ];

    let customDraft = $state(settingsState.customDatePattern);
    const customPreview = $derived(previewDatePattern(customDraft));
    function onCustomInput(
        e: Event & { currentTarget: HTMLInputElement },
    ): void {
        customDraft = e.currentTarget.value;
        // Only persist patterns date-fns accepts, so a mid-typing invalid
        // pattern never blanks every timestamp in the app.
        if (previewDatePattern(customDraft) !== null)
            setCustomDatePattern(customDraft);
    }

    const currentLocale = getLocale();

    function onLocaleChange(e: Event & { currentTarget: HTMLSelectElement }) {
        setLocale(e.currentTarget.value as Locale);
    }
</script>

<div class="space-y-6">
    <section data-setting-anchor="appearance-language">
        <p class="section-heading mb-3">
            {t("appearanceSettings.language")}
        </p>
        <SettingRow
            title={t("appearanceSettings.displayLanguage")}
            hint={t("appearanceSettings.displayLanguageHint")}
        >
            <Select
                variant="row"
                label={t("appearanceSettings.displayLanguage")}
                value={currentLocale}
                onchange={onLocaleChange}
            >
                {#each LOCALES as l (l.code)}
                    <!-- Each language names itself (in its own script and
                         direction), with the English name for everyone else. -->
                    <option value={l.code}>
                        {l.nativeName === l.englishName
                            ? l.nativeName
                            : `${l.nativeName} (${l.englishName})`}
                    </option>
                {/each}
            </Select>
        </SettingRow>
    </section>
    <section data-setting-anchor="appearance-layout">
        <p class="section-heading mb-3">
            {t("appearanceSettings.layout")}
        </p>
        <SettingRow
            anchor="theme-rightalign"
            title={t("appearanceSettings.rightAlignMyMessagesBubbleLayout")}
        >
            <ToggleSwitch
                checked={settingsState.rightAlignOwnBubbles}
                onChange={setRightAlignOwnBubbles}
                label={t("appearanceSettings.rightAlignMyMessagesBubbleLayout")}
            />
        </SettingRow>
        <SettingRow
            anchor="theme-bubbleall"
            title={t("appearanceSettings.bubbleAllMessages")}
            hint={t("appearanceSettings.bubbleAllMessagesDesc")}
        >
            <ToggleSwitch
                checked={settingsState.bubbleAllMessages}
                onChange={setBubbleAllMessages}
                label={t("appearanceSettings.bubbleAllMessages")}
            />
        </SettingRow>
        <SettingRow
            anchor="appearance-floatingcomposer"
            title={t("appearanceSettings.floatingComposer")}
            hint={t("appearanceSettings.floatingComposerDesc")}
        >
            <ToggleSwitch
                checked={settingsState.floatingComposer}
                onChange={setFloatingComposer}
                label={t("appearanceSettings.floatingComposer")}
            />
        </SettingRow>
        <SettingRow
            anchor="appearance-mentionhighlights"
            title={t("appearanceSettings.highlightMentions")}
            hint={t("appearanceSettings.highlightMentionsDesc")}
        >
            <ToggleSwitch
                checked={settingsState.highlightMentions}
                onChange={setHighlightMentions}
                label={t("appearanceSettings.highlightMentions")}
            />
        </SettingRow>
        <SettingRow
            anchor="appearance-namecolours"
            title={t("appearanceSettings.showNameColours")}
            hint={t("appearanceSettings.drawPeopleSNamesInThe")}
        >
            <ToggleSwitch
                checked={settingsState.showNameColours}
                onChange={setShowNameColours}
                label={t("appearanceSettings.showNameColours")}
            />
        </SettingRow>
        <SettingRow
            anchor="appearance-keepsidebar"
            title={t("appearanceSettings.keepRoomListOpen")}
            hint={t("appearanceSettings.donTAutoCloseTheRoom")}
        >
            <ToggleSwitch
                checked={settingsState.keepSidebarOpen}
                onChange={setKeepSidebarOpen}
                label={t("appearanceSettings.keepRoomListOpen")}
            />
        </SettingRow>
        <SettingRow
            anchor="appearance-roomliststyle"
            title={t("appearanceSettings.roomListStyle")}
            hint={t("appearanceSettings.roomListStyleHint")}
        >
            <OptionSelector
                collapse
                value={settingsState.roomListStyle}
                options={roomListOptions}
                onChange={setRoomListStyle}
                ariaLabel={t("appearanceSettings.roomListStyle")}
            />
        </SettingRow>
        {#if isClassicRoomList()}
            <SettingRow nested title={t("appearanceSettings.roomPictureSize")}>
                <OptionSelector
                    collapse
                    value={settingsState.roomPictureSize}
                    options={pictureSizeOptions}
                    onChange={setRoomPictureSize}
                    ariaLabel={t("appearanceSettings.roomPictureSize")}
                />
            </SettingRow>
        {/if}
        <SettingRow
            anchor="appearance-splithomedms"
            title={t("appearanceSettings.splitHomeDms")}
            hint={t("appearanceSettings.splitHomeDmsDesc")}
        >
            <ToggleSwitch
                checked={settingsState.splitHomeDms}
                onChange={setSplitHomeDms}
                label={t("appearanceSettings.splitHomeDms")}
            />
        </SettingRow>
        {#if settingsState.splitHomeDms}
            <SettingRow
                nested
                title={t("appearanceSettings.hideEmptyHome")}
                hint={t("appearanceSettings.hideEmptyHomeDesc")}
            >
                <ToggleSwitch
                    checked={settingsState.hideEmptyHome}
                    onChange={setHideEmptyHome}
                    label={t("appearanceSettings.hideEmptyHome")}
                />
            </SettingRow>
        {/if}
        <SettingRow
            anchor="appearance-homeallrooms"
            title={t("appearanceSettings.homeAllRooms")}
            hint={t("appearanceSettings.homeAllRoomsDesc")}
        >
            <ToggleSwitch
                checked={settingsState.homeShowsAllRooms}
                onChange={setHomeShowsAllRooms}
                label={t("appearanceSettings.homeAllRooms")}
            />
        </SettingRow>
        <SettingRow
            anchor="appearance-hidemutedunread"
            title={t("appearanceSettings.hideMutedUnread")}
            hint={t("appearanceSettings.hideMutedUnreadDesc")}
        >
            <ToggleSwitch
                checked={settingsState.hideMutedUnread}
                onChange={setHideMutedUnread}
                label={t("appearanceSettings.hideMutedUnread")}
            />
        </SettingRow>
        <SettingRow
            anchor="appearance-spaceclickoverview"
            title={t("appearanceSettings.spaceClickOverview")}
            hint={t("appearanceSettings.spaceClickOverviewDesc")}
        >
            <ToggleSwitch
                checked={settingsState.spaceClickOverview}
                onChange={setSpaceClickOverview}
                label={t("appearanceSettings.spaceClickOverview")}
            />
        </SettingRow>
    </section>
    <ThemeColorEditor />

    <section data-setting-anchor="cust-timestamps">
        <p class="section-heading mb-3">
            {t("appearanceSettings.timestamps")}
        </p>

        <SettingRow title={t("appearanceSettings.timeFormat")}>
            <OptionSelector
                collapse
                value={settingsState.timeClock}
                options={timeOptions}
                onChange={setTimeClock}
                ariaLabel={t("appearanceSettings.timeFormat")}
            />
        </SettingRow>

        <SettingRow title={t("appearanceSettings.dateFormat")}>
            <OptionSelector
                collapse
                value={settingsState.dateStyle}
                options={dateOptions}
                onChange={setDateStyle}
                ariaLabel={t("appearanceSettings.dateFormat")}
            />
        </SettingRow>

        {#if settingsState.dateStyle === "custom"}
            <div class="setting-row setting-row-tall">
                <label
                    class="text-sm text-zam-textPrimary"
                    for="custom-date-pattern"
                    >{t("appearanceSettings.customDatePattern")}</label
                >
                <input
                    enterkeyhint="done"
                    id="custom-date-pattern"
                    type="text"
                    value={customDraft}
                    oninput={onCustomInput}
                    spellcheck="false"
                    autocomplete="off"
                    autocapitalize="off"
                    placeholder={t("appearanceSettings.yyyyMmDd")}
                    class="mt-2 w-full px-2.5 py-1.5 rounded bg-zam-backgroundTertiary text-sm text-zam-textPrimary border {customPreview ===
                    null
                        ? 'border-zam-danger'
                        : 'border-zam-divider focus:border-zam-accent'} outline-none"
                />
                {#if customPreview !== null}
                    <p class="mt-1.5 text-xs text-zam-textMuted">
                        {t("appearanceSettings.preview")}
                        <span class="text-zam-textPrimary">{customPreview}</span
                        >
                        {t("appearanceSettings.dateFnsTokensEGYyyy")}
                    </p>
                {:else}
                    <p class="mt-1.5 text-xs text-zam-danger">
                        {t(
                            "appearanceSettings.invalidFormatUseLowercaseDateFns",
                        )}
                    </p>
                {/if}
            </div>
        {/if}

        <SettingRow
            title={t("appearanceSettings.alwaysShowAbsoluteDates")}
            hint={t("appearanceSettings.replaceTodayAndYesterdayWithThe")}
        >
            <ToggleSwitch
                checked={settingsState.alwaysAbsolute}
                onChange={setAlwaysAbsolute}
                label={t("appearanceSettings.alwaysShowAbsoluteDates")}
            />
        </SettingRow>
    </section>

    <section data-setting-anchor="appearance-reducemotion">
        <SettingRow
            title={t("appearanceSettings.reduceMotion")}
            hint={t(
                "appearanceSettings.minimizeAnimationsAndTransitionsYourDevice",
            )}
        >
            <ToggleSwitch
                checked={settingsState.reduceMotion}
                onChange={setReduceMotion}
                label={t("appearanceSettings.reduceMotion")}
            />
        </SettingRow>
    </section>
</div>
