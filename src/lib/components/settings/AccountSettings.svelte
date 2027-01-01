<script lang="ts">
    import { onMount } from "svelte";
    import SettingRow from "$lib/components/settings/SettingRow.svelte";
    import LoadingMessage from "$lib/components/ui/LoadingMessage.svelte";
    import {
        readPageSnapshot,
        writePageSnapshot,
    } from "$lib/utils/pageSnapshot";
    import { t } from "$lib/i18n";
    import OptionSelector from "$lib/components/ui/OptionSelector.svelte";
    import ProfileFieldsEditor from "$lib/components/settings/ProfileFieldsEditor.svelte";
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";
    import LinkDeviceDialog from "$lib/components/settings/LinkDeviceDialog.svelte";
    import {
        changeAccountPassword,
        deactivateOwnAccount,
        fetchOwnProfile,
        getOwnAvatarMxc,
        getOwnDisplayName,
        getAccountManagementUrl,
        getOwnDevices,
        getOwnThreePids,
        getServerCapabilities,
        mxcToHttp,
        setOwnAvatarMxc,
        setOwnDisplayName,
        uploadContent,
        type ThreePid,
    } from "$lib/matrix/client";
    import {
        isQrLoginAvailable,
        serverAdvertisesQrLogin,
        serverSupportsLoginToken,
    } from "$lib/matrix/qrLogin";
    import { getBackupStatus } from "$lib/matrix/crypto";
    import { getClient } from "$lib/matrix/runtime";
    import { auth, isOAuthSession } from "$lib/stores/auth.svelte";
    import {
        changeOwnPresence,
        changeDoNotDisturb,
        changeShareProfilePresence,
    } from "$lib/stores/presence.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import {
        deactivationConfirmed,
        validatePasswordChange,
    } from "$lib/utils/accountSecurity";
    import {
        OWN_PRESENCE_OPTIONS,
        dndInEffect,
        type PresenceState,
    } from "$lib/utils/presence";
    import { presenceControlsShown } from "$lib/utils/profilePresence";
    import {
        serverSupports,
        type Capabilities,
    } from "$lib/utils/serverCapabilities";
    import { syncStateLabel } from "$lib/utils/syncStatus";
    import { shownHomeserver, shownUserId } from "$lib/utils/streamerAlias";

    interface Props {
        onLogout: () => void;
    }
    let { onLogout }: Props = $props();

    // What the server said last time about this account. It decides which
    // sections there are, so the page starts from it.
    interface AccountSnapshot {
        capabilities: Capabilities;
        accountUrl: string | null;
        deactivateUrl: string | null;
        canLinkDevice: boolean;
        canShowQr: boolean;
        threePidCount: number;
    }
    const lastAnswers = readPageSnapshot<AccountSnapshot>(
        "account",
        auth.userId,
    );

    let displayName = $state(getOwnDisplayName() ?? "");
    let avatarMxc = $state<string | null>(getOwnAvatarMxc());
    let avatarUploading = $state(false);
    let savingName = $state(false);
    let profileError = $state("");
    let profileSaved = $state(false);
    let avatarInput: HTMLInputElement | undefined = $state();
    let presenceError = $state("");
    let capabilities = $state<Capabilities | null>(
        lastAnswers?.capabilities ?? null,
    );
    // Native OAuth sessions: the provider, not the homeserver, owns the
    // password, sessions and deactivation, so those link to its account page.
    const oauthSession = isOAuthSession();
    let accountUrl = $state<string | null>(lastAnswers?.accountUrl ?? null);
    let deactivateUrl = $state<string | null>(
        lastAnswers?.deactivateUrl ?? null,
    );
    let threePids = $state<ThreePid[]>([]);
    let securityLoaded = $state(false);

    let currentPassword = $state("");
    let newPassword = $state("");
    let confirmPassword = $state("");
    let logoutOthers = $state(true);
    // Closed at first: password managers offer to fill a password field as soon
    // as it is on the page, and on Android that covers part of it.
    let passwordOpen = $state(false);
    let passwordBusy = $state(false);
    let passwordError = $state("");
    let passwordChanged = $state(false);

    // Sign in a new device by scanning its QR code. Needs a native OAuth
    // session whose provider grants by device code.
    let canLinkDevice = $state(lastAnswers?.canLinkDevice ?? false);
    let linkMode = $state<"scan" | "code" | "show" | null>(null);
    // Showing a code for the new device to scan needs the full QR protocol
    // (OAuth), or the token fallback that any signed-in session can offer.
    let canShowQr = $state(lastAnswers?.canShowQr ?? false);
    async function loadQrCapabilities(): Promise<void> {
        const client = getClient();
        let linkDevice = false;
        let showQr = false;
        if (oauthSession && client) {
            try {
                linkDevice = isQrLoginAvailable(await client.getAuthMetadata());
                if (linkDevice)
                    showQr = await serverAdvertisesQrLogin(client.baseUrl);
            } catch {
                // No provider metadata: fall through to the token fallback.
            }
        }
        if (!showQr)
            showQr = await serverSupportsLoginToken().catch(() => false);

        canLinkDevice = linkDevice;
        canShowQr = showQr;
    }

    // Signing out the only session loses this device's encryption keys; ask
    // first. A failed device lookup falls through to a plain logout.
    let lastDeviceWarning = $state(false);
    let lastDeviceBackedUp = $state(false);
    let checkingDevices = $state(false);

    async function requestLogout(): Promise<void> {
        checkingDevices = true;
        try {
            const devices = await getOwnDevices();
            if (devices.length > 1) {
                onLogout();
                return;
            }
            const backup = await getBackupStatus();
            lastDeviceBackedUp =
                backup.read === "ok" && backup.exists && backup.trusted;
            lastDeviceWarning = true;
        } catch {
            onLogout();
        } finally {
            checkingDevices = false;
        }
    }

    let deactivateOpen = $state(false);
    let deactivateTyped = $state("");
    let deactivatePassword = $state("");
    let deactivateErase = $state(false);
    let deactivateBusy = $state(false);
    let deactivateError = $state("");

    const avatarUrl = $derived(mxcToHttp(avatarMxc));
    const nameChanged = $derived(
        displayName.trim() !== (getOwnDisplayName() ?? ""),
    );
    const syncStatus = $derived(syncStateLabel(auth.syncState));
    const dndOn = $derived(
        dndInEffect(settingsState.ownPresence, settingsState.doNotDisturb),
    );
    const selectedPresence = $derived(
        OWN_PRESENCE_OPTIONS.find(
            (option) => option.value === settingsState.ownPresence,
        ),
    );
    const canChangePassword = $derived(
        serverSupports("changePassword", capabilities),
    );
    const canManageThreePids = $derived(
        serverSupports("change3pid", capabilities),
    );
    // The account belongs to an external sign-in provider (MAS). A session
    // signed in with a password or SSO on such a server counts too: the
    // homeserver refuses password changes and advertises the account page.
    const providerManaged = $derived(
        oauthSession || (accountUrl !== null && !canChangePassword),
    );
    const passwordProblem = $derived(
        validatePasswordChange({
            current: currentPassword,
            next: newPassword,
            confirm: confirmPassword,
        }),
    );
    const deactivateArmed = $derived(
        deactivationConfirmed(deactivateTyped, auth.userId) &&
            deactivatePassword.length > 0,
    );

    async function loadProfile() {
        try {
            const profile = await fetchOwnProfile();
            displayName = profile.displayName ?? "";
            avatarMxc = profile.avatarMxc;
        } catch {
            // The local SDK profile remains usable while offline.
        }
    }

    async function loadAccountUrls() {
        [accountUrl, deactivateUrl] = await Promise.all([
            getAccountManagementUrl(),
            getAccountManagementUrl("org.matrix.account_deactivate"),
        ]);
    }

    async function loadSecurity() {
        try {
            capabilities = (await getServerCapabilities()) as Capabilities;
            threePids = await getOwnThreePids().catch(() => []);
        } catch {
            capabilities = null;
            threePids = [];
        } finally {
            securityLoaded = true;
        }
    }

    async function load() {
        const userId = auth.userId;
        await Promise.all([
            loadProfile(),
            loadAccountUrls(),
            loadSecurity(),
            loadQrCapabilities(),
        ]);

        // an empty answer means the request failed
        if (!capabilities || Object.keys(capabilities).length === 0) return;
        writePageSnapshot<AccountSnapshot>("account", userId, {
            capabilities,
            accountUrl,
            deactivateUrl,
            canLinkDevice,
            canShowQr,
            threePidCount: threePids.length,
        });
    }

    function flashSaved() {
        profileSaved = true;
        setTimeout(() => (profileSaved = false), 2000);
    }

    async function selectAvatar(event: Event) {
        const file = (event.currentTarget as HTMLInputElement).files?.[0];
        if (avatarInput) avatarInput.value = "";
        if (!file) return;
        avatarUploading = true;
        profileError = "";
        try {
            const mxc = await uploadContent(file);
            await setOwnAvatarMxc(mxc);
            avatarMxc = mxc;
            flashSaved();
        } catch (error) {
            profileError =
                (error as Error)?.message ??
                t("accountSettings.avatarUploadFailed");
        } finally {
            avatarUploading = false;
        }
    }

    async function removeAvatar() {
        avatarUploading = true;
        profileError = "";
        try {
            await setOwnAvatarMxc("");
            avatarMxc = null;
            flashSaved();
        } catch (error) {
            profileError =
                (error as Error)?.message ??
                t("accountSettings.failedToRemoveAvatar");
        } finally {
            avatarUploading = false;
        }
    }

    async function saveName() {
        savingName = true;
        profileError = "";
        try {
            await setOwnDisplayName(displayName.trim());
            flashSaved();
        } catch (error) {
            profileError =
                (error as Error)?.message ??
                t("accountSettings.failedToSaveName");
        } finally {
            savingName = false;
        }
    }

    async function setPresence(value: PresenceState) {
        presenceError = "";
        try {
            await changeOwnPresence(value);
        } catch (error) {
            presenceError =
                (error as Error)?.message ??
                t("accountSettings.couldNotSetPresence");
        }
    }

    async function toggleDoNotDisturb() {
        presenceError = "";
        try {
            await changeDoNotDisturb(!dndOn);
        } catch (error) {
            presenceError =
                (error as Error)?.message ??
                t("accountSettings.couldNotSetPresence");
        }
    }

    async function changePassword() {
        if (passwordProblem || passwordBusy) return;
        passwordBusy = true;
        passwordError = "";
        passwordChanged = false;
        try {
            await changeAccountPassword(
                currentPassword,
                newPassword,
                logoutOthers,
            );
            closePasswordForm();
            passwordChanged = true;
        } catch (error) {
            passwordError =
                (error as Error)?.message ??
                t("accountSettings.failedToChangePassword");
        } finally {
            passwordBusy = false;
        }
    }

    function openPasswordForm() {
        passwordOpen = true;
        passwordChanged = false;
    }

    function closePasswordForm() {
        passwordOpen = false;
        currentPassword = "";
        newPassword = "";
        confirmPassword = "";
        passwordError = "";
    }

    function cancelDeactivation() {
        deactivateOpen = false;
        deactivateTyped = "";
        deactivatePassword = "";
        deactivateErase = false;
        deactivateError = "";
    }

    async function deactivate() {
        if (!deactivateArmed || deactivateBusy) return;
        deactivateBusy = true;
        deactivateError = "";
        try {
            await deactivateOwnAccount(deactivatePassword, deactivateErase);
            onLogout();
        } catch (error) {
            deactivateError =
                (error as Error)?.message ??
                t("accountSettings.failedToDeactivateAccount");
            deactivateBusy = false;
        }
    }

    onMount(() => void load());
