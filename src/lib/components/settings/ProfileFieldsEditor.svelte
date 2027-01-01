<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { onMount } from "svelte";
    import SettingRow from "$lib/components/settings/SettingRow.svelte";
    import Select from "$lib/components/ui/Select.svelte";
    import { t } from "$lib/i18n";
    import {
        fetchOwnExtendedProfile,
        mxcToHttp,
        setOwnProfileField,
        uploadContent,
    } from "$lib/matrix/client";
    import { Smile, X } from "lucide-svelte";
    import EmojiPicker from "$lib/components/ui/EmojiPicker.svelte";
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";
    import UserProfileCard from "$lib/components/ui/UserProfileCard.svelte";
    import { auth } from "$lib/stores/auth.svelte";
    import { changeOwnStatusMessage } from "$lib/stores/presence.svelte";
    import {
        setShareCallStatus,
        settingsState,
    } from "$lib/stores/settings.svelte";
    import { setCachedProfile } from "$lib/stores/profileFields.svelte";
    import {
        readPageSnapshot,
        writePageSnapshot,
    } from "$lib/utils/pageSnapshot";
    import {
        DEFAULT_COLOUR_ON_DARK,
        DEFAULT_COLOUR_ON_LIGHT,
        MAX_BIOGRAPHY_LENGTH,
        MAX_CONNECTIONS,
        MAX_CONNECTION_DESCRIPTION,
        MAX_STATUS_EMOJI_LENGTH,
        MAX_STATUS_TEXT_LENGTH,
        PROFILE_FIELDS,
        buildBiography,
        buildConnections,
        buildStatus,
        connectionsProblem,
        groupTimezones,
        joinTimezone,
        knownTimezones,
        parseBanner,
        parseBiography,
        parseColourPreference,
        parseConnections,
        parsePronouns,
        parseStatus,
        parseTimezone,
        splitTimezone,
        timezoneCityLabel,
        planFieldWrite,
        applyFieldOps,
        formatStatusMessage,
        planLegacyStatusMirror,
        pronounsToText,
        readField,
        statusProblem,
        textToPronouns,
        type ExtendedProfile,
        type FieldKeys,
        type FieldOp,
        type ProfileConnection,
    } from "$lib/utils/extendedProfile";
    import { bannerThumbSize } from "$lib/utils/bannerThumb";
    import {
        profileFieldAllowed,
        type Capabilities,
    } from "$lib/utils/serverCapabilities";

    interface Props {
        capabilities: Capabilities | null;
        displayName: string;
        /** The avatar as it stands, for the card preview. */
        avatarSrc: string | null;
    }
    let { capabilities, displayName, avatarSrc }: Props = $props();

    // `extProfile` is the last server copy; the draft values are what the
    // inputs edit. Each field is dirty when its draft differs from the copy.
    // Until the server answers, that copy is the one from last time, or an empty
    // form on the first visit; null (no form at all) when there is no support.
    const lastProfile = readPageSnapshot<{ profile: ExtendedProfile | null }>(
        "profile",
        auth.userId,
    );
    let extProfile = $state<ExtendedProfile | null>(
        lastProfile ? lastProfile.profile : {},
    );
    let loading = $state(true);
    let pronounsText = $state("");
    let statusText = $state("");
    let statusEmoji = $state("");
    let bioText = $state("");
    let timezoneText = $state("");
    // The region half of the two-step timezone picker. Kept apart from
    // timezoneText because a region can be chosen before its city.
    let tzRegion = $state("");
    let bannerMxc = $state<string | null>(null);
    let colourDark = $state<string | null>(null);
    let colourLight = $state<string | null>(null);
    let connectionRows = $state<ProfileConnection[]>([]);

    let emojiPickerOpen = $state(false);
    let bannerInput: HTMLInputElement | undefined = $state();
    let bannerUploading = $state(false);
    let busy = $state(false);
    let error = $state("");
    let saved = $state(false);

    const timezones = knownTimezones();
    const tzGroups = $derived(
        groupTimezones(timezones, [
            parseTimezone(timezoneText),
            parseTimezone(readField(extProfile, PROFILE_FIELDS.timezone)),
        ]),
    );
    const tzCity = $derived(
        timezoneText ? splitTimezone(timezoneText).city : "",
    );

    const savedPronouns = $derived(
        parsePronouns(readField(extProfile, PROFILE_FIELDS.pronouns)),
    );
    const savedStatus = $derived(
        parseStatus(readField(extProfile, PROFILE_FIELDS.status)),
    );
    const savedBio = $derived(
        parseBiography(readField(extProfile, PROFILE_FIELDS.biography)),
    );
    const savedTimezone = $derived(
        parseTimezone(readField(extProfile, PROFILE_FIELDS.timezone)) ?? "",
    );
    const savedBanner = $derived(
        parseBanner(readField(extProfile, PROFILE_FIELDS.banner)),
    );
    const savedColour = $derived(
        parseColourPreference(
            readField(extProfile, PROFILE_FIELDS.usernameColour),
        ),
    );
    const savedConnections = $derived(
        parseConnections(readField(extProfile, PROFILE_FIELDS.connections)),
    );

    const allowed = (field: FieldKeys) =>
        profileFieldAllowed(
            field.specced ? field.stable : (field.unstable ?? field.stable),
            capabilities,
        );

    const pronounsDirty = $derived(
        pronounsText.trim() !== pronounsToText(savedPronouns),
    );
    const statusDirty = $derived(
        statusText.trim() !== (savedStatus?.text ?? "") ||
            statusEmoji.trim() !== (savedStatus?.emoji ?? ""),
    );
    const bioDirty = $derived(bioText.trim() !== savedBio.trim());
    const timezoneDirty = $derived(timezoneText.trim() !== savedTimezone);
    const bannerDirty = $derived(bannerMxc !== savedBanner);
    const colourDirty = $derived(
        colourDark !== (savedColour?.on_dark ?? null) ||
            colourLight !== (savedColour?.on_light ?? null),
    );
    const connectionsDirty = $derived(
        JSON.stringify(buildConnections(connectionRows) ?? []) !==
            JSON.stringify(savedConnections),
    );

    const statusIssue = $derived(statusProblem(statusText, statusEmoji));
    const timezoneIssue = $derived(
        timezoneText.trim() && !parseTimezone(timezoneText)
            ? t("profileFieldsEditor.useATimezoneNameLikeEurope")
            : tzRegion && !timezoneText.trim()
              ? t("profileFieldsEditor.chooseACity2")
              : null,
    );
    const connectionsIssue = $derived(connectionsProblem(connectionRows));
    const problem = $derived(statusIssue ?? timezoneIssue ?? connectionsIssue);

    const dirty = $derived(
        (pronounsDirty && allowed(PROFILE_FIELDS.pronouns)) ||
            (statusDirty && allowed(PROFILE_FIELDS.status)) ||
            (bioDirty && allowed(PROFILE_FIELDS.biography)) ||
            (timezoneDirty && allowed(PROFILE_FIELDS.timezone)) ||
            (bannerDirty && allowed(PROFILE_FIELDS.banner)) ||
            (colourDirty && allowed(PROFILE_FIELDS.usernameColour)) ||
            (connectionsDirty && allowed(PROFILE_FIELDS.connections)),
    );

    // Rendered max-w-sm x h-20 (384 x 80 CSS px); sized by devicePixelRatio (issue #75).
    const bannerSrc = $derived.by(() => {
        const px = bannerThumbSize(384, 80, globalThis.devicePixelRatio);
        return mxcToHttp(bannerMxc, px.width, px.height, "scale");
    });

    function resetDrafts() {
        pronounsText = pronounsToText(savedPronouns);
        statusText = savedStatus?.text ?? "";
        statusEmoji = savedStatus?.emoji ?? "";
        bioText = savedBio;
        setTimezone(savedTimezone);
        bannerMxc = savedBanner;
        colourDark = savedColour?.on_dark ?? null;
        colourLight = savedColour?.on_light ?? null;
        connectionRows = savedConnections.map((c) => ({ ...c }));
    }

    function setTimezone(zone: string) {
        timezoneText = zone;
        tzRegion = zone ? splitTimezone(zone).region : "";
    }

    function useBrowserTimezone() {
        setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    }

    function chooseTzRegion(region: string) {
        tzRegion = region;
        // A new region has no city yet; the old zone no longer applies.
        if (!timezoneText || splitTimezone(timezoneText).region !== region) {
            timezoneText = "";
        }
    }

    function chooseTzCity(city: string) {
        timezoneText = city ? joinTimezone(tzRegion, city) : "";
    }

    function chooseColour() {
        colourDark = DEFAULT_COLOUR_ON_DARK;
        colourLight = DEFAULT_COLOUR_ON_LIGHT;
    }

    function clearColour() {
        colourDark = null;
        colourLight = null;
    }

    async function selectBanner(event: Event) {
        const file = (event.currentTarget as HTMLInputElement).files?.[0];
        if (bannerInput) bannerInput.value = "";
        if (!file) return;
        bannerUploading = true;
        error = "";
        try {
            bannerMxc = await uploadContent(file);
        } catch (e) {
            error =
                (e as Error)?.message ??
                t("profileFieldsEditor.bannerUploadFailed");
        } finally {
            bannerUploading = false;
        }
    }

    function addConnection() {
        if (connectionRows.length >= MAX_CONNECTIONS) return;
        connectionRows = [...connectionRows, { description: "", uri: "" }];
    }

    function removeConnection(index: number) {
        connectionRows = connectionRows.filter((_, i) => i !== index);
    }

    // The writes Save would make. The card preview applies them to the saved
    // profile, so it shows exactly what others will see after saving.
    const pendingOps = $derived.by(() => {
        const ops: FieldOp[] = [];
        const plan = (
            field: FieldKeys,
            isDirty: boolean,
            value: unknown | null,
        ) => {
            if (isDirty && allowed(field)) {
                ops.push(...planFieldWrite(extProfile, field, value));
            }
        };
        const pronouns = textToPronouns(
            pronounsText,
            savedPronouns,
            navigator.language.split("-")[0] || "en",
        );
        plan(
            PROFILE_FIELDS.pronouns,
            pronounsDirty,
            pronouns.length ? pronouns : null,
        );
        const status = buildStatus(statusText, statusEmoji);
        plan(PROFILE_FIELDS.status, statusDirty, status);
        if (statusDirty && allowed(PROFILE_FIELDS.status)) {
            ops.push(...planLegacyStatusMirror(extProfile, status));
        }
        plan(PROFILE_FIELDS.biography, bioDirty, buildBiography(bioText));
        plan(
            PROFILE_FIELDS.timezone,
            timezoneDirty,
            parseTimezone(timezoneText),
        );
        plan(PROFILE_FIELDS.banner, bannerDirty, bannerMxc);
        plan(
            PROFILE_FIELDS.usernameColour,
            colourDirty,
            colourDark && colourLight
                ? { on_dark: colourDark, on_light: colourLight }
                : null,
        );
        plan(
            PROFILE_FIELDS.connections,
            connectionsDirty,
            buildConnections(connectionRows),
        );
        return ops;
    });
    const previewProfile = $derived(applyFieldOps(extProfile, pendingOps));

    async function save() {
        if (busy || !dirty || problem) return;
        busy = true;
        error = "";
        const ops = pendingOps;
        const status = buildStatus(statusText, statusEmoji);
        try {
            for (const op of ops) await setOwnProfileField(op.key, op.value);
            if (statusDirty && allowed(PROFILE_FIELDS.status)) {
                // Sable shows only the presence message. A server with
                // presence off must not fail the profile save.
                await changeOwnStatusMessage(formatStatusMessage(status)).catch(
                    () => {},
                );
            }
            showLoadedProfile(await fetchOwnExtendedProfile());
            if (auth.userId) setCachedProfile(auth.userId, extProfile);
            resetDrafts();
            saved = true;
            setTimeout(() => (saved = false), 2000);
        } catch (e) {
            error =
                (e as Error)?.message ??
                t("profileFieldsEditor.failedToSaveProfileFields");
        } finally {
            busy = false;
        }
    }

    function showLoadedProfile(profile: ExtendedProfile | null) {
        extProfile = profile;
        writePageSnapshot("profile", auth.userId, { profile });
    }

    async function load() {
        try {
            const profile = await fetchOwnExtendedProfile();
            // someone who already started typing keeps their text
            const edited = dirty;
            showLoadedProfile(profile);
            if (!edited) resetDrafts();
        } catch {
            if (!lastProfile) extProfile = null;
        } finally {
            loading = false;
        }
    }

    resetDrafts();
    onMount(() => void load());

    const inputClass =
        "w-full bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2 outline-none";
    const smallButtonClass =
        "px-2 py-1 rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-hover disabled:opacity-30 transition-colors";
