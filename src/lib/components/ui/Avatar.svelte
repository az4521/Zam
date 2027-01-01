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
    import { avatarThumbBoxPx } from "$lib/utils/bannerThumb";
    import { streamerBlursAvatar } from "$lib/utils/streamerPrivacy";

    interface Props {
        src?: string | null;
        name?: string;
        id?: string | null;
        size?: number;
        rounded?: "full" | "lg" | "sm" | "none";
        class?: string;
        /** Streamer mode: true blurs this avatar as a person's (a DM row
         *  without an id), false keeps it sharp. Unset: decided from `id`. */
        person?: boolean;
        /** Stable cache key for tiny placeholder avatars when `src` is a transient blob URL. */
        tinyKey?: string | null;
    }

    let {
        src = null,
        name = "?",
        id = null,
        size = 40,
        rounded = "full",
        class: extraClass = "",
        person = undefined,
        tinyKey = undefined,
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
        if (rounded === "lg") return "rounded-lg";
        return "rounded";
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
    const boxPx = $derived(avatarThumbBoxPx(size, globalThis.devicePixelRatio));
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
    const effectiveTinyKey = $derived(tinyKey ?? resolvedSrc);
    const tiny = $derived(
        imgRetry.failed ? null : tinyAvatarFor(effectiveTinyKey),
    );
    let loaded = $state(false);
    // Set once the fade (200 ms) is over: left in place, the copy would show
    // through a transparent or animated avatar.
    let tinyGone = $state(false);
    $effect(() => {
        void imgRetry.src;
        loaded = false;
        tinyGone = false;
    });
    $effect(() => {
        if (!loaded || !tiny) return;
        const timer = setTimeout(() => (tinyGone = true), 250);
        return () => clearTimeout(timer);
    });
    function onLoad(e: Event) {
        loaded = true;
        if (effectiveTinyKey && !tinyAvatarFor(effectiveTinyKey)) {
            const data = tinyFromImage(e.currentTarget as HTMLImageElement);
            if (data) rememberTinyAvatar(effectiveTinyKey, data);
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
    {#if tiny && !tinyGone}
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
            class="initials-glyph text-white font-semibold select-none"
            style="font-size: {size * 0.4}px;{blurStyle}"
        >
            {initials}
        </span>
    {/if}
</div>
