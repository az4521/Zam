import { describe, expect, it, vi } from "vitest";
import { splitProgress } from "./splitProgress";

describe("splitProgress", () => {
    it("passes the upload through when nothing was prepared", () => {
        const report = vi.fn();
        splitProgress(200, report).onUpload(5, 10);
        expect(report).toHaveBeenCalledWith(5, 10);
    });
    it("gives preparing the first half and the upload the second", () => {
        const report = vi.fn();
        const progress = splitProgress(200, report);
        progress.onPrepare(0.5);
        progress.onPrepare(1);
        progress.onUpload(5, 10);
        progress.onUpload(10, 10);
        expect(report.mock.calls).toEqual([
            [50, 200],
            [100, 200],
            [150, 200],
            [200, 200],
        ]);
    });
    it("clamps a fraction outside 0 to 1", () => {
        const report = vi.fn();
        const progress = splitProgress(200, report);
        progress.onPrepare(-1);
        progress.onPrepare(3);
        expect(report.mock.calls).toEqual([
            [0, 200],
            [100, 200],
        ]);
    });
});
