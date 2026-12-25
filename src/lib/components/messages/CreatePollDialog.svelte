<script lang="ts">
    import { matrixErrorMessage } from "$lib/utils/knock";
    import { t } from "$lib/i18n";
    import {
        pollDialogState,
        closeCreatePollDialog,
    } from "$lib/stores/pollDialog.svelte";
    import { sendPollStart } from "$lib/matrix/client";
    import {
        validatePollDraft,
        draftToPollData,
        type PollDraft,
    } from "$lib/utils/pollContent";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import FullPage from "$lib/components/ui/FullPage.svelte";
    import ModalDialog from "$lib/components/ui/ModalDialog.svelte";
    import ToggleSwitch from "$lib/components/ui/ToggleSwitch.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import { focusNextField } from "$lib/utils/enterKey";

    const MAX_OPTIONS = 20;

    let question = $state("");
    let answers = $state<string[]>(["", ""]);
    let kind = $state<"disclosed" | "undisclosed">("disclosed");
    let allowMultiple = $state(false);
    let submitting = $state(false);

    const draft = $derived<PollDraft>({
        question,
        answers,
        kind,
        // multi-select = up to the number of non-empty answers
        maxSelections: allowMultiple
            ? Math.max(2, answers.filter((a) => a.trim()).length)
            : 1,
    });
    const validation = $derived(validatePollDraft(draft));
    const canCreate = $derived(!submitting && validation.ok === true);
    const errorReason = $derived(validation.ok ? "" : validation.reason);

    function addAnswer() {
        if (answers.length < MAX_OPTIONS) answers = [...answers, ""];
    }
    function removeAnswer(i: number) {
        if (answers.length > 2) answers = answers.filter((_, j) => j !== i);
    }
    async function create() {
        if (submitting || validation.ok !== true) return;
        const roomId = pollDialogState.roomId;
        if (!roomId) return;
        submitting = true;
        try {
            await sendPollStart(roomId, draftToPollData(draft));
            closeCreatePollDialog();
        } catch (err) {
            showErrorToast(
                matrixErrorMessage(
                    err,
                    t("createPollDialog.failedToCreatePoll"),
                ),
            );
            submitting = false;
        }
    }

    // Enter moves to the next field, and leaves the last one.
    function onEnter(event: KeyboardEvent) {
        focusNextField(event);
    }
</script>

{#snippet fields()}
    <!-- Question -->
    <div class="flex flex-col gap-1.5">
        <label
            for="poll-question"
            class="text-xs font-semibold uppercase tracking-wide text-zam-textMuted"
        >
            {t("createPollDialog.question")}
        </label>
        <input
            id="poll-question"
            type="text"
            bind:value={question}
            placeholder={t("createPollDialog.askSomething")}
            maxlength="340"
            data-autofocus
            enterkeyhint="next"
            class="field w-full"
        />
    </div>

    <!-- Options -->
    <div class="flex flex-col gap-1.5">
        <span
            class="text-xs font-semibold uppercase tracking-wide text-zam-textMuted"
        >
            {t("createPollDialog.options")}
        </span>
        <div class="flex flex-col gap-2">
            {#each answers as _answer, i (i)}
                <div class="flex items-center gap-2">
                    <input
                        type="text"
                        bind:value={answers[i]}
                        placeholder={t("createPollDialog.option", {
                            value: i + 1,
                        })}
                        aria-label={t("createPollDialog.option", {
                            value: i + 1,
                        })}
                        maxlength="340"
                        enterkeyhint={i < answers.length - 1 ? "next" : "done"}
                        class="field flex-1 min-w-0"
                    />
                    <button
                        type="button"
                        onclick={() => removeAnswer(i)}
                        disabled={answers.length <= 2}
                        aria-label={t("createPollDialog.removeOption")}
                        title={t("createPollDialog.removeOption")}
                        class="flex-shrink-0 flex h-8 w-8 items-center justify-center rounded text-zam-textMuted hover:text-zam-textPrimary hover:bg-zam-messageHover transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                    >
                        <svg
                            class="w-4 h-4"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                d="M18.3 5.71 12 12l6.3 6.29-1.42 1.42L10.59 13.4 4.29 19.7 2.87 18.3 9.17 12 2.87 5.71 4.29 4.29l6.3 6.3 6.29-6.3z"
                            />
                        </svg>
                    </button>
                </div>
            {/each}
        </div>
        {#if answers.length < MAX_OPTIONS}
            <button
                type="button"
                onclick={addAnswer}
                class="self-start mt-1 text-sm font-medium text-zam-accent hover:text-zam-accentHover hover:underline transition-colors"
            >
                {t("createPollDialog.addOption")}
            </button>
        {/if}
    </div>

    <div class="flex flex-col gap-3">
        {@render toggle(
            t("createPollDialog.allowSelectingMultipleOptions"),
            allowMultiple,
            (checked) => (allowMultiple = checked),
        )}
        {@render toggle(
            t("createPollDialog.hideResultsUntilClosed"),
            kind === "undisclosed",
            (checked) => (kind = checked ? "undisclosed" : "disclosed"),
        )}
    </div>
{/snippet}

{#snippet toggle(
    label: string,
    checked: boolean,
    onChange: (checked: boolean) => void,
)}
    <div class="flex items-center gap-3 min-h-8 text-sm text-zam-textPrimary">
        <span class="flex-1 min-w-0">{label}</span>
        <ToggleSwitch {checked} {onChange} {label} />
    </div>
{/snippet}

{#if interfaceState.isMobile}
    <FullPage
        title={t("createPollDialog.createPoll")}
        backIcon="close"
        onClose={closeCreatePollDialog}
    >
        {#snippet actions()}
            <button
                type="button"
                onclick={create}
                disabled={!canCreate}
                class="button button-small button-primary me-2"
                >{submitting
                    ? t("createPollDialog.creating")
                    : t("createPollDialog.create")}</button
            >
        {/snippet}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="flex flex-col gap-3.5" onkeydown={onEnter}>
            {@render fields()}
        </div>
    </FullPage>
{:else}
    <ModalDialog
        onClose={closeCreatePollDialog}
        labelledBy="create-poll-title"
        layerClass="z-50 flex items-center justify-center p-4"
        panelClass="relative bg-zam-backgroundSecondary rounded-lg shadow-xl w-full max-w-md max-h-[85vh] overflow-y-auto flex flex-col gap-4 p-6"
        onKeydown={onEnter}
    >
        <h2
            id="create-poll-title"
            class="text-lg font-bold text-zam-textPrimary"
        >
            {t("createPollDialog.createPoll")}
        </h2>
        {@render fields()}
        <div class="flex items-center justify-end gap-3 pt-1">
            {#if errorReason}
                <span class="me-auto text-xs text-zam-textMuted"
                    >{errorReason}</span
                >
            {/if}
            <button
                type="button"
                onclick={closeCreatePollDialog}
                class="button button-secondary">{t("common.cancel")}</button
            >
            <button
                type="button"
                onclick={create}
                disabled={!canCreate}
                class="button button-primary"
                >{submitting
                    ? t("createPollDialog.creating")
                    : t("createPollDialog.create")}</button
            >
        </div>
    </ModalDialog>
{/if}
