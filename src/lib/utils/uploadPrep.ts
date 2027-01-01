/**
 * Runs the slow steps of preparing an upload in a worker
 * (workers/uploadPrep.worker.ts), so that attaching a photo does not hold up
 * the page.
 */
import type {
    JobInput,
    JobName,
    JobOutput,
    JobRequest,
    JobResponse,
} from "$lib/workers/uploadPrep.worker";

let worker: Worker | null = null;
let nextId = 0;
const waiting = new Map<
    number,
    { resolve: (output: never) => void; reject: (err: Error) => void }
>();

function getWorker(): Worker {
    if (worker) return worker;
    worker = new Worker(
        new URL("../workers/uploadPrep.worker.ts", import.meta.url),
        { type: "module" },
    );
    worker.onmessage = (e: MessageEvent<JobResponse>) => {
        const job = waiting.get(e.data.id);
        if (!job) return;
        waiting.delete(e.data.id);
        if ("error" in e.data) job.reject(new Error(e.data.error));
        else job.resolve(e.data.output as never);
    };
    worker.onerror = () => {
        // A failed load shouldn't poison every later attempt.
        for (const job of waiting.values()) {
            job.reject(new Error("upload worker failed"));
        }
        waiting.clear();
        worker?.terminate();
        worker = null;
    };
    return worker;
}

/** Run one job in the worker. `transfer` is moved there and gone here. */
export function runInUploadWorker<J extends JobName>(
    job: J,
    input: JobInput<J>,
    transfer: Transferable[] = [],
): Promise<JobOutput<J>> {
    return new Promise((resolve, reject) => {
        const id = nextId++;
        const request: JobRequest = { id, job, input };
        getWorker().postMessage(request, transfer);
        waiting.set(id, { resolve, reject });
    });
}

/** Like `runInUploadWorker`, but does the work here when the worker cannot. */
export async function runOffThread<
    J extends "stripLocationMetadata" | "prefixThumbnail",
>(
    job: J,
    input: JobInput<J>,
    runHere: (input: JobInput<J>) => Promise<JobOutput<J>>,
): Promise<JobOutput<J>> {
    if (typeof Worker === "undefined") return runHere(input);
    try {
        return await runInUploadWorker(job, input);
    } catch (err) {
        console.warn(`[zam] ${job} failed in the worker`, err);
        return runHere(input);
    }
}
