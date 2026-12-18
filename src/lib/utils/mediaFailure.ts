/**
 * Why a media attachment could not be shown, so the tile can say so truthfully.
 *
 * A failed download used to read "Couldn't decrypt video" even when nothing was
 * ever decrypted: the homeserver had refused to hand the file over. The usual
 * case is a remote file larger than the server's own media limit. Homeservers
 * apply `m.upload.size` to the remote media they fetch as well (continuwuity's
 * `max_request_size`, Synapse's `max_upload_size`), so such a file can never be
 * loaded through that server, and retrying will not change that.
 */

import { t } from "$lib/i18n";
import { formatByteLimit } from "./uploadLimits";
import { isAttachmentDecryptError } from "./decryptAttachment";

/** The homeserver answered a media download with an error status. */
export class MediaFetchError extends Error {
    /** Duck-typed marker: survives bundler duplication, where `instanceof` doesn't. */
    readonly isMediaFetchError = true;

    constructor(
        message: string,
        readonly status: number,
    ) {
        super(message);
        this.name = "MediaFetchError";
    }
}

export function isMediaFetchError(err: unknown): err is MediaFetchError {
    return (
        typeof err === "object" &&
        err !== null &&
        "isMediaFetchError" in err &&
        err.isMediaFetchError === true
    );
}

export type MediaFailure =
    /** A remote file over the homeserver's media limit: it refuses to fetch it. */
    | { kind: "tooLarge"; size: number; limit: number }
    /** The file never arrived (an error status, a network failure). */
    | { kind: "download" }
    /** The file arrived but failed to decrypt. */
    | { kind: "decrypt" };

export interface MediaFailureContext {
    /** The file's size from the event (`info.size`), when it gave one. */
    size: number | null;
    /** The homeserver's `m.upload.size`, when it advertises one. */
    limit: number | null;
    /** The file lives on another homeserver (its mxc server is not ours). */
    remote: boolean;
}

export function classifyMediaFailure(
    err: unknown,
    ctx: MediaFailureContext,
): MediaFailure {
    if (isAttachmentDecryptError(err)) return { kind: "decrypt" };
    if (
        isMediaFetchError(err) &&
        ctx.remote &&
        ctx.size !== null &&
        ctx.limit !== null &&
        ctx.size > ctx.limit
    ) {
        return { kind: "tooLarge", size: ctx.size, limit: ctx.limit };
    }
    return { kind: "download" };
}

/** The line a media tile shows for `failure`. */
export function mediaFailureLabel(
    failure: MediaFailure,
    media: "image" | "video",
): string {
    switch (failure.kind) {
        case "tooLarge":
            return t("messageItem.mediaTooLargeForServer", {
                size: formatByteLimit(failure.size),
                limit: formatByteLimit(failure.limit),
            });
        case "download":
            return media === "video"
                ? t("messageItem.couldnTDownloadVideo")
                : t("messageItem.couldnTDownloadImage");
        case "decrypt":
            return media === "video"
                ? t("messageItem.couldnTDecryptVideo")
                : t("messageItem.couldnTDecryptImage");
    }
}
