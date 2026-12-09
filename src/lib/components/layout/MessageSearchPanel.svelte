<script lang="ts">
    import { untrack } from "svelte";
    import { t } from "$lib/i18n";
    import type { Room, ISearchResults, MatrixEvent } from "matrix-js-sdk";
    import {
        searchRoomMessages,
        searchRoomMessagesMore,
        searchLocalIndex,
        searchLocalIndexRooms,
        searchPeerIndex,
        resolveIndexedEventId,
        isEventIndexActive,
        getMemberName,
        getMemberAvatar,
        getRoomMembers,
        getRoom,
        getRooms,
        getRoomDisplayName,
    } from "$lib/matrix/client";
    import {
        buildSnippetSegments,
        hasHtmlLink,
        isQueryEmpty,
        isSearchUnsupportedError,
        parseSearchQuery,
        buildServerSearchFilter,
        matchesParsedQuery,
        parsedQueryNeedsClientRefine,
        searchHighlightTerms,
        type ParsedSearchQuery,
        type SearchEventMeta,
    } from "$lib/utils/messageSearch";
    import { galleryItems } from "$lib/utils/gallery";
    import { isIndexPlaceholderId } from "$lib/utils/eventIndex";
    import { showErrorToast } from "$lib/stores/toasts.svelte";
    import {
        activeSearchToken,
        dateSuggestions,
        filterMemberSuggestions,
        filterRoomSuggestions,
        hasValueSuggestions,
        operatorSuggestions,
        applySuggestion,
        type ActiveSearchToken,
        type DatePreset,
    } from "$lib/utils/searchAutocomplete";
    import { createStaleGuard } from "$lib/utils/staleGuard";
    import { searchState } from "$lib/stores/search.svelte";
    import { navigateToRoom, roomsState } from "$lib/stores/rooms.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import { compactDateTime } from "$lib/utils/timeFormat";

    interface Props {
        room: Room;
        onClose: () => void;
        onJumpTo: (eventId: string) => void;
    }

    let { room, onClose, onJumpTo }: Props = $props();

    let term = $state("");
    let searched = $state<string | null>(null);
    let searching = $state(false);
    let loadingMore = $state(false);
    let error = $state<string | null>(null);
    // The SDK mutates the results object in place on pagination (same
    // reference), so hold it raw and bump a tick for reactivity.
    let results = $state.raw<ISearchResults | null>(null);
    let resultsTick = $state(0);
    let inputEl: HTMLInputElement | undefined = $state();
    let searchedQuery = $state.raw<ParsedSearchQuery | null>(null);
    let activeToken = $state<ActiveSearchToken | null>(null);
    // Encrypted rooms: matches from the on-device index (the server can't
    // read those messages). The server search still runs alongside, for the
    // plaintext history from before the room was encrypted that the index
    // hasn't reached yet; the two are merged.
    let localEvents = $state.raw<MatrixEvent[]>([]);
    let usedLocal = $state(false);
    let usedPeer = $state(false);
    let peerStatus = $state<"idle" | "searching" | "responded" | "no-peer">(
        "idle",
    );
    let scope = $state<"room" | "all">("room");
    // Bumped per search and per room switch: only the latest local search
    // may write its results.
    let localGen = 0;
    let localAbort: AbortController | null = null;
    let selectedIdx = $state(0);

    // The panel is NOT keyed by room (MessageArea passes `room` as a plain
    // prop), so a room switch leaves the previous room's /search in flight.
    // One guard covers both the search and its pagination: whichever request
    // starts last is the only one allowed to write.
    const requests = createStaleGuard();

    function resetSearch() {
        requests.cancel();
        localAbort?.abort();
        localAbort = null;
        term = "";
        searched = null;
        results = null;
        error = null;
        searching = false;
        loadingMore = false;
        searchedQuery = null;
        activeToken = null;
        localEvents = [];
        usedLocal = false;
        usedPeer = false;
        peerStatus = "idle";
        localGen++;
    }

    // Reset when switching rooms in single-room mode; in "all" mode keep
    // global results alive so clicking hits in other rooms works smoothly.
    $effect(() => {
        void room.roomId;
        if (untrack(() => scope) === "room") resetSearch();
    });

    $effect(() => {
        return () => {
            requests.cancel();
            localAbort?.abort();
        };
    });

    // Focus the input when the panel opens. preventScroll matters: on mobile
    // the panel mounts offscreen-right inside MessageArea's overflow-hidden
    // root and slides in; a plain focus() during the slide makes the browser
    // scroll that root sideways to reveal the input, shifting the whole chat
    // 280px left (search panel half offscreen, closed member drawer dragged
    // into view).
    $effect(() => {
        inputEl?.focus({ preventScroll: true });
    });

    function matchingRoomsForFilters(filters: string[]): Room[] {
        const joined = getRooms();
        return joined.filter((r) => {
            const alias = r.getCanonicalAlias() ?? "";
            const name = getRoomDisplayName(r);
            return filters.some((f) => {
                const fl = f.toLowerCase();
                return (
                    r.roomId === f ||
                    alias.toLowerCase() === fl ||
                    alias.toLowerCase().includes(fl) ||
                    name.toLowerCase().includes(fl)
                );
            });
        });
    }

    function mergeEvents(a: MatrixEvent[], b: MatrixEvent[]): MatrixEvent[] {
        const seenIds = new Set<string>();
        const seenKeys = new Set<string>();
        const out: MatrixEvent[] = [];
        for (const e of [...a, ...b]) {
            const id = e.getId();
            const key = `${e.getRoomId() ?? room.roomId}|${e.getSender()}|${e.getTs()}`;
            if ((id && seenIds.has(id)) || seenKeys.has(key)) continue;
            if (id) seenIds.add(id);
            seenKeys.add(key);
            out.push(e);
        }
        return out.sort((x, y) => y.getTs() - x.getTs());
    }

    async function runSearch() {
        const query = term.trim();
        const parsed = parseSearchQuery(query);
        // Block only if the WHOLE query is empty (no term, no operators), or already searching.
        if (isQueryEmpty(parsed)) return;
        if (searching) return;
        searching = true;
        error = null;
        results = null;
        // A new search discards the page `loadMore` was extending, and the
        // shared guard makes that pagination stale — so it will report nothing
        // and can no longer clear its own flag. Clear it here, next to the
        // results it belonged to, or the "Load more" button comes back
        // permanently stuck on "Loading…".
        loadingMore = false;
        localEvents = [];
        usedLocal = false;
        usedPeer = false;
        peerStatus = "idle";
        localAbort?.abort();
        const abort = new AbortController();
        localAbort = abort;
        const gen = ++localGen;

        const hasInFilter = parsed.rooms.length > 0;
        const scopedRooms = hasInFilter
            ? matchingRoomsForFilters(parsed.rooms)
            : scope === "all"
              ? getRooms()
              : [room];
        const encryptedIds = scopedRooms
            .filter((r) => r.hasEncryptionStateEvent())
            .map((r) => r.roomId);
        const hasLocalIndex = encryptedIds.length > 0 && isEventIndexActive();
        usedLocal = hasLocalIndex;

        if (hasInFilter && scopedRooms.length === 0) {
            searching = false;
            searched = query;
            searchedQuery = parsed;
            resultsTick++;
            return;
        }

        // Local hits can paint before the server answers.
        if (usedLocal) {
            searched = query;
            searchedQuery = parsed;
        }
        let local: Promise<void>;
        if (hasLocalIndex) {
            local = (
                encryptedIds.length === 1
                    ? searchLocalIndex(
                          encryptedIds[0],
                          parsed,
                          (partial) => {
                              if (gen === localGen) localEvents = partial;
                          },
                          abort.signal,
                      )
                    : searchLocalIndexRooms(
                          encryptedIds,
                          parsed,
                          (partial) => {
                              if (gen === localGen) localEvents = partial;
                          },
                          abort.signal,
                      )
            ).then(
                (r) => {
                    if (gen !== localGen) return;
                    localEvents = r.events;
                    if (!r.complete && !abort.signal.aborted) {
                        const base = r.events;
                        void searchPeerIndex(encryptedIds, query, {
                            signal: abort.signal,
                            onPartial: (evs) => {
                                if (gen !== localGen) return;
                                localEvents = mergeEvents(base, evs);
                                usedPeer = true;
                                peerStatus = "responded";
                            },
                        }).then((outcome) => {
                            if (gen !== localGen || abort.signal.aborted)
                                return;
                            if (outcome.responded) {
                                localEvents = mergeEvents(base, outcome.events);
                                usedPeer = true;
                                peerStatus = "responded";
                            }
                        });
                    }
                },
                (e) => console.warn("Local search failed", e),
            );
        } else if (encryptedIds.length > 0) {
            peerStatus = "searching";
            local = searchPeerIndex(encryptedIds, query, {
                signal: abort.signal,
                onPartial: (evs) => {
                    if (gen !== localGen) return;
                    localEvents = evs;
                    usedLocal = true;
                    usedPeer = true;
                    searched = query;
                    searchedQuery = parsed;
                },
            }).then((outcome) => {
                if (gen !== localGen || abort.signal.aborted) return;
                if (outcome.responded) {
                    localEvents = outcome.events;
                    usedLocal = true;
                    usedPeer = true;
                    peerStatus = "responded";
                } else {
                    peerStatus = "no-peer";
                }
            });
        } else {
            local = Promise.resolve();
        }

        const serverScope = hasInFilter
            ? scopedRooms.map((r) => r.roomId)
            : scope === "all"
              ? null
              : room.roomId;
        const outcome = await requests.run(() =>
            searchRoomMessages(
                Array.isArray(serverScope) ? null : serverScope,
                parsed.term,
                buildServerSearchFilter(serverScope, parsed),
            ),
        );
        await local;
        // Superseded by a room switch or a newer request — the run that
        // replaced us owns `searching`, `results` and `error` now.
        if (outcome.status === "stale") return;
        searching = false;
        if (outcome.status === "ok") {
            results = outcome.value;
            searched = query;
            searchedQuery = parsed;
            resultsTick++;
            return;
        }
        const e = outcome.error;
        // The index answered: a server that can't search (or failed) only
        // costs the pre-encryption history, so show what we have.
        if (usedLocal) {
            console.warn("Server search failed; showing local results", e);
            searched = query;
            searchedQuery = parsed;
            resultsTick++;
            return;
        }
        if (isSearchUnsupportedError(e)) {
            console.warn(
                "Message search: homeserver does not support /search - hiding the feature",
            );
            searchState.unsupported = true;
            onClose();
        } else {
            console.error("Message search failed", e);
            error =
                e instanceof Error
                    ? e.message
                    : t("messageSearchPanel.searchFailed");
        }
    }

    async function loadMore() {
        if (!results || loadingMore) return;
        const page = results;
        loadingMore = true;
        const outcome = await requests.run(() => searchRoomMessagesMore(page));
        if (outcome.status === "stale") return;
        loadingMore = false;
        if (outcome.status === "ok") {
            resultsTick++;
            return;
        }
        console.error("Message search pagination failed", outcome.error);
        error =
            outcome.error instanceof Error
                ? outcome.error.message
                : t("messageSearchPanel.searchFailed");
    }

    function metaOf(e: any): SearchEventMeta {
        const content = e.getContent();
        return {
            sender: e.getSender() ?? "",
            msgtype: content.msgtype ?? "",
            body: content.body ?? "",
            isVoice:
                "org.matrix.msc3245.voice" in content || "m.voice" in content,
            itemtypes: galleryItems(content).map((i) => i.msgtype),
            ts: e.getTs(),
            hasLink:
                hasHtmlLink(content.formatted_body) ||
                content["moe.crafty.zam.has_link"] === true,
        };
    }

    const rows = $derived.by(() => {
        void resultsTick;
        if (!results && localEvents.length === 0) return [];
        const seen = new Set<string>();
        const refineServer =
            !!searchedQuery && parsedQueryNeedsClientRefine(searchedQuery);
        const server = (results?.results ?? [])
            .map((r) => r.context.getEvent())
            .filter(
                (e) =>
                    !refineServer ||
                    matchesParsedQuery(metaOf(e), searchedQuery!),
            );
        // A local hit the server also returned (same room, sender and time) is
        // shown once: the two carry different ids.
        const keyOf = (e: MatrixEvent) =>
            `${e.getRoomId() ?? room.roomId}|${e.getSender()}|${e.getTs()}`;
        const serverKeys = new Set(server.map(keyOf));
        const local = localEvents.filter((e) => !serverKeys.has(keyOf(e)));
        const merged =
            usedLocal || usedPeer
                ? [...server, ...local].sort((a, b) => b.getTs() - a.getTs())
                : server;
        return merged.filter((e) => {
            const id = e.getId();
            if (
                !id ||
                seen.has(id) ||
                typeof e.getContent()?.body !== "string" ||
                e.isRedacted()
            )
                return false;
            seen.add(id);
            return true;
        });
    });
    const highlights = $derived.by(() => {
        void resultsTick;
        const server = results ? results.highlights : [];
        if (!searchedQuery) return server;
        const localTerms = searchHighlightTerms(searchedQuery);
        if (!usedLocal && localTerms.length === 0) return server;
        return [...new Set([...server, ...localTerms])];
    });
    const hasMore = $derived(
        (void resultsTick, results?.next_batch !== undefined),
    );
    const resultCount = $derived(
        (void resultsTick,
        usedLocal ||
        usedPeer ||
        (searchedQuery && parsedQueryNeedsClientRefine(searchedQuery))
            ? rows.length
            : (results?.count ?? rows.length)),
    );

    async function jumpTo(eventRoomId: string, eventId: string) {
        // A hit from the local index carries a placeholder id: the server
        // gives the real event, which the timeline needs.
        let target = eventId;
        if (isIndexPlaceholderId(eventId)) {
            const resolved = await resolveIndexedEventId(eventRoomId, eventId);
            if (!resolved) {
                showErrorToast(t("messageSearchPanel.jumpFailed"));
                return;
            }
            target = resolved;
        }
        if (eventRoomId !== room.roomId) {
            navigateToRoom(eventRoomId, target);
        } else {
            onJumpTo(target);
        }
        // The panel overlays the whole chat on mobile — close it so the
        // jumped-to message is visible. Desktop keeps it open for browsing.
        if (interfaceState.isMobile) onClose();
    }

    // Autocomplete suggestions for operators and values.
    const suggestions = $derived.by(
        (): {
            label: string;
            completion: string;
            sub?: string;
        }[] => {
            void roomsState.roomsTick;
            if (!activeToken) return [];
            const { kind, query } = activeToken;
            if (kind === "operator") {
                return operatorSuggestions(query).map((op) => ({
                    label: op,
                    completion: op,
                }));
            }
            if (kind === "has") {
                return hasValueSuggestions(query).map((v) => ({
                    label: `has:${v}`,
                    completion: `has:${v}`,
                }));
            }
            if (kind === "before" || kind === "after") {
                const presetLabels: Record<DatePreset, string> = {
                    today: t("messageSearchPanel.dateToday"),
                    yesterday: t("messageSearchPanel.dateYesterday"),
                    weekAgo: t("messageSearchPanel.dateWeekAgo"),
                    monthAgo: t("messageSearchPanel.dateMonthAgo"),
                    thisMonth: t("messageSearchPanel.dateThisMonth"),
                    thisYear: t("messageSearchPanel.dateThisYear"),
                };
                return dateSuggestions(query).map((d) => ({
                    label: `${presetLabels[d.preset]} (${d.value})`,
                    completion: `${kind}:${d.value}`,
                }));
            }
            if (kind === "in") {
                return filterRoomSuggestions(
                    getRooms().map((r) => ({
                        roomId: r.roomId,
                        name: getRoomDisplayName(r),
                        alias: r.getCanonicalAlias(),
                    })),
                    query,
                ).map((r) => ({
                    label: r.name,
                    sub: r.alias ?? r.roomId,
                    completion: `in:${r.alias ?? r.roomId}`,
                }));
            }
            // kind === "from"
            return filterMemberSuggestions(
                getRoomMembers(room).map((m) => ({
                    userId: m.userId,
                    displayName: m.rawDisplayName || m.userId,
                })),
                query,
            ).map((m) => ({
                label: m.displayName,
                sub: m.userId,
                completion: `from:${m.userId}`,
            }));
        },
    );

    // Clamp selectedIdx when suggestions shrink (mirror MessageInput's mention clamp).
    $effect(() => {
        if (selectedIdx >= suggestions.length) selectedIdx = 0;
    });

    function commit(s: { completion: string }) {
        if (!activeToken) return;
        const spaceAfter = activeToken.kind !== "operator";
        const r = applySuggestion(
            inputEl!.value,
            activeToken,
            s.completion,
            spaceAfter,
        );
        term = r.text;
        activeToken = null;
        // Restore focus + caret after the autocomplete cycle.
        queueMicrotask(() => {
            inputEl?.focus();
            inputEl?.setSelectionRange(r.caret, r.caret);
        });
    }

    function updateActiveToken() {
        if (!inputEl) return;
        activeToken = activeSearchToken(
            inputEl.value,
            inputEl.selectionStart ?? inputEl.value.length,
        );
    }
