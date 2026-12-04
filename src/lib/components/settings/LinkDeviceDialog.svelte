<script lang="ts">
    import { t } from "$lib/i18n";
    import { onMount } from "svelte";
    import { CheckCircle2, Loader2 } from "lucide-svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import { getClient } from "$lib/matrix/runtime";
    import {
        QrLoginError,
        isQrLoginPayload,
        linkDevice,
        linkDeviceByShowingQr,
        linkDeviceByUserCode,
        type NewDeviceInfo,
    } from "$lib/matrix/qrLogin";
    import { checkCodeMatches } from "$lib/matrix/qrLoginRendezvous";
    import QrCodeImage from "$lib/components/ui/QrCodeImage.svelte";

    let {
        onClose,
        mode = "scan",
    }: { onClose: () => void; mode?: "scan" | "code" | "show" } = $props();

    type ScannerComponent =
        (typeof import("$lib/components/ui/QrScanner.svelte"))["default"];

    let step = $state<
        | "scan"
        | "show"
        | "number"
        | "password"
        | "working"
        | "approve"
        | "choose"
        | "done"
    >("scan");
    let candidates = $state<NewDeviceInfo[]>([]);
    let pickDevice: ((id: string | null) => void) | null = null;
    let shownCode = $state<Uint8ClampedArray | null>(null);
    let typedNumber = $state("");
    let answerNumber: ((ok: boolean) => void) | null = null;
    let expectedNumber = "";
    let typedCode = $state("");
    let verifying = $state(true);
    // Showing a code hands the new device our keys (MSC4108 or login
    // token), so it arrives verified: no verification window follows.
    let keysShared = $state(false);
    let Scanner = $state.raw<ScannerComponent | null>(null);
    let approvalUrl = $state("");
    // MSC4108 only: the number the new device asks for.
    let checkCode = $state("");
    let error = $state("");
    let attempt = $state(0);
    let abort = new AbortController();
    // Token QR sign-in (show mode): the copyable text form of the code.
    let shownText = $state("");
    let copied = $state(false);
    let copiedTimer: ReturnType<typeof setTimeout> | undefined;
    // Token QR sign-in: the password the signed-in device asks for.
    let password = $state("");
    let passwordRetry = $state(false);
    let passwordPrompts = 0;
    let answerPassword: ((value: string | null) => void) | null = null;

    const approvalHost = $derived.by(() => {
        try {
            return new URL(approvalUrl).host;
        } catch {
            return "";
        }
    });

    onMount(() => {
        if (mode === "code") return () => abort.abort();
        if (mode === "show") {
            void startShowing();
            return () => abort.abort();
        }
        void import("$lib/components/ui/QrScanner.svelte").then(
            (m) => (Scanner = m.default),
            () => (error = t("qrScanner.couldNotOpenTheCameraA")),
        );
        return () => abort.abort();
    });

    async function onScan(bytes: Uint8ClampedArray) {
        const client = getClient();
        if (!client) return;
        error = "";
        abort = new AbortController();
        step = "approve";
        try {
            await linkDevice({
                client,
                bytes,
                signal: abort.signal,
                onCheckCode: (code) => (checkCode = code),
                onApprovalUrl: (url) => (approvalUrl = url),
                onDone: (started) => {
                    verifying = started;
                    step = "done";
                },
            });
        } catch (err) {
            if (abort.signal.aborted) return;
            console.warn("[qr-login] link failed", err);
            error =
                err instanceof QrLoginError ? err.message : t("qrLogin.failed");
            approvalUrl = "";
            checkCode = "";
            step = "scan";
            attempt++;
        }
    }

    async function startShowing() {
        const client = getClient();
        if (!client) return;
        error = "";
        typedNumber = "";
        shownCode = null;
        shownText = "";
        passwordPrompts = 0;
        answerPassword = null;
        abort = new AbortController();
        step = "show";
        try {
            await linkDeviceByShowingQr({
                client,
                signal: abort.signal,
                onCode: (code) => {
                    shownCode = code.bytes;
                    shownText = code.text ?? "";
                },
                onScanned: () => (step = "number"),
                askCheckCode: (expected) =>
                    new Promise<boolean>((resolve) => {
                        expectedNumber = expected;
                        answerNumber = resolve;
                    }),
                onApprovalUrl: (url) => {
                    approvalUrl = url;
                    step = "approve";
                },
                askPassword: () =>
                    new Promise<string | null>((resolve) => {
                        passwordRetry = passwordPrompts > 0;
                        passwordPrompts++;
                        password = "";
                        answerPassword = resolve;
                        step = "password";
                    }),
            });
            verifying = true;
            keysShared = true;
            step = "done";
        } catch (err) {
            if (abort.signal.aborted) return;
            console.warn("[qr-login] show-code link failed", err);
            error =
                err instanceof QrLoginError ? err.message : t("qrLogin.failed");
            approvalUrl = "";
            // A fresh code is one tap away.
            step = "show";
            shownCode = null;
            shownText = "";
        }
    }

    function submitPassword(event: SubmitEvent) {
        event.preventDefault();
        if (!answerPassword) return;
        const value = password;
        const resolve = answerPassword;
        answerPassword = null;
        password = "";
        step = "working";
        resolve(value);
    }

    function cancelPassword() {
        if (!answerPassword) return;
        const resolve = answerPassword;
        answerPassword = null;
        password = "";
        step = "working";
        resolve(null);
    }

    async function copyShownText() {
        try {
            await navigator.clipboard.writeText(shownText);
            copied = true;
            clearTimeout(copiedTimer);
            copiedTimer = setTimeout(() => (copied = false), 2000);
        } catch (err) {
            console.warn("[qr-login] copy failed", err);
            error = t("userProfileCard.couldNotCopyToClipboard");
        }
    }

    function submitNumber(event: SubmitEvent) {
        event.preventDefault();
        if (!answerNumber) return;
        const ok = checkCodeMatches(expectedNumber, typedNumber);
        const resolve = answerNumber;
        answerNumber = null;
        resolve(ok);
    }

    async function onSubmitCode(event: SubmitEvent) {
        event.preventDefault();
        const client = getClient();
        if (!client) return;
        error = "";
        abort = new AbortController();
        step = "approve";
        try {
            verifying = await linkDeviceByUserCode({
                client,
                code: typedCode,
                signal: abort.signal,
                onApprovalUrl: (url) => (approvalUrl = url),
                chooseDevice: (devices) =>
                    new Promise<string | null>((resolve) => {
                        candidates = devices;
                        pickDevice = resolve;
                        step = "choose";
                    }),
            });
            step = "done";
        } catch (err) {
            if (abort.signal.aborted) return;
            console.warn("[qr-login] code link failed", err);
            error =
                err instanceof QrLoginError ? err.message : t("qrLogin.failed");
            approvalUrl = "";
            step = "scan";
        }
    }

    function close() {
        abort.abort();
        clearTimeout(copiedTimer);
        onClose();
    }
