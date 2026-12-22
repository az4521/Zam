<script lang="ts">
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

    let displayName = $state(getOwnDisplayName() ?? "");
    let avatarMxc = $state<string | null>(getOwnAvatarMxc());
    let avatarUploading = $state(false);
    let savingName = $state(false);
    let profileError = $state("");
    let profileSaved = $state(false);
    let avatarInput: HTMLInputElement | undefined = $state();
    let presenceError = $state("");
    let capabilities = $state<Capabilities | null>(null);
    // Native OAuth sessions: the provider, not the homeserver, owns the
    // password, sessions and deactivation, so those link to its account page.
    const oauthSession = isOAuthSession();
    let accountUrl = $state<string | null>(null);
    let deactivateUrl = $state<string | null>(null);
    let threePids = $state<ThreePid[]>([]);
    let securityLoaded = $state(false);

    let currentPassword = $state("");
    let newPassword = $state("");
    let confirmPassword = $state("");
    let logoutOthers = $state(true);
    let passwordBusy = $state(false);
    let passwordError = $state("");
    let passwordChanged = $state(false);

    // Sign in a new device by scanning its QR code. Needs a native OAuth
    // session whose provider grants by device code.
    let canLinkDevice = $state(false);
    let linkMode = $state<"scan" | "code" | "show" | null>(null);
    // Showing a code for the new device to scan needs the full QR protocol
    // (OAuth), or the token fallback that any signed-in session can offer.
    let canShowQr = $state(false);
    async function loadQrCapabilities(): Promise<void> {
        const client = getClient();
        if (oauthSession && client) {
            try {
                canLinkDevice = isQrLoginAvailable(
                    await client.getAuthMetadata(),
                );
                if (canLinkDevice)
                    canShowQr = await serverAdvertisesQrLogin(client.baseUrl);
            } catch {
                // No provider metadata: fall through to the token fallback.
            }
        }
        if (!canShowQr)
            canShowQr = await serverSupportsLoginToken().catch(() => false);
    }
    void loadQrCapabilities();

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

    async function load() {
        void getAccountManagementUrl().then((u) => (accountUrl = u));
        void getAccountManagementUrl("org.matrix.account_deactivate").then(
            (u) => (deactivateUrl = u),
        );
        try {
            const profile = await fetchOwnProfile();
            displayName = profile.displayName ?? "";
            avatarMxc = profile.avatarMxc;
        } catch {
            // The local SDK profile remains usable while offline.
        }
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
            currentPassword = "";
            newPassword = "";
            confirmPassword = "";
            passwordChanged = true;
        } catch (error) {
            passwordError =
                (error as Error)?.message ??
                t("accountSettings.failedToChangePassword");
        } finally {
            passwordBusy = false;
        }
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

    $effect(() => {
        load();
    });
</script>

