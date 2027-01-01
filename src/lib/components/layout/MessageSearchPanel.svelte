<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import MenuAttentionDot from "$lib/components/layout/MenuAttentionDot.svelte";
    import { hiddenSenderText } from "$lib/stores/softIgnore.svelte";
    import { untrack } from "svelte";
    import { t } from "$lib/i18n";
    import { Menu, X } from "lucide-svelte";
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
        findSpaceForRoom,
        getJoinedSubspaceIds,
        getRoomsUnderSpace,
        getDirectParentSpaceIds,
        getRoomDisplayName,
    } from "$lib/matrix/client";
    import {
        buildSnippetSegments,
        foldEditHits,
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
    import {
        availableScopes,
        resolveActiveScope,
        resolveSpaceSearchRooms,
        resolveSpaceSearchScope,
        type SearchScope,
    } from "$lib/utils/searchScope";
    import { searchState } from "$lib/stores/search.svelte";
    import { navigateToRoom, roomsState } from "$lib/stores/rooms.svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import SearchResultMenu from "$lib/components/messages/SearchResultMenu.svelte";
    import RoomlessTools from "$lib/components/layout/RoomlessTools.svelte";
    import { compactDateTime } from "$lib/utils/timeFormat";

    /**
     * Two hosts share this panel:
     *  - the in-room panel (MessageArea, `room` set): this room, its space
     *    (sub-spaces included) or every joined room;
     *  - the global page (AppShell main area, `room` null): every joined room,
     *    or with `spaceId` that space first (sub-spaces included), with
     *    `onMenuOpen` for the mobile room-list button.
     */
    interface Props {
        room?: Room | null;
        /** Global page only: offer this space's rooms, selected at first. */
        spaceId?: string | null;
        onClose: () => void;
        onJumpTo?: (eventId: string) => void;
        onMenuOpen?: () => void;
    }

    let {
        room = null,
        spaceId = null,
        onClose,
        onJumpTo,
        onMenuOpen,
    }: Props = $props();

    const isGlobal = $derived(!room);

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
    let scope = $state<SearchScope>(
        untrack(() => (room ? "room" : spaceId ? "space" : "all")),
    );
    // Bumped per search and per room switch: only the latest local search
    // may write its results.
    let localGen = 0;
    let localAbort: AbortController | null = null;
    let selectedIdx = $state(0);

    /** "This space" scope for the current room: its direct parent space and
     *  every joined room below it. Null when the room is in no space. */
    const spaceScope = $derived.by(() => {
        void roomsState.roomsTick;
        if (!room) return null;
        // A room in a sub-space we are not in counts as in the space above it.
        const direct = getDirectParentSpaceIds(room.roomId);
        const above = direct.length ? null : findSpaceForRoom(room.roomId);
        return resolveSpaceSearchScope({
            directParentIds: above ? [above] : direct,
            activeSpaceId: roomsState.activeSpaceId,
            parentsOf: (id) => getDirectParentSpaceIds(id),
            getRoomIdsInSpace: (id) =>
                getRoomsUnderSpace(id).map((r) => r.roomId),
            getSubspaceIds: getJoinedSubspaceIds,
        });
    });
    /** Global page opened from a space: that space and its joined rooms. */
    const globalSpaceScope = $derived.by(() => {
        void roomsState.roomsTick;
        if (!isGlobal || !spaceId) return null;
        return resolveSpaceSearchRooms(
            spaceId,
            (id) => getRoomsUnderSpace(id).map((r) => r.roomId),
            getJoinedSubspaceIds,
        );
    });
    /** The space whose rooms the search covers, in either host. */
    const spaceScopeRooms = $derived(isGlobal ? globalSpaceScope : spaceScope);
    const spaceName = $derived.by(() => {
        if (!spaceScopeRooms) return "";
        const s = getRoom(spaceScopeRooms.spaceId);
        return s ? getRoomDisplayName(s) : spaceScopeRooms.spaceId;
    });
    // The scope that actually applies: a stale "space" falls back to the room,
    // or to every room on the global page.
    const activeScope = $derived<SearchScope>(
        resolveActiveScope(scope, !!room, !!spaceScopeRooms),
    );
    const scopeOptions = $derived.by(() => {
        const labels: Record<SearchScope, { label: string; title: string }> = {
            room: {
                label: t("messageSearchPanel.thisRoom"),
                title: t("messageSearchPanel.thisRoom"),
            },
            space: {
                label: t("messageSearchPanel.thisSpace"),
                title: t("messageSearchPanel.thisSpaceTitle", {
                    name: spaceName,
                }),
            },
            all: {
                label: t("messageSearchPanel.allRooms"),
                title: t("messageSearchPanel.allRooms"),
            },
        };
        return availableScopes(!!room, !!spaceScopeRooms).map((id) => ({
            id,
            ...labels[id],
        }));
    });

    /** Switch scope. Results on screen belong to the old one, so run the
     *  search again. */
    function setScope(next: SearchScope) {
        if (next === activeScope) return;
        scope = next;
        if (
            (searching || searched !== null) &&
            !isQueryEmpty(parseSearchQuery(term.trim()))
        ) {
            // The newer request makes the running one stale.
            searching = false;
            void runSearch();
        }
    }

    // The global page can be pointed at another space while it is open.
    $effect(() => {
        const next = spaceId ? "space" : "all";
        if (untrack(() => isGlobal)) scope = next;
    });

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

    // Reset when switching rooms in single-room mode; in the wider scopes keep
    // the results alive so clicking hits in other rooms works smoothly.
    $effect(() => {
        void room?.roomId;
        if (untrack(() => scope) === "room") resetSearch();
    });

    // The global page closes when the user navigates elsewhere (a room, a
    // space, the inbox, a DM), so it never hides the view they went to. The
    // key is captured at mount: only a change after opening closes it.
    function navKey(): string {
        return [
            roomsState.activeRoomId,
            roomsState.activeSpaceId,
            roomsState.showInbox,
            roomsState.draftDm?.userId ?? "",
        ].join("|");
    }
    const openedNavKey = untrack(navKey);
    $effect(() => {
        const key = navKey();
        if (isGlobal && key !== openedNavKey) untrack(() => onClose());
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

    /** Joined rooms among `ids`, in the given order. */
    function joinedRoomsOf(ids: readonly string[]): Room[] {
        const out: Room[] = [];
        for (const id of ids) {
            const r = getRoom(id);
            if (r && r.getMyMembership() === "join") out.push(r);
        }
        return out;
    }

    function mergeEvents(a: MatrixEvent[], b: MatrixEvent[]): MatrixEvent[] {
        const seenIds = new Set<string>();
        const seenKeys = new Set<string>();
        const out: MatrixEvent[] = [];
        for (const e of [...a, ...b]) {
            const id = e.getId();
            const key = `${e.getRoomId() ?? room?.roomId ?? ""}|${e.getSender()}|${e.getTs()}`;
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

        // The rooms this search covers. Server and on-device index both get
        // exactly this list (never an empty list, which the server would read
        // as "every room").
        const hasInFilter = parsed.rooms.length > 0;
        const scopedRooms: Room[] = hasInFilter
            ? matchingRoomsForFilters(parsed.rooms)
            : activeScope === "all"
              ? joinedRoomsOf(getRooms().map((r) => r.roomId))
              : activeScope === "space" && spaceScopeRooms
                ? joinedRoomsOf(spaceScopeRooms.roomIds)
                : room
                  ? [room]
                  : [];
        const encryptedIds = scopedRooms
            .filter((r) => r.hasEncryptionStateEvent())
            .map((r) => r.roomId);
        const hasLocalIndex = encryptedIds.length > 0 && isEventIndexActive();
        usedLocal = hasLocalIndex;

        if (scopedRooms.length === 0) {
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
        const asksPeer = !hasLocalIndex && encryptedIds.length > 0;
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
        } else if (asksPeer) {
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

        // A single room goes as its id; any other scope as the explicit list
        // of joined room ids the local index was given.
        const singleRoomId =
            !hasInFilter && activeScope === "room" && room ? room.roomId : null;
        // Global search sends no rooms filter (the server searches every
        // joined room) rather than a list that can run to hundreds of ids.
        const serverScope: string | string[] | null =
            singleRoomId ??
            (!hasInFilter && activeScope === "all"
                ? null
                : scopedRooms.map((r) => r.roomId));
        const outcome = await requests.run(() =>
            searchRoomMessages(
                singleRoomId,
                parsed.term,
                buildServerSearchFilter(serverScope, parsed),
            ),
        );
        // Another device can take long to answer. Its results are added when they
        // come, unless they are all there will be.
        if (!asksPeer || outcome.status === "error") await local;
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

    const folded = $derived.by(() => {
        void resultsTick;
        if (!results && localEvents.length === 0) return { rows: [], hits: 0 };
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
            `${e.getRoomId() ?? room?.roomId ?? ""}|${e.getSender()}|${e.getTs()}`;
        const serverKeys = new Set(server.map(keyOf));
        const local = localEvents.filter((e) => !serverKeys.has(keyOf(e)));
        const merged =
            usedLocal || usedPeer
                ? [...server, ...local].sort((a, b) => b.getTs() - a.getTs())
                : server;
        const hits = merged.filter((e) => {
            const id = e.getId();
            if (!id || seen.has(id) || e.isRedacted()) return false;
            seen.add(id);
            return true;
        });
        // An edit shows as the message it changed (utils/messageSearch).
        const rows = foldEditHits(
            hits.map((e) => ({
                id: e.getId()!,
                roomId: e.getRoomId() ?? room?.roomId ?? "",
                content: (e.getContent() ?? {}) as Record<string, unknown>,
                relatesTo:
                    e.getWireContent()?.["m.relates_to"] ??
                    e.getContent()?.["m.relates_to"],
            })),
        ).map((row) => ({
            event: hits[row.index],
            jumpId: row.jumpId,
            body: row.body,
            key: `${hits[row.index].getRoomId() ?? ""}|${row.jumpId}`,
        }));
        return { rows, hits: hits.length };
    });
    const rows = $derived(folded.rows);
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
            : // Edits folded into their messages are not results of their own.
              results?.count !== undefined
              ? results.count - (folded.hits - rows.length)
              : rows.length),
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
        if (!room || eventRoomId !== room.roomId) {
            navigateToRoom(eventRoomId, target);
        } else {
            onJumpTo?.(target);
        }
        // The panel overlays the whole chat on mobile — close it so the
        // jumped-to message is visible. Desktop keeps the in-room panel open
        // for browsing; the global page always closes once a result is chosen.
        if (!room || interfaceState.isMobile) onClose();
    }

    let resultMenu: ReturnType<typeof SearchResultMenu> | undefined = $state();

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
            // kind === "from": the members of the room being searched. The
            // global page has no single room to draw them from.
            if (!room) return [];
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
    class="{isGlobal
        ? 'flex-1 min-w-0 bg-zam-background'
        : interfaceState.isMobile
          ? ''
          : 'w-72'} h-full flex flex-col {isGlobal
        ? ''
        : 'bg-zam-backgroundSecondary border-l border-zam-divider'}"
>
    {#if isGlobal}
        <div
            class="h-12 flex items-center gap-2 px-4 border-b border-zam-divider flex-shrink-0"
        >
            {#if onMenuOpen && interfaceState.isMobile}
                <button
                    type="button"
                    onclick={onMenuOpen}
                    class="icon-button relative p-1.5 -ms-1.5"
                    aria-label={t("common.openRoomList")}
                >
                    <Menu size={20} />
                    <MenuAttentionDot />
                </button>
            {/if}
            <h2 class="font-semibold text-zam-textPrimary flex-1 truncate">
                {activeScope === "space"
                    ? t("messageSearchPanel.searchSpace", { name: spaceName })
                    : t("messageSearchPanel.allRooms")}
            </h2>
            <RoomlessTools search="none" />
            <button
                type="button"
                onclick={onClose}
                class="icon-button p-1.5"
                aria-label={t("common.close")}
            >
                <X size={18} />
            </button>
        </div>
    {:else}
        <div
            class="h-12 flex items-center gap-2 px-4 py-3 border-b border-zam-divider flex-shrink-0"
        >
            <h3
                class="text-xs font-semibold text-zam-textMuted uppercase tracking-wide flex-1 truncate"
            >
                {t("messageSearchPanel.searchMessages")}
            </h3>
        </div>
    {/if}

    <!-- Which rooms to search. Hidden when only one choice applies. -->
    {#if scopeOptions.length > 1}
        <div class="px-2 pt-2 flex-shrink-0">
            <div
                role="group"
                class="{isGlobal
                    ? 'max-w-md'
                    : ''} flex rounded bg-zam-backgroundTertiary p-0.5 text-[11px]"
            >
                {#each scopeOptions as option (option.id)}
                    <button
                        type="button"
                        title={option.title}
                        aria-pressed={activeScope === option.id}
                        onclick={() => setScope(option.id)}
                        class="flex-auto min-w-0 truncate px-1.5 py-1 rounded transition-colors {activeScope ===
                        option.id
                            ? 'bg-zam-backgroundSecondary text-zam-textPrimary font-medium'
                            : 'text-zam-textMuted hover:text-zam-textPrimary'}"
                        >{option.label}</button
                    >
                {/each}
            </div>
        </div>
    {/if}

    <form
        onsubmit={(e) => {
            e.preventDefault();
            runSearch();
        }}
        class="p-2 border-b border-zam-divider flex-shrink-0"
    >
        <input
            enterkeyhint="search"
            bind:this={inputEl}
            bind:value={term}
            type="text"
            placeholder={t("messageSearchPanel.searchTryFromOrHasImage")}
            class="field w-full"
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
                        // Closes the suggestion list only; the window Escape
                        // handler must not also dismiss the panel.
                        e.preventDefault();
                        e.stopPropagation();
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
        {#if activeScope === "space" && !isGlobal}
            <p
                class="text-[11px] text-zam-textMuted px-4 pt-2 truncate"
                title={t("messageSearchPanel.thisSpaceTitle", {
                    name: spaceName,
                })}
            >
                {@html renderPlainTextWithTwemoji(
                    t("messageSearchPanel.thisSpaceTitle", { name: spaceName }),
                )}
            </p>
        {/if}
        {#if (searching || (peerStatus === "searching" && !error)) && rows.length === 0}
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
                {activeScope === "all"
                    ? t("messageSearchPanel.searchForMessagesAllRooms")
                    : activeScope === "space"
                      ? t("messageSearchPanel.searchForMessagesInSpace", {
                            name: spaceName,
                        })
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
            {#if peerStatus === "searching"}
                <p class="text-xs text-zam-textMuted px-4 mt-0.5">
                    {t("messageSearchPanel.searchingOtherDevice")}
                </p>
            {:else if peerStatus === "responded"}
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
                {#each rows as row (row.key)}
                    {@const event = row.event}
                    {@const eventRoomId =
                        event.getRoomId() ?? room?.roomId ?? ""}
                    {@const eventRoom = getRoom(eventRoomId)}
                    {@const sender = event.getSender() ?? ""}
                    {@const avatarUrl = eventRoom
                        ? (void roomsState.roomsTick,
                          getMemberAvatar(eventRoom, sender))
                        : null}
                    {@const name = eventRoom
                        ? (void roomsState.roomsTick,
                          getMemberName(eventRoom, sender))
                        : sender}
                    {@const showRoomTag =
                        activeScope !== "room" ||
                        (searchedQuery?.rooms.length ?? 0) > 0 ||
                        eventRoomId !== room?.roomId}
                    <button
                        onclick={() => void jumpTo(eventRoomId, row.jumpId)}
                        oncontextmenu={(e) =>
                            resultMenu?.open(e, {
                                event,
                                roomId: eventRoomId,
                                eventId: row.jumpId,
                                text: row.body,
                            })}
                        class="w-full text-start p-2 rounded hover:bg-hover transition-colors"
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
                                >{@html renderPlainTextWithTwemoji(name)}</span
                            >
                            <span
                                class="text-xs text-zam-textMuted ms-auto flex-shrink-0"
                                >{compactDateTime(event.getTs())}</span
                            >
                        </div>
                        {#if showRoomTag && eventRoom}
                            <div
                                class="text-[11px] text-zam-textMuted truncate mb-0.5"
                            >
                                #{@html renderPlainTextWithTwemoji(
                                    getRoomDisplayName(eventRoom),
                                )}
                            </div>
                        {/if}
                        <p
                            class="text-xs text-zam-textMuted line-clamp-3 break-words"
                        >
                            {#each buildSnippetSegments(hiddenSenderText(sender) ?? row.body, highlights) as segment, i (i)}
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

<SearchResultMenu bind:this={resultMenu} />
