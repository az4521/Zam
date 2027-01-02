/**
 * The one way a file gets to the media repo. It sends the request that
 * matrix-js-sdk's `uploadContent` sends, through `uploadXhr`, because the SDK
 * aborts an upload 30 s after its last byte left while the server still works
 * on it.
 */
import {
    ConnectionError,
    MediaPrefix,
    parseErrorResponse,
} from "matrix-js-sdk";
import type { MatrixClient, UploadOpts, UploadResponse } from "matrix-js-sdk";
import { t } from "$lib/i18n";
import { untilAborted } from "$lib/utils/queuedFileSend";
import { UploadInterruptedError, uploadXhr } from "$lib/utils/uploadXhr";

let inFlight = 0;

/** How many uploads are running. The SDK's `getCurrentUploads` lists only its
 *  own. */
export function mediaUploadsInFlight(): number {
    return inFlight;
}

/** Upload `file`, with the options and defaults of the SDK's `uploadContent`.
 *  Rejects with the server's MatrixError, a ConnectionError whose message is
 *  fit for the user, or an AbortError. */
export async function uploadToMediaRepo(
    client: MatrixClient,
    file: Blob,
    opts: UploadOpts = {},
): Promise<UploadResponse> {
    const signal = opts.abortController?.signal;
    inFlight++;
    try {
        // Bracket access: the method is protected, and nothing public
        // refreshes the token for a request of our own.
        const upload = client.http["withTokenRefresh"]((accessToken) =>
            attempt(client, file, opts, accessToken),
        );
        // An abort must not wait for a token refresh to finish.
        return await untilAborted(upload, signal);
    } catch (err) {
        if (!(err instanceof UploadInterruptedError)) throw err;
        const shown = new ConnectionError(t("media.uploadInterrupted"));
        shown.cause = err;
        throw shown;
    } finally {
        inFlight--;
    }
}

async function attempt(
    client: MatrixClient,
    file: Blob,
    opts: UploadOpts,
    accessToken: string | undefined,
): Promise<UploadResponse> {
    const { http } = client;
    const url = http.getUrl("/upload", undefined, MediaPrefix.V3);
    const name = opts.name ?? (file as File).name;
    // Encoded twice, as the SDK does it.
    if ((opts.includeFilename ?? true) && name) {
        url.searchParams.set("filename", encodeURIComponent(name));
    }
    const headers: Record<string, string> = {
        // The server refuses an upload without a type.
        "Content-Type": (opts.type ?? file.type) || "application/octet-stream",
    };
    if (accessToken) {
        if (http.opts.useAuthorizationHeader) {
            headers.Authorization = `Bearer ${accessToken}`;
        } else {
            url.searchParams.set(
                "access_token",
                encodeURIComponent(accessToken),
            );
        }
    }

    const { status, body, xhr } = await uploadXhr({
        url: url.href,
        headers,
        body: file,
        onProgress: (progress) => opts.progressHandler?.(progress),
        signal: opts.abortController?.signal,
    });
    let failure: Error;
    try {
        if (status < 400) return JSON.parse(body) as UploadResponse;
        // Also throws, when the body is not the JSON its type promises.
        failure = parseErrorResponse(xhr, body);
    } catch {
        throw new UploadInterruptedError(`Unreadable answer (HTTP ${status})`);
    }
    // withTokenRefresh refreshes only for a MatrixError.
    throw failure;
}
