<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { t } from "$lib/i18n";
    import type { Room } from "matrix-js-sdk";
    import { LocateFixed, ChevronRight } from "lucide-svelte";
    import {
        getRoomBeacons,
        getOwnUserId,
        getMemberName,
    } from "$lib/matrix/client";
    import {
        liveLocationState,
        shareStateFor,
        stopShare,
    } from "$lib/stores/liveLocation.svelte";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { remainingLabel, updatedAgoLabel } from "$lib/utils/liveLocation";
    import { stopStatusLabel, stopButtonLabel } from "$lib/utils/liveShareStop";
    import { timeOnly } from "$lib/utils/timeFormat";
    import LiveLocationMapView from "$lib/components/layout/LiveLocationMapView.svelte";
    import { untrack } from "svelte";
    import { interfaceState } from "$lib/stores/interface.svelte";
    import {
        liveMapState,
        openLiveLocationMap,
        closeLiveLocationMap,
    } from "$lib/stores/liveMap.svelte";

    interface Props {
        room: Room;
    }
    let { room }: Props = $props();

    // A slow clock so the "43 min left" label refreshes while mounted.
    let now = $state(Date.now());
    $effect(() => {
        const id = setInterval(() => (now = Date.now()), 15000);
        return () => clearInterval(id);
    });

    const me = getOwnUserId();

    // Double gate, matching the share-location precedent (AppShell.svelte:1042):
    // the slot says a map is open, the store says it is THIS room's.
    const mapOpen = $derived(
        interfaceState.modal === "live-location-map" &&
            liveMapState.roomId === room.roomId,
    );

    // The view is per-room, and it lives inside this component — release the
    // slot when the room changes or the banner unmounts, or the slot would
    // stay claimed by a map that is no longer rendered and Escape would
    // silently "dismiss" nothing. The effect depends on room.roomId alone; the
    // store read/write happens in the teardown, which Svelte already runs
    // outside any tracking context, so it can never re-trigger this effect.
    // untrack() is defensive only.
    //
    // `room` is a live prop getter and the teardown fires AFTER the prop has
    // changed, so capture the id in the body: reading room.roomId inside the
    // closure would yield the NEW room and never match the still-open map.
    $effect(() => {
        const openedFor = room.roomId;
        return () =>
            untrack(() => {
                if (liveMapState.roomId === openedFor) closeLiveLocationMap();
            });
    });

    const ownShare = $derived(
        (void liveLocationState.beaconTick, shareStateFor(room.roomId)),
    );
    // The stop phase MUST be derived on its own, not read as `ownShare.stop`:
    // `shareStateFor` hands back the same ShareState object the store mutates in
    // place, so that derived stays reference-equal on every bump and Svelte
    // never invalidates its dependents (the button would sit on "Stop" while
    // the write was in flight). `stop` is replaced wholesale on each phase
    // change, so a derived over it does change identity and does propagate.
    const ownStop = $derived(
        (void liveLocationState.beaconTick,
        shareStateFor(room.roomId)?.stop ?? null),
    );
    const others = $derived(
        (void liveLocationState.beaconTick,
        void roomsState.roomsTick,
        getRoomBeacons(room)).filter(
            (b) => b.isLive && b.beaconInfoOwner !== me,
        ),
    );
</script>

{#if ownShare}
    <div
        class="flex items-center gap-2 border-b border-zam-divider bg-zam-danger/10 px-4 py-2 text-sm"
    >
        <span class="h-2 w-2 flex-shrink-0 rounded-full bg-zam-danger"></span>
        <!-- A stop that is in flight or was rejected must say so: the beacon is
             still live on the server until it acks, and a failed stop reads as
             an error, not as a healthy share. -->
        <button
            type="button"
            onclick={() => openLiveLocationMap(room.roomId)}
            class="text-start hover:underline {ownStop?.phase === 'failed'
                ? 'font-semibold text-zam-danger'
                : 'text-zam-textPrimary'}"
            title={t("liveLocationBanner.openMap")}
            >{stopStatusLabel(ownStop) ??
                t("liveLocationBanner.sharingLiveLocation")} · {remainingLabel(
                ownShare.expiresAt,
                now,
            )}{ownShare.lastSentTs
                ? t("liveLocationBanner.lastUpdatedAt", {
                      timeOnly: timeOnly(ownShare.lastSentTs),
                      updatedAgoLabel: updatedAgoLabel(
                          ownShare.lastSentTs,
                          now,
                      ),
                  })
                : ""}</button
        >
        <button
            type="button"
            onclick={() => openLiveLocationMap(room.roomId)}
            class="ms-auto rounded bg-zam-backgroundSecondary px-3 py-1 text-xs font-semibold text-zam-textPrimary transition-colors hover:bg-hover"
        >
            {t("liveLocationBanner.map")}
        </button>
        <!-- Disabled only while the write is genuinely in flight; that phase
             always ends (ack, rejection, or the beacon's expiry timer), so the
             user is never left with a dead button. A failed stop is clickable
             again — that is the retry path. -->
        <button
            type="button"
            disabled={ownStop?.phase === "stopping"}
            onclick={() => stopShare(room.roomId)}
            class="rounded bg-zam-danger px-3 py-1 text-xs font-semibold text-white hover:bg-zam-dangerHover disabled:opacity-60"
        >
            {stopButtonLabel(ownStop)}
        </button>
    </div>
{:else if others.length > 0}
    <div class="border-b border-zam-divider bg-zam-backgroundSecondary">
        <button
            type="button"
            onclick={() => openLiveLocationMap(room.roomId)}
            class="flex w-full items-center gap-2 px-4 py-2 text-sm text-zam-textPrimary transition-colors hover:bg-hover"
        >
            <LocateFixed size={16} class="text-zam-accent flex-shrink-0" />
            {#if others.length === 1}
                <span
                    >{@html renderPlainTextWithTwemoji(
                        t("liveLocationBanner.isSharingLiveLocation", {
                            getMemberName: getMemberName(
                                room,
                                others[0].beaconInfoOwner,
                            ),
                        }),
                    )}</span
                >
            {:else}
                <span
                    >{t("liveLocationBanner.peopleSharingLiveLocation", {
                        length: others.length,
                    })}</span
                >
            {/if}
            <span
                class="ms-auto text-xs text-zam-accent flex items-center gap-0.5"
            >
                {t("liveLocationBanner.viewMap")}
                <ChevronRight class="mirror:-scale-x-100" size={14} />
            </span>
        </button>
    </div>
{/if}

{#if mapOpen}
    <LiveLocationMapView {room} onClose={closeLiveLocationMap} />
{/if}
