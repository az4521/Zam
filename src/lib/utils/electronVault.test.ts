// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";

interface Vault {
    call(method: string, argsJson: string): string;
    close(): void;
}
const { createVault } = createRequire(import.meta.url)(
    "../../../electron/vault.cjs",
) as { createVault(file: string): Vault };

describe("electron vault", () => {
    let dir: string;
    let vault: Vault;
    const call = (method: string, args: object) =>
        JSON.parse(vault.call(method, JSON.stringify(args)));
    const fill = (db: string, secret: string) => {
        call("mirrorBegin", { db, schema: "{}" });
        call("mirrorApply", {
            db,
            ops: Array.from({ length: 50 }, (_, i) => ({
                t: "put",
                s: "keys",
                k: `k${i}`,
                v: secret.repeat(30) + i,
            })),
        });
    };
    /** Every byte the vault has on disk, its write-ahead log included. */
    const onDisk = () =>
        readdirSync(dir)
            .map((name) => readFileSync(join(dir, name), "latin1"))
            .join("");

    beforeEach(() => {
        dir = mkdtempSync(join(tmpdir(), "zam-vault-"));
        vault = createVault(join(dir, "vault.sqlite"));
    });
    afterEach(() => {
        vault.close();
        rmSync(dir, { recursive: true });
    });

    it("leaves nothing of a dropped mirror in its files", () => {
        fill("gone", "FIRSTACCOUNT");
        fill("kept", "SECONDACCOUNT");
        expect(onDisk()).toContain("FIRSTACCOUNT");

        expect(call("mirrorDrop", { db: "gone" })).toEqual({});

        expect(onDisk()).not.toContain("FIRSTACCOUNT");
        expect(
            call("mirrorRead", { db: "kept", store: "keys", limit: 100 })
                .records,
        ).toHaveLength(50);
    });
});
