<script lang="ts">
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { t } from "$lib/i18n";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import {
        hiddenStickerSenderIds,
        unhideStickerSender,
    } from "$lib/stores/hiddenStickerSenders.svelte";
    import { settingsState } from "$lib/stores/settings.svelte";
    import {
        getKnownUserAvatarUrl,
        getKnownUserDisplayName,
    } from "$lib/matrix/client";
    import { resolveDisplayName } from "$lib/utils/displayName";

    const senders = $derived(
        [...hiddenStickerSenderIds()]
            .map((userId) => ({
                userId,
                label: resolveDisplayName(
                    {
                        userId,
                        displayName: getKnownUserDisplayName(userId),
                    },
                    { preferId: settingsState.showMatrixIds },
                ),
            }))
            .sort(
                (a, b) =>
                    a.label.localeCompare(b.label) ||
                    a.userId.localeCompare(b.userId),
            ),
    );
</script>

<div class="space-y-4">
    <p class="text-xs text-zam-textMuted">
        {t("hiddenStickerSendersSettings.stickersAreHiddenOnThisDevice")}
    </p>
    {#if senders.length === 0}
        <p class="text-sm text-zam-textMuted text-center py-8">
            {t("hiddenStickerSendersSettings.noneHidden")}
        </p>
    {:else}
        <div>
            {#each senders as sender (sender.userId)}
                <div class="setting-row">
                    <Avatar
                        src={getKnownUserAvatarUrl(sender.userId)}
                        name={sender.label}
                        id={sender.userId}
                        size={28}
                    />
                    <div class="flex-1 min-w-0">
                        <p class="text-sm text-zam-textPrimary truncate">
                            {@html renderPlainTextWithTwemoji(sender.label)}
                        </p>
                        {#if sender.label !== sender.userId}
                            <p
                                class="text-xs text-zam-textMuted font-mono truncate"
                            >
                                {sender.userId}
                            </p>
                        {/if}
                    </div>
                    <button
                        onclick={() => unhideStickerSender(sender.userId)}
                        class="button button-small button-secondary"
                        >{t("hiddenStickerSendersSettings.unhide")}</button
                    >
                </div>
            {/each}
        </div>
    {/if}
</div>
