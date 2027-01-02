import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    UPLOAD_RESPONSE_MS,
    UPLOAD_STALL_MS,
    UploadInterruptedError,
    uploadXhr,
} from "./uploadXhr";

class FakeXhr {
    upload: {
        onprogress?: (ev: { loaded: number; total: number }) => void;
        onload?: () => void;
    } = {};
    onload?: () => void;
    onerror?: () => void;
    onabort?: () => void;
    status = 0;
    responseText = "";
    opened: string[] = [];
    headers: Record<string, string> = {};
    sent: unknown = undefined;
    // As in a browser: abort() of a running request fires `abort`.
    abort = vi.fn(() => this.onabort?.());

    open(method: string, url: string) {
        this.opened = [method, url];
    }
    setRequestHeader(name: string, value: string) {
        this.headers[name] = value;
    }
    send(body: unknown) {
        this.sent = body;
    }
    progress(loaded: number, total = 100) {
        this.upload.onprogress?.({ loaded, total });
    }
    respond(status: number, body: string) {
        this.status = status;
        this.responseText = body;
        this.onload?.();
    }
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;

function start(extra: Partial<Parameters<typeof uploadXhr>[0]> = {}) {
    const xhr = new FakeXhr();
    const promise = uploadXhr(
        {
            url: "https://hs.example/upload",
            headers: { "Content-Type": "text/plain" },
            body: new Blob(["x"]),
            ...extra,
        },
        { createXhr: () => xhr as unknown as XMLHttpRequest },
    );
    const outcome = { state: "pending", error: undefined as unknown };
    promise.then(
        () => (outcome.state = "resolved"),
        (error) => {
            outcome.state = "rejected";
            outcome.error = error;
        },
    );
    return { xhr, promise, outcome };
}

/** The machine sleeps: the clock moves on, the timers do not. */
function sleepMachine(ms: number) {
    vi.setSystemTime(Date.now() + ms);
}

beforeEach(() => {
    vi.useFakeTimers();
});
afterEach(() => {
    vi.useRealTimers();
});

describe("uploadXhr", () => {
    it("posts the body with its headers and resolves for any status", async () => {
        const onProgress = vi.fn();
        const { xhr, promise } = start({ onProgress });
        expect(xhr.opened).toEqual(["POST", "https://hs.example/upload"]);
        expect(xhr.headers).toEqual({ "Content-Type": "text/plain" });
        expect(xhr.sent).toBeInstanceOf(Blob);
        xhr.progress(40);
        expect(onProgress).toHaveBeenCalledWith({ loaded: 40, total: 100 });
        xhr.respond(413, "too large");
        await expect(promise).resolves.toEqual({
            status: 413,
            body: "too large",
            xhr,
        });
        expect(vi.getTimerCount()).toBe(0);
    });

    it("keeps going while progress arrives within the stall limit", async () => {
        const { xhr, outcome } = start();
        await vi.advanceTimersByTimeAsync(59 * SECOND);
        xhr.progress(10);
        await vi.advanceTimersByTimeAsync(59 * SECOND);
        expect(outcome.state).toBe("pending");
        await vi.advanceTimersByTimeAsync(SECOND);
        expect(outcome.error).toBeInstanceOf(UploadInterruptedError);
        expect(xhr.abort).toHaveBeenCalledTimes(1);
    });

    it("fails after the stall limit without any progress", async () => {
        const { outcome } = start();
        await vi.advanceTimersByTimeAsync(UPLOAD_STALL_MS - 1);
        expect(outcome.state).toBe("pending");
        await vi.advanceTimersByTimeAsync(1);
        expect(outcome.error).toBeInstanceOf(UploadInterruptedError);
    });

    it("does not count an event that sent nothing new as progress", async () => {
        const { xhr, outcome } = start();
        xhr.progress(10);
        await vi.advanceTimersByTimeAsync(30 * SECOND);
        xhr.progress(10);
        await vi.advanceTimersByTimeAsync(30 * SECOND);
        expect(outcome.error).toBeInstanceOf(UploadInterruptedError);
    });

    it.each([
        ["the last progress event", (xhr: FakeXhr) => xhr.progress(100)],
        ["the upload's load event", (xhr: FakeXhr) => xhr.upload.onload?.()],
    ])("waits for a slow answer after %s", async (_name, finish) => {
        const { xhr, promise } = start();
        finish(xhr);
        await vi.advanceTimersByTimeAsync(9 * MINUTE);
        xhr.respond(200, "{}");
        await expect(promise).resolves.toMatchObject({ status: 200 });
    });

    it("gives up when the answer never comes", async () => {
        const { xhr, outcome } = start();
        xhr.progress(100);
        await vi.advanceTimersByTimeAsync(5 * MINUTE);
        // The load event that follows does not start the wait over.
        xhr.upload.onload?.();
        await vi.advanceTimersByTimeAsync(5 * MINUTE - 1);
        expect(outcome.state).toBe("pending");
        await vi.advanceTimersByTimeAsync(1);
        expect(outcome.error).toBeInstanceOf(UploadInterruptedError);
    });

    it("keeps the stall limit while the total size is unknown", async () => {
        const { xhr, outcome } = start();
        xhr.progress(10, 0);
        await vi.advanceTimersByTimeAsync(UPLOAD_STALL_MS);
        expect(outcome.error).toBeInstanceOf(UploadInterruptedError);
    });

    it("fails on a network error", async () => {
        const { xhr, promise } = start();
        xhr.onerror?.();
        await expect(promise).rejects.toBeInstanceOf(UploadInterruptedError);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("aborts through the signal", async () => {
        const controller = new AbortController();
        const removed = vi.spyOn(controller.signal, "removeEventListener");
        const { xhr, promise } = start({ signal: controller.signal });
        controller.abort();
        await expect(promise).rejects.toMatchObject({ name: "AbortError" });
        expect(xhr.abort).toHaveBeenCalledTimes(1);
        expect(vi.getTimerCount()).toBe(0);
        expect(removed).toHaveBeenCalledWith("abort", expect.any(Function));
    });

    it("sends nothing when the signal was aborted before", async () => {
        const controller = new AbortController();
        controller.abort();
        const { xhr, promise } = start({ signal: controller.signal });
        await expect(promise).rejects.toMatchObject({ name: "AbortError" });
        expect(xhr.opened).toEqual([]);
    });

    it("lets go of the signal after an answer", async () => {
        const controller = new AbortController();
        const { xhr, promise } = start({ signal: controller.signal });
        xhr.respond(200, "{}");
        await promise;
        controller.abort();
        expect(xhr.abort).not.toHaveBeenCalled();
    });

    it("gives a machine that slept one more try", async () => {
        const { xhr, outcome } = start();
        sleepMachine(60 * MINUTE);
        await vi.advanceTimersByTimeAsync(UPLOAD_STALL_MS);
        expect(outcome.state).toBe("pending");
        expect(xhr.abort).not.toHaveBeenCalled();
        sleepMachine(60 * MINUTE);
        await vi.advanceTimersByTimeAsync(UPLOAD_STALL_MS);
        expect(outcome.error).toBeInstanceOf(UploadInterruptedError);
    });

    it("gives the wait for the answer its own extra try", async () => {
        const { xhr, outcome } = start();
        sleepMachine(60 * MINUTE);
        await vi.advanceTimersByTimeAsync(UPLOAD_STALL_MS);
        xhr.progress(100);
        sleepMachine(60 * MINUTE);
        await vi.advanceTimersByTimeAsync(UPLOAD_RESPONSE_MS);
        expect(outcome.state).toBe("pending");
        await vi.advanceTimersByTimeAsync(UPLOAD_RESPONSE_MS);
        expect(outcome.error).toBeInstanceOf(UploadInterruptedError);
    });
});
