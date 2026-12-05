<script lang="ts">
    import { getAvatarColor, getAvatarInitials } from "$lib/utils/colors";
    import {
        avatarBlobs,
        createMediaRetry,
        isAuthedMediaUrl,
        thumbnailUrl,
    } from "$lib/stores/mediaAuth.svelte";

    import {
        rememberTinyAvatar,
        tinyAvatarFor,
        tinyFromImage,
    } from "$lib/utils/avatarTiny";
    import { settingsState } from "$lib/stores/settings.svelte";
    import { accountsState } from "$lib/stores/accounts.svelte";
    import { getDirectRoomIds } from "$lib/matrix/client";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import { streamerBlursAvatar } from "$lib/utils/streamerPrivacy";

    interface Props {
        src?: string | null;
        name?: string;
        id?: string | null;
        size?: number;
        rounded?: "full" | "lg" | "md" | "xl" | "2xl" | "none";
        class?: string;
        /** Streamer mode: true blurs this avatar as a person's (a DM row
         *  without an id), false keeps it sharp. Unset: decided from `id`. */
        person?: boolean;
    }

    let {
        src = null,
        name = "?",
        id = null,
        size = 40,
        rounded = "full",
        class: extraClass = "",
        person = undefined,
    }: Props = $props();

    const NO_IDS: ReadonlySet<string> = new Set();
    // Streamer mode blurs other people's pictures and initials (and DM rooms').
    const streamerBlur = $derived(
        streamerBlursAvatar(id, {
            streamerMode: settingsState.streamerMode,
            // Only built while streaming: every avatar runs this.
            ownUserIds: settingsState.streamerMode
                ? new Set(accountsState.registry.accounts.map((a) => a.userId))
                : NO_IDS,
            isDmRoom: (roomId) => (
                void roomsState.roomsTick,
                getDirectRoomIds().has(roomId)
            ),
            person,
        }),
    );
    const blurStyle = $derived(
        streamerBlur ? `filter: blur(${Math.max(3, size * 0.18)}px);` : "",
    );

    const resolvedSrc = $derived(src ?? null);
    const initials = $derived(getAvatarInitials(name));
    const bgColor = $derived(getAvatarColor(id ?? name));

    const roundedClass = $derived(() => {
        if (rounded === "none") return "";
        if (rounded === "full") return "rounded-full";
        if (rounded === "2xl") return "rounded-2xl";
        if (rounded === "xl") return "rounded-xl";
        if (rounded === "lg") return "rounded-lg";
        return "rounded-md";
    });

    // Avatars load over authenticated media (/_matrix/client/v1/media), whose
    // token an <img> can't send. Normally the media service worker injects it,
    // but a hard reload leaves the page uncontrolled and the request 401s — the
    // reported "profile pictures are sometimes broken". createMediaRetry re-fetches
    // it with the token and swaps to a blob URL (works with no SW), falling back
    // to initials only if the avatar is genuinely gone. `.src` is the URL to use
    // (original, then blob); `.pending` is true while fetching, so the clean
    // initials show during the wait instead of a broken-image glyph.
    // Avatars are asked of the homeserver at the size this box needs at this
    // screen's density, in power-of-two steps so sizes share copies, with
    // `animated=true` so animated ones keep animating where the server can
    // (MSC2705). If the server can't thumbnail it, the original is used.
    const boxPx = $derived(
        Math.max(
            32,
            2 **
                Math.ceil(Math.log2(size * (globalThis.devicePixelRatio || 1))),
        ),
    );
    const thumbSrc = $derived(
        resolvedSrc && isAuthedMediaUrl(resolvedSrc)
            ? thumbnailUrl(resolvedSrc, boxPx, boxPx, "crop")
            : resolvedSrc,
    );
    let useOriginal = $state(false);
    $effect(() => {
        void resolvedSrc;
        useOriginal = false;
    });
    const imgRetry = createMediaRetry(
        () => (useOriginal ? resolvedSrc : thumbSrc),
        undefined,
        avatarBlobs,
    );
    $effect(() => {
        if (imgRetry.failed && !useOriginal && thumbSrc !== resolvedSrc)
            useOriginal = true;
    });
    const showImage = $derived(
        !!imgRetry.src && !imgRetry.failed && !imgRetry.pending,
    );

    // A tiny blurred copy of this avatar from an earlier session, painted at
    // once while the real image is fetched, then faded out as it arrives.
    const tiny = $derived(imgRetry.failed ? null : tinyAvatarFor(resolvedSrc));
    let loaded = $state(false);
    $effect(() => {
        void imgRetry.src;
        loaded = false;
    });
    function onLoad(e: Event) {
        loaded = true;
        if (resolvedSrc && !tinyAvatarFor(resolvedSrc)) {
            const data = tinyFromImage(e.currentTarget as HTMLImageElement);
            if (data) rememberTinyAvatar(resolvedSrc, data);
        }
    }
</script>

<div
    class="relative flex-shrink-0 flex items-center justify-center overflow-hidden {roundedClass()} {extraClass}"
    style="width: {size}px; height: {size}px; background-color: {showImage ||
    tiny
        ? 'transparent'
        : bgColor};"
>
    {#if tiny}
        <img
            src={tiny}
            alt=""
            aria-hidden="true"
            class="absolute inset-0 w-full h-full object-cover {roundedClass()}"
            style={blurStyle || undefined}
        />
    {/if}
    {#if showImage}
        <img
            src={imgRetry.src}
            alt={name}
            class="relative w-full h-full object-cover {roundedClass()}"
            style={tiny
                ? `opacity: ${loaded ? 1 : 0}; transition: opacity 200ms ease-out;${blurStyle}`
                : blurStyle || undefined}
            data-own-retry
            onload={onLoad}
            onerror={imgRetry.onError}
        />
    {:else if !tiny}
        <span
            class="avatar-initials text-white font-semibold select-none"
            style="font-size: {size * 0.4}px;{blurStyle}"
        >
            {initials}
        </span>
    {/if}
</div>

<style>
    /* Placeholder initials (issue #74). A normal line box puts the capitals above
       the box centre (ascent is larger than descent), so the flex centring above
       leaves them high. Browsers with text-box-trim (Chromium 133+, Safari 18.2+)
       trim the box to the cap height and baseline, so the flex centring centres the
       letters themselves. Older engines keep line-height 1, which is the next best. */
    .avatar-initials {
        line-height: 1;
    }
    @supports (text-box: trim-both cap alphabetic) {
        .avatar-initials {
            line-height: normal;
            text-box: trim-both cap alphabetic;
        }
    }
</style>
