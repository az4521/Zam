<script lang="ts">
    import type { Snippet } from "svelte";
    import { CircleAlert } from "lucide-svelte";
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";
    import SettingRow from "$lib/components/settings/SettingRow.svelte";
    import { t } from "$lib/i18n";
    import KeyRestoreProgress from "$lib/components/settings/KeyRestoreProgress.svelte";
    import { Check } from "lucide-svelte";
    import KeyExportSettings from "$lib/components/settings/KeyExportSettings.svelte";
    import {
        getSecurityStatus,
        setupRecovery,
        resetRecovery,
        publishCrossSigningKeys,
        isRecoverySetupIncomplete,
        getBackupStatus,
        unlockWithRecoveryKey,
        unlockWithPassphrase,
        getDehydrationStatus,
        dehydrationSettled,
        type DehydrationStatus,
        type SecurityStatus,
        type BackupStatus,
        type UnlockResult,
        type RecoverySetupResult,
        type AccountApprovalPrompt,
    } from "$lib/matrix/crypto";
    import { securityState } from "$lib/stores/security.svelte";
    import { auth, isOAuthSession } from "$lib/stores/auth.svelte";
    import {
        readPageSnapshot,
        writePageSnapshot,
    } from "$lib/utils/pageSnapshot";
    import {
        verificationStatusState,
        refreshVerificationStatus,
    } from "$lib/stores/verificationStatus.svelte";
    import { verifyWithAnotherDevice } from "$lib/stores/verification.svelte";
    import {
        formatRecoveryKey,
        isLikelyRecoveryKey,
    } from "$lib/utils/recoveryKey";
    import {
        backupBadge,
        backupDetailLines,
        backupSummaryLabel,
        secretStorageKeyLabel,
    } from "$lib/utils/keyBackup";
    import {
        passphraseIssue,
        MIN_PASSPHRASE_LENGTH,
    } from "$lib/utils/recoveryPassphrase";
    import {
        securityPanelView,
        type SecurityRead,
    } from "$lib/utils/securityStatusView";
    import {
        nextResetPhase,
        resetPhaseView,
        type ResetEvent,
        type ResetPhase,
    } from "$lib/utils/recoveryReset";

    // The Set-up-recovery wizard is a small linear state machine:
    //   idle → password (collect account password for the UIA-guarded upload)
    //        → working (running setupRecovery) → show (display key + save gate)
    //        → done.
    type Step = "idle" | "password" | "working" | "show" | "done";

    // The last good reading on this device. It is on screen until the first read
    // lands, so the page keeps its layout; its buttons stay disabled meanwhile.
    interface SecuritySnapshot {
        status: SecurityStatus;
        backup: BackupStatus;
        offline: DehydrationStatus | null;
    }
    const lastReading = readPageSnapshot<SecuritySnapshot>(
        "security",
        auth.userId,
    );

    // Read outcomes are tracked separately from the payload so a transient
    // failure can't masquerade as "nothing is set up": on a failed read we keep
    // the last good payload on screen and mark it stale (audit CRYPTO-02).
    let status = $state<SecurityStatus | null>(lastReading?.status ?? null);
    let statusRead = $state<SecurityRead | null>(null);
    let backupRead = $state<SecurityRead | null>(null);
    let step = $state<Step>("idle");
    let password = $state("");
    let recoveryKey = $state("");
    let saved = $state(false);
    let copied = $state(false);
    let error = $state("");

    // Optional passphrase: an ADDITIONAL way to unlock recovery. The random
    // recovery key is always generated and shown; this only adds a second door.
    let usePassphrase = $state(false);
    let passphrase = $state("");
    let keyHasPassphrase = $state(false);

    // Only nag once the user has actually typed something — an empty field is
    // "not filled in yet", not an error.
    const passphraseError = $derived(
        usePassphrase && passphrase.length > 0
            ? passphraseIssue(passphrase)
            : null,
    );
    // An OAuth-delegated server (matrix.org via MAS) has no password to check:
    // it asks for approval on its account page instead, so don't demand one.
    const oauthSession = isOAuthSession();
    const setupBlocked = $derived(
        (!oauthSession && !password) ||
            (usePassphrase && passphraseIssue(passphrase) !== null),
    );

    // The account-page approval the signing-key upload is waiting on, if any.
    // `resolve` hands the user's answer back to the UIA callback in crypto.ts.
    let approval = $state<{
        url: string;
        retry: boolean;
        resolve: (proceed: boolean) => void;
    } | null>(null);

    const approveOnAccountPage: AccountApprovalPrompt = (url, retry) =>
        new Promise((resolve) => {
            approval = { url, retry, resolve };
        });

    function answerApproval(proceed: boolean) {
        const pending = approval;
        approval = null;
        pending?.resolve(proceed);
    }

    // Leaving the page mid-approval must not strand the setup promise: treat
    // it as a cancel so the flow unwinds.
    $effect(() => () => answerApproval(false));

    // Reset-recovery sub-flow, offered from the "Recovery is set up" panel for a
    // user who lost their key: confirm → password → destroying, then hands off
    // into step="show" with the freshly-minted key (reusing the show screen
    // above). The phases live in a pure machine because the flow straddles a
    // destructive boundary — see recoveryReset.ts and `repair` below.
    let resetStep = $state<ResetPhase>("idle");
    const resetView = $derived(resetPhaseView(resetStep));

    function advanceReset(event: ResetEvent) {
        resetStep = nextResetPhase(resetStep, event);
    }

    // Any default 4S key counts, not just a fully-populated store: "Set up
    // recovery" on top of an existing key would delete the account's key
    // backup and replace a recovery key the user may still hold. A partial
    // setup is fixed by unlocking (or, deliberately, by Reset), never by this.
    const recoveryDone = $derived(
        (status?.secretStorageReady ?? false) ||
            (status?.defaultKeyId ?? null) !== null,
    );

    // ── Layer 3: enter-recovery-key → verify this session & restore history ──
    //   idle → entry (paste key) → working (restoring, with progress) → done.
    type UnlockStep = "idle" | "entry" | "working" | "done";

    let backup = $state<BackupStatus | null>(lastReading?.backup ?? null);
    let unlockStep = $state<UnlockStep>("idle");
    let unlockKey = $state("");
    let unlockError = $state("");
    let unlockResult = $state<UnlockResult | null>(null);

    // Which credential the user is entering. Defaults to the recovery key;
    // the passphrase option only appears when the account's 4S key actually
    // carries derivation params (status.passphraseRecovery).
    type UnlockMode = "key" | "passphrase";
    let unlockMode = $state<UnlockMode>("key");
    let unlockPassphrase = $state("");

    const canUnlockByPassphrase = $derived(status?.passphraseRecovery ?? false);
    // The stored mode is only meaningful while the passphrase path exists; if
    // it disappears under us, fall back to key entry rather than stranding the
    // user on an input that can no longer work.
    const effectiveUnlockMode = $derived(
        canUnlockByPassphrase ? unlockMode : "key",
    );
    const unlockReady = $derived(
        effectiveUnlockMode === "key"
            ? isLikelyRecoveryKey(unlockKey)
            : unlockPassphrase.length > 0,
    );

    // Plain badge model from the backup status (undefined until first load).
    const backupModel = $derived(
        backup
            ? {
                  exists: backup.exists,
                  active: backup.active,
                  trusted: backup.trusted,
                  version: backup.version,
              }
            : null,
    );
    const badge = $derived(backupModel ? backupBadge(backupModel) : null);
    const summary = $derived(
        backupModel ? backupSummaryLabel(backupModel) : null,
    );

    // Additive detail the SDK already reports (server key count, this session's
    // upload queue). Empty when there's no backup — the summary line above
    // already says so. The key-mismatch fact is not a line here; it's rendered
    // by the "Backup key on this session" status row further down.
    const detailLines = $derived(
        backup
            ? backupDetailLines({
                  exists: backup.exists,
                  active: backup.active,
                  matchesDecryptionKey: backup.matchesDecryptionKey,
                  count: backup.count,
                  sessionsRemaining: backup.sessionsRemaining,
              })
            : [],
    );

    // Is what's on screen a reading that actually landed, and may we offer the
    // destructive affordances on top of it? `hasLastGood` is simply "a payload
    // is retained", because `loadStatus` only ever stores one from a successful
    // read — a failed read never overwrites it.
    const panel = $derived(
        securityPanelView({
            read: statusRead,
            backupRead,
            secretStorageReady: status?.secretStorageReady ?? false,
            defaultKeyId: status?.defaultKeyId ?? null,
            thisDeviceVerified: status?.thisDeviceVerified ?? false,
            backupExists: backup?.exists ?? false,
            backupActive: backup?.active ?? false,
            hasLastGood: status !== null,
        }),
    );
    // The status rows show either a fresh reading or a retained one flagged as
    // stale. They are NOT rendered from a failed read's all-false placeholder:
    // "Not set up" over working keys is the bug (audit CRYPTO-02).
    const showRows = $derived(panel.authoritative || panel.stale);
    // The sections below the rows: from a fresh reading, or from the last one
    // while the first read is on its way.
    const showSections = $derived(
        panel.authoritative || (panel.state === "loading" && status !== null),
    );
    const canSetUp = $derived(showSections && !recoveryDone);

    // Recovery is set up on the account (a 4S default key exists), so this
    // session can be unlocked with the recovery key.
    const recoverySetUp = $derived(
        (status?.secretStorageReady ?? false) ||
            (status?.defaultKeyId ?? null) !== null,
    );
    // Show the "verify this session & restore" call-to-action when recovery
    // exists but this session isn't trusted yet, or a backup exists that this
    // session isn't connected to. Not shown on the session that just set up.
    const needsUnlock = $derived(
        showSections &&
            recoverySetUp &&
            (!(status?.thisDeviceVerified ?? false) ||
                ((backup?.exists ?? false) && !(backup?.active ?? false))),
    );

    // This session is unverified on an account that HAS cross-signing, so a
    // verified sibling can vouch for it. Offered beside the recovery key, and
    // alone when the account never set recovery up (the only way in then).
    const canVerifyWithDevice = $derived(
        panel.authoritative &&
            verificationStatusState.view?.kind === "unverified",
    );

    async function startVerifyWithAnotherDevice() {
        unlockError = "";
        try {
            await verifyWithAnotherDevice();
        } catch (e) {
            unlockError =
                e instanceof Error
                    ? e.message
                    : t("verification.couldNotSendVerificationRequest");
        }
    }

    // loadStatus runs from the tick-driven $effect below and from every flow
    // that finishes, so two runs can overlap — and the later-RESOLVING run is
    // not necessarily the later-STARTING one. Stamp each run and let only the
    // newest one write, or an older reading can clobber a newer one (worst
    // case: re-marking a good read as failed and hiding the panel).
    let loadSeq = 0;

    // MSC3814 dehydrated device on the server ("offline messages"). Null until
    // read, and kept on a failed read rather than flipping the row.
    let offline = $state<DehydrationStatus | null>(
        lastReading?.offline ?? null,
    );
    type UnlockPurpose = "verify" | "offline";
    let unlockPurpose = $state<UnlockPurpose>("verify");
    const showOffline = $derived(
        showSections &&
            recoverySetUp &&
            (offline === "on" || offline === "off"),
    );
    // A session that still needs unlocking turns it on through that unlock.
    const canTurnOnOffline = $derived(
        showOffline && offline === "off" && !needsUnlock,
    );

    async function loadStatus() {
        const seq = ++loadSeq;
        const [nextStatus, nextBackup, nextOffline] = await Promise.all([
            getSecurityStatus(),
            getBackupStatus(),
            // Never allowed to fail the whole read: the row just stays hidden.
            getDehydrationStatus().catch(() => null),
        ]);
        if (seq !== loadSeq) return;
        if (nextOffline) offline = nextOffline;
        statusRead = nextStatus.read;
        backupRead = nextBackup.read;
        // Only a successful read may replace what's on screen. On "error" the
        // payload's all-false fields are noise, and on "unavailable" they say
        // nothing about the ACCOUNT (only about this session's crypto) — either
        // one overwriting a good reading is how "No backup"/"Not set up" ends up
        // rendered over working keys, with Reset recovery offered underneath.
        if (nextStatus.read === "ok") status = nextStatus;
        if (nextBackup.read === "ok") backup = nextBackup;

        if (nextStatus.read === "ok" && nextBackup.read === "ok") {
            writePageSnapshot<SecuritySnapshot>("security", auth.userId, {
                status: nextStatus,
                backup: nextBackup,
                offline,
            });
        }
    }

    // Initial load + refresh whenever crypto state changes (securityTick bumps
    // from CryptoEvent listeners in crypto.ts, e.g. after setup completes).
    let loaded = false;
    let lastTick = 0;
    $effect(() => {
        const tick = securityState.securityTick;
        if (!loaded || tick !== lastTick) {
            loaded = true;
            lastTick = tick;
            loadStatus();
            refreshVerificationStatus();
        }
    });

    function beginSetup() {
        error = "";
        password = "";
        step = "password";
    }

    async function runSetup() {
        if (setupBlocked || step === "working") return;
        error = "";
        step = "working";
        try {
            const result = await setupRecovery(
                password,
                usePassphrase ? passphrase : undefined,
                approveOnAccountPage,
            );
            keyHasPassphrase = result.hasPassphrase;
            recoveryKey = result.recoveryKey;
            password = "";
            passphrase = "";
            usePassphrase = false;
            saved = false;
            copied = false;
            step = "show";
        } catch (e) {
            error =
                e instanceof Error
                    ? e.message
                    : t("securitySettings.couldNotSetUpRecovery");
            step = "password";
        }
    }

    async function copyKey() {
        try {
            await navigator.clipboard.writeText(recoveryKey);
            copied = true;
        } catch {
            // Clipboard blocked (permissions / insecure context): the key is
            // still shown for manual copy, so this is non-fatal.
            copied = false;
        }
    }

    function finishSetup() {
        // Drop the key from memory once the user confirms they've saved it.
        // `keyHasPassphrase` is deliberately left alone: it's only read on the
        // show screen, which unmounts as this runs.
        recoveryKey = "";
        passphrase = "";
        usePassphrase = false;
        saved = false;
        step = "done";
        loadStatus();
    }

    function cancel() {
        // Never leave the plaintext key or passphrase lingering after a cancel.
        password = "";
        passphrase = "";
        usePassphrase = false;
        recoveryKey = "";
        saved = false;
        error = "";
        step = "idle";
    }

    // Keys this session made but never got onto the server (a failed upload
    // during an earlier setup): "Recovery is set up", yet no session can
    // verify another until they're uploaded. Same password/approval as setup.
    let publishBusy = $state(false);
    const publishBlocked = $derived(!oauthSession && !password);

    async function runPublish() {
        if (publishBusy || publishBlocked) return;
        error = "";
        publishBusy = true;
        try {
            await publishCrossSigningKeys(password, approveOnAccountPage);
            password = "";
            await loadStatus();
        } catch (e) {
            error =
                e instanceof Error
                    ? e.message
                    : t("securitySettings.couldNotUploadKeys");
        } finally {
            publishBusy = false;
        }
    }

    function beginReset() {
        error = "";
        password = "";
        advanceReset({ type: "begin" });
    }

    async function runReset() {
        if (setupBlocked || resetView.busy || !resetView.allowsDestroy) return;
        error = "";
        advanceReset({ type: "submit" });
        let result: RecoverySetupResult;
        try {
            result = await resetRecovery(
                password,
                usePassphrase ? passphrase : undefined,
                approveOnAccountPage,
            );
        } catch (e) {
            error =
                e instanceof Error
                    ? e.message
                    : t("securitySettings.couldNotResetRecovery");
            // Which half failed decides where the user lands. A failure past the
            // destructive step must never return to a submit that re-runs it
            // (audit CRYPTO-01) — that is the whole point of `repair`.
            advanceReset({
                type: isRecoverySetupIncomplete(e)
                    ? "failed-after-destroy"
                    : "failed-before-destroy",
            });
            return;
        }
        // Outside the try on purpose: only the CALL can tell us which half
        // failed. A throw in the success handoff would otherwise classify as
        // "failed before destroy" and put the user back on the destructive
        // submit after a destroy that actually succeeded.
        finishResetSuccess(result);
    }

    /**
     * Repair after a reset that destroyed the old recovery and then failed to
     * mint a new one. Runs the SETUP half only — never `resetRecovery` again.
     */
    async function runRepair() {
        if (setupBlocked || resetView.busy || !resetView.allowsRepair) return;
        error = "";
        advanceReset({ type: "submit" });
        let result: RecoverySetupResult;
        try {
            result = await setupRecovery(
                password,
                usePassphrase ? passphrase : undefined,
                approveOnAccountPage,
            );
        } catch (e) {
            error =
                e instanceof Error
                    ? e.message
                    : t("securitySettings.couldNotFinishSettingUpRecovery");
            // Still no recovery on the account, so stay put: `repair` is the only
            // honest place to be, and the machine refuses anything else.
            advanceReset({ type: "failed-after-destroy" });
            return;
        }
        // Same asymmetry as `runReset`: a throw from the handoff is not the
        // setup call failing, and must not be reported as one.
        finishResetSuccess(result);
    }

    function finishResetSuccess(result: RecoverySetupResult) {
        keyHasPassphrase = result.hasPassphrase;
        recoveryKey = result.recoveryKey;
        password = "";
        passphrase = "";
        usePassphrase = false;
        saved = false;
        copied = false;
        advanceReset({ type: "succeeded" });
        // Hand off to the shared show-key screen with the NEW key.
        step = "show";
    }

    function cancelReset() {
        // Belt-and-braces: no control calls this while blocking (the repair panel
        // deliberately renders none), and the machine absorbs `cancel` there
        // anyway — but wiping the typed password and the error out from under an
        // incomplete reset would be its own small betrayal.
        if (resetView.blocking) return;
        password = "";
        passphrase = "";
        usePassphrase = false;
        error = "";
        advanceReset({ type: "cancel" });
    }

    function beginUnlock(purpose: UnlockPurpose = "verify") {
        unlockPurpose = purpose;
        unlockError = "";
        unlockKey = "";
        unlockPassphrase = "";
        // Always open on the recovery key: it's the path every account has.
        unlockMode = "key";
        unlockResult = null;
        unlockStep = "entry";
    }

    async function runUnlock() {
        if (!unlockReady || unlockStep === "working") return;
        unlockError = "";
        unlockStep = "working";
        try {
            const result =
                effectiveUnlockMode === "key"
                    ? await unlockWithRecoveryKey(unlockKey)
                    : await unlockWithPassphrase(unlockPassphrase);
            unlockKey = "";
            unlockPassphrase = "";
            if (unlockPurpose === "offline") {
                // The unlock starts dehydration in the background; wait for it
                // and read the server back rather than claim it worked.
                await dehydrationSettled();
                offline = await getDehydrationStatus();
                if (offline !== "on") {
                    unlockError = t("securitySettings.offlineMessagesFailed");
                }
            }
            unlockResult = result;
            unlockStep = "done";
            loadStatus();
        } catch (e) {
            unlockError =
                e instanceof Error
                    ? e.message
                    : t("securitySettings.couldNotVerifyThisSession");
            // Stay on the entry step so the user can fix a typo and retry.
            unlockStep = "entry";
        }
    }

    function cancelUnlock() {
        unlockPurpose = "verify";
        unlockKey = "";
        unlockPassphrase = "";
        unlockError = "";
        unlockStep = "idle";
    }

    function finishUnlock() {
        unlockPurpose = "verify";
        unlockError = "";
        unlockResult = null;
        unlockStep = "idle";
    }

    type StatusTone = "attention" | "active" | "off";

    const verificationTone = $derived.by((): StatusTone => {
        const tone = verificationStatusState.view?.tone;
        if (tone === "verified") return "active";
        return tone === "warning" ? "attention" : "off";
    });
