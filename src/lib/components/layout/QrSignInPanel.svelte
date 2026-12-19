<script lang="ts">
    import { t } from "$lib/i18n";
    import { onMount } from "svelte";
    import { Loader2 } from "lucide-svelte";
    import type { ValidatedAuthMetadata } from "matrix-js-sdk";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import QrCodeImage from "$lib/components/ui/QrCodeImage.svelte";
    import {
        QrLoginError,
        isTokenQr,
        serverAdvertisesQrLogin,
        signInByScanningQr,
        signInWithQr,
        type QrSignInResult,
    } from "$lib/matrix/qrLogin";
    import { isMatrixQrPayload } from "$lib/utils/qrCode";
    import { checkCodeMatches } from "$lib/matrix/qrLoginRendezvous";

    let {
        baseUrl,
        metadata,
        slidingSync,
        onSignedIn,
        onClose,
    }: {
        baseUrl: string;
        /**
         * Null when the server only offers token-based QR sign-in: there is no
         * code to show here, so the panel starts by scanning or pasting one.
         */
        metadata: ValidatedAuthMetadata | null;
        slidingSync: boolean;
        onSignedIn: (result: QrSignInResult) => void | Promise<void>;
        onClose: () => void;
    } = $props();

    type ScannerComponent =
        (typeof import("$lib/components/ui/QrScanner.svelte"))["default"];

    let step = $state<
        | "preparing"
        | "code"
        | "scan"
        | "scanNumber"
        | "number"
        | "approval"
        | "sharing"
        | "finishing"
    >("preparing");
    // The server supports scanning a code a signed-in device shows.
    let canScan = $state(false);
    let Scanner = $state.raw<ScannerComponent | null>(null);
    let scanError = $state("");
    let scanAttempt = $state(0);
    // Scanning direction: this device shows the number, the other types it.
    let shownNumber = $state("");
    let code = $state<Uint8ClampedArray | null>(null);
    // Device-code sign-in only: the approval page asks about this code.
    let userCode = $state("");
    // MSC4108: the grant's code, which the approval page may ask for.
    let approvalCode = $state("");
    let error = $state("");
    let typed = $state("");
    // Scan step: fallback for cameras that cannot read the code.
    let pasteOpen = $state(false);
    let pasteText = $state("");
    let answer: ((ok: boolean) => void) | null = null;
    let expectedCode = "";
    let abort = new AbortController();

    function submitNumber(event: SubmitEvent) {
        event.preventDefault();
        if (!answer) return;
        const ok = checkCodeMatches(expectedCode, typed);
        const resolve = answer;
        answer = null;
        resolve(ok);
    }

    function acceptScanned(bytes: ArrayLike<number>): boolean {
        return isMatrixQrPayload(bytes) || isTokenQr(bytes);
    }

    function submitPaste(event: SubmitEvent) {
        event.preventDefault();
        const text = pasteText.trim();
        if (!text) return;
        void onScan(Uint8ClampedArray.from(new TextEncoder().encode(text)));
    }

    function close() {
        abort.abort();
        onClose();
    }

    async function runShowFlow() {
        if (!metadata) return;
        abort = new AbortController();
        const signal = abort.signal;
        step = "preparing";
        code = null;
        try {
            const result = await signInWithQr({
                baseUrl,
                metadata,
                slidingSync,
                signal,
                onCode: (c) => {
                    code = c.payload;
                    userCode = c.userCode ?? "";
                    step = "code";
                },
                onScanned: () => (step = "number"),
                askCheckCode: (expected) =>
                    new Promise<boolean>((resolve) => {
                        expectedCode = expected;
                        answer = resolve;
                    }),
                onWaitingForApproval: (c) => {
                    approvalCode = c ?? "";
                    step = "approval";
                },
                onWaitingForSecrets: () => (step = "sharing"),
            });
            step = "finishing";
            await onSignedIn(result);
        } catch (err) {
            if (signal.aborted) return;
            console.warn("[qr-login] sign-in failed", err);
            error =
                err instanceof QrLoginError ? err.message : t("qrLogin.failed");
        }
    }

    function switchToScan() {
        abort.abort();
        scanError = "";
        shownNumber = "";
        step = "scan";
        if (!Scanner)
            void import("$lib/components/ui/QrScanner.svelte").then(
                (m) => (Scanner = m.default),
                () => (scanError = t("qrScanner.couldNotOpenTheCameraA")),
            );
    }

    function switchToShow() {
        scanError = "";
        void runShowFlow();
    }

    async function onScan(bytes: Uint8ClampedArray) {
        abort = new AbortController();
        const signal = abort.signal;
        scanError = "";
        step = "scanNumber";
        shownNumber = "";
        try {
            const result = await signInByScanningQr({
                baseUrl,
                metadata,
                slidingSync,
                signal,
                bytes,
                onCheckCode: (n) => (shownNumber = n),
                onWaitingForApproval: (c) => {
                    approvalCode = c ?? "";
                    step = "approval";
                },
                onWaitingForSecrets: () => (step = "sharing"),
            });
            step = "finishing";
            await onSignedIn(result);
        } catch (err) {
            if (signal.aborted) return;
            console.warn("[qr-login] scan sign-in failed", err);
            scanError =
                err instanceof QrLoginError ? err.message : t("qrLogin.failed");
            pasteOpen = pasteOpen && scanError !== "";
            step = "scan";
            scanAttempt++;
        }
    }

    onMount(() => {
        if (metadata) {
            void serverAdvertisesQrLogin(baseUrl).then((ok) => (canScan = ok));
            void runShowFlow();
        } else {
            canScan = true;
            switchToScan();
        }
        return () => abort.abort();
    });
