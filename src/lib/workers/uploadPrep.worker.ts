/// <reference lib="webworker" />
/**
 * Prepares a file for its upload, off the page's thread: each of these reads or
 * draws a whole photo, which is long enough to stop the page from scrolling and
 * animating. Driven by $lib/utils/uploadPrep.ts.
 */
import { encodeStillThumbnail } from "$lib/utils/stillThumbnail";
import { stripLocationMetadata } from "$lib/utils/stripMetadata";
import { prefixThumbnail } from "$lib/utils/thumbnailPrefix";

const jobs = { stripLocationMetadata, prefixThumbnail, encodeStillThumbnail };

type Jobs = typeof jobs;
export type JobName = keyof Jobs;
export type JobInput<J extends JobName> = Parameters<Jobs[J]>[0];
export type JobOutput<J extends JobName> = Awaited<ReturnType<Jobs[J]>>;

export interface JobRequest {
    id: number;
    job: JobName;
    input: JobInput<JobName>;
}

export type JobResponse =
    { id: number; output: JobOutput<JobName> } | { id: number; error: string };

self.onmessage = async (e: MessageEvent<JobRequest>) => {
    const { id, job, input } = e.data;
    const scope = self as DedicatedWorkerGlobalScope;
    try {
        const run = jobs[job] as (
            input: JobInput<JobName>,
        ) => Promise<JobOutput<JobName>>;
        const output = await run(input);
        scope.postMessage({ id, output } satisfies JobResponse);
    } catch (err) {
        scope.postMessage({
            id,
            error: err instanceof Error ? err.message : String(err),
        } satisfies JobResponse);
    }
};
