/**
 * iPhone builds that get Apple push (iosApns.ts): hand the message keys to the
 * notification extension.
 *
 * The extension can't open this page's crypto store, so without them every
 * encrypted message shows as "Encrypted message". Native keeps them encrypted
 * (ios/App/Shared/PushDecrypt.swift) and only reads with them.
 *
 * Handed over: the keys of conversations seen this session, each new key as it
 * arrives, and the key to the server-side backup, for messages whose key
 * reached another device but not this one yet.
 */
import { registerPlugin } from "@capacitor/core";
import type { MatrixClient } from "matrix-js-sdk";
import { CryptoEvent } from "matrix-js-sdk/lib/crypto-api";
import { isIos } from "$lib/utils/mobileNative";
import { IOS_APNS_EVENT, iosApnsAvailable } from "$lib/iosApns";

interface PushKeysPlugin {
    save(options: {
        userId: string;
        keys?: { room: string; session: string; key: string }[];
        /** Null: there is no usable backup any more. */
        backup?: { version: string; privateKey: string } | null;
    }): Promise<void>;
    clear(): Promise<void>;
}

let plugin: PushKeysPlugin | null = null;
const pushKeys = () => (plugin ??= registerPlugin<PushKeysPlugin>("PushKeys"));

// Whether this build gets APNs pushes is only known once push has registered,
// which can be after this starts: it is asked each time, and the keys wait
// until the answer comes (IOS_APNS_EVENT).
const enabled = () => iosApnsAvailable();

/** RustCrypto internals, as keyBackfill.ts uses them. */
interface Engine {
    olmMachine?: {
        exportRoomKeys(
            predicate: (session: { sessionId: string }) => boolean,
        ): Promise<string>;
    };
    onRoomKeysUpdated?: (keys: { sessionId: string }[]) => Promise<void>;
}

interface ExportedKey {
    room_id?: unknown;
    session_id?: unknown;
    session_key?: unknown;
}

export function toPushKeys(
    exported: readonly ExportedKey[],
): { room: string; session: string; key: string }[] {
    return exported.flatMap((k) =>
        typeof k.room_id === "string" &&
        typeof k.session_id === "string" &&
        typeof k.session_key === "string"
            ? [{ room: k.room_id, session: k.session_id, key: k.session_key }]
            : [],
    );
}

function toBase64(bytes: Uint8Array): string {
    let s = "";
    for (const b of bytes) s += String.fromCharCode(b);
    return btoa(s);
}

/** Start handing keys over for `client`. Returns the teardown. */
export function attachPushKeys(client: MatrixClient): () => void {
    if (!isIos()) return () => {};
    const userId = client.getUserId();
    const crypto = client.getCrypto();
    if (!userId || !crypto) return () => {};
    const engine = crypto as unknown as Engine;

    const wanted = new Set<string>();
    /** Handed over this session; the timelines need not send them again. */
    const handed = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;
    const hidden = () => document.visibilityState === "hidden";

    // The export reads the whole key store in one IndexedDB transaction, and
    // WebKit ends those when iOS suspends the app. So it only runs while Zam
    // is on screen, and what failed is tried again.
    const flush = async () => {
        timer = null;
        if (
            stopped ||
            wanted.size === 0 ||
            !engine.olmMachine ||
            hidden() ||
            !enabled()
        )
            return;
        const now = new Set(wanted);
        wanted.clear();
        try {
            const keys = toPushKeys(
                JSON.parse(
                    await engine.olmMachine.exportRoomKeys((s) =>
                        now.has(s.sessionId),
                    ),
                ) as ExportedKey[],
            );
            if (keys.length > 0) await pushKeys().save({ userId, keys });
            for (const id of now) handed.add(id);
        } catch (e) {
            console.warn("[push-keys] couldn't hand keys over", e);
            for (const id of now) wanted.add(id);
            timer ??= setTimeout(() => void flush(), 5000);
        }
    };
    const want = (sessionIds: Iterable<string>, delay = 300) => {
        for (const id of sessionIds) wanted.add(id);
        if (wanted.size > 0) timer ??= setTimeout(() => void flush(), delay);
    };

    // The SDK takes one listener for new keys and it is this method.
    const original = engine.onRoomKeysUpdated;
    if (original) {
        engine.onRoomKeysUpdated = (keys) => {
            want(keys.map((k) => k.sessionId));
            return original.call(engine, keys);
        };
    }

    const seen = () => {
        const ids = new Set<string>();
        for (const room of client.getRooms())
            for (const event of room.getLiveTimeline().getEvents()) {
                const id = event.isEncrypted()
                    ? event.getWireContent().session_id
                    : null;
                if (typeof id === "string" && !handed.has(id)) ids.add(id);
            }
        want(ids);
    };

    const backup = async () => {
        if (!enabled()) return;
        try {
            const [version, key] = await Promise.all([
                crypto.getActiveSessionBackupVersion(),
                crypto.getSessionBackupPrivateKey(),
            ]);
            if (stopped) return;
            await pushKeys().save({
                userId,
                backup:
                    version && key
                        ? { version, privateKey: toBase64(key) }
                        : null,
            });
        } catch (e) {
            console.warn("[push-keys] couldn't hand the backup key over", e);
        }
    };
    const onBackup = () => void backup();
    client.on(CryptoEvent.KeyBackupStatus as never, onBackup as never);
    client.on(
        CryptoEvent.KeyBackupDecryptionKeyCached as never,
        onBackup as never,
    );

    // Once the first sync has filled the timelines, and again whenever the
    // app comes back (it may have been put away mid-export).
    const start = setTimeout(() => {
        seen();
        void backup();
    }, 8000);
    const onShow = () => {
        if (!hidden()) want(wanted, 1000);
    };
    document.addEventListener("visibilitychange", onShow);
    // Push registered after the start above: hand over what waited.
    const onApns = () => {
        seen();
        want(wanted, 0);
        void backup();
    };
    window.addEventListener(IOS_APNS_EVENT, onApns);

    return () => {
        stopped = true;
        clearTimeout(start);
        if (timer) clearTimeout(timer);
        if (original) engine.onRoomKeysUpdated = original;
        client.off(CryptoEvent.KeyBackupStatus as never, onBackup as never);
        client.off(
            CryptoEvent.KeyBackupDecryptionKeyCached as never,
            onBackup as never,
        );
        document.removeEventListener("visibilitychange", onShow);
        window.removeEventListener(IOS_APNS_EVENT, onApns);
    };
}

/** Signing out. */
export async function clearPushKeys(): Promise<void> {
    if (!isIos()) return;
    await pushKeys()
        .clear()
        .catch(() => {});
}