</script>

{#if extProfile}
    <section class="space-y-4" inert={loading && !lastProfile}>
        <p class="section-heading">
            {t("profileFieldsEditor.moreAboutYou")}
        </p>

        <div>
            <span class="text-sm text-zam-textPrimary"
                >{t("profileFieldsEditor.cardPreview")}</span
            >
            <div class="mt-1">
                <UserProfileCard
                    preview={{
                        profile: previewProfile,
                        displayName,
                        avatarSrc,
                    }}
                />
            </div>
        </div>

        {#if allowed(PROFILE_FIELDS.banner)}
            <div>
                <span class="text-sm text-zam-textPrimary"
                    >{t("profileFieldsEditor.banner")}</span
                >
                {#if bannerSrc}
                    <img
                        src={bannerSrc}
                        alt={t("profileFieldsEditor.yourBanner")}
                        class="mt-1 h-20 w-full max-w-sm rounded object-cover"
                    />
                {/if}
                <div class="mt-1 flex gap-2">
                    <button
                        type="button"
                        onclick={() => bannerInput?.click()}
                        disabled={bannerUploading}
                        class="button button-primary"
                        >{bannerUploading
                            ? t("common.uploading")
                            : t("profileFieldsEditor.changeBanner")}</button
                    >
                    {#if bannerMxc}
                        <button
                            type="button"
                            onclick={() => (bannerMxc = null)}
                            class="button button-secondary"
                            >{t("common.remove")}</button
                        >
                    {/if}
                </div>
                <input
                    bind:this={bannerInput}
                    type="file"
                    accept="image/*"
                    onchange={selectBanner}
                    class="hidden"
                />
            </div>
        {/if}

        {#if allowed(PROFILE_FIELDS.call)}
            <SettingRow
                title={t("profileFieldsEditor.showWhenIAmInA")}
                hint={t("profileFieldsEditor.addsInACallToYour")}
            >
                <ToggleSwitch
                    checked={settingsState.shareCallStatus}
                    onChange={setShareCallStatus}
                    label={t("profileFieldsEditor.showWhenIAmInA")}
                />
            </SettingRow>
        {/if}

        {#if allowed(PROFILE_FIELDS.pronouns)}
            <label class="block">
                <span class="text-sm text-zam-textPrimary"
                    >{t("profileFieldsEditor.pronouns")}</span
                >
                <input
                    enterkeyhint="done"
                    bind:value={pronounsText}
                    placeholder={t("profileFieldsEditor.pronounsPlaceholder")}
                    class="mt-1 {inputClass}"
                />
                <span class="text-xs text-zam-textMuted"
                    >{t(
                        "profileFieldsEditor.separateWithCommasMostPreferredFirst",
                    )}</span
                >
            </label>
        {/if}

        {#if allowed(PROFILE_FIELDS.status)}
            <div>
                <span class="text-sm text-zam-textPrimary"
                    >{t("profileFieldsEditor.status")}</span
                >
                <div class="mt-1 flex gap-2">
                    <input
                        enterkeyhint="done"
                        bind:value={statusEmoji}
                        maxlength={MAX_STATUS_EMOJI_LENGTH}
                        placeholder="🌴"
                        aria-label={t("profileFieldsEditor.statusEmoji")}
                        class="field w-16 text-center"
                    />
                    <button
                        type="button"
                        onclick={() => (emojiPickerOpen = !emojiPickerOpen)}
                        aria-label={t("profileFieldsEditor.pickAStatusEmoji")}
                        aria-expanded={emojiPickerOpen}
                        class="px-2 rounded bg-zam-backgroundTertiary text-zam-textMuted hover:text-zam-textPrimary"
                    >
                        <Smile size={18} />
                    </button>
                    <input
                        enterkeyhint="done"
                        bind:value={statusText}
                        maxlength={MAX_STATUS_TEXT_LENGTH}
                        placeholder={t(
                            "profileFieldsEditor.onHolidayUntilThe23rd",
                        )}
                        aria-label={t("profileFieldsEditor.statusText")}
                        class="field flex-1"
                    />
                </div>
                {#if emojiPickerOpen}
                    <div class="mt-2">
                        <EmojiPicker
                            unicodeOnly
                            onSelect={(emoji) => (statusEmoji = emoji)}
                            onClose={() => (emojiPickerOpen = false)}
                        />
                    </div>
                {/if}
                {#if statusIssue}<p class="mt-1 text-xs text-zam-danger">
                        {statusIssue}
                    </p>{/if}
            </div>
        {/if}

        {#if allowed(PROFILE_FIELDS.biography)}
            <label class="block">
                <span class="text-sm text-zam-textPrimary"
                    >{t("profileFieldsEditor.bio")}</span
                >
                <textarea
                    bind:value={bioText}
                    maxlength={MAX_BIOGRAPHY_LENGTH}
                    rows="4"
                    placeholder={t(
                        "profileFieldsEditor.tellPeopleAboutYourself",
                    )}
                    class="mt-1 resize-y {inputClass}"
                ></textarea>
            </label>
        {/if}

        {#if allowed(PROFILE_FIELDS.timezone)}
            <div>
                <span class="text-sm text-zam-textPrimary"
                    >{t("profileFieldsEditor.timezone")}</span
                >
                <div class="mt-1 flex gap-2">
                    {#if timezones.length > 0}
                        <Select
                            label={t("profileFieldsEditor.timezoneRegion")}
                            class="w-2/5"
                            value={tzRegion}
                            onchange={(e) =>
                                chooseTzRegion(e.currentTarget.value)}
                        >
                            <option value=""
                                >{t("profileFieldsEditor.notSet")}</option
                            >
                            {#each tzGroups.regions as region (region)}
                                <option value={region}>{region}</option>
                            {/each}
                        </Select>
                        <Select
                            label={t("profileFieldsEditor.timezoneCity")}
                            class="flex-1 min-w-0"
                            value={tzCity}
                            onchange={(e) =>
                                chooseTzCity(e.currentTarget.value)}
                            disabled={!tzRegion}
                        >
                            <option value=""
                                >{t("profileFieldsEditor.chooseACity")}</option
                            >
                            {#each tzGroups.cities[tzRegion] ?? [] as city (city)}
                                <option value={city}
                                    >{timezoneCityLabel(city)}</option
                                >
                            {/each}
                        </Select>
                    {:else}
                        <!-- Old engines cannot list zones: type the name. -->
                        <input
                            enterkeyhint="done"
                            bind:value={timezoneText}
                            placeholder={t("profileFieldsEditor.europeLondon")}
                            aria-label={t("profileFieldsEditor.timezone")}
                            class="field flex-1"
                        />
                    {/if}
                    <button
                        type="button"
                        onclick={useBrowserTimezone}
                        class="button button-secondary"
                        >{t("profileFieldsEditor.useMine")}</button
                    >
                </div>
                {#if timezoneIssue}<p class="mt-1 text-xs text-zam-danger">
                        {timezoneIssue}
                    </p>{/if}
            </div>
        {/if}

        {#if allowed(PROFILE_FIELDS.usernameColour)}
            <div>
                <span class="text-sm text-zam-textPrimary"
                    >{t("profileFieldsEditor.usernameColour")}</span
                >
                {#if colourDark && colourLight}
                    <div class="mt-1 flex flex-wrap items-center gap-3">
                        <div class="flex items-center gap-2">
                            <input
                                type="color"
                                bind:value={colourDark}
                                aria-label={t(
                                    "profileFieldsEditor.usernameColourOnDarkThemes",
                                )}
                                class="w-10 h-8 rounded"
                            />
                            <span
                                class="px-2 py-1 rounded text-sm font-medium"
                                style="background: #1e1f22; color: {colourDark}"
                                >{@html renderPlainTextWithTwemoji(
                                    displayName || auth.userId || "",
                                )}</span
                            >
                            <span class="text-xs text-zam-textMuted"
                                >{t("profileFieldsEditor.darkThemes")}</span
                            >
                        </div>
                        <div class="flex items-center gap-2">
                            <input
                                type="color"
                                bind:value={colourLight}
                                aria-label={t(
                                    "profileFieldsEditor.usernameColourOnLightThemes",
                                )}
                                class="w-10 h-8 rounded"
                            />
                            <span
                                class="px-2 py-1 rounded text-sm font-medium"
                                style="background: #ffffff; color: {colourLight}"
                                >{@html renderPlainTextWithTwemoji(
                                    displayName || auth.userId || "",
                                )}</span
                            >
                            <span class="text-xs text-zam-textMuted"
                                >{t("profileFieldsEditor.lightThemes")}</span
                            >
                        </div>
                        <button
                            type="button"
                            class={smallButtonClass}
                            onclick={clearColour}
                            title={t("profileFieldsEditor.resetToDefault")}
                            ><X size={14} /></button
                        >
                    </div>
                {:else}
                    <div class="mt-1">
                        <button
                            type="button"
                            onclick={chooseColour}
                            class="button button-secondary"
                            >{t("profileFieldsEditor.chooseAColour")}</button
                        >
                    </div>
                {/if}
                <span class="text-xs text-zam-textMuted"
                    >{t("profileFieldsEditor.oneColourForDarkThemesAnd")}</span
                >
            </div>
        {/if}

        {#if allowed(PROFILE_FIELDS.connections)}
            <div>
                <span class="text-sm text-zam-textPrimary"
                    >{t("profileFieldsEditor.links")}</span
                >
                <div class="mt-1 space-y-2">
                    {#each connectionRows as row, index (index)}
                        <div class="flex gap-2">
                            <input
                                enterkeyhint="next"
                                bind:value={row.description}
                                maxlength={MAX_CONNECTION_DESCRIPTION}
                                placeholder={t("profileFieldsEditor.label")}
                                aria-label={t("profileFieldsEditor.linkLabel")}
                                class="field w-1/3"
                            />
                            <input
                                enterkeyhint="done"
                                bind:value={row.uri}
                                placeholder={t(
                                    "profileFieldsEditor.httpsExampleOrg",
                                )}
                                aria-label={t(
                                    "profileFieldsEditor.linkAddress",
                                )}
                                class="field flex-1"
                            />
                            <button
                                type="button"
                                class={smallButtonClass}
                                onclick={() => removeConnection(index)}
                                title={t("profileFieldsEditor.removeLink")}
                                ><X size={14} /></button
                            >
                        </div>
                    {/each}
                    <button
                        type="button"
                        onclick={addConnection}
                        disabled={connectionRows.length >= MAX_CONNECTIONS}
                        class="button button-secondary"
                        >{t("profileFieldsEditor.addLink")}</button
                    >
                </div>
                {#if connectionsIssue}<p class="mt-1 text-xs text-zam-danger">
                        {connectionsIssue}
                    </p>{/if}
            </div>
        {/if}

        <div class="flex items-center gap-3">
            <button
                onclick={save}
                disabled={loading ||
                    busy ||
                    !dirty ||
                    !!problem ||
                    bannerUploading}
                class="button button-primary"
                >{busy ? t("common.saving") : t("common.save")}</button
            >
            {#if error}<span class="text-xs text-zam-danger">{error}</span
                >{:else if saved}<span class="text-xs text-zam-textPositive"
                    >{t("profileFieldsEditor.saved")}</span
                >{/if}
        </div>
    </section>
{/if}
