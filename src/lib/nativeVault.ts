// Typed wrappers around the native vault's generic call(method, argsJson)
// (contract: scratchpad vault-contract.md). The vault is an app-private SQLite
// database outside Chromium storage, so it survives Chromium deleting its own
// localStorage or IndexedDB after write errors on a full disk.
//
// This module is also bundled into the hidden Android push page
// (pushDecryptHeadless.ts), so it must not import any app store.

import { Capacitor, registerPlugin } from "@capacitor/core";
import { isMobileNative } from "./utils/mobileNative";

/** One transport call: JSON args in, JSON result (or {"error"}) out. */
export type VaultCall = (method: string, argsJson: string) => Promise<string>;

export type MirrorOp =
    | { t: "put"; s: string; k: string; v: string }
    | { t: "del"; s: string; k: string }
    | { t: "clear"; s: string };

export interface MirrorInfo {
    exists: boolean;
    complete: boolean;
    schema: string | null;
    count: number;
}

export interface MirrorRecord {
    k: string;
    v: string;
}

export interface MirrorPage {
    records: MirrorRecord[];
    next: string | null;
}

export interface MirrorListEntry {
    db: string;
    complete: boolean;
}

/** Electron preload bridge (electron/preload.cjs). */
interface DesktopVaultBridge {
    vaultCall?: (method: string, argsJson: string) => Promise<string>;
}

/** Android hidden push WebView's synchronous JavascriptInterface. */
interface ZamVaultBridge {
    call: (method: string, argsJson: string) => string;
}

/** Capacitor plugin surface of the main Android app's NativeVault plugin. */
interface NativeVaultPlugin {
    call(o: { method: string; args: string }): Promise<{ result: string }>;
}

let testBackend: VaultCall | null = null;

/** Replace the backend (tests only). Pass null to restore detection. */
export function setVaultBackendForTests(fn: VaultCall | null): void {
    testBackend = fn;
}

// registerPlugin throws if the same plugin is registered twice, so the
// Android plugin proxy is created once, on first use.
let androidPlugin: NativeVaultPlugin | null = null;

/**
 * Pick the transport for this context. The hidden push page's ZamVault wins
 * when it is defined; the other bindings are mutually exclusive by platform.
 */
function resolveBackend(): VaultCall | null {
    if (testBackend) return testBackend;

    const zam = (globalThis as { ZamVault?: ZamVaultBridge }).ZamVault;
    if (zam && typeof zam.call === "function") {
        return async (method, argsJson) => zam.call(method, argsJson);
    }

    const desktop = (
        globalThis as { window?: { desktop?: DesktopVaultBridge } }
    ).window?.desktop;
    if (desktop && typeof desktop.vaultCall === "function") {
        const vaultCall = desktop.vaultCall;
        return (method, argsJson) => vaultCall.call(desktop, method, argsJson);
    }

    if (Capacitor.isNativePlatform() && isMobileNative()) {
        if (!androidPlugin) {
            androidPlugin = registerPlugin<NativeVaultPlugin>("NativeVault");
        }
        const plugin = androidPlugin;
        return async (method, argsJson) =>
            (await plugin.call({ method, args: argsJson })).result;
    }

    return null;
}

/** True when some native vault binding is reachable from this context. */
export function vaultAvailable(): boolean {
    return resolveBackend() !== null;
}

async function call(
    method: string,
    args: object,
): Promise<Record<string, unknown>> {
    const backend = resolveBackend();
    if (!backend) throw new Error("native vault is not available");
    const text = await backend(method, JSON.stringify(args));
    let parsed: unknown;
    try {
        parsed = JSON.parse(text);
    } catch {
        throw new Error(`native vault ${method}: malformed result`);
    }
    if (parsed === null || typeof parsed !== "object") {
        throw new Error(`native vault ${method}: malformed result`);
    }
    const obj = parsed as Record<string, unknown>;
    if ("error" in obj) throw new Error(String(obj.error));
    return obj;
}

/** Read a kv entry. Values are opaque strings; callers encode them. */
export async function kvGet(key: string): Promise<string | null> {
    const r = await call("kvGet", { key });
    return (r.value as string | null) ?? null;
}

export async function kvSet(key: string, value: string): Promise<void> {
    await call("kvSet", { key, value });
}

export async function kvDelete(key: string): Promise<void> {
    await call("kvDelete", { key });
}

export async function mirrorInfo(db: string): Promise<MirrorInfo> {
    const r = await call("mirrorInfo", { db });
    return {
        exists: r.exists === true,
        complete: r.complete === true,
        schema: (r.schema as string | null) ?? null,
        count: typeof r.count === "number" ? r.count : 0,
    };
}

/** Start a full dump: clears the db's records and marks it incomplete. */
export async function mirrorBegin(db: string, schema: string): Promise<void> {
    await call("mirrorBegin", { db, schema });
}

/** Update the stored schema without touching records or the complete flag. */
export async function mirrorSetSchema(
    db: string,
    schema: string,
): Promise<void> {
    await call("mirrorSetSchema", { db, schema });
}

/** Apply ops in order in one native transaction (all or nothing). */
export async function mirrorApply(
    db: string,
    ops: MirrorOp[],
): Promise<number> {
    const r = await call("mirrorApply", { db, ops });
    return typeof r.applied === "number" ? r.applied : 0;
}

export async function mirrorComplete(db: string): Promise<void> {
    await call("mirrorComplete", { db });
}

/** One page of records with key > after (all when after is null). */
export async function mirrorRead(
    db: string,
    store: string,
    after: string | null,
    limit: number,
): Promise<MirrorPage> {
    const r = await call("mirrorRead", { db, store, after, limit });
    return {
        records: (r.records as MirrorRecord[] | undefined) ?? [],
        next: (r.next as string | null | undefined) ?? null,
    };
}

export async function mirrorDrop(db: string): Promise<void> {
    await call("mirrorDrop", { db });
}

export async function mirrorList(): Promise<MirrorListEntry[]> {
    const r = await call("mirrorList", {});
    return (r.dbs as MirrorListEntry[] | undefined) ?? [];
}
