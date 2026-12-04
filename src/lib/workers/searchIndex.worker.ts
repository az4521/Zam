/// <reference lib="webworker" />
/**
 * Dedicated Web Worker for PPMd decompression and block-pruning search
 * scanning, so large rooms never block the UI thread. Driven by
 * $lib/utils/searchIndexWorker.ts.
 */
import type { CompactEntry } from "$lib/utils/indexBlock";
import {
    scanBlocksForSearch,
    type ScanBlockInput,
} from "$lib/utils/indexSearchScan";
import type { ParsedSearchQuery } from "$lib/utils/messageSearch";
import { initPpmd } from "$lib/utils/ppmd";

export type SearchWorkerRequest =
    | {
          kind: "scan";
          id: number;
          blocks: ScanBlockInput[];
          tail: CompactEntry[];
          redacted: string[];
          parsed: ParsedSearchQuery;
          limit: number;
      }
    | { kind: "cancel"; id: number };

export type SearchWorkerResponse =
    | { kind: "partial"; id: number; entries: CompactEntry[] }
    | { kind: "done"; id: number; entries: CompactEntry[] }
    | { kind: "error"; id: number; error: string };

const cancelled = new Set<number>();

self.onmessage = async (e: MessageEvent<SearchWorkerRequest>) => {
    const msg = e.data;
    if (msg.kind === "cancel") {
        cancelled.add(msg.id);
        return;
    }
    const { id, blocks, tail, redacted, parsed, limit } = msg;
    try {
        await initPpmd();
        if (cancelled.has(id)) {
            const done: SearchWorkerResponse = {
                kind: "done",
                id,
                entries: [],
            };
            self.postMessage(done);
            return;
        }
        const entries = await scanBlocksForSearch({
            blocks,
            tail,
            redacted,
            parsed,
            limit,
            isCancelled: () => cancelled.has(id),
            onPartial: (partial) => {
                if (cancelled.has(id)) return;
                const res: SearchWorkerResponse = {
                    kind: "partial",
                    id,
                    entries: partial,
                };
                self.postMessage(res);
            },
        });
        const res: SearchWorkerResponse = { kind: "done", id, entries };
        self.postMessage(res);
    } catch (err) {
        const res: SearchWorkerResponse = {
            kind: "error",
            id,
            error: err instanceof Error ? err.message : String(err),
        };
        self.postMessage(res);
    } finally {
        cancelled.delete(id);
    }
};
