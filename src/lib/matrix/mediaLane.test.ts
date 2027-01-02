import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./runtime", () => ({ getClient: () => null }));

import {
    networkEstimate,
    resetNetworkEstimates,
} from "$lib/stores/networkEstimate";
import {
    fetchLaneBlob,
    recheckFileUploads,
    runFileUpload,
    runMediaRequest,
    runThumbnailUpload,
} from "./mediaLane";

/** An upload that runs until `finish` is called. */
function upload() {
    let finish!: () => void;
    const done = new Promise<void>((resolve) => (finish = resolve));
    const fn = vi.fn(() => done);
    return { fn, finish };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const attached = () => false;

describe("upload lanes", () => {
    it("runs at most three uploads of attached files at once", async () => {
        let running = 0;
        let most = 0;
        const one = async () => {
            most = Math.max(most, ++running);
            await settle();
            running--;
        };
        await Promise.all(
            Array.from({ length: 8 }, () =>
                runFileUpload(one, undefined, attached),
            ),
        );
        expect(most).toBe(3);
    });

    it("starts a waiting upload once its file is sent", async () => {
        const busy = [upload(), upload(), upload()];
        const runs = busy.map((u) => runFileUpload(u.fn, undefined, attached));
        const fourth = upload();
        let sent = false;
        runs.push(runFileUpload(fourth.fn, undefined, () => sent));
        await settle();
        expect(fourth.fn).not.toHaveBeenCalled();

        sent = true;
        recheckFileUploads();
        await settle();
        expect(fourth.fn).toHaveBeenCalledOnce();

        for (const u of [...busy, fourth]) u.finish();
        await Promise.all(runs);
    });

    it("does not hold a thumbnail behind the files", async () => {
        const busy = [upload(), upload(), upload()];
        const runs = busy.map((u) => runFileUpload(u.fn, undefined, attached));
        const thumbnail = upload();
        runs.push(runThumbnailUpload(thumbnail.fn));
        await settle();
        expect(thumbnail.fn).toHaveBeenCalledOnce();

        for (const u of [...busy, thumbnail]) u.finish();
        await Promise.all(runs);
    });
});

describe("timing of downloads", () => {
    const HS = "https://hs.example";
    const noted = () => networkEstimate(HS, "down");

    /** A server that answers after 30 ms, once `body` lets it. */
    const answer =
        (status = 200, body: Promise<void> = Promise.resolve()) =>
        async () => {
            await new Promise((resolve) => setTimeout(resolve, 30));
            const res = new Response(null, { status });
            res.blob = async () => {
                await body;
                return new Blob([new Uint8Array(100_000)]);
            };
            return res;
        };
    const load = (path: string, fetchFn: typeof fetch) =>
        fetchLaneBlob(`${HS}/${path}`, {}, undefined, fetchFn);

    beforeEach(resetNetworkEstimates);

    it("notes a download that ran alone", async () => {
        const { raw } = await load("a", answer());
        expect(raw?.size).toBe(100_000);
        expect(noted()?.bps).toBeGreaterThan(0);
        expect(noted()?.firstByteMs).toBeGreaterThanOrEqual(20);
    });

    it("does not note two downloads that overlap", async () => {
        await Promise.all([load("a", answer()), load("b", answer())]);
        expect(noted()).toBeNull();
    });

    it("does not note a download that another request joined", async () => {
        let finish!: () => void;
        const body = new Promise<void>((resolve) => (finish = resolve));
        const first = load("a", answer(200, body));
        await settle();
        // Any kind of media request shares the line, not only this one.
        await runMediaRequest(`${HS}/b`, async () => {});
        finish();
        await first;
        expect(noted()).toBeNull();
    });

    it("does not note a failed download", async () => {
        const { raw } = await load("a", answer(404));
        expect(raw).toBeNull();
        expect(noted()).toBeNull();
    });
});
