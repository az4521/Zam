<script lang="ts">
    import { bannerThumbSize } from "$lib/utils/bannerThumb";
    import { t } from "$lib/i18n";
    import { goto } from "$app/navigation";
    import {
        Check,
        ChevronLeft,
        ChevronRight,
        Pencil,
        SmilePlus,
        Users,
    } from "lucide-svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import AccountAvatar from "$lib/components/layout/AccountAvatar.svelte";
    import BottomSheet from "$lib/components/ui/BottomSheet.svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import OwnStatusEditor from "$lib/components/layout/OwnStatusEditor.svelte";
    import Portal from "$lib/components/ui/Portal.svelte";
    import {
        accountsState,
        removeAccountById,
    } from "$lib/stores/accounts.svelte";
    import { auth } from "$lib/stores/auth.svelte";
    import {
        interfaceState,
        closeModal,
        openAppSettingsTab,
    } from "$lib/stores/interface.svelte";
    import {
        getOwnAvatarUrl,
        getOwnDisplayName,
        mxcToHttp,
        signOutStoredAccount,
    } from "$lib/matrix/client";
    import { deleteCryptoStore } from "$lib/matrix/crypto";
    import { deleteEventIndex } from "$lib/matrix/eventIndex";
    import {
        changeOwnPresence,
        changeDoNotDisturb,
        ownIndicatorPresence,
    } from "$lib/stores/presence.svelte";
    import {
        getCachedProfile,
        nameColourFor,
        requestProfile,
    } from "$lib/stores/profileFields.svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import {
        aliasUserLocalpart,
        shownHomeserver,
    } from "$lib/utils/streamerAlias";
    import {
        avatarBlobs,
        createMediaRetry,
    } from "$lib/stores/mediaAuth.svelte";
    import {
        PROFILE_FIELDS,
        formatStatusMessage,
        parseBanner,
        parsePronouns,
        parseStatus,
        pronounsToText,
        readFieldWithLegacy,
    } from "$lib/utils/extendedProfile";
    import { switchToAccount } from "$lib/stores/accountSwitch";
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { presenceControlsShown } from "$lib/utils/profilePresence";
    import {
        OWN_PRESENCE_OPTIONS,
        dndInEffect,
        presenceDot,
        presenceDotClass,
        presenceLabel,
        type PresenceState,
        type SeenPresence,
    } from "$lib/utils/presence";

    interface Props {
        onClose: () => void;
        /** Existing app-shell logout flow (used for the active account). */
        onLogout: () => void;
    }
    let { onClose, onLogout }: Props = $props();

    // Which sub-view is showing. Desktop opens "presence" and "accounts" as
    // flyouts beside the card (Discord style); touch drills into them in place.
    // "status" is the inline status editor on both.
    type View = "main" | "status" | "presence" | "accounts";
    let view = $state<View>("main");
    const isTouch = $derived(interfaceState.isTouchscreen);

    // Two-click confirm for the destructive per-row sign-out.
    let confirmSignOutId = $state<string | null>(null);
    let presenceError = $state("");

    const me = $derived(auth.userId ?? "");
    $effect(() => {
        if (me) requestProfile(me);
    });
    const profile = $derived(getCachedProfile(me));
    const field = (key: keyof typeof PROFILE_FIELDS) =>
        readFieldWithLegacy(profile, PROFILE_FIELDS[key]);
    const status = $derived(parseStatus(field("status")));
    const pronouns = $derived(pronounsToText(parsePronouns(field("pronouns"))));
    // Rendered h-24 (96 CSS px) across the card; sized by devicePixelRatio (issue #75).
    const bannerSrc = $derived.by(() => {
        const px = bannerThumbSize(320, 96, globalThis.devicePixelRatio);
        return mxcToHttp(
            parseBanner(field("banner")),
            px.width,
            px.height,
            "scale",
        );
    });
    const bannerRetry = createMediaRetry(
        () => bannerSrc,
        undefined,
        avatarBlobs,
    );
    const showBanner = $derived(
        !!bannerRetry.src && !bannerRetry.failed && !bannerRetry.pending,
    );
    const nameColour = $derived(nameColourFor(me));
    const displayName = $derived(
        (void roomsState.roomsTick, getOwnDisplayName() ?? me),
    );
    const avatarSrc = $derived((void roomsState.roomsTick, getOwnAvatarUrl()));
    // The chosen state, not the server's: tuwunel reports the highest state
    // across all our sessions, so an away pick would never show. Do Not
    // Disturb is a status of its own: while it is in effect no presence
    // option matches, so Online is not ticked.
    const presenceValue = $derived<SeenPresence>(ownIndicatorPresence());
    const dndOn = $derived(
        dndInEffect(settingsState.ownPresence, settingsState.doNotDisturb),
    );

    function serverHost(url: string): string {
        try {
            return new URL(url).hostname;
        } catch {
            return url;
        }
    }

    function open(next: View): void {
        view = next;
    }

    /** Desktop hover opens a flyout; leaving to a plain row closes it. */
    function hoverView(next: View): void {
        if (!isTouch && view !== "status") view = next;
    }

    function editProfile(): void {
        openAppSettingsTab("account");
    }

    async function setPresence(value: PresenceState): Promise<void> {
        presenceError = "";
        try {
            await changeOwnPresence(value);
            view = "main";
        } catch (e) {
            presenceError =
                (e as Error)?.message ??
                t("accountSwitcher.couldNotSetPresence");
        }
    }

    async function toggleDoNotDisturb(): Promise<void> {
        presenceError = "";
        try {
            await changeDoNotDisturb(!dndOn);
            view = "main";
        } catch (e) {
            presenceError =
                (e as Error)?.message ??
                t("accountSwitcher.couldNotSetPresence");
        }
    }

    async function switchTo(userId: string): Promise<void> {
        if (userId === auth.userId) {
            onClose();
            return;
        }
        await switchToAccount(userId);
    }

    function addAccount(): void {
        onClose();
        goto("/?add", { replaceState: true });
    }

    async function signOut(userId: string): Promise<void> {
        if (confirmSignOutId !== userId) {
            confirmSignOutId = userId;
            return;
        }
        confirmSignOutId = null;
        if (userId === auth.userId) {
            onClose();
            onLogout();
            return;
        }
        const account = accountsState.registry.accounts.find(
            (a) => a.userId === userId,
        );
        if (!account) return;
        // Best-effort server-side token invalidation (spec-compliant
        // servers drop the token's pushers with it; OAuth accounts are
        // revoked at their provider). Local removal happens regardless:
        // the account leaves this device either way.
        await signOutStoredAccount(account);
        // Wipe this account's rust-crypto store on its way off the device — it
        // has no live client, so we delete the IndexedDB directly (keyed to
        // this account, so it can't touch the active session's keys).
        await deleteCryptoStore(account.userId, account.deviceId);
        await deleteEventIndex(account.userId, account.deviceId);
        removeAccountById(userId);
    }

    // On touch every other view replaces the card with a back button on top.
    const showsCard = $derived(!isTouch || view === "main");
    // In the sheet the banner tucks up under the grab handle (BottomSheet's
    // pt-2 + handle + mb-2 = 1.25rem), and the rings match the sheet's surface.
    const bannerEdge = $derived(isTouch ? "-mt-5" : "rounded-t-lg");
    const ringColor = $derived(
        isTouch
            ? "border-zam-backgroundTertiary"
            : "border-zam-backgroundSecondary",
    );

    const rowClass =
        "w-full flex items-center gap-3 px-3 py-2.5 text-start text-sm text-zam-textPrimary hover:bg-zam-messageHover transition-colors rounded-[inherit]";
    const groupClass =
        "mx-2 mt-2 rounded-lg bg-zam-backgroundTertiary/60 divide-y divide-zam-divider";
    const flyoutClass =
        "absolute left-full bottom-0 ml-2 w-64 rounded-lg bg-zam-backgroundSecondary border border-zam-divider shadow-xl p-1.5 z-10";
