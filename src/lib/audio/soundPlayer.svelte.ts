/**
 * Local playback of one soundboard clip (a sound-pack sound in a chat
 * message or the composer's sound picker). Only one clip plays at a time
 * across the app: starting one stops the other. Not routed into calls.
 */
import { t } from "$lib/i18n";
import { fetchAttachmentBlob, mxcToHttp } from "$lib/matrix/client";
import { showErrorToast } from "$lib/stores/toasts.svelte";

let current: SoundPlayer | null = null;

export class SoundPlayer {
    playing = $state(false);
    loading = $state(false);
    /** 0..1 through the clip, for a progress bar. */
    progress = $state(0);

    #mxcUrl: string;
    #blobUrl: string | null = null;
    #audio: HTMLAudioElement | null = null;
    #raf = 0;
    #destroyed = false;

    constructor(mxcUrl: string) {
        this.#mxcUrl = mxcUrl;
    }

    /** Start the clip from the top, or stop it when it is playing. */
    async toggle(): Promise<void> {
        if (this.playing) {
            this.stop();
            return;
        }
        if (this.loading) return;
        try {
            if (!this.#blobUrl) {
                this.loading = true;
                const http = mxcToHttp(this.#mxcUrl);
                if (!http) throw new Error("no http url");
                const blobUrl = await fetchAttachmentBlob(http);
                if (this.#destroyed) {
                    URL.revokeObjectURL(blobUrl);
                    return;
                }
                this.#blobUrl = blobUrl;
            }
        } catch {
            showErrorToast(t("soundboard.previewFailed"));
            return;
        } finally {
            this.loading = false;
        }
        const audio = this.#audio ?? new Audio(this.#blobUrl);
        this.#audio = audio;
        audio.currentTime = 0;
        audio.onended = () => this.stop();
        // Claim before playing so the clip that was playing stops first.
        const previous = current;
        current = this;
        previous?.stop();
        this.playing = true;
        this.#tick();
        try {
            await audio.play();
        } catch {
            this.stop();
            showErrorToast(t("soundboard.previewFailed"));
        }
    }

    stop(): void {
        cancelAnimationFrame(this.#raf);
        this.#audio?.pause();
        this.playing = false;
        this.progress = 0;
        if (current === this) current = null;
    }

    /** Release the audio and the downloaded file. */
    destroy(): void {
        this.#destroyed = true;
        this.stop();
        this.#audio = null;
        if (this.#blobUrl) URL.revokeObjectURL(this.#blobUrl);
        this.#blobUrl = null;
    }

    #tick(): void {
        const audio = this.#audio;
        if (!audio || !this.playing) return;
        this.progress =
            Number.isFinite(audio.duration) && audio.duration > 0
                ? Math.min(1, audio.currentTime / audio.duration)
                : 0;
        this.#raf = requestAnimationFrame(() => this.#tick());
    }
}
