import { describe, expect, it, vi } from "vitest";

vi.mock("./runtime", () => ({ getClient: () => null }));

import {
    recheckFileUploads,
    runFileUpload,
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