</script>

{#snippet presenceMenu()}
    {#each presenceControlsShown(settingsState.presenceUnsupported, settingsState.shareProfilePresence) ? OWN_PRESENCE_OPTIONS : [] as option (option.value)}
        <button
            type="button"
            onclick={() => setPresence(option.value)}
            class="w-full flex items-center gap-3 p-2 rounded text-start hover:bg-zam-messageHover transition-colors"
        >
            <span
                class="w-3 h-3 rounded-full flex-shrink-0 {presenceDotClass(
                    presenceDot(option.value),
                )}"
            ></span>
            <span class="flex-1 min-w-0">
                <span class="block text-sm text-zam-textPrimary"
                    >{option.label}</span
                >
                <span class="block text-xs text-zam-textMuted"
                    >{option.description}</span
                >
            </span>
            {#if presenceValue === option.value}
                <Check size={16} class="text-zam-accent flex-shrink-0" />
            {/if}
        </button>
    {/each}
    <button
        type="button"
        onclick={toggleDoNotDisturb}
        class="w-full flex items-center gap-3 p-2 rounded text-start hover:bg-zam-messageHover transition-colors"
    >
        <span class="w-3 h-3 rounded-full flex-shrink-0 bg-zam-dnd"></span>
        <span class="flex-1 min-w-0">
            <span class="block text-sm text-zam-textPrimary"
                >{t("presence.doNotDisturb")}</span
            >
            <span class="block text-xs text-zam-textMuted"
                >{t("presence.doNotDisturbDescription")}</span
            >
        </span>
        {#if dndOn}
            <Check size={16} class="text-zam-accent flex-shrink-0" />
        {/if}
    </button>
    {#if presenceError}<p class="px-2 py-1 text-xs text-zam-danger">
            {presenceError}
        </p>{/if}
{/snippet}

{#snippet accountsMenu()}
    {#each accountsState.registry.accounts as account (account.userId)}
        {@const isActive = account.userId === auth.userId}
        <div
            class="group/account flex items-center gap-2 rounded hover:bg-zam-messageHover transition-colors"
        >
            <button
                onclick={() => switchTo(account.userId)}
                class="flex-1 flex items-center gap-2.5 p-2 min-w-0 text-start"
            >
                <AccountAvatar {account} size={32} />
                <span class="flex-1 min-w-0">
                    <span
                        class="block text-sm text-zam-textPrimary truncate streamer-hide"
                        >{settingsState.streamerMode
                            ? aliasUserLocalpart(account.userId)
                            : (account.displayName ?? account.userId)}</span
                    >
                    <span
                        class="block text-xs text-zam-textMuted truncate streamer-hide"
                        >{shownHomeserver(
                            serverHost(account.homeserverUrl),
                            settingsState.streamerMode,
                        )}</span
                    >
                </span>
                {#if isActive}
                    <Check size={16} class="text-zam-accent flex-shrink-0" />
                {/if}
            </button>
            <!-- `group-focus-within/account:opacity-100` is the keyboard
                 analogue of the row-hover reveal below it. Without it the
                 focus trap makes this destructive control the second tab
                 stop while `opacity-0` hides both it and its focus ring. -->
            <button
                onclick={() => signOut(account.userId)}
                class="flex-shrink-0 px-2 py-1 me-1 rounded text-xs font-medium transition-colors {confirmSignOutId ===
                account.userId
                    ? 'bg-zam-danger text-white'
                    : 'text-zam-textMuted hover:text-zam-danger opacity-0 group-hover/account:opacity-100 group-focus-within/account:opacity-100'} {isTouch
                    ? '!opacity-100'
                    : ''}"
                title={t("accountSwitcher.signOut", { userId: account.userId })}
            >
                {confirmSignOutId === account.userId
                    ? t("accountSwitcher.confirm")
                    : t("accountSwitcher.signOut2")}
            </button>
        </div>
    {/each}

    <div class="my-1 border-t border-zam-divider"></div>

    <button
        onclick={addAccount}
        class="w-full flex items-center gap-2.5 p-2 rounded hover:bg-zam-messageHover text-start transition-colors"
    >
        <span
            class="w-8 h-8 rounded-full bg-zam-backgroundTertiary flex items-center justify-center text-zam-accent text-lg font-bold flex-shrink-0"
            >+</span
        >
        <span class="text-sm text-zam-textPrimary"
            >{t("accountSwitcher.addAccount")}</span
        >
    </button>
{/snippet}

{#snippet menu()}
    <!-- data-zam-account-menu: a stable hook for plugins that draw on it. -->
    <div data-zam-account-menu>
        {#if !showsCard}
            <div class="p-2">
                <button
                    type="button"
                    onclick={() => open("main")}
                    class="flex items-center gap-1 px-2 py-1.5 text-sm text-zam-textMuted hover:text-zam-textPrimary"
                >
                    <ChevronLeft class="mirror:-scale-x-100" size={16} />
                    {t("accountSwitcher.back")}
                </button>
                {#if view === "presence"}{@render presenceMenu()}{:else if view === "accounts"}{@render accountsMenu()}{:else}<div
                        class="px-2 pt-1"
                    >
                        <OwnStatusEditor onDone={() => open("main")} />
                    </div>{/if}
            </div>
        {:else}
            <!-- Profile card header -->
            {#if showBanner}
                <img
                    src={bannerRetry.src}
                    data-own-retry
                    onerror={bannerRetry.onError}
                    alt=""
                    class="h-24 w-full object-cover {bannerEdge}"
                />
            {:else}
                <div class="h-24 bg-zam-accent {bannerEdge}"></div>
            {/if}

            <div class="px-4">
                <div class="flex items-start gap-2">
                    <div
                        class="relative -mt-10 w-fit flex-shrink-0 rounded-full border-[5px] {ringColor}"
                    >
                        <Avatar
                            src={avatarSrc}
                            name={displayName}
                            id={me}
                            size={80}
                        />
                        <span
                            title={presenceLabel(presenceValue)}
                            class="absolute bottom-0.5 end-0.5 w-5 h-5 rounded-full border-4 {ringColor} {presenceDotClass(
                                presenceDot(presenceValue),
                            )}"
                        ></span>
                    </div>
                    <button
                        type="button"
                        onclick={() =>
                            open(view === "status" ? "main" : "status")}
                        class="mt-1 max-w-[11rem] flex items-center gap-2 rounded-2xl bg-zam-backgroundTertiary/80 hover:bg-zam-messageHover px-3 py-2 text-start text-sm text-zam-textSecondary transition-colors"
                        title={t("accountSwitcher.setYourStatus")}
                    >
                        {#if status}
                            <span class="truncate"
                                >{@html renderPlainTextWithTwemoji(
                                    formatStatusMessage(status),
                                )}</span
                            >
                        {:else}
                            <SmilePlus size={16} class="flex-shrink-0" />
                            <span class="italic truncate"
                                >{t("accountSwitcher.setAStatus")}</span
                            >
                        {/if}
                    </button>
                </div>

                <p
                    class="mt-2 text-xl font-bold text-zam-textPrimary truncate"
                    style:color={nameColour}
                >
                    {displayName}
                </p>
                <p class="text-sm text-zam-textSecondary truncate">
                    {me}{@html pronouns
                        ? ` • ${renderPlainTextWithTwemoji(pronouns)}`
                        : ""}
                </p>
            </div>

            {#if view === "status"}
                <div class="mx-4 mt-3">
                    <button
                        type="button"
                        onclick={() => open("main")}
                        class="-ms-1 mb-2 flex items-center gap-1 px-1 py-1 text-sm text-zam-textMuted hover:text-zam-textPrimary"
                    >
                        <ChevronLeft class="mirror:-scale-x-100" size={16} />
                        {t("accountSwitcher.back")}
                    </button>
                    <OwnStatusEditor onDone={() => open("main")} />
                </div>
            {:else}
                <div class={groupClass}>
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <div
                        class="first:rounded-t-lg last:rounded-b-lg"
                        onmouseenter={() => hoverView("main")}
                    >
                        <button
                            type="button"
                            onclick={editProfile}
                            class={rowClass}
                        >
                            <Pencil size={18} class="text-zam-textMuted" />
                            <span class="flex-1"
                                >{t("accountSwitcher.editProfile")}</span
                            >
                        </button>
                    </div>
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <div
                        class="relative first:rounded-t-lg last:rounded-b-lg"
                        onmouseenter={() => hoverView("presence")}
                    >
                        <button
                            type="button"
                            onclick={() =>
                                open(view === "presence" ? "main" : "presence")}
                            aria-expanded={view === "presence"}
                            class={rowClass}
                        >
                            <span
                                class="w-3 h-3 rounded-full ms-0.5 me-0.5 flex-shrink-0 {presenceDotClass(
                                    presenceDot(presenceValue),
                                )}"
                            ></span>
                            <span class="flex-1"
                                >{presenceLabel(presenceValue)}</span
                            >
                            <ChevronRight
                                size={16}
                                class="mirror:-scale-x-100 text-zam-textMuted"
                            />
                        </button>
                        {#if view === "presence" && !isTouch}
                            <div class={flyoutClass}>
                                {@render presenceMenu()}
                            </div>
                        {/if}
                    </div>
                </div>

                <div class={groupClass}>
                    <!-- svelte-ignore a11y_no_static_element_interactions -->
                    <div
                        class="relative first:rounded-t-lg last:rounded-b-lg"
                        onmouseenter={() => hoverView("accounts")}
                    >
                        <button
                            type="button"
                            onclick={() =>
                                open(view === "accounts" ? "main" : "accounts")}
                            aria-expanded={view === "accounts"}
                            class={rowClass}
                        >
                            <Users size={18} class="text-zam-textMuted" />
                            <span class="flex-1"
                                >{t("accountSwitcher.switchAccounts")}</span
                            >
                            <ChevronRight
                                size={16}
                                class="mirror:-scale-x-100 text-zam-textMuted"
                            />
                        </button>
                        {#if view === "accounts" && !isTouch}
                            <div class={flyoutClass}>
                                {@render accountsMenu()}
                            </div>
                        {/if}
                    </div>
                </div>
            {/if}
        {/if}
    </div>
{/snippet}

<Portal>
    <!--
      An anchored popover on desktop, a bottom sheet on touch. In the popover the
      panel is positioned `absolute` INSIDE the shell's `fixed inset-0` layer, so
      `bottom-16 left-2` resolves against the viewport. Its backdrop is only an
      invisible light-dismiss click catcher; `cursor-default` because the backdrop
      is a real <button>, and preflight's `button{cursor:pointer}` would otherwise
      turn the whole viewport into a pointer region with nothing visible under it.
      There is no heading element, so the dialog is named directly. Flyouts and
      the emoji picker are absolutely positioned off this panel, so it must not
      clip its overflow.
    -->
    {#if isTouch}
        <BottomSheet banner={showsCard} onClose={closeModal}>
            {@render menu()}
        </BottomSheet>
    {:else}
        <ModalDialog
            onClose={closeModal}
            label={t("accountSwitcher.accountMenu")}
            layerClass="z-50"
            backdropClass="cursor-default"
            panelClass="absolute bottom-16 left-2 w-80 rounded-lg pb-2 bg-zam-backgroundSecondary border border-zam-divider shadow-xl"
            closeLabel={t("accountSwitcher.closeAccountMenu")}
        >
            {@render menu()}
        </ModalDialog>
    {/if}
</Portal>
