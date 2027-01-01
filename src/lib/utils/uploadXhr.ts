/**
 * One file upload over XMLHttpRequest (fetch reports no upload progress).
 *
 * matrix-js-sdk's own upload gives up 30 s after the last progress event, also
 * when every byte is sent and the server is still storing the file. Here the
 * wait for bytes to move and the wait for the answer have limits of their own.
 *
 * Pure: no SDK, no Svelte.
 */

/** How long an upload may go without sending another byte. */
export const UPLOAD_STALL_MS = 60_000;
/** How long the server may take to answer once it has the whole file. */
export const UPLOAD_RESPONSE_MS = 600_000;
/** A timer this late means the machine slept, not that the upload stalled. */
const SLEPT_MS = 10_000;

/** The upload stalled, the connection broke, or a success had no JSON body. */
export class UploadInterruptedError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "UploadInterruptedError";
    }
}

export interface UploadXhrRequest {
    url: string;
    headers: Record<string, string>;
    body: XMLHttpRequestBodyInit;
    onProgress?: (progress: { loaded: number; total: number }) => void;
    signal?: AbortSignal;
}

export interface UploadXhrDeps {
    createXhr?: () => XMLHttpRequest;
    now?: () => number;
    setTimeout?: (run: () => void, ms: number) => unknown;
    clearTimeout?: (timer: unknown) => void;
}

export interface UploadXhrResponse {
    status: number;
    body: string;
    xhr: XMLHttpRequest;
}

/** POST `req.body`. Resolves for every HTTP status; rejects with an
 *  UploadInterruptedError, or an AbortError when `req.signal` aborts. */
export function uploadXhr(
    req: UploadXhrRequest,
    deps: UploadXhrDeps = {},
): Promise<UploadXhrResponse> {
    const { signal } = req;
    const {
        createXhr = () => new XMLHttpRequest(),
        now = () => Date.now(),
        setTimeout: startTimer = (run, ms) => setTimeout(run, ms),
        clearTimeout: stopTimer = (timer) =>
            clearTimeout(timer as ReturnType<typeof setTimeout>),
    } = deps;
    if (signal?.aborted) return Promise.reject(abortError());

    return new Promise((resolve, reject) => {
        const xhr = createXhr();
        let timer: unknown;
        let loaded = 0;
        let allSent = false;

        const cleanUp = () => {
            stopTimer(timer);
            signal?.removeEventListener("abort", onAbort);
        };
        const fail = (error: Error) => {
            cleanUp();
            reject(error);
        };
        const onAbort = () => {
            fail(abortError());
            xhr.abort();
        };
        const startWait = (ms: number, mayRetry = true) => {
            stopTimer(timer);
            const due = now() + ms;
            timer = startTimer(() => {
                if (mayRetry && now() - due > SLEPT_MS) {
                    startWait(ms, false);
                    return;
                }
                fail(
                    new UploadInterruptedError(
                        allSent ? "No answer to the upload" : "Upload stalled",
                    ),
                );
                xhr.abort();
            }, ms);
        };
        const onAllSent = () => {
            if (allSent) return;
            allSent = true;
            startWait(UPLOAD_RESPONSE_MS);
        };

        xhr.upload.onprogress = (ev) => {
            if (ev.loaded > loaded) {
                loaded = ev.loaded;
                if (ev.total > 0 && loaded >= ev.total) onAllSent();
                else if (!allSent) startWait(UPLOAD_STALL_MS);
            }
            req.onProgress?.({ loaded: ev.loaded, total: ev.total });
        };
        xhr.upload.onload = onAllSent;
        xhr.onload = () => {
            cleanUp();
            resolve({ status: xhr.status, body: xhr.responseText, xhr });
        };
        xhr.onerror = () =>
            fail(new UploadInterruptedError("Connection failed"));
        // After our own abort this changes nothing: the promise is settled.
        xhr.onabort = () => fail(new UploadInterruptedError("Request ended"));

        xhr.open("POST", req.url);
        for (const [name, value] of Object.entries(req.headers)) {
            xhr.setRequestHeader(name, value);
        }
        xhr.send(req.body);
        signal?.addEventListener("abort", onAbort);
        startWait(UPLOAD_STALL_MS);
    });
}

function abortError(): DOMException {
    return new DOMException("Aborted", "AbortError");
}
