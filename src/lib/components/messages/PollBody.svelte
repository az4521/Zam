<script lang="ts">
    import { matrixErrorMessage } from "$lib/utils/knock";
    import { t } from "$lib/i18n";
    import type { MatrixEvent, Room } from "matrix-js-sdk";
    import { ChartColumn, Check } from "lucide-svelte";
    import {
        getPollView,
        fetchPollRelations,
        sendPollResponse,
        sendPollEnd,
    } from "$lib/matrix/client";
    import {
        messagesState,
        bumpReactionTick,
    } from "$lib/stores/messages.svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { showErrorToast } from "$lib/stores/toasts.svelte";

    interface Props {
        event: MatrixEvent;
        room: Room;
    }

    let { event, room }: Props = $props();

    // Full vote history, fetched once per poll from /relations. The SDK only
    // aggregates relations it saw in the loaded timeline window, so without
    // this fetch votes older than the window would be missing from tallies.
    let fetchedRelations = $state<MatrixEvent[]>([]);

    $effect(() => {
        const roomId = room.roomId;
        const pollId = event.getId();
        if (!pollId) return;
        let cancelled = false;
        fetchPollRelations(roomId, pollId)
            .then((events) => {
                if (!cancelled) fetchedRelations = events;
            })
            .catch(() => {
                // Tallies fall back to locally-known relations only.
            });
        return () => {
            cancelled = true;
        };
    });

    // reactionTick bumps when poll responses/ends arrive over sync (see
    // MessageArea); roomsTick covers power-level changes that affect whose
    // end events count.
    const view = $derived.by(() => {
        void messagesState.reactionTick;
        void roomsState.roomsTick;
        return getPollView(room, event, fetchedRelations);
    });

    let draftAnswers = $state<string[] | null>(null);
    let isVoting = $state(false);
    const selectedAnswers = $derived(draftAnswers ?? view?.myAnswers ?? []);

    function toggleAnswer(answerId: string) {
        if (!view || view.ended || isVoting) return;
        if (view.poll.maxSelections === 1) {
            const next = selectedAnswers.includes(answerId) ? [] : [answerId];
            draftAnswers = next;
            submitVote(next);
            return;
        }
        const current = selectedAnswers;
        draftAnswers = current.includes(answerId)
            ? current.filter((id) => id !== answerId)
            : current.length < view.poll.maxSelections
              ? [...current, answerId]
              : current;
    }

    async function submitVote(selection = selectedAnswers) {
        if (!view || view.ended || isVoting) return;
        isVoting = true;
        try {
            await sendPollResponse(room.roomId, event, selection);
            bumpReactionTick();
            draftAnswers = null;
        } catch (err) {
            showErrorToast(
                matrixErrorMessage(err, t("pollBody.failedToSubmitVote")),
            );
            isVoting = false;
            return;
        }

        const pollId = event.getId();
        if (pollId) {
            try {
                fetchedRelations = await fetchPollRelations(
                    room.roomId,
                    pollId,
                );
            } catch (err) {
                console.warn("[poll] vote sent but refresh failed", err);
            }
        }
        isVoting = false;
    }

    function pct(count: number, total: number): number {
        return total === 0 ? 0 : Math.round((count / total) * 100);
    }

    let confirmingEnd = $state(false);
    let endingPoll = $state(false);
    async function endPoll() {
        if (endingPoll) return;
        endingPoll = true;
        try {
            await sendPollEnd(room.roomId, event);
            bumpReactionTick();
            confirmingEnd = false;
        } catch (err) {
            showErrorToast(
                matrixErrorMessage(err, t("pollBody.failedToClosePoll")),
            );
        } finally {
            endingPoll = false;
        }
    }
</script>