</script>

<ModalDialog
    onClose={close}
    labelledBy="qr-link-title"
    panelClass="relative z-10 w-[min(92vw,26rem)] rounded-lg bg-zam-backgroundSecondary border border-zam-divider p-5 shadow-xl"
>
    <h2 id="qr-link-title" class="text-lg font-semibold text-zam-textPrimary">
        {mode === "code"
            ? t("qrLogin.codeTitle")
            : mode === "show"
              ? t("qrLogin.showTitle")
              : t("qrLogin.linkTitle")}
    </h2>

    {#if step === "show"}
        <p class="mt-3 text-sm text-zam-textSecondary">
            {t("qrLogin.showIntro")}
        </p>
        <p class="mt-2 text-xs text-zam-textMuted">
            {t("qrLogin.linkWarning")}
        </p>
        <div class="mt-4 flex justify-center">
            {#if shownCode}
                <div class="w-52 h-52">
                    <QrCodeImage
                        bytes={shownCode}
                        label={t("qrLogin.showCodeAlt")}
                    />
                </div>
            {:else if error}
                <button
                    type="button"
                    onclick={startShowing}
                    class="px-3 py-2 bg-zam-accent hover:bg-zam-accentHover text-white font-semibold rounded text-sm"
                >
                    {t("qrLogin.showRetry")}
                </button>
            {:else}
                <Loader2 size={28} class="animate-spin text-zam-accent" />
            {/if}
        </div>
        {#if shownText}
            <p class="mt-3 text-xs text-zam-textMuted">
                {t("qrLogin.showTextHint")}
            </p>
            <div class="mt-2 flex items-center gap-2">
                <!-- One line: the code is for copying, not reading. -->
                <code
                    class="flex-1 min-w-0 px-2 py-1 font-mono text-xs truncate whitespace-nowrap select-all bg-zam-backgroundTertiary text-zam-textPrimary rounded"
                >
                    {shownText}
                </code>
                <button
                    type="button"
                    onclick={copyShownText}
                    class="shrink-0 px-3 py-1 text-xs rounded bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary"
                >
                    {copied ? t("qrLogin.copied") : t("qrLogin.copyCode")}
                </button>
            </div>
        {/if}
    {:else if step === "password"}
        <form onsubmit={submitPassword} class="mt-3 flex flex-col gap-3">
            <p class="text-sm text-zam-textSecondary">
                {t("qrLogin.passwordIntro")}
            </p>
            {#if passwordRetry}
                <p class="text-sm text-zam-danger" role="alert">
                    {t("qrLogin.tokenPasswordWrong")}
                </p>
            {/if}
            <label class="text-xs text-zam-textMuted" for="show-password">
                {t("qrLogin.passwordLabel")}
            </label>
            <!-- svelte-ignore a11y_autofocus -->
            <input
                id="show-password"
                type="password"
                bind:value={password}
                autocomplete="current-password"
                autofocus
                class="w-full px-3 py-2 bg-zam-backgroundTertiary text-zam-textPrimary rounded border border-zam-divider focus:border-zam-accent focus:outline-none"
            />
            <div class="flex gap-2">
                <button
                    type="button"
                    onclick={cancelPassword}
                    class="flex-1 py-2 rounded bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary text-sm"
                >
                    {t("qrLogin.cancel")}
                </button>
                <button
                    type="submit"
                    disabled={password.length === 0}
                    class="flex-1 py-2 bg-zam-accent hover:bg-zam-accentHover text-white font-semibold rounded text-sm disabled:opacity-60"
                >
                    {t("qrLogin.confirm")}
                </button>
            </div>
        </form>
    {:else if step === "number"}
        <form onsubmit={submitNumber} class="mt-3 flex flex-col gap-3">
            <p class="text-sm text-zam-textSecondary">
                {t("qrLogin.showEnterNumber")}
            </p>
            <label class="text-xs text-zam-textMuted" for="show-number">
                {t("qrLogin.numberLabel")}
            </label>
            <!-- svelte-ignore a11y_autofocus -->
            <input
                id="show-number"
                bind:value={typedNumber}
                inputmode="numeric"
                autocomplete="off"
                maxlength="2"
                autofocus
                class="w-24 px-3 py-2 text-lg tracking-widest text-center bg-zam-backgroundTertiary text-zam-textPrimary rounded border border-zam-divider focus:border-zam-accent focus:outline-none"
            />
            <button
                type="submit"
                disabled={typedNumber.trim().length === 0}
                class="py-2 bg-zam-accent hover:bg-zam-accentHover text-white font-semibold rounded text-sm disabled:opacity-60"
            >
                {t("qrLogin.confirm")}
            </button>
        </form>
    {/if}

    {#if step === "choose"}
        <p class="mt-3 text-sm text-zam-textSecondary">
            {t("qrLogin.chooseIntro")}
        </p>
        <ul class="mt-3 space-y-2">
            {#each candidates as device (device.deviceId)}
                <li>
                    <button
                        type="button"
                        onclick={() => {
                            pickDevice?.(device.deviceId);
                            pickDevice = null;
                            step = "approve";
                        }}
                        class="w-full text-start px-3 py-2 rounded bg-zam-backgroundTertiary hover:bg-zam-messageHover text-sm text-zam-textPrimary"
                    >
                        <span class="block font-medium"
                            >{device.displayName || device.deviceId}</span
                        >
                        <span class="block text-xs text-zam-textMuted"
                            >{device.deviceId}{device.lastSeenIp
                                ? ` · ${device.lastSeenIp}`
                                : ""}</span
                        >
                    </button>
                </li>
            {/each}
        </ul>
    {:else if step === "show" || step === "number" || step === "password"}
        <!-- shown above -->
    {:else if step === "scan" && mode === "code"}
        <form onsubmit={onSubmitCode} class="mt-3 flex flex-col gap-3">
            <p class="text-sm text-zam-textSecondary">
                {t("qrLogin.codeIntro")}
            </p>
            <p class="text-xs text-zam-textMuted">
                {t("qrLogin.linkWarning")}
            </p>
            <label class="text-xs text-zam-textMuted" for="link-user-code">
                {t("qrLogin.codeLabel")}
            </label>
            <!-- svelte-ignore a11y_autofocus -->
            <input
                id="link-user-code"
                bind:value={typedCode}
                autofocus
                autocomplete="off"
                autocapitalize="characters"
                spellcheck="false"
                class="w-full bg-zam-backgroundTertiary text-zam-textPrimary text-center text-xl tracking-widest uppercase rounded px-3 py-2 outline-none border border-transparent focus:border-zam-accent/50"
            />
            <button
                type="submit"
                disabled={!typedCode.trim()}
                class="w-full py-2 bg-zam-accent hover:bg-zam-accentHover text-white font-semibold rounded text-sm disabled:opacity-50"
            >
                {t("qrLogin.codeContinue")}
            </button>
        </form>
    {:else if step === "scan"}
        <p class="mt-3 text-sm text-zam-textSecondary">
            {t("qrLogin.linkIntro")}
        </p>
        <p class="mt-2 text-xs text-zam-textMuted">
            {t("qrLogin.linkWarning")}
        </p>
        <div class="mt-4 flex flex-col items-center gap-2">
            {#key attempt}
                {#if Scanner}
                    <Scanner
                        {onScan}
                        accept={isQrLoginPayload}
                        onError={(message) => (error = message)}
                    />
                {:else if !error}
                    <Loader2 size={28} class="animate-spin text-zam-accent" />
                {/if}
            {/key}
        </div>
    {:else if step === "approve"}
        {#if checkCode}
            <p class="mt-3 text-sm text-zam-textSecondary">
                {t("qrLogin.linkShowNumber")}
            </p>
            <p
                class="mt-2 text-center text-4xl font-semibold tracking-widest text-zam-textPrimary"
                aria-live="polite"
            >
                {checkCode}
            </p>
        {/if}
        <p class="mt-3 text-sm text-zam-textSecondary">
            {t("qrLogin.linkApprove", { host: approvalHost })}
        </p>
        {#if approvalUrl}
            <a
                href={approvalUrl}
                target="_blank"
                data-in-app
                rel="noopener noreferrer"
                class="mt-3 block w-full py-2 text-center bg-zam-accent hover:bg-zam-accentHover text-white font-semibold rounded text-sm"
            >
                {t("qrLogin.linkApproveButton", { host: approvalHost })}
            </a>
            <div
                class="mt-4 flex items-center justify-center gap-2 text-xs text-zam-textMuted"
            >
                <Loader2 size={16} class="animate-spin text-zam-accent" />
                {t("qrLogin.linkWaiting")}
            </div>
        {:else}
            <div class="mt-4 flex justify-center">
                <Loader2 size={24} class="animate-spin text-zam-accent" />
            </div>
        {/if}
    {:else if step === "working"}
        <div class="mt-5 flex justify-center">
            <Loader2 size={28} class="animate-spin text-zam-accent" />
        </div>
        <p class="mt-2 text-center text-sm text-zam-textSecondary">
            {t("qrLogin.signingIn")}
        </p>
    {:else}
        <div class="mt-5 flex flex-col items-center gap-2 text-center">
            <CheckCircle2 size={40} class="text-zam-accent" />
            <p class="text-sm text-zam-textPrimary">
                {checkCode || keysShared
                    ? t("qrLogin.linkDoneVerified")
                    : verifying
                      ? t("qrLogin.linkDone")
                      : t("qrLogin.linkDoneUnverified")}
            </p>
        </div>
    {/if}

    {#if error}
        <p class="mt-3 text-sm text-zam-danger" role="alert">{error}</p>
    {/if}

    <button
        type="button"
        onclick={close}
        class="mt-5 w-full py-2 rounded bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary text-sm"
    >
        {step === "done" ? t("qrLogin.linkClose") : t("qrLogin.cancel")}
    </button>
</ModalDialog>