</script>

{#snippet approvalPrompt()}
    {#if approval}
        <div
            class="space-y-2 rounded-lg border border-zam-divider p-3"
            role="group"
            aria-label={t("securitySettings.approveOnAccountPage")}
        >
            <p class="text-sm font-medium text-zam-textPrimary">
                {t("securitySettings.approveOnAccountPage")}
            </p>
            <p
                class="text-xs {approval.retry
                    ? 'text-zam-warning'
                    : 'text-zam-textMuted'}"
            >
                {approval.retry
                    ? t("securitySettings.approveOnAccountPageRetry")
                    : t("securitySettings.approveOnAccountPageBody")}
            </p>
            <div class="flex flex-wrap gap-2">
                <!-- A real link, so it opens from the click itself: the system
                     browser in Electron (window-open handler), a new tab on web. -->
                <a
                    href={approval.url}
                    target="_blank"
                    data-in-app
                    rel="noopener noreferrer"
                    class="button button-primary"
                    >{t("securitySettings.openAccountPage")}</a
                >
                <button
                    onclick={() => answerApproval(true)}
                    class="button button-secondary"
                    >{t("securitySettings.iVeApprovedIt")}</button
                >
                <button
                    onclick={() => answerApproval(false)}
                    class="button button-secondary">{t("common.cancel")}</button
                >
            </div>
        </div>
    {/if}
{/snippet}

<!-- One wording, every place a retained reading is shown: anything rendered from
     `status`/`backup` after a read stopped landing is a past reading, not a
     current claim about the account (audit CRYPTO-02). -->
{#snippet staleMarker()}
    <p class="text-xs text-zam-textMuted py-1.5">
        {t("securitySettings.showingTheLastReadingThatLoaded")}
    </p>
{/snippet}

{#snippet unlockForm(prefixText: string, purposeText: string)}
    {#if unlockStep === "entry"}
        <div class="space-y-2">
            {#if canUnlockByPassphrase}
                <div class="flex gap-2 text-xs">
                    <button
                        onclick={() => (unlockMode = "key")}
                        class="px-2 py-1 rounded {unlockMode === 'key'
                            ? 'bg-zam-accent text-white'
                            : 'bg-zam-messageHover text-zam-textPrimary'}"
                        >{t("securitySettings.recoveryKey2")}</button
                    >
                    <button
                        onclick={() => (unlockMode = "passphrase")}
                        class="px-2 py-1 rounded {unlockMode === 'passphrase'
                            ? 'bg-zam-accent text-white'
                            : 'bg-zam-messageHover text-zam-textPrimary'}"
                        >{t("securitySettings.passphrase")}</button
                    >
                </div>
            {/if}
            <p class="text-xs text-zam-textMuted">
                {prefixText}
                <strong
                    >{effectiveUnlockMode === "key"
                        ? t("securitySettings.recoveryKey")
                        : t("securitySettings.recoveryPassphrase2")}</strong
                >
                {purposeText}
            </p>
            {#if effectiveUnlockMode === "key"}
                <input
                    enterkeyhint="done"
                    type="text"
                    bind:value={unlockKey}
                    placeholder={t("securitySettings.recoveryKey2")}
                    autocomplete="off"
                    autocapitalize="none"
                    spellcheck="false"
                    onkeydown={(e) =>
                        e.key === "Enter" && unlockReady && runUnlock()}
                    class="field w-full font-mono"
                />
            {:else}
                <input
                    enterkeyhint="done"
                    type="password"
                    bind:value={unlockPassphrase}
                    placeholder={t("securitySettings.recoveryPassphrase")}
                    autocomplete="current-password"
                    onkeydown={(e) =>
                        e.key === "Enter" && unlockReady && runUnlock()}
                    class="field w-full"
                />
            {/if}
            <div class="flex gap-2">
                <button
                    onclick={runUnlock}
                    disabled={!unlockReady}
                    class="button button-primary"
                    >{t("securitySettings.continue")}</button
                >
                <button onclick={cancelUnlock} class="button button-secondary"
                    >{t("common.cancel")}</button
                >
            </div>
        </div>
    {:else if unlockStep === "working"}
        <div class="space-y-2">
            <p class="text-sm text-zam-textPrimary">
                {t("keyBackup.preparing")}
            </p>
            <div
                class="h-1.5 w-full rounded bg-zam-backgroundTertiary overflow-hidden"
            >
                <div
                    class="h-full bg-zam-accent transition-all"
                    style="width: 15%"
                ></div>
            </div>
        </div>
    {/if}
{/snippet}

{#snippet statusChip(state: StatusTone, text: string)}
    <span
        class="chip chip-column {state === 'attention'
            ? 'text-zam-warning'
            : state === 'active'
              ? 'text-zam-online'
              : 'text-zam-textMuted'}"
    >
        {#if state === "attention"}
            <CircleAlert size={12} />
        {:else if state === "active"}
            <Check size={12} strokeWidth={3} />
        {/if}
        {text}
    </span>
{/snippet}

<!-- `ok` is undefined until there is a reading. -->
{#snippet statusRow(
    label: string,
    ok: boolean | undefined,
    okText: string,
    offText: string,
    details?: Snippet,
)}
    <SettingRow title={label} {details}>
        {#if ok === undefined}
            {@render statusChip("off", t("common.checking"))}
        {:else}
            {@render statusChip(ok ? "active" : "off", ok ? okText : offText)}
        {/if}
    </SettingRow>
{/snippet}

{#snippet recoveryKeyIdDetails()}
    <p class="text-xs text-zam-textMuted">
        {t("securitySettings.recoveryKeyId")}
        <span class="font-mono"
            >{status
                ? secretStorageKeyLabel(status.defaultKeyId)
                : t("common.checking")}</span
        >
    </p>
{/snippet}

{#snippet setupIntro()}
    <p class="text-xs text-zam-textMuted">
        {t("securitySettings.weLlCreateA")}
        <strong>{t("securitySettings.recoveryKey")}</strong>
        {t("securitySettings.aOneTimeCodeThatUnlocks")}
    </p>
{/snippet}

{#snippet recoveryStaleDetails()}
    {#if panel.stale}
        {@render staleMarker()}
    {/if}
{/snippet}

{#snippet backupDetails()}
    {#if summary}
        <p class="text-xs text-zam-textMuted">{summary}</p>
    {/if}
    {#if detailLines.length > 0}
        <ul class="text-xs text-zam-textMuted space-y-0.5">
            {#each detailLines as line (line)}
                <li>{line}</li>
            {/each}
        </ul>
    {/if}
{/snippet}

<div class="space-y-6">
    <!-- Status rows. Their values come only from a reading that actually landed:
         a failed read shows the notice below instead, because the all-false
         placeholder underneath it is indistinguishable from a fresh account.
         While the first read is on its way the rows are already there, so that
         nothing below them moves. -->
    <section data-setting-anchor="security-status">
        <h3 class="section-heading">
            {t("securitySettings.securityEncryption")}
        </h3>
        <p class="text-xs text-zam-textMuted mt-1">
            {t("securitySettings.setUpRecoverySoYourCross")}
        </p>
        {#if panel.state === "loading" || (status && showRows)}
            {#if panel.stale}
                <div class="px-3 md:px-3.5">{@render staleMarker()}</div>
            {/if}
            <SettingRow title={t("securitySettings.verification")}>
                {@render statusChip(
                    verificationTone,
                    verificationStatusState.view?.label ?? t("common.checking"),
                )}
            </SettingRow>
            {@render statusRow(
                t("securitySettings.endToEndEncryption"),
                statusRead === null ? undefined : statusRead === "ok",
                t("sessionSettings.active"),
                t("securitySettings.statusUnknown"),
            )}
            {@render statusRow(
                t("securitySettings.crossSigning"),
                status?.crossSigningReady,
                t("securitySettings.statusReady"),
                t("verificationStatus.notSetUp"),
            )}
            {@render statusRow(
                t("securitySettings.recoverySecureBackup"),
                status?.secretStorageReady,
                t("securitySettings.statusSetUp"),
                t("verificationStatus.notSetUp"),
                recoveryKeyIdDetails,
            )}
            {@render statusRow(
                t("securitySettings.keysInSecretStorage"),
                status?.privateKeysInSecretStorage,
                t("securitySettings.statusStored"),
                t("securitySettings.statusNotStored"),
            )}
            {@render statusRow(
                t("securitySettings.passphraseUnlock"),
                status?.passphraseRecovery,
                t("securitySettings.statusAvailable"),
                t("securitySettings.statusKeyOnly"),
            )}
            {@render statusRow(
                t("securitySettings.thisSession"),
                status?.thisDeviceVerified,
                t("verificationStatus.verified"),
                t("verificationStatus.unverified"),
            )}
        {:else}
            <!-- Deliberately NOT the rows above: we don't know this account's
                 posture, and "Not set up" would claim we do. -->
            <p class="px-3 md:px-3.5 text-xs text-zam-textMuted py-1.5">
                {t("securitySettings.encryptionStatusUnknownOnThisSession")}
            </p>
        {/if}
    </section>

    {#if panel.notice}
        <div class="px-3 md:px-3.5">
            <p class="text-xs text-zam-textMuted">{panel.notice}</p>
        </div>
    {/if}

    <!-- MSC3814 dehydrated device. Turning it on needs the recovery key (the
         dehydration key lives in secret storage), so it reuses the unlock form. -->
    {#if showOffline || (unlockPurpose === "offline" && unlockStep !== "idle")}
        <section>
            <SettingRow
                title={t("securitySettings.offlineMessages")}
                hint={t("securitySettings.offlineMessagesHelp")}
            >
                {#if canTurnOnOffline && unlockStep === "idle"}
                    <button
                        onclick={() => beginUnlock("offline")}
                        disabled={!panel.authoritative}
                        aria-label={t("securitySettings.turnOnOfflineMessages")}
                        class="button button-small button-secondary flex-none"
                        >{t("securitySettings.turnOn")}</button
                    >
                {:else}
                    {@render statusChip(
                        offline === "on" ? "active" : "off",
                        offline === "on"
                            ? t("securitySettings.offlineMessagesOn")
                            : t("securitySettings.offlineMessagesOff"),
                    )}
                {/if}
            </SettingRow>
            {#if unlockPurpose === "offline" && unlockStep !== "idle"}
                <div class="px-3 md:px-3.5 space-y-2">
                    {#if unlockStep === "done"}
                        {#if offline === "on"}
                            <p class="text-sm font-medium text-zam-online">
                                {t("securitySettings.offlineMessagesTurnedOn")}
                            </p>
                        {/if}
                        <button
                            onclick={finishUnlock}
                            class="button button-secondary"
                            >{t("securitySettings.done")}</button
                        >
                    {:else}
                        {@render unlockForm(
                            t("securitySettings.enterYourToTurnOnOffline"),
                            t("securitySettings.toTurnOnOfflineMessages"),
                        )}
                    {/if}
                    {#if unlockError}
                        <p class="text-sm text-zam-danger">{unlockError}</p>
                    {/if}
                </div>
            {/if}
        </section>
    {/if}

    <!-- Set-up-recovery wizard -->
    <!-- `|| step === "show"` is load-bearing: completing setup flips
         secretStorageReady → true (via securityTick), which makes canSetUp false.
         Without this, the freshly-minted key's "save it" screen would unmount the
         instant setup finishes and the user would never see their recovery key. -->
    <!-- `&& !resetView.blocking` / `|| resetView.blocking` below: once a reset has
         destroyed the old recovery, the panel that says so must survive whatever
         a tick-driven read reports next. The reading that FOLLOWS a successful
         destroy is "this account has no recovery", which would otherwise swap in
         the Set-up wizard — non-destructive, but its Cancel walks away from an
         account with nothing to recover with, and the explanation is gone. -->
    {#if (canSetUp || step === "show") && !resetView.blocking}
        <section>
            {#if step === "idle" || step === "password" || step === "working"}
                <SettingRow
                    title={t("securitySettings.setUpRecovery")}
                    details={setupIntro}
                />
            {/if}

            <div class="px-3 md:px-3.5 space-y-2">
                {#if step === "idle"}
                    <button
                        onclick={beginSetup}
                        disabled={!panel.allowDestructive}
                        class="button button-primary"
                        >{t("securitySettings.setUpRecovery")}</button
                    >
                {:else if step === "password" || step === "working"}
                    <div class="space-y-2">
                        {#if oauthSession}
                            <p class="text-xs text-zam-textMuted">
                                {t("securitySettings.approveOnAccountPageHint")}
                            </p>
                        {:else}
                            <p class="text-xs text-zam-textMuted">
                                {t(
                                    "securitySettings.confirmYourAccountPasswordToCreate",
                                )}
                            </p>
                            <input
                                enterkeyhint="done"
                                type="password"
                                bind:value={password}
                                placeholder={t(
                                    "securitySettings.accountPassword",
                                )}
                                disabled={step === "working"}
                                onkeydown={(e) =>
                                    e.key === "Enter" && password && runSetup()}
                                class="field w-full"
                            />
                        {/if}
                        <div
                            class="flex items-center gap-3 text-sm text-zam-textPrimary"
                        >
                            <span class="flex-1 min-w-0"
                                >{t(
                                    "securitySettings.alsoLetMeUnlockWithA",
                                )}</span
                            ><ToggleSwitch
                                checked={usePassphrase}
                                onChange={(checked) =>
                                    (usePassphrase = checked)}
                                label={t(
                                    "securitySettings.alsoLetMeUnlockWithA",
                                )}
                                disabled={step === "working"}
                            />
                        </div>
                        {#if usePassphrase}
                            <input
                                enterkeyhint="done"
                                type="password"
                                bind:value={passphrase}
                                placeholder={t(
                                    "securitySettings.recoveryPassphrase",
                                )}
                                autocomplete="new-password"
                                disabled={step === "working"}
                                class="field w-full"
                            />
                            {#if passphraseError}
                                <p class="text-xs text-zam-danger">
                                    {passphraseError}
                                </p>
                            {:else}
                                <p class="text-xs text-zam-textMuted">
                                    {t(
                                        "securitySettings.atLeastCharactersWeCanT",
                                        {
                                            MIN_PASSPHRASE_LENGTH,
                                        },
                                    )}
                                </p>
                            {/if}
                        {/if}
                        <div class="flex gap-2">
                            <button
                                onclick={runSetup}
                                disabled={step === "working" || setupBlocked}
                                class="button button-primary"
                                >{step === "working"
                                    ? t("securitySettings.settingUp")
                                    : t("securitySettings.continue")}</button
                            >
                            <button
                                onclick={cancel}
                                disabled={step === "working"}
                                class="button button-secondary"
                                >{t("common.cancel")}</button
                            >
                        </div>
                    </div>
                {:else if step === "show"}
                    <div class="space-y-3">
                        <p class="text-sm font-medium text-zam-textPrimary">
                            {t("securitySettings.saveYourRecoveryKey")}
                        </p>
                        <p class="text-xs text-zam-textMuted">
                            {t("securitySettings.thisIsShown")}
                            <strong>{t("securitySettings.onlyOnce")}</strong>{t(
                                "securitySettings.storeItNowWithoutItYou",
                            )}
                        </p>
                        <div
                            class="font-mono text-sm text-zam-textPrimary bg-zam-backgroundTertiary rounded px-3 py-2 break-all select-all streamer-hide"
                        >
                            {formatRecoveryKey(recoveryKey)}
                        </div>
                        <button
                            onclick={copyKey}
                            class="button button-small button-secondary"
                            >{#if copied}<Check size={14} />{t(
                                    "securitySettings.copied",
                                )}{:else}{t(
                                    "securitySettings.copyKey",
                                )}{/if}</button
                        >
                        {#if keyHasPassphrase}
                            <p class="text-xs text-zam-textMuted">
                                {t("securitySettings.youCanAlsoUnlockWithThe")}
                            </p>
                        {/if}
                        <label
                            class="flex items-start gap-2 text-xs text-zam-textMuted"
                        >
                            <input
                                type="checkbox"
                                bind:checked={saved}
                                class="mt-0.5"
                            />
                            <span
                                >{t(
                                    "securitySettings.iVeSavedMyRecoveryKey",
                                )}</span
                            >
                        </label>
                        <button
                            onclick={finishSetup}
                            disabled={!saved}
                            class="button button-primary"
                            >{t("securitySettings.done")}</button
                        >
                    </div>
                {/if}

                {@render approvalPrompt()}

                {#if error}
                    <p class="text-sm text-zam-danger">{error}</p>
                {/if}
            </div>
        </section>
    {:else if step === "done" || recoveryDone || resetView.blocking}
        <section>
            <!-- The repair branch below lives in this same section, so this
                 header cannot be unconditional: "Recovery is set up" directly
                 above "the new recovery wasn't created" (and a status row
                 reading "Recovery (secure backup): Not set up") is three
                 statements on one security surface, and the reassuring one is
                 the false one. -->
            {#if !resetView.blocking}
                <!-- This row renders from the RETAINED payload, so when the
                     latest read didn't land it is a past reading like the rows
                     above — not a current claim that recovery is fine. -->
                <SettingRow
                    title={t("securitySettings.recoveryIsSetUp")}
                    hint={t("securitySettings.yourCrossSigningKeysAndA")}
                    details={recoveryStaleDetails}
                />
            {:else}
                <!-- No stale marker here: this state is asserted from what the
                     reset itself did on this session, not from a read. -->
                <SettingRow
                    title={t("securitySettings.recoveryIsNotSetUp")}
                    hint={t("securitySettings.thisAccountHasNoRecoveryKey")}
                />
            {/if}

            {#if resetStep === "idle" && status?.crossSigningUnpublished && panel.authoritative}
                <div class="px-3 md:px-3.5 space-y-2">
                    <p class="text-sm font-medium text-zam-warning">
                        {t("securitySettings.keysNotOnServer")}
                    </p>
                    <p class="text-xs text-zam-textMuted">
                        {t("securitySettings.keysNotOnServerHint")}
                    </p>
                    {#if oauthSession}
                        <p class="text-xs text-zam-textMuted">
                            {t("securitySettings.approveOnAccountPageHint")}
                        </p>
                    {:else}
                        <input
                            enterkeyhint="done"
                            type="password"
                            bind:value={password}
                            placeholder={t("securitySettings.accountPassword")}
                            disabled={publishBusy}
                            onkeydown={(e) =>
                                e.key === "Enter" && password && runPublish()}
                            class="field w-full"
                        />
                    {/if}
                    <button
                        onclick={runPublish}
                        disabled={publishBusy || publishBlocked}
                        class="button button-primary"
                        >{publishBusy
                            ? t("securitySettings.working")
                            : t("securitySettings.uploadKeys")}</button
                    >
                </div>
            {/if}

            {#if resetStep === "idle"}
                <!-- Reset destroys the current recovery key and backup. It is
                     offered ONLY on top of a reading that landed: on a failed
                     read we might be looking at a retained/blank posture, and
                     the notice above already says so. -->
                <SettingRow title={t("securitySettings.lostYourRecoveryKey")}>
                    <button
                        onclick={beginReset}
                        disabled={!panel.allowDestructive}
                        class="button button-small button-secondary flex-none"
                        >{t("securitySettings.resetRecovery")}</button
                    >
                </SettingRow>
            {:else if resetStep === "confirm"}
                <div class="px-3 md:px-3.5 space-y-2">
                    <p class="text-xs text-zam-warning">
                        {t("securitySettings.resettingCreatesA")}
                        <strong>{t("securitySettings.new")}</strong>
                        {t(
                            "securitySettings.recoveryKeyAndReplacesYourCurrent",
                        )}
                    </p>
                    <div class="flex gap-2">
                        <button
                            onclick={() => advanceReset({ type: "confirmed" })}
                            class="button button-danger"
                            >{t("securitySettings.continue")}</button
                        >
                        <button
                            onclick={cancelReset}
                            class="button button-secondary"
                            >{t("common.cancel")}</button
                        >
                    </div>
                </div>
            {:else if resetView.blocking}
                <!-- The destructive half succeeded and the replacement never
                     landed, so this account has NO recovery right now. Its own
                     copy (not the generic error, which reads as "try that again"),
                     its own submit — `runRepair` runs the SETUP half alone — and
                     no cancel: re-running the reset from here would wipe a second
                     time, and leaving quietly strands the account (CRYPTO-01). -->
                <div class="px-3 md:px-3.5 space-y-2">
                    <p class="text-xs text-zam-warning">
                        {t("securitySettings.yourOldRecoveryKeyAndBackup")}
                    </p>
                    {#if !oauthSession}
                        <input
                            enterkeyhint="done"
                            type="password"
                            bind:value={password}
                            placeholder={t("securitySettings.accountPassword")}
                            disabled={resetView.busy}
                            onkeydown={(e) =>
                                e.key === "Enter" && password && runRepair()}
                            class="field w-full"
                        />
                    {/if}
                    <div
                        class="flex items-center gap-3 text-sm text-zam-textPrimary"
                    >
                        <span class="flex-1 min-w-0"
                            >{t("securitySettings.alsoLetMeUnlockWithA")}</span
                        ><ToggleSwitch
                            checked={usePassphrase}
                            onChange={(checked) => (usePassphrase = checked)}
                            label={t("securitySettings.alsoLetMeUnlockWithA")}
                            disabled={resetView.busy}
                        />
                    </div>
                    {#if usePassphrase}
                        <input
                            enterkeyhint="done"
                            type="password"
                            bind:value={passphrase}
                            placeholder={t(
                                "securitySettings.recoveryPassphrase",
                            )}
                            autocomplete="new-password"
                            disabled={resetView.busy}
                            class="field w-full"
                        />
                        {#if passphraseError}
                            <p class="text-xs text-zam-danger">
                                {passphraseError}
                            </p>
                        {:else}
                            <p class="text-xs text-zam-textMuted">
                                {t("securitySettings.atLeastCharactersWeCanT", {
                                    MIN_PASSPHRASE_LENGTH,
                                })}
                            </p>
                        {/if}
                    {/if}
                    <button
                        onclick={runRepair}
                        disabled={resetView.busy || setupBlocked}
                        class="button button-primary"
                        >{resetView.busy
                            ? t("securitySettings.working")
                            : t(
                                  "securitySettings.finishSettingUpRecovery",
                              )}</button
                    >
                </div>
            {:else if resetStep === "password" || resetStep === "destroying"}
                <div class="px-3 md:px-3.5 space-y-2">
                    {#if oauthSession}
                        <p class="text-xs text-zam-textMuted">
                            {t("securitySettings.approveOnAccountPageHint")}
                        </p>
                    {:else}
                        <p class="text-xs text-zam-textMuted">
                            {t(
                                "securitySettings.confirmYourAccountPasswordToReset",
                            )}
                        </p>
                        <input
                            enterkeyhint="done"
                            type="password"
                            bind:value={password}
                            placeholder={t("securitySettings.accountPassword")}
                            disabled={resetView.busy}
                            onkeydown={(e) =>
                                e.key === "Enter" && password && runReset()}
                            class="field w-full"
                        />
                    {/if}
                    <div
                        class="flex items-center gap-3 text-sm text-zam-textPrimary"
                    >
                        <span class="flex-1 min-w-0"
                            >{t("securitySettings.alsoLetMeUnlockWithA")}</span
                        ><ToggleSwitch
                            checked={usePassphrase}
                            onChange={(checked) => (usePassphrase = checked)}
                            label={t("securitySettings.alsoLetMeUnlockWithA")}
                            disabled={resetView.busy}
                        />
                    </div>
                    {#if usePassphrase}
                        <input
                            enterkeyhint="done"
                            type="password"
                            bind:value={passphrase}
                            placeholder={t(
                                "securitySettings.recoveryPassphrase",
                            )}
                            autocomplete="new-password"
                            disabled={resetView.busy}
                            class="field w-full"
                        />
                        {#if passphraseError}
                            <p class="text-xs text-zam-danger">
                                {passphraseError}
                            </p>
                        {:else}
                            <p class="text-xs text-zam-textMuted">
                                {t("securitySettings.atLeastCharactersWeCanT", {
                                    MIN_PASSPHRASE_LENGTH,
                                })}
                            </p>
                        {/if}
                    {/if}
                    <div class="flex gap-2">
                        <button
                            onclick={runReset}
                            disabled={resetView.busy || setupBlocked}
                            class="button button-danger"
                            >{resetView.busy
                                ? t("securitySettings.resetting")
                                : t(
                                      "securitySettings.resetCreateNewKey",
                                  )}</button
                        >
                        <button
                            onclick={cancelReset}
                            disabled={resetView.busy}
                            class="button button-secondary"
                            >{t("common.cancel")}</button
                        >
                    </div>
                </div>
            {/if}

            {#if approval || error}
                <div class="px-3 md:px-3.5 space-y-2">
                    {@render approvalPrompt()}

                    {#if error}
                        <p class="text-sm text-zam-danger">{error}</p>
                    {/if}
                </div>
            {/if}
        </section>
    {/if}

    <!-- Message-history backup + restore-on-this-session (Layer 3).
         Hidden after a failed read: `backupBadge`/`backupSummaryLabel` would
         otherwise say "No backup" from a failed read's `exists: false`, which
         means "we don't know" — and that line is what talks users into resetting
         recovery they still have (audit CRYPTO-02). The notice above covers it. -->
    {#if showSections && backup}
        <section data-setting-anchor="security-backup">
            <SettingRow
                title={t("securitySettings.messageHistoryBackup")}
                details={backupDetails}
            >
                {#if badge}
                    {@render statusChip(
                        badge.tone === "active"
                            ? "active"
                            : badge.tone === "warning"
                              ? "attention"
                              : "off",
                        badge.label,
                    )}
                {/if}
            </SettingRow>
            <!-- The `exists` gate is load-bearing: matchesDecryptionKey is false
                 both when no backup exists at all and when this session has
                 simply never unlocked one, so rendering it ungated asserts a
                 mismatch against a backup that may not exist. "Not loaded" is
                 truthful for every off-state the single boolean can represent. -->
            {#if backup.exists}
                {@render statusRow(
                    t("securitySettings.backupKeyOnThisSession"),
                    backup.matchesDecryptionKey,
                    t("securitySettings.statusMatches"),
                    t("securitySettings.statusNotLoaded"),
                )}
            {/if}

            {#if needsUnlock}
                <div class="px-3 md:px-3.5 space-y-2">
                    {#if unlockStep === "idle"}
                        <div class="flex flex-wrap gap-2">
                            <button
                                onclick={() => beginUnlock()}
                                disabled={!panel.authoritative}
                                class="button button-primary"
                                >{t(
                                    "securitySettings.verifyThisSessionRestoreHistory",
                                )}</button
                            >
                            {#if canVerifyWithDevice}
                                <button
                                    onclick={startVerifyWithAnotherDevice}
                                    class="button button-secondary"
                                    >{t(
                                        "verification.verifyWithAnotherDevice",
                                    )}</button
                                >
                            {/if}
                        </div>
                    {:else if unlockPurpose === "verify"}
                        {@render unlockForm(
                            t("securitySettings.enterYour"),
                            t("securitySettings.toVerifyThisSessionAndRestore"),
                        )}
                    {/if}
                </div>
            {:else if canVerifyWithDevice}
                <div class="px-3 md:px-3.5">
                    <button
                        onclick={startVerifyWithAnotherDevice}
                        class="button button-primary"
                        >{t("verification.verifyWithAnotherDevice")}</button
                    >
                </div>
            {/if}

            {#if (unlockPurpose === "verify" && unlockStep === "done" && unlockResult) || (unlockPurpose === "verify" && unlockError)}
                <div class="px-3 md:px-3.5 space-y-2">
                    {#if unlockPurpose === "verify" && unlockStep === "done" && unlockResult}
                        <p class="text-sm font-medium text-zam-online">
                            {unlockResult.sessionVerified
                                ? t("securitySettings.thisSessionIsNowVerified")
                                : t(
                                      "securitySettings.encryptedHistoryRestored",
                                  )}
                        </p>
                        {#if unlockResult.restoring}
                            <KeyRestoreProgress />
                        {:else}
                            <p class="text-xs text-zam-textMuted">
                                {t("keyBackup.noEncryptedHistoryToRestore")}.
                            </p>
                        {/if}
                        <button
                            onclick={finishUnlock}
                            class="button button-secondary"
                            >{t("securitySettings.done")}</button
                        >
                    {/if}

                    {#if unlockPurpose === "verify" && unlockError}
                        <p class="text-sm text-zam-danger">{unlockError}</p>
                    {/if}
                </div>
            {/if}
        </section>
    {/if}

    <KeyExportSettings />
</div>
