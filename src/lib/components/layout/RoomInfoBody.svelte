<script lang="ts">
    import type { Room } from "matrix-js-sdk";
    import { t } from "$lib/i18n";
    import { Check, Copy, Forward } from "lucide-svelte";
    import Avatar from "$lib/components/ui/Avatar.svelte";
    import ChannelTypeIcon from "$lib/components/ui/ChannelTypeIcon.svelte";
    import type { ChannelIconKind } from "$lib/utils/bridgedChannels";
    import { linkifyPlainText } from "$lib/utils/matrixLinks";
    import { renderPlainTextWithTwemoji } from "$lib/utils/twemojiText";
    import { roomsState } from "$lib/stores/rooms.svelte";
    import {
        getRoomPolicyServer,
        getServerAclContent,
        getDirectRoomIds,
        getRoomAvatar,
        getRoomShareLink,
    } from "$lib/matrix/client";
    import { isClassicRoomList } from "$lib/stores/settings.svelte";
    import { summarizeServerAcl } from "$lib/utils/roomPolicy";
    import { otherServersOffered } from "$lib/config";

    interface Props {
        room: Room;
        roomName: string;
        topic: string | null;
        iconKind: ChannelIconKind;
        /** In the Classic room lists the picture and name open settings. */
        onOpenSettings?: () => void;
        onShare?: (text: string) => void;
    }
    let { room, roomName, topic, iconKind, onOpenSettings, onShare }: Props =
        $props();
    // Streamer mode blurs a DM's name (the other person's).
    const isDm = $derived(
        (void roomsState.roomsTick, getDirectRoomIds().has(room.roomId)),
    );

    // The public address, or the id for a room without one. An encrypted room
    // always shows its id.
    const alias = $derived(
        (void roomsState.roomsTick,
        room.hasEncryptionStateEvent?.() ? null : room.getCanonicalAlias?.()),
    );
    const address = $derived(alias ?? room.roomId);

    let copied = $state(false);
    let copiedTimeout: ReturnType<typeof setTimeout> | undefined;
    async function copyAddress() {
        try {
            await navigator.clipboard.writeText(address);
            copied = true;
            clearTimeout(copiedTimeout);
            copiedTimeout = setTimeout(() => (copied = false), 1500);
        } catch {
            // Clipboard denied: fail silently, like the other copy buttons.
        }
    }
    // A bare id can't be joined, so it is shared as a link with via servers.
    const share = () => onShare?.(alias ?? getRoomShareLink(room.roomId));

    const showPicture = $derived(isClassicRoomList());
    const picture = $derived(
        showPicture ? (void roomsState.roomsTick, getRoomAvatar(room)) : null,
    );

    // Topics are plain text (m.room.topic). Escape first, since linkifyPlainText
    // requires escaped input, then turn URLs / matrix identifiers into anchors.
    // Newlines are kept by whitespace-pre-wrap on the container.
    const topicHtml = $derived(
        topic
            ? linkifyPlainText(
                  topic
                      .replace(/&/g, "&amp;")
                      .replace(/</g, "&lt;")
                      .replace(/>/g, "&gt;")
                      .replace(/"/g, "&quot;")
                      .replace(/'/g, "&#39;"),
              ).replace(
                  /<a href=/g,
                  '<a target="_blank" rel="noopener noreferrer" href=',
              )
            : "",
    );

    // Re-read on roomsTick: the policy and ACL events can arrive after open.
    const policy = $derived(
        (void roomsState.roomsTick, getRoomPolicyServer(room.roomId)),
    );
    const acl = $derived.by(() => {
        void roomsState.roomsTick;
        return summarizeServerAcl(getServerAclContent(room));
    });
    // Both are about other homeservers.
    const hasPolicies = $derived(
        otherServersOffered() && (policy !== null || acl !== null),
    );
</script>

<div class="flex flex-col gap-3">
    {#snippet title()}
        {#if showPicture}
            <Avatar src={picture} name={roomName} id={room.roomId} size={40} />
        {:else}
            <ChannelTypeIcon
                kind={iconKind}
                size={20}
                class="text-zam-textMuted flex-shrink-0 mt-1"
            />
        {/if}
        <h2
            id="room-info-title"
            class="font-semibold text-zam-textPrimary break-words min-w-0 text-lg"
        >
            <span class={isDm ? "streamer-hide" : ""}
                >{@html renderPlainTextWithTwemoji(roomName)}</span
            >
        </h2>
    {/snippet}

    <div class="flex flex-col gap-1 min-w-0">
        {#if showPicture && onOpenSettings}
            <button
                type="button"
                onclick={onOpenSettings}
                title={t("roomList.roomSettings")}
                class="flex items-center gap-3 min-w-0 self-start max-w-full pe-8 text-start rounded hover:bg-hover"
            >
                {@render title()}
            </button>
        {:else}
            <div
                class="flex {showPicture
                    ? 'items-center gap-3'
                    : 'items-start gap-2'} min-w-0 pe-8"
            >
                {@render title()}
            </div>
        {/if}

        <div class="flex items-center gap-1 min-w-0 text-sm">
            <span
                class="min-w-0 truncate select-all text-zam-textMuted streamer-hide"
                title={address}>{address}</span
            >
            <button
                type="button"
                onclick={copyAddress}
                class="icon-button flex-shrink-0 p-1 touch:p-2"
                aria-label={copied
                    ? t("roomSettings.copied")
                    : t("common.copy")}
                title={copied ? t("roomSettings.copied") : t("common.copy")}
            >
                {#if copied}<Check size={16} />{:else}<Copy size={16} />{/if}
            </button>
            {#if onShare}
                <button
                    type="button"
                    onclick={share}
                    class="icon-button flex-shrink-0 p-1 touch:p-2"
                    aria-label={t("forwardMessageDialog.forward")}
                    title={t("forwardMessageDialog.forward")}
                >
                    <Forward size={16} />
                </button>
            {/if}
        </div>
    </div>

    {#if topic}
        <div
            class="select-text text-sm text-zam-textPrimary whitespace-pre-wrap break-words [&_a]:text-zam-accent [&_a]:underline"
        >
            {@html topicHtml}
        </div>
    {/if}

    {#if hasPolicies}
        <div class="border-t border-zam-divider pt-3 flex flex-col gap-1.5">
            <p
                class="text-xs font-semibold uppercase text-zam-textMuted tracking-wide"
            >
                {t("roomInfo.policiesTitle")}
            </p>
            {#if policy}
                <p class="text-sm text-zam-textPrimary break-words">
                    {t("roomInfo.policyServer", { server: policy.via })}
                </p>
            {/if}
            {#if acl}
                {#if acl.deny.length > 0}
                    <p class="text-sm text-zam-textPrimary break-words">
                        {t("roomInfo.aclBlocked", {
                            servers: acl.deny.join(", "),
                        })}
                    </p>
                {/if}
                {#if acl.allow.length === 0}
                    <p class="text-sm text-zam-textPrimary break-words">
                        {t("roomInfo.aclNoneAllowed")}
                    </p>
                {:else if !(acl.allow.length === 1 && acl.allow[0] === "*")}
                    <p class="text-sm text-zam-textPrimary break-words">
                        {t("roomInfo.aclOnly", {
                            servers: acl.allow.join(", "),
                        })}
                    </p>
                {/if}
                {#if !acl.allowIpLiterals}
                    <p class="text-sm text-zam-textPrimary break-words">
                        {t("roomInfo.aclIpBlocked")}
                    </p>
                {/if}
            {/if}
        </div>
    {/if}
</div>