</script>

<ModalDialog
    onClose={close}
    labelledBy="qr-signin-title"
    panelClass="relative z-10 w-[min(92vw,24rem)] rounded-lg bg-zam-backgroundSecondary border border-zam-divider p-5 shadow-xl"
>
    <h2 id="qr-signin-title" class="text-lg font-semibold text-zam-textPrimary">
        {t("qrLogin.signInTitle")}
    </h2>

    {#if error}
        <p class="mt-4 text-sm text-zam-danger" role="alert">{error}</p>
    {:else if step === "preparing"}
        <div class="mt-5 flex justify-center">
            <Loader2 size={28} class="animate-spin text-zam-accent" />
        </div>
        <p class="mt-2 text-center text-xs text-zam-textMuted">
            {t("qrLogin.preparing")}
        </p>
    {:else if step === "code" && code}
        <p class="mt-3 text-sm text-zam-textSecondary">
            {t("qrLogin.signInSteps")}
        </p>
        <div class="mt-4 flex justify-center">
            <div class="w-52 h-52">
                <QrCodeImage bytes={code} label={t("qrLogin.codeAlt")} />
            </div>
        </div>
        {#if userCode}
            <p class="mt-3 text-center text-xs text-zam-textMuted">
                {t("qrLogin.orEnterCode")}
            </p>
            <p class="mt-2 text-center text-xs text-zam-textMuted">
                {t("qrLogin.matchCode")}
            </p>
            <p
                class="text-center text-2xl font-semibold tracking-widest text-zam-textPrimary"
            >
                {userCode}
            </p>
        {/if}
        {#if canScan}
            <button
                type="button"
                onclick={switchToScan}
                class="mt-3 w-full py-2 text-sm text-zam-accent hover:underline"
            >
                {t("qrLogin.scanInstead")}
            </button>
        {/if}
    {:else if step === "scan"}
        <p class="mt-3 text-sm text-zam-textSecondary">
            {t("qrLogin.scanIntro")}
        </p>
        <div class="mt-4 flex flex-col items-center gap-2">
            {#key scanAttempt}
                {#if Scanner}
                    <Scanner
                        {onScan}
                        accept={acceptScanned}
                        onError={(message) => (scanError = message)}
                    />
                {:else if !scanError}
                    <Loader2 size={28} class="animate-spin text-zam-accent" />
                {/if}
            {/key}
        </div>
        {#if scanError}
            <p class="mt-3 text-sm text-zam-danger" role="alert">
                {scanError}
            </p>
        {/if}
        <button
            type="button"
            onclick={() => (pasteOpen = !pasteOpen)}
            aria-expanded={pasteOpen}
            class="mt-3 w-full py-2 text-sm text-zam-accent hover:underline"
        >
            {t("qrLogin.pasteToggle")}
        </button>
        {#if pasteOpen}
            <form onsubmit={submitPaste} class="mt-1 flex flex-col gap-2">
                <label class="text-xs text-zam-textMuted" for="qr-paste">
                    {t("qrLogin.pasteLabel")}
                </label>
                <textarea
                    id="qr-paste"
                    bind:value={pasteText}
                    rows="3"
                    autocomplete="off"
                    spellcheck="false"
                    class="w-full px-3 py-2 font-mono text-xs break-all bg-zam-backgroundTertiary text-zam-textPrimary rounded border border-zam-divider focus:border-zam-accent focus:outline-none"
                ></textarea>
                <button
                    type="submit"
                    disabled={pasteText.trim().length === 0}
                    class="py-2 bg-zam-accent hover:bg-zam-accentHover text-white font-semibold rounded text-sm disabled:opacity-60"
                >
                    {t("qrLogin.confirm")}
                </button>
            </form>
        {/if}
        {#if metadata}
            <button
                type="button"
                onclick={switchToShow}
                class="mt-3 w-full py-2 text-sm text-zam-accent hover:underline"
            >
                {t("qrLogin.showInstead")}
            </button>
        {/if}
    {:else if step === "scanNumber"}
        {#if shownNumber}
            <p class="mt-3 text-sm text-zam-textSecondary">
                {metadata
                    ? t("qrLogin.scanShowNumber")
                    : t("qrLogin.tokenScanShowNumber")}
            </p>
            <p
                class="mt-2 text-center text-4xl font-semibold tracking-widest text-zam-textPrimary"
                aria-live="polite"
            >
                {shownNumber}
            </p>
        {:else}
            <div class="mt-5 flex justify-center">
                <Loader2 size={28} class="animate-spin text-zam-accent" />
            </div>
        {/if}
    {:else if step === "number"}
        <form onsubmit={submitNumber} class="mt-3 flex flex-col gap-3">
            <p class="text-sm text-zam-textSecondary">
                {t("qrLogin.enterNumber")}
            </p>
            <label class="text-xs text-zam-textMuted" for="qr-number">
                {t("qrLogin.numberLabel")}
            </label>
            <!-- svelte-ignore a11y_autofocus -->
            <input
                id="qr-number"
                bind:value={typed}
                inputmode="numeric"
                autocomplete="off"
                maxlength="2"
                autofocus
                class="w-24 px-3 py-2 text-lg tracking-widest text-center bg-zam-backgroundTertiary text-zam-textPrimary rounded border border-zam-divider focus:border-zam-accent focus:outline-none"
            />
            <button
                type="submit"
                disabled={typed.trim().length === 0}
                class="py-2 bg-zam-accent hover:bg-zam-accentHover text-white font-semibold rounded text-sm disabled:opacity-60"
            >
                {t("qrLogin.confirm")}
            </button>
        </form>
    {:else if step === "approval"}
        <div class="mt-5 flex justify-center">
            <Loader2 size={28} class="animate-spin text-zam-accent" />
        </div>
        <p class="mt-2 text-center text-sm text-zam-textSecondary">
            {t("qrLogin.waitingApproval")}
        </p>
        {#if approvalCode}
            <p class="mt-3 text-center text-xs text-zam-textMuted">
                {t("qrLogin.approvalCode")}
            </p>
            <p
                class="mt-1 text-center text-2xl font-semibold tracking-widest text-zam-textPrimary select-all"
                aria-live="polite"
            >
                {approvalCode}
            </p>
        {/if}
    {:else if step === "sharing"}
        <div class="mt-5 flex justify-center">
            <Loader2 size={28} class="animate-spin text-zam-accent" />
        </div>
        <p class="mt-2 text-center text-sm text-zam-textSecondary">
            {t("qrLogin.waitingSecrets")}
        </p>
    {:else}
        <div class="mt-5 flex justify-center">
            <Loader2 size={28} class="animate-spin text-zam-accent" />
        </div>
        <p class="mt-2 text-center text-sm text-zam-textSecondary">
            {t("qrLogin.signingIn")}
        </p>
    {/if}

    <button
        type="button"
        onclick={close}
        class="mt-5 w-full py-2 rounded bg-zam-backgroundTertiary hover:bg-zam-messageHover text-zam-textPrimary text-sm"
    >
        {t("qrLogin.cancel")}
    </button>
</ModalDialog>