<div class="space-y-6">
    {#if canLinkDevice || canShowQr}
        <section class="space-y-3">
            <h3
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
            >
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
                        class="px-3 py-2 rounded text-sm bg-zam-accent hover:bg-zam-accentHover text-white font-medium"
                        >{t("qrLogin.linkButton")}</button
                    >
                    <button
                        onclick={() => (linkMode = "code")}
                        class="px-3 py-2 rounded text-sm bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary font-medium"
                        >{t("qrLogin.codeButton")}</button
                    >
                {/if}
                {#if canShowQr}
                    <button
                        onclick={() => (linkMode = "show")}
                        class="px-3 py-2 rounded text-sm bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary font-medium"
                        >{t("qrLogin.showButton")}</button
                    >
                {/if}
            </div>
        </section>
    {/if}
    <section>
        <p
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-3"
        >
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
                    class="px-3 py-1.5 bg-zam-accent text-white rounded text-sm disabled:opacity-50"
                    >{avatarUploading
                        ? t("common.uploading")
                        : t("accountSettings.changeAvatar")}</button
                >
                {#if avatarMxc}
                    <button
                        onclick={removeAvatar}
                        disabled={avatarUploading}
                        class="px-3 py-1.5 bg-zam-backgroundTertiary text-zam-textPrimary rounded text-sm"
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
                bind:value={displayName}
                maxlength="255"
                placeholder={t("accountSettings.yourDisplayName")}
                class="flex-1 bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2 outline-none"
            />
            <button
                onclick={saveName}
                disabled={savingName || !nameChanged}
                class="px-4 py-2 bg-zam-accent text-white rounded text-sm disabled:opacity-50"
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

    <section class="space-y-2 text-sm">
        <p
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide"
        >
            {t("accountSettings.account")}
        </p>
        <div class="flex justify-between py-2 border-b border-zam-divider">
            <span class="text-zam-textMuted">{t("accountSettings.userId")}</span
            ><span class="text-zam-textPrimary font-mono text-xs streamer-hide"
                >{auth.userId
                    ? shownUserId(auth.userId, settingsState.streamerMode)
                    : ""}</span
            >
        </div>
        <div class="flex justify-between py-2 border-b border-zam-divider">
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
        <div class="flex justify-between py-2 border-b border-zam-divider">
            <span class="text-zam-textMuted"
                >{t("accountSettings.connection")}</span
            ><span class="text-zam-textPrimary text-xs">{syncStatus.label}</span
            >
        </div>
    </section>

    <section>
        <p
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-3"
        >
            {t("accountSettings.presence")}
        </p>
        {#if presenceControlsShown(settingsState.presenceUnsupported, settingsState.shareProfilePresence)}
            <div class="flex items-center gap-3">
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
            <label class="mt-3 flex items-start gap-3 cursor-pointer">
                <input
                    type="checkbox"
                    class="mt-1"
                    checked={settingsState.shareProfilePresence}
                    onchange={(e) =>
                        changeShareProfilePresence(e.currentTarget.checked)}
                />
                <span>
                    <span class="block text-sm text-zam-textPrimary"
                        >{t("presence.shareViaProfile")}</span
                    >
                    <span class="block text-xs text-zam-textMuted"
                        >{t("presence.shareViaProfileDescription")}</span
                    >
                </span>
            </label>
        {/if}
        <label class="mt-3 flex items-start gap-3 cursor-pointer">
            <input
                type="checkbox"
                class="mt-1"
                checked={dndOn}
                onchange={toggleDoNotDisturb}
            />
            <span>
                <span class="block text-sm text-zam-textPrimary"
                    >{t("presence.doNotDisturb")}</span
                >
                <span class="block text-xs text-zam-textMuted"
                    >{t("presence.doNotDisturbDescription")}</span
                >
            </span>
        </label>
        {#if presenceError}<p class="mt-2 text-xs text-zam-danger">
                {presenceError}
            </p>{/if}
    </section>

    <section>
        <p
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-3"
        >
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
                    class="inline-block px-4 py-2 bg-zam-accent hover:bg-zam-accentHover text-white rounded text-sm"
                    >{t("accountSettings.manageAccount")}</a
                >
            {/if}
        {:else if canChangePassword}
            <div class="space-y-3 max-w-sm">
                <input
                    type="password"
                    bind:value={currentPassword}
                    autocomplete="current-password"
                    placeholder={t("accountSettings.currentPassword")}
                    class="w-full bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2 outline-none"
                />
                <input
                    type="password"
                    bind:value={newPassword}
                    autocomplete="new-password"
                    placeholder={t("accountSettings.newPassword")}
                    class="w-full bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2 outline-none"
                />
                <input
                    type="password"
                    bind:value={confirmPassword}
                    autocomplete="new-password"
                    placeholder={t("accountSettings.confirmNewPassword")}
                    class="w-full bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2 outline-none"
                />
                <div class="flex items-center justify-between gap-3">
                    <span class="text-sm text-zam-textPrimary"
                        >{t("accountSettings.signOutAllOtherSessions")}</span
                    >
                    <ToggleSwitch
                        checked={logoutOthers}
                        onChange={(value) => (logoutOthers = value)}
                        label={t("accountSettings.signOutAllOtherSessions")}
                    />
                </div>
                <button
                    onclick={changePassword}
                    disabled={passwordBusy || passwordProblem !== null}
                    class="px-4 py-2 bg-zam-accent text-white rounded text-sm disabled:opacity-50"
                    >{passwordBusy
                        ? t("accountSettings.changing")
                        : t("accountSettings.changePassword")}</button
                >
                {#if passwordError}<p class="text-xs text-zam-danger">
                        {passwordError}
                    </p>{:else if passwordChanged}<p
                        class="text-xs text-zam-textPositive"
                    >
                        {t("accountSettings.passwordChanged")}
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
        <p
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide mb-3"
        >
            {t("accountSettings.emailPhoneNumbers")}
        </p>
        {#if !securityLoaded}
            <p class="text-sm text-zam-textMuted">{t("common.loading")}</p>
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
                <div
                    class="flex justify-between py-2 border-b border-zam-divider text-sm"
                >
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
        {#if securityLoaded && !canManageThreePids}
            <p class="mt-2 text-xs text-zam-textMuted">
                {providerManaged
                    ? t("accountSettings.threePidsManagedByProvider")
                    : t("accountSettings.thisServerDoesNotAllowManaging")}
            </p>
        {/if}
    </section>

    {#if lastDeviceWarning}
        <div
            class="p-3 rounded border border-zam-danger bg-zam-backgroundSecondary space-y-3"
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
                <button
                    onclick={onLogout}
                    class="px-4 py-2 bg-zam-danger text-white rounded font-medium text-sm"
                    >{t("accountSettings.logOutAnyway")}</button
                >
                <button
                    onclick={() => (lastDeviceWarning = false)}
                    class="px-4 py-2 rounded font-medium text-sm text-zam-textPrimary bg-zam-backgroundTertiary"
                    >{t("common.cancel")}</button
                >
            </div>
        </div>
    {:else}
        <button
            onclick={requestLogout}
            disabled={checkingDevices}
            class="px-4 py-2 bg-zam-danger text-white rounded font-medium text-sm disabled:opacity-50"
            >{t("accountSettings.logOut")}</button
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
                        bind:value={deactivateTyped}
                        placeholder={auth.userId ?? ""}
                        class="w-full bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2"
                    />
                    <input
                        type="password"
                        bind:value={deactivatePassword}
                        autocomplete="current-password"
                        placeholder={t("accountSettings.currentPassword")}
                        class="w-full bg-zam-backgroundTertiary text-zam-textPrimary text-sm rounded px-3 py-2"
                    />
                    <div class="flex items-center justify-between gap-3">
                        <span class="text-sm text-zam-textPrimary"
                            >{t(
                                "accountSettings.eraseMessagesWherePossible",
                            )}</span
                        >
                        <ToggleSwitch
                            checked={deactivateErase}
                            onChange={(value) => (deactivateErase = value)}
                            label={t(
                                "accountSettings.eraseMessagesWherePossible",
                            )}
                        />
                    </div>
                    <div class="flex gap-2">
                        <button
                            onclick={deactivate}
                            disabled={!deactivateArmed || deactivateBusy}
                            class="px-4 py-2 bg-zam-danger text-white rounded text-sm disabled:opacity-50"
                            >{deactivateBusy
                                ? t("accountSettings.deactivating")
                                : t(
                                      "accountSettings.deactivateAccount2",
                                  )}</button
                        >
                        <button
                            onclick={cancelDeactivation}
                            disabled={deactivateBusy}
                            class="px-4 py-2 bg-zam-backgroundTertiary text-zam-textPrimary rounded text-sm"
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
