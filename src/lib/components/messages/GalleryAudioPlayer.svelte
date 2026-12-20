<script lang="ts">
    // The playable half of an audio entry in a gallery (MSC4274). Mirrors how
    // a standalone m.audio is played in MessageItem: a voice message (MSC3245)
    // gets VoiceMessagePlayer, anything else a click-to-load <audio controls>
    // fed a decrypted or plain blob. Nothing is fetched until it is played.
    import { t } from "$lib/i18n";
    import { Play } from "lucide-svelte";
    import {
        fetchAttachmentBlob,
        fetchDecryptedAttachmentBlob,
        mxcToHttp,
    } from "$lib/matrix/client";
    import { encryptedFileRef, type RoomMediaItem } from "$lib/utils/roomMedia";
    import { parseVoiceContent } from "$lib/utils/voiceMessage";
    import {
        audioPlaybackMode,
        audioStatusLabel,
    } from "$lib/utils/audioPlayback";
    import { rememberVolume } from "$lib/actions/rememberVolume";
    import VoiceMessagePlayer from "$lib/components/messages/VoiceMessagePlayer.svelte";

    interface Props {
        /** The gallery item's content block, as sent (msgtype m.audio). */
        item: Record<string, unknown>;
    }

    let { item }: Props = $props();

    const info = $derived(
        typeof item.info === "object" && item.info !== null
            ? (item.info as Record<string, unknown>)
            : {},
    );
    const mimetype = $derived(
        typeof info.mimetype === "string" ? info.mimetype : undefined,
    );
    const size = $derived(
        typeof info.size === "number" ? info.size : undefined,
    );
    const encFile = $derived(encryptedFileRef(item.file));
    const plainMxc = $derived(
        typeof item.url === "string" && item.url.startsWith("mxc://")
            ? item.url
            : null,
    );
    const voice = $derived(parseVoiceContent(item));

    // Ordinary audio: nothing loads until the play button is pressed.
    let clicked = $state(false);
    let blobUrl = $state<string | null>(null);
    let loading = $state(false);
    let failed = $state(false);
    // Bumped by Retry to re-run the load effect.
    let attempt = $state(0);
    const mode = $derived(
        audioPlaybackMode({ hasBlob: !!blobUrl, loading, failed }),
    );

    $effect(() => {
        void attempt;
        if (!clicked) return;
        if (!encFile && !plainMxc) return;
        const file = encFile as RoomMediaItem["encryptedFile"] | null;
        const http = plainMxc ? mxcToHttp(plainMxc) : null;
        if (!file && !http) return;
        let cancelled = false;
        let objectUrl: string | null = null;
        loading = true;
        failed = false;
        const pending = file
            ? fetchDecryptedAttachmentBlob(file, mimetype, {
                  expectedSize: size,
              })
            : fetchAttachmentBlob(http!, { expectedSize: size });
        pending
            .then((url) => {
                if (cancelled) {
                    URL.revokeObjectURL(url);
                    return;
                }
                objectUrl = url;
                blobUrl = url;
                loading = false;
            })
            .catch(() => {
                if (cancelled) return;
                loading = false;
                failed = true;
            });
        return () => {
            cancelled = true;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
            blobUrl = null;
        };
    });

    function onPlayClick() {
        if (blobUrl || loading) return;
        if (failed) {
            failed = false;
            attempt++;
        } else {
            clicked = true;
        }
    }
</script>

{#if voice}
    <VoiceMessagePlayer
        mxcUrl={encFile ? undefined : (plainMxc ?? undefined)}
        encryptedFile={encFile
            ? (encFile as RoomMediaItem["encryptedFile"])
            : undefined}
        {mimetype}
        waveform={voice.waveform}
        durationMs={voice.durationMs}
    />
{:else if blobUrl}
    <!-- svelte-ignore a11y_media_has_caption -->
    <audio controls autoplay use:rememberVolume src={blobUrl} class="w-full h-8"
    ></audio>
{:else}
    <div class="flex items-center gap-2">
        <button
            type="button"
            onclick={onPlayClick}
            disabled={loading}
            aria-label={t("messageItem.clickToPlay2")}
            class="w-8 h-8 rounded-full bg-zam-accent flex-shrink-0 flex items-center justify-center disabled:opacity-50"
        >
            {#if loading}
                <span
                    class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                ></span>
            {:else}
                <Play class="w-4 h-4 text-white ms-0.5" fill="currentColor" />
            {/if}
        </button>
        <p
            class="text-xs {mode === 'failed'
                ? 'text-zam-danger'
                : 'text-zam-textMuted'}"
        >
            {audioStatusLabel(mode)}
        </p>
    </div>
{/if}