</script>

<div class="space-y-6">
    <section data-setting-anchor="account-profile">
        <p class="section-heading mb-3">
            {t("accountSettings.profile")}
        </p>
        <div class="flex items-center gap-4">
            {#if avatarUrl}
                <img
                    src={avatarUrl}
                    alt={t("accountSettings.yourAvatar")}
                    class="w-20 h-20 rounded-full object-cover flex-shrink-0"
                />
            {:else}
                <div
                    class="w-20 h-20 rounded-full bg-zam-accent/80 text-white flex items-center justify-center text-2xl font-semibold flex-shrink-0"
                >
                    <span class="initials-glyph"
                        >{(displayName || auth.userId || "?")
                            .replace(/^@/, "")
                            .charAt(0)
                            .toUpperCase()}</span
                    >
                </div>
            {/if}
            <div class="flex gap-2">
                <button
                    onclick={() => avatarInput?.click()}
                    disabled={avatarUploading}
                    class="button button-primary"
                    >{avatarUploading
                        ? t("common.uploading")
                        : t("accountSettings.changeAvatar")}</button
                >
                {#if avatarMxc}
                    <button
                        onclick={removeAvatar}
                        disabled={avatarUploading}
                        class="button button-secondary"
                        >{t("common.remove")}</button
                    >
                {/if}
            </div>
            <input
                bind:this={avatarInput}
                type="file"
                accept="image/*"
                onchange={selectAvatar}
                class="hidden"
            />
        </div>
        <div class="mt-4 flex gap-2">
            <input
                enterkeyhint="done"
                bind:value={displayName}
                maxlength="255"
                placeholder={t("accountSettings.yourDisplayName")}
                class="field flex-1"
            />
            <button
                onclick={saveName}
                disabled={savingName || !nameChanged}
                class="button button-primary"
                >{savingName ? t("common.saving") : t("common.save")}</button
            >
        </div>
        {#if profileError}<p class="mt-2 text-xs text-zam-danger">
                {profileError}
            </p>{:else if profileSaved}<p
                class="mt-2 text-xs text-zam-textPositive"
            >
                {t("accountSettings.saved")}
            </p>{/if}
    </section>

    <ProfileFieldsEditor
        {capabilities}
        {displayName}
        avatarSrc={avatarUrl ?? null}
    />

    <section>
        <p class="section-heading mb-3">
            {t("accountSettings.account")}
        </p>
        <div class="setting-row justify-between text-sm">
            <span class="text-zam-textMuted">{t("accountSettings.userId")}</span
            ><span class="text-zam-textPrimary font-mono text-xs streamer-hide"
                >{auth.userId
                    ? shownUserId(auth.userId, settingsState.streamerMode)
                    : ""}</span
            >
        </div>
        <div class="setting-row justify-between text-sm">
            <span class="text-zam-textMuted"
                >{t("accountSettings.homeserver")}</span
            ><span class="text-zam-textPrimary text-xs streamer-hide"
                >{auth.homeserverUrl
                    ? shownHomeserver(
                          auth.homeserverUrl,
                          settingsState.streamerMode,
                      )
                    : ""}</span
            >
        </div>
        <div class="setting-row justify-between text-sm">
            <span class="text-zam-textMuted"
                >{t("accountSettings.connection")}</span
            ><span class="text-zam-textPrimary text-xs">{syncStatus.label}</span
            >
        </div>
    </section>

    <section>
        <p class="section-heading mb-3">
            {t("accountSettings.presence")}
        </p>
        {#if presenceControlsShown(settingsState.presenceUnsupported, settingsState.shareProfilePresence)}
            <div
                class="flex flex-col gap-2 md:flex-row md:items-center md:gap-3"
            >
                <OptionSelector
                    value={settingsState.ownPresence}
                    options={OWN_PRESENCE_OPTIONS}
                    onChange={setPresence}
                    ariaLabel={t("accountSettings.presence")}
                />
                <p class="text-xs text-zam-textMuted">
                    {selectedPresence?.description}
                </p>
            </div>
            {#if settingsState.ownPresence === "offline"}
                <p class="mt-2 text-xs text-zam-textMuted">
                    {t("presence.invisibleHidesActivity")}
                </p>
            {/if}
        {:else}
            <p class="text-xs text-zam-textMuted">
                {t("presence.unsupportedByServer")}
            </p>
        {/if}
        {#if settingsState.presenceUnsupported}
            <SettingRow
                title={t("presence.shareViaProfile")}
                hint={t("presence.shareViaProfileDescription")}
                ><ToggleSwitch
                    checked={settingsState.shareProfilePresence}
                    onChange={changeShareProfilePresence}
                    label={t("presence.shareViaProfile")}
                /></SettingRow
            >
        {/if}
        <SettingRow
            title={t("presence.doNotDisturb")}
            hint={t("presence.doNotDisturbDescription")}
            ><ToggleSwitch
                checked={dndOn}
                onChange={toggleDoNotDisturb}
                label={t("presence.doNotDisturb")}
            /></SettingRow
        >
        {#if presenceError}<p class="mt-2 text-xs text-zam-danger">
                {presenceError}
            </p>{/if}
    </section>

    <section>
        <p class="section-heading mb-3">
            {t("accountSettings.password")}
        </p>
        {#if providerManaged}
            <p class="text-sm text-zam-textMuted mb-3">
                {t("accountSettings.managedByProvider")}
            </p>
            {#if accountUrl}
                <a
                    href={accountUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="button button-primary"
                    >{t("accountSettings.manageAccount")}</a
                >
            {/if}
        {:else if canChangePassword && !passwordOpen}
            <button onclick={openPasswordForm} class="button button-secondary"
                >{t("accountSettings.changePassword")}</button
            >
            {#if passwordChanged}
                <p class="mt-2 text-xs text-zam-textPositive" role="status">
                    {t("accountSettings.passwordChanged")}
                </p>
            {/if}
        {:else if canChangePassword}
            <div class="space-y-3 max-w-sm">
                <input
                    enterkeyhint="next"
                    type="password"
                    bind:value={currentPassword}
                    autocomplete="current-password"
                    placeholder={t("accountSettings.currentPassword")}
                    class="field w-full"
                />
                <input
                    enterkeyhint="next"
                    type="password"
                    bind:value={newPassword}
                    autocomplete="new-password"
                    placeholder={t("accountSettings.newPassword")}
                    class="field w-full"
                />
                <input
                    enterkeyhint="done"
                    type="password"
                    bind:value={confirmPassword}
                    autocomplete="new-password"
                    placeholder={t("accountSettings.confirmNewPassword")}
                    class="field w-full"
                />
                <SettingRow
                    title={t("accountSettings.signOutAllOtherSessions")}
                >
                    <ToggleSwitch
                        checked={logoutOthers}
                        onChange={(value) => (logoutOthers = value)}
                        label={t("accountSettings.signOutAllOtherSessions")}
                    />
                </SettingRow>
                <div class="flex gap-2">
                    <button
                        onclick={changePassword}
                        disabled={passwordBusy || passwordProblem !== null}
                        class="button button-primary"
                        >{passwordBusy
                            ? t("accountSettings.changing")
                            : t("accountSettings.changePassword")}</button
                    >
                    <button
                        onclick={closePasswordForm}
                        disabled={passwordBusy}
                        class="button button-secondary"
                        >{t("common.cancel")}</button
                    >
                </div>
                {#if passwordError}<p class="text-xs text-zam-danger">
                        {passwordError}
                    </p>{:else if passwordProblem && (currentPassword || newPassword || confirmPassword)}<p
                        class="text-xs text-zam-textMuted"
                    >
                        {passwordProblem}
                    </p>{/if}
            </div>
        {:else}
            <p class="text-sm text-zam-textMuted">
                {t("accountSettings.thisServerDoesNotAllowChanging")}
            </p>
        {/if}
    </section>

    <section>
        <p class="section-heading mb-3">
            {t("accountSettings.emailPhoneNumbers")}
        </p>
        {#if !securityLoaded && lastAnswers?.threePidCount !== 0}
            <!-- One row for each address there was last time. -->
            {#each { length: lastAnswers?.threePidCount ?? 1 }, index (index)}
                <div class="setting-row">
                    {#if index === 0}<LoadingMessage />{/if}
                </div>
            {/each}
        {:else if threePids.length === 0}
            <!-- The provider keeps its own list, so an empty one here says
                 nothing: only the line below is shown. -->
            {#if canManageThreePids || !providerManaged}
                <p class="text-sm text-zam-textMuted">
                    {t("accountSettings.noEmailAddressesOrPhoneNumbers")}
                </p>
            {/if}
        {:else}
            {#each threePids as identifier (identifier.medium + identifier.address)}
                <div class="setting-row justify-between text-sm">
                    <span class="text-zam-textMuted"
                        >{identifier.medium === "email"
                            ? t("accountSettings.email")
                            : t("accountSettings.phone")}</span
                    ><span
                        class="text-zam-textPrimary font-mono text-xs streamer-hide"
                        >{identifier.address}</span
                    >
                </div>
            {/each}
        {/if}
        {#if !canManageThreePids}
            <p class="mt-2 text-xs text-zam-textMuted">
                {providerManaged
                    ? t("accountSettings.threePidsManagedByProvider")
                    : t("accountSettings.thisServerDoesNotAllowManaging")}
            </p>
        {/if}
    </section>

    <!-- Appears once the server has answered, so it sits below the sections that
         are always there and moves none of them. -->
    {#if canLinkDevice || canShowQr}
        <section class="space-y-3">
            <h3 class="section-heading">
                {t("qrLogin.loginSectionTitle")}
            </h3>
            <p class="text-sm text-zam-textMuted">
                {canLinkDevice
                    ? t("qrLogin.loginSectionIntro")
                    : t("qrLogin.tokenSectionIntro")}
            </p>
            <div class="flex flex-wrap gap-2">
                {#if canLinkDevice}
                    <button
                        onclick={() => (linkMode = "scan")}
                        class="button button-primary"
                        >{t("qrLogin.linkButton")}</button
                    >
                    <button
                        onclick={() => (linkMode = "code")}
                        class="button button-secondary"
                        >{t("qrLogin.codeButton")}</button
                    >
                {/if}
                {#if canShowQr}
                    <button
                        onclick={() => (linkMode = "show")}
                        class="button button-secondary"
                        >{t("qrLogin.showButton")}</button
                    >
                {/if}
            </div>
        </section>
    {/if}

    {#if lastDeviceWarning}
        <div
            class="p-3 rounded-lg border border-zam-danger bg-zam-backgroundSecondary space-y-3"
            role="alert"
        >
            <p class="text-sm font-semibold text-zam-textPrimary">
                {t("accountSettings.lastDeviceTitle")}
            </p>
            <p class="text-xs text-zam-textMuted">
                {lastDeviceBackedUp
                    ? t("accountSettings.lastDeviceBackedUp")
                    : t("accountSettings.lastDeviceNoBackup")}
            </p>
            <div class="flex gap-2">
                <button onclick={onLogout} class="button button-danger"
                    >{t("accountSettings.logOutAnyway")}</button
                >
                <button
                    onclick={() => (lastDeviceWarning = false)}
                    class="button button-secondary">{t("common.cancel")}</button
                >
            </div>
        </div>
    {:else}
        <button
            onclick={requestLogout}
            disabled={checkingDevices}
            class="button button-danger">{t("accountSettings.logOut")}</button
        >
    {/if}

    {#if !providerManaged || deactivateUrl || accountUrl}
        <section class="pt-4 border-t border-zam-divider space-y-3">
            <p
                class="text-xs font-semibold text-zam-danger uppercase tracking-wide"
            >
                {t("accountSettings.dangerZone")}
            </p>
            {#if providerManaged}
                {#if deactivateUrl ?? accountUrl}
                    <a
                        href={deactivateUrl ?? accountUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-block px-4 py-2 border border-zam-danger text-zam-danger rounded text-sm"
                        >{t("accountSettings.deactivateAccount")}</a
                    >
                {/if}
            {:else if !deactivateOpen}
                <button
                    onclick={() => (deactivateOpen = true)}
                    class="px-4 py-2 border border-zam-danger text-zam-danger rounded text-sm"
                    >{t("accountSettings.deactivateAccount")}</button
                >
            {:else}
                <div class="space-y-3 max-w-sm">
                    <p class="text-sm text-zam-textPrimary">
                        {t(
                            "accountSettings.deactivationIsPermanentAndCannotBe",
                        )}
                    </p>
                    <input
                        enterkeyhint="next"
                        bind:value={deactivateTyped}
                        placeholder={auth.userId ?? ""}
                        class="field w-full"
                    />
                    <input
                        enterkeyhint="done"
                        type="password"
                        bind:value={deactivatePassword}
                        autocomplete="current-password"
                        placeholder={t("accountSettings.currentPassword")}
                        class="field w-full"
                    />
                    <SettingRow
                        title={t("accountSettings.eraseMessagesWherePossible")}
                    >
                        <ToggleSwitch
                            checked={deactivateErase}
                            onChange={(value) => (deactivateErase = value)}
                            label={t(
                                "accountSettings.eraseMessagesWherePossible",
                            )}
                        />
                    </SettingRow>
                    <div class="flex gap-2">
                        <button
                            onclick={deactivate}
                            disabled={!deactivateArmed || deactivateBusy}
                            class="button button-danger"
                            >{deactivateBusy
                                ? t("accountSettings.deactivating")
                                : t(
                                      "accountSettings.deactivateAccount2",
                                  )}</button
                        >
                        <button
                            onclick={cancelDeactivation}
                            disabled={deactivateBusy}
                            class="button button-secondary"
                            >{t("common.cancel")}</button
                        >
                    </div>
                    {#if deactivateError}<p class="text-xs text-zam-danger">
                            {deactivateError}
                        </p>{/if}
                </div>
            {/if}
        </section>
    {/if}
</div>

{#if linkMode}
    <LinkDeviceDialog mode={linkMode} onClose={() => (linkMode = null)} />
{/if}
