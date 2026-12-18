export function getPwaCryptoStoreName(
    userId: string,
    deviceId: string,
): string {
    return `zam-apns-crypto:${userId}:${deviceId}`;
}

export function getPwaCryptoLockName(userId: string, deviceId: string): string {
    return `zam-apns-crypto-lock:${userId}:${deviceId}`;
}

export function pwaCryptoDbCandidates(storeName: string): string[] {
    return [
        `${storeName}::matrix-sdk-crypto`,
        `${storeName}::matrix-sdk-crypto-meta`,
        storeName,
    ];
}

export async function pwaCryptoStoreExists(
    storeName: string,
    idb?: IDBFactory | null,
): Promise<boolean> {
    const factory =
        idb === undefined
            ? typeof indexedDB !== "undefined"
                ? indexedDB
                : null
            : idb;
    if (!factory) return false;
    const candidates = pwaCryptoDbCandidates(storeName);

    if (typeof factory.databases === "function") {
        try {
            const list = await factory.databases();
            if (Array.isArray(list)) {
                const names = new Set(list.map((d) => d.name));
                const matched = candidates.find((c) => names.has(c));
                if (!matched) return false;
                return await probeExistingDb(factory, matched);
            }
        } catch {
            // Fall through to open probe.
        }
    }

    return await probeExistingDb(factory, candidates[0]);
}

function probeExistingDb(
    factory: IDBFactory,
    dbName: string,
): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
        try {
            const req = factory.open(dbName);
            req.onupgradeneeded = (e) => {
                if (e.oldVersion === 0) {
                    req.transaction?.abort();
                }
            };
            req.onsuccess = () => {
                const db = req.result;
                const hasStores = db.objectStoreNames.length > 0;
                db.close();
                resolve(hasStores);
            };
            req.onerror = () => resolve(false);
            req.onblocked = () => resolve(false);
        } catch {
            resolve(false);
        }
    });
}

export async function withExclusiveCryptoLock<T>(
    userId: string,
    deviceId: string,
    timeoutMs: number,
    fn: () => Promise<T>,
): Promise<T | null> {
    const locks = (globalThis.navigator as Navigator | undefined)?.locks;
    if (!locks) {
        return await fn();
    }
    const lockName = getPwaCryptoLockName(userId, deviceId);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await locks.request(
            lockName,
            { mode: "exclusive", signal: controller.signal },
            async () => {
                clearTimeout(timer);
                return await fn();
            },
        );
    } catch (err) {
        clearTimeout(timer);
        if (err instanceof DOMException && err.name === "AbortError") {
            return null;
        }
        throw err;
    }
}

export async function deletePwaCryptoStore(
    userId: string,
    deviceId: string,
): Promise<void> {
    if (typeof indexedDB === "undefined") return;
    const prefix = getPwaCryptoStoreName(userId, deviceId);
    const toDelete = new Set<string>(pwaCryptoDbCandidates(prefix));
    if (typeof indexedDB.databases === "function") {
        try {
            const list = await indexedDB.databases();
            for (const entry of list) {
                if (entry.name && entry.name.startsWith(prefix)) {
                    toDelete.add(entry.name);
                }
            }
        } catch {
            // ignore
        }
    }
    await Promise.all(
        Array.from(toDelete).map(
            (name) =>
                new Promise<void>((resolve) => {
                    try {
                        const req = indexedDB.deleteDatabase(name);
                        req.onsuccess = () => resolve();
                        req.onerror = () => resolve();
                        req.onblocked = () => resolve();
                    } catch {
                        resolve();
                    }
                }),
        ),
    );
}
