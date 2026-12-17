<script lang="ts">
    // A static copy of the top of UserProfileCard, drawn from values the
    // caller passes in (the account editor's unsaved drafts), so people can
    // see how their card will look before saving. No actions, no fetches.
    // Keep the classes in step with UserProfileCard's cardBody.
    import { t } from "$lib/i18n";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import { presenceFor } from "$lib/stores/presence.svelte";
    import {
        presenceDot,
        presenceDotClass,
        presenceLabel,
    } from "$lib/utils/presence";
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import type { ProfileConnection } from "$lib/utils/extendedProfile";

    interface Props {
        userId: string;
        displayName: string;
        avatarSrc: string | null;
        bannerSrc: string | null;
        nameColour?: string;
        pronouns: string;
        statusLine: string;
        bio: string;
        localTime: string | null;
        timezone: string | null;
        connections: ProfileConnection[];
    }
    let {
        userId,
        displayName,
        avatarSrc,
        bannerSrc,
        nameColour,
        pronouns,
        statusLine,
        bio,
        localTime,
        timezone,
        connections,
    }: Props = $props();

    const dotState = $derived(presenceFor(userId)?.state ?? "offline");
</script>

<div
    class="w-72 max-w-full rounded-lg overflow-hidden border border-zam-divider bg-zam-backgroundSecondary shadow-xl"
    aria-label={t("profileFieldsEditor.cardPreview")}
>
    {#if bannerSrc}
        <img
            src={bannerSrc}
            alt=""
            class="h-16 w-full object-cover bg-zam-accent"
        />
    {:else}
        <div class="h-16 bg-zam-accent"></div>
    {/if}
    <div class="px-4 pb-4">
        <div class="relative -mt-8 mb-2 w-fit">
            <div class="rounded-full border-4 border-zam-backgroundSecondary">
                <Avatar
                    src={avatarSrc}
                    name={displayName || userId}
                    id={userId}
                    size={64}
                />
            </div>
            <div
                title={presenceLabel(dotState)}
                class="absolute bottom-1 end-1 w-4 h-4 {presenceDotClass(
                    presenceDot(dotState),
                )} rounded-full border-2 border-zam-backgroundSecondary"
            ></div>
        </div>
        <p
            class="font-bold text-zam-textPrimary truncate"
            style:color={nameColour}
        >
            {displayName || userId}
        </p>
        <p class="text-xs text-zam-textMuted truncate">{userId}</p>
        {#if pronouns}
            <p class="text-xs text-zam-textSecondary truncate">
                {@html renderPlainTextWithTwemoji(pronouns)}
            </p>
        {/if}
        {#if statusLine}
            <p class="mt-1 text-xs text-zam-textSecondary truncate">
                {@html renderPlainTextWithTwemoji(statusLine)}
            </p>
        {/if}
        {#if bio}
            <p
                class="mt-2 text-xs text-zam-textSecondary whitespace-pre-wrap break-words max-h-24 overflow-y-auto"
            >
                {@html renderPlainTextWithTwemoji(bio)}
            </p>
        {/if}
        {#if localTime}
            <p class="mt-2 text-xs text-zam-textMuted">
                {t("userProfileCard.localTime", { localTime, timezone })}
            </p>
        {/if}
        {#if connections.length > 0}
            <ul class="mt-2 space-y-0.5">
                {#each connections as link, i (i)}
                    <li
                        class="text-xs truncate"
                        style="color: var(--zam-link, var(--zam-accent-text))"
                    >
                        {link.description || link.uri}
                    </li>
                {/each}
            </ul>
        {/if}
    </div>
</div>