{#if view}
    <div class="mt-1 max-w-md rounded-lg border border-zam-divider p-3">
        <p
            class="poll-question flex items-start gap-1.5 text-sm font-semibold text-zam-textPrimary"
        >
            <ChartColumn
                size={16}
                class="flex-shrink-0 mt-0.5 text-zam-textMuted"
            />
            <span class="min-w-0 break-words">{view.poll.question}</span>
        </p>

        <div class="mt-1.5 flex flex-col gap-1">
            {#each view.poll.answers as answer (answer.id)}
                {@const count = view.counts[answer.id] ?? 0}
                {@const share = pct(count, view.totalVotes)}
                {@const isWinner =
                    view.ended && view.winners.includes(answer.id)}
                {@const isMine = selectedAnswers.includes(answer.id)}
                <button
                    type="button"
                    onclick={() => toggleAnswer(answer.id)}
                    disabled={view.ended || isVoting}
                    aria-pressed={isMine}
                    class="relative min-h-8 flex items-center gap-2 px-2.5 py-1 rounded overflow-hidden bg-zam-backgroundTertiary enabled:hover:bg-hover text-start text-sm text-zam-textPrimary {isWinner
                        ? 'font-semibold'
                        : ''} {isMine && !view.showResults
                        ? 'ring-1 ring-inset ring-zam-accent'
                        : ''}"
                >
                    {#if view.showResults}
                        <span
                            aria-hidden="true"
                            class="absolute inset-y-0 start-0 transition-[width] duration-200 {isMine
                                ? 'bg-[rgb(var(--zam-accent-rgb)/0.45)]'
                                : 'bg-zam-textPrimary opacity-[0.09]'}"
                            style="width: {share}%"
                        ></span>
                    {/if}
                    <span
                        class="relative flex-1 min-w-0 flex items-center gap-1.5"
                    >
                        <span class="min-w-0 break-words">{answer.text}</span>
                        {#if isMine}
                            <Check size={14} class="flex-shrink-0" />
                            <span class="sr-only">{t("pollBody.selected")}</span
                            >
                        {/if}
                    </span>
                    {#if view.showResults}
                        <span
                            class="relative flex-shrink-0 text-xs font-normal text-zam-textMuted"
                        >
                            {count} · {share}%
                        </span>
                    {/if}
                </button>
            {/each}
        </div>

        {#if !view.ended && view.poll.maxSelections > 1}
            <button
                type="button"
                onclick={() => submitVote()}
                disabled={isVoting || draftAnswers === null}
                class="button button-small button-primary mt-2"
            >
                {isVoting ? t("pollBody.submitting") : t("pollBody.submitVote")}
            </button>
        {/if}

        <div
            class="poll-footer mt-2 flex flex-wrap items-center gap-x-1 text-xs text-zam-textMuted"
        >
            <span>
                {#if view.showResults}
                    {t("pollBody.voteCount", { count: view.totalVotes })}
                {:else}
                    {t("pollBody.resultsAreRevealedWhenThePoll")}
                {/if}
            </span>
            {#if view.ended}
                <span>· {t("pollBody.finalResults")}</span>
            {:else if view.poll.maxSelections > 1}
                <span
                    >{t("pollBody.chooseUpTo", {
                        maxSelections: view.poll.maxSelections,
                    })}</span
                >
            {/if}
            {#if view.canEnd && confirmingEnd}
                <span>· {t("pollBody.closeThisPoll")}</span>
                <button
                    type="button"
                    onclick={endPoll}
                    disabled={endingPoll}
                    class="font-medium text-zam-danger disabled:opacity-50"
                    >{endingPoll
                        ? t("pollBody.closing")
                        : t("pollBody.closePoll")}</button
                >
                <span>·</span>
                <button
                    type="button"
                    onclick={() => (confirmingEnd = false)}
                    class="hover:text-zam-textPrimary"
                    >{t("common.cancel")}</button
                >
            {:else if view.canEnd}
                <span>·</span>
                <button
                    type="button"
                    onclick={() => (confirmingEnd = true)}
                    class="relative text-zam-accent hover:underline after:absolute after:-inset-x-2 after:-inset-y-3"
                    >{t("pollBody.closePoll")}</button
                >
            {/if}
        </div>
    </div>
{:else}
    <p class="text-xs text-zam-textMuted italic">
        {t("pollBody.pollUnsupportedFormat")}
    </p>
{/if}
