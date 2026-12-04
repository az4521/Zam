/**
 * Runs block-pruning search scanning in $lib/workers/searchIndex.worker.ts so
 * PPMd decompression stays off the UI thread. Falls back cleanly to
 * in-process scanning when Web Workers are unavailable (e.g. jsdom/Vitest) or
 * fail to spawn.
 */
import type { CompactEntry } from "./indexBlock";
import { scanBlocksForSearch, type ScanBlockInput } from "./indexSearchScan";
import type { ParsedSearchQuery } from "./messageSearch";
import type {
    SearchWorkerRequest,
    SearchWorkerResponse,
} from "$lib/workers/searchIndex.worker";

interface PendingJob {
    resolve: (entries: CompactEntry[]) => void;
    reject: (err: Error) => void;
    onPartial?: (entries: CompactEntry[]) => void;
    cleanup: () => void;
}

let worker: Worker | null = null;
let workerUnavailable = false;
let nextId = 0;
const waiting = new Map<number, PendingJob>();

function getWorker(): Worker | null {
    if (workerUnavailable || typeof Worker === "undefined") return null;
    if (worker) return worker;
    try {
        worker = new Worker(
            new URL("../workers/searchIndex.worker.ts", import.meta.url),
            { type: "module" },
        );
    } catch {
        workerUnavailable = true;
        return null;
    }
    worker.onmessage = (e: MessageEvent<SearchWorkerResponse>) => {
        const msg = e.data;
        const job = waiting.get(msg.id);
        if (!job) return;
        if (msg.kind === "partial") {
            job.onPartial?.(msg.entries);
            return;
        }
        waiting.delete(msg.id);
        job.cleanup();
        if (msg.kind === "done") job.resolve(msg.entries);
        else job.reject(new Error(msg.error));
    };
    worker.onerror = () => {
        for (const job of waiting.values()) {
            job.cleanup();
            job.reject(new Error("Search index worker failed"));
        }
        waiting.clear();
        worker?.terminate();
        worker = null;
    };
    return worker;
}

export interface ScanIndexRequest {
    blocks: ScanBlockInput[];
    tail: CompactEntry[];
    redacted: readonly string[];
    parsed: ParsedSearchQuery;
    limit?: number;
    onPartial?: (entries: CompactEntry[]) => void;
    signal?: AbortSignal;
}

/**
 * Scan a room's index blocks + tail for matches, running in a Web Worker when
 * available and falling back to in-process execution otherwise.
 */
export async function scanIndexInWorker(
    req: ScanIndexRequest,
): Promise<CompactEntry[]> {
    if (req.signal?.aborted) return [];
    const limit = req.limit ?? 500;
    const w = getWorker();
    if (!w) {
        return scanBlocksForSearch({
            blocks: req.blocks,
            tail: req.tail,
            redacted: req.redacted,
            parsed: req.parsed,
            limit,
            onPartial: req.onPartial,
            isCancelled: () => !!req.signal?.aborted,
        });
    }

    const id = nextId++;
    const payload: SearchWorkerRequest = {
        kind: "scan",
        id,
        blocks: req.blocks,
        tail: req.tail,
        redacted: [...req.redacted],
        parsed: req.parsed,
        limit,
    };

    try {
        return await new Promise<CompactEntry[]>((resolve, reject) => {
            const onAbort = () => {
                if (!waiting.delete(id)) return;
                cleanup();
                try {
                    const cancel: SearchWorkerRequest = { kind: "cancel", id };
                    w.postMessage(cancel);
                } catch {
                    // Worker already terminated.
                }
                resolve([]);
            };
            const cleanup = () => {
                req.signal?.removeEventListener("abort", onAbort);
            };
            waiting.set(id, {
                resolve,
                reject,
                onPartial: req.onPartial,
                cleanup,
            });
            req.signal?.addEventListener("abort", onAbort, { once: true });
            w.postMessage(payload);
        });
    } catch {
        if (req.signal?.aborted) return [];
        // If the worker crashed, mark unavailable or fall back cleanly so search
        // still returns results.
        return scanBlocksForSearch({
            blocks: req.blocks,
            tail: req.tail,
            redacted: req.redacted,
            parsed: req.parsed,
            limit,
            onPartial: req.onPartial,
            isCancelled: () => !!req.signal?.aborted,
        });
    }
}
