// Opening an account's rust-crypto store with NO app running, for the hidden
// push page (pushDecryptHeadless.ts decrypts with it, pushReplyHeadless.ts
// sends with it). The caller must already hold the store's Web Lock
// exclusively: two OlmMachines on one store corrupt it.
//
// Part of the push page bundle (scripts/build-push-decrypt.mjs): no app
// imports beyond these small storage helpers.

import {
    DeviceId,
    OlmMachine,
    StoreHandle,
    UserId,
} from "@matrix-org/matrix-sdk-crypto-wasm";
import { getCryptoDbName } from "./utils/cryptoStore";
import { cryptoStoreExists } from "./utils/cryptoStoreExists";
import { cryptoDbNames } from "./utils/pendingCryptoWipe";
import {
    flushMirror,
    installIdbMirrorHook,
    restoreMissingDatabases,
    startMirroring,
} from "./idbMirror";
import { vaultAvailable } from "./nativeVault";

/** Bound on the vault flush, so a slow vault never delays the notification. */
const VAULT_FLUSH_TIMEOUT_MS = 3000;

/** Flush pending store writes to the native vault, giving up after a bound. */
async function flushVaultBounded(): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        await Promise.race([
            flushMirror(),
            new Promise<void>((resolve) => {
                timer = setTimeout(resolve, VAULT_FLUSH_TIMEOUT_MS);
            }),
        ]);
    } finally {
        if (timer !== undefined) clearTimeout(timer);
    }
}

/**
 * Open the store, run `fn` with its OlmMachine, and close it again. Null
 * (without calling `fn`) when the account has no crypto store on this device.
 */
export async function withHeadlessMachine<T>(
    userId: string,
    deviceId: string,
    trace: (stage: string, err?: unknown) => void,
    fn: (machine: OlmMachine) => Promise<T | null>,
): Promise<T | null> {
    const prefix = getCryptoDbName(userId, deviceId);
    const mirrorNames = cryptoDbNames(prefix);
    // Restore BEFORE opening: opening a missing store creates an empty one,
    // which the app could then never recover from. Never throws.
    installIdbMirrorHook();
    try {
        await restoreMissingDatabases(mirrorNames);
    } catch (e) {
        trace("vault restore", e);
    }
    if (!(await cryptoStoreExists(prefix))) {
        trace("crypto store missing, skipping");
        return null;
    }
    const store = await StoreHandle.open(prefix, undefined);
    startMirroring(mirrorNames, { verify: false });
    let machine: OlmMachine | null = null;
    try {
        machine = await OlmMachine.initFromStore(
            new UserId(userId),
            new DeviceId(deviceId),
            store,
        );
        trace("store open");
        return await fn(machine);
    } finally {
        try {
            machine?.close();
        } catch {
            /* already closed */
        }
        try {
            store.free();
        } catch {
            /* already freed */
        }
        // Every exit after the open, errors included, writes what changed
        // before the page reports its result.
        if (vaultAvailable()) await flushVaultBounded();
    }
}
