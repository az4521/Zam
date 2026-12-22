import { describe, it, expect, vi } from "vitest";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { isMeteredNetwork } = require(
    join(
        dirname(fileURLToPath(import.meta.url)),
        "../../../electron/meteredNetwork.cjs",
    ),
);

const noPortal = () => Promise.reject(new Error("no portal"));

describe("isMeteredNetwork", () => {
    it.each([
        ["Fixed\r\n", true],
        ["Variable\r\n", true],
        ["Unrestricted\r\n", false],
        ["Unknown\r\n", false],
        ["", false],
    ])("reads the Windows connection cost %j", async (out, metered) => {
        const run = async () => out;
        expect(await isMeteredNetwork({ platform: "win32", run })).toBe(
            metered,
        );
    });

    it("trusts the portal on Linux without asking NetworkManager", async () => {
        const run = vi.fn();
        const portal = async () => true;
        expect(await isMeteredNetwork({ platform: "linux", run, portal })).toBe(
            true,
        );
        expect(run).not.toHaveBeenCalled();
    });

    it.each([
        ["u 1\n", true],
        ["u 3\n", true],
        ["u 0\n", false],
        ["u 2\n", false],
        ["u 4\n", false],
    ])("falls back to NetworkManager: %j", async (out, metered) => {
        const run = async () => out;
        expect(
            await isMeteredNetwork({
                platform: "linux",
                run,
                portal: noPortal,
            }),
        ).toBe(metered);
    });

    it("counts as unmetered when nothing can tell", async () => {
        const run = () => Promise.reject(new Error("ENOENT"));
        for (const platform of ["win32", "linux", "darwin"])
            expect(
                await isMeteredNetwork({ platform, run, portal: noPortal }),
            ).toBe(false);
    });
});