</script>

<div
    class="{interfaceState.isMobile
        ? ''
        : 'w-72'} h-full flex flex-col bg-zam-backgroundSecondary border-l border-zam-divider"
>
    <div
        class="h-12 flex items-center gap-2 px-4 py-3 border-b border-zam-divider flex-shrink-0"
    >
        <h3
            class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide flex-1 truncate"
        >
            {t("messageSearchPanel.searchMessages")}
        </h3>
        <div
            class="flex items-center rounded bg-zam-backgroundTertiary p-0.5 text-[11px]"
        >
            <button
                type="button"
                onclick={() => {
                    if (scope !== "room") scope = "room";
                }}
                class="px-1.5 py-0.5 rounded transition-colors {scope === 'room'
                    ? 'bg-zam-backgroundSecondary text-zam-textPrimary font-medium'
                    : 'text-zam-textMuted hover:text-zam-textPrimary'}"
                >{t("messageSearchPanel.thisRoom")}</button
            >
            <button
                type="button"
                onclick={() => {
                    if (scope !== "all") scope = "all";
                }}
                class="px-1.5 py-0.5 rounded transition-colors {scope === 'all'
                    ? 'bg-zam-backgroundSecondary text-zam-textPrimary font-medium'
                    : 'text-zam-textMuted hover:text-zam-textPrimary'}"
                >{t("messageSearchPanel.allRooms")}</button
            >
        </div>
    </div>

    <form
        onsubmit={(e) => {
            e.preventDefault();
            runSearch();
        }}
        class="p-2 border-b border-zam-divider flex-shrink-0"
    >
        <input
            bind:this={inputEl}
            bind:value={term}
            type="text"
            placeholder={t("messageSearchPanel.searchTryFromOrHasImage")}
            class="w-full px-2 py-1.5 text-sm rounded bg-zam-backgroundTertiary text-zam-textPrimary placeholder-zam-textMuted outline-none focus:ring-1 focus:ring-zam-accent"
            oninput={() => {
                updateActiveToken();
            }}
            onselectionchange={() => {
                updateActiveToken();
            }}
            onkeydown={(e) => {
                if (activeToken && suggestions.length > 0) {
                    if (e.key === "ArrowDown") {
                        e.preventDefault();
                        selectedIdx = (selectedIdx + 1) % suggestions.length;
                    } else if (e.key === "ArrowUp") {
                        e.preventDefault();
                        selectedIdx =
                            (selectedIdx - 1 + suggestions.length) %
                            suggestions.length;
                    } else if (e.key === "Enter" || e.key === "Tab") {
                        e.preventDefault();
                        commit(suggestions[selectedIdx]);
                    } else if (e.key === "Escape") {
                        e.preventDefault();
                        activeToken = null;
                    }
                }
            }}
        />
        {#if activeToken && suggestions.length > 0}
            <div
                class="mt-1 max-h-64 overflow-y-auto bg-zam-backgroundSecondary border border-zam-divider rounded-lg"
            >
                {#each suggestions as s, i}
                    <button
                        type="button"
                        class="w-full text-start px-3 py-2 text-sm transition-colors"
                        class:bg-zam-messageHover={i === selectedIdx}
                        onpointerdown={(e) => {
                            e.preventDefault();
                            commit(s);
                        }}
                        onpointerenter={() => {
                            selectedIdx = i;
                        }}
                    >
                        <div class="text-zam-textPrimary">{s.label}</div>
                        {#if s.sub}
                            <div class="text-xs text-zam-textMuted">
                                {s.sub}
                            </div>
                        {/if}
                    </button>
                {/each}
            </div>
        {/if}
    </form>

    <div class="flex-1 overflow-y-auto">
        {#if searching && rows.length === 0}
            <div class="flex flex-col items-center gap-2 mt-8 px-4">
                <div
                    class="w-5 h-5 border-2 border-zam-accent border-t-transparent rounded-full animate-spin"
                ></div>
                {#if peerStatus === "searching"}
                    <p class="text-xs text-zam-textMuted text-center">
                        {t("messageSearchPanel.searchingOtherDevice")}
                    </p>
                {/if}
            </div>
        {:else if error}
            <p class="text-sm text-zam-danger text-center mt-8 px-4">
                {error}
            </p>
        {:else if searched === null}
            <p class="text-sm text-zam-textMuted text-center mt-8 px-4">
                {scope === "all"
                    ? t("messageSearchPanel.searchForMessagesAllRooms")
                    : t("messageSearchPanel.searchForMessagesInThisRoom")}
            </p>
        {:else if rows.length === 0}
            <p class="text-sm text-zam-textMuted text-center mt-8 px-4">
                {hasMore
                    ? t("messageSearchPanel.noMatchesInTheResultsLoaded")
                    : t("messageSearchPanel.noResultsFor", { searched })}
            </p>
            {#if peerStatus === "responded"}
                <p class="text-xs text-zam-textMuted text-center mt-2 px-4">
                    {usedLocal && isEventIndexActive()
                        ? t("messageSearchPanel.includesOtherDevice")
                        : t("messageSearchPanel.searchedOtherDevice")}
                </p>
            {:else if peerStatus === "no-peer"}
                <p class="text-xs text-zam-textMuted text-center mt-2 px-4">
                    {t("messageSearchPanel.noOtherDevice")}
                </p>
            {/if}
            {#if hasMore}
                <div class="p-2">
                    <button
                        onclick={loadMore}
                        disabled={loadingMore}
                        class="w-full py-1.5 text-xs text-zam-accent hover:underline disabled:opacity-50"
                    >
                        {loadingMore
                            ? t("common.loading")
                            : t("common.loadMore")}
                    </button>
                </div>
            {/if}
        {:else}
            <p class="text-xs text-zam-textMuted px-4 mt-2">
                {t("messageSearchPanel.resultCount", { count: resultCount })}
            </p>
            {#if peerStatus === "responded"}
                <p class="text-xs text-zam-textMuted px-4 mt-0.5">
                    {usedLocal && isEventIndexActive()
                        ? t("messageSearchPanel.includesOtherDevice")
                        : t("messageSearchPanel.searchedOtherDevice")}
                </p>
            {:else if peerStatus === "no-peer"}
                <p class="text-xs text-zam-textMuted px-4 mt-0.5">
                    {t("messageSearchPanel.noOtherDevice")}
                </p>
            {/if}
            <div class="p-2 space-y-1">
                {#each rows as event (event.getId())}
                    {@const eventRoomId = event.getRoomId() ?? room.roomId}
                    {@const eventRoom = getRoom(eventRoomId) ?? room}
                    {@const sender = event.getSender() ?? ""}
                    {@const avatarUrl = getMemberAvatar(eventRoom, sender)}
                    {@const name = getMemberName(eventRoom, sender)}
                    {@const showRoomTag =
                        scope === "all" ||
                        (searchedQuery?.rooms.length ?? 0) > 0 ||
                        eventRoomId !== room.roomId}
                    <button
                        onclick={() => void jumpTo(eventRoomId, event.getId()!)}
                        class="w-full text-start p-2 rounded-lg hover:bg-zam-messageHover transition-colors"
                    >
                        <div class="flex items-center gap-2 mb-1">
                            <Avatar
                                src={avatarUrl}
                                {name}
                                id={sender}
                                size={18}
                            />
                            <span
                                class="text-xs font-semibold text-zam-textPrimary truncate"
                                >{name}</span
                            >
                            <span
                                class="text-xs text-zam-textMuted ms-auto flex-shrink-0"
                                >{compactDateTime(event.getTs())}</span
                            >
                        </div>
                        {#if showRoomTag}
                            <div
                                class="text-[11px] text-zam-textMuted truncate mb-0.5"
                            >
                                #{getRoomDisplayName(eventRoom)}
                            </div>
                        {/if}
                        <p
                            class="text-xs text-zam-textMuted line-clamp-3 break-words"
                        >
                            {#each buildSnippetSegments(event.getContent().body, highlights) as segment, i (i)}
                                {#if segment.highlight}<mark
                                        class="bg-zam-accent/40 text-zam-textPrimary rounded-sm px-px"
                                        >{segment.text}</mark
                                    >{:else}{segment.text}{/if}
                            {/each}
                        </p>
                    </button>
                {/each}
                {#if hasMore}
                    <button
                        onclick={loadMore}
                        disabled={loadingMore}
                        class="w-full py-1.5 text-xs text-zam-accent hover:underline disabled:opacity-50"
                    >
                        {loadingMore
                            ? t("common.loading")
                            : t("common.loadMore")}
                    </button>
                {/if}
            </div>
        {/if}
    </div>
</div>
