// In-memory implementation of the native vault contract (scratchpad
// vault-contract.md), used by tests in place of the SQLite-backed native side.
// It mirrors the contract's ordering, pagination, error and all-or-nothing
// rules; it is not persistent.

import type { VaultCall } from "./nativeVault";

interface DbEntry {
    schema: string;
    complete: boolean;
}

function compareKeys(a: string, b: string): number {
    // Plain JS string comparison, as the contract specifies for mirrorRead.
    if (a < b) return -1;
    if (a > b) return 1;
    return 0;
}

export function createMemoryVault(): VaultCall {
    const kv = new Map<string, string>();
    const dbs = new Map<string, DbEntry>();
    // db -> store -> encoded key -> encoded value
    const records = new Map<string, Map<string, Map<string, string>>>();

    const storesOf = (db: string): Map<string, Map<string, string>> => {
        let stores = records.get(db);
        if (!stores) {
            stores = new Map();
            records.set(db, stores);
        }
        return stores;
    };

    const countOf = (db: string): number => {
        let n = 0;
        const stores = records.get(db);
        if (stores) {
            for (const rows of stores.values()) n += rows.size;
        }
        return n;
    };

    const clearDb = (db: string): void => {
        records.delete(db);
    };

    const str = (args: Record<string, unknown>, name: string): string => {
        const v = args[name];
        if (typeof v !== "string") {
            throw new Error(`${name} must be a string`);
        }
        return v;
    };

    type Op = { t: string; s: string; k?: string; v?: string };

    // Validate every op before applying any, so a bad op leaves the vault
    // untouched, matching the native single-transaction behaviour.
    const parseOps = (raw: unknown): Op[] => {
        if (!Array.isArray(raw)) throw new Error("ops must be an array");
        return raw.map((op: Op) => {
            if (!op || typeof op !== "object") {
                throw new Error("op must be an object");
            }
            if (typeof op.s !== "string") throw new Error("op store missing");
            if (op.t === "put") {
                if (typeof op.k !== "string" || typeof op.v !== "string") {
                    throw new Error("put needs string k and v");
                }
            } else if (op.t === "del") {
                if (typeof op.k !== "string") throw new Error("del needs k");
            } else if (op.t !== "clear") {
                throw new Error(`unknown op ${String(op.t)}`);
            }
            return op;
        });
    };

    const methods: Record<
        string,
        (args: Record<string, unknown>) => Record<string, unknown>
    > = {
        kvGet(args) {
            const key = str(args, "key");
            return { value: kv.has(key) ? (kv.get(key) as string) : null };
        },
        kvSet(args) {
            kv.set(str(args, "key"), str(args, "value"));
            return {};
        },
        kvDelete(args) {
            kv.delete(str(args, "key"));
            return {};
        },
        mirrorInfo(args) {
            const db = str(args, "db");
            const entry = dbs.get(db);
            if (!entry) {
                return {
                    exists: false,
                    complete: false,
                    schema: null,
                    count: 0,
                };
            }
            return {
                exists: true,
                complete: entry.complete,
                schema: entry.schema,
                count: countOf(db),
            };
        },
        mirrorBegin(args) {
            const db = str(args, "db");
            clearDb(db);
            dbs.set(db, { schema: str(args, "schema"), complete: false });
            return {};
        },
        mirrorSetSchema(args) {
            const db = str(args, "db");
            const schema = str(args, "schema");
            const entry = dbs.get(db);
            if (entry) entry.schema = schema;
            else dbs.set(db, { schema, complete: false });
            return {};
        },
        mirrorApply(args) {
            const db = str(args, "db");
            const ops = parseOps(args.ops);
            for (const op of ops) {
                const stores = storesOf(db);
                if (op.t === "clear") {
                    stores.delete(op.s);
                    continue;
                }
                let rows = stores.get(op.s);
                if (!rows) {
                    rows = new Map();
                    stores.set(op.s, rows);
                }
                if (op.t === "put") rows.set(op.k as string, op.v as string);
                else rows.delete(op.k as string);
            }
            return { applied: ops.length };
        },
        mirrorComplete(args) {
            const entry = dbs.get(str(args, "db"));
            if (entry) entry.complete = true;
            return {};
        },
        mirrorRead(args) {
            const db = str(args, "db");
            const store = str(args, "store");
            const after = args.after;
            if (after !== null && typeof after !== "string") {
                throw new Error("after must be a string or null");
            }
            const requested = Number(args.limit);
            // Clamp as the contract says: 1..2000.
            const limit = Number.isFinite(requested)
                ? Math.min(2000, Math.max(1, Math.floor(requested)))
                : 1;
            const rows = records.get(db)?.get(store);
            const keys = rows ? Array.from(rows.keys()).sort(compareKeys) : [];
            const picked: { k: string; v: string }[] = [];
            for (const k of keys) {
                if (after !== null && compareKeys(k, after) <= 0) continue;
                picked.push({ k, v: rows?.get(k) as string });
                if (picked.length === limit) break;
            }
            const next =
                picked.length === limit ? picked[picked.length - 1].k : null;
            return { records: picked, next };
        },
        mirrorDrop(args) {
            const db = str(args, "db");
            dbs.delete(db);
            clearDb(db);
            return {};
        },
        mirrorList() {
            const list = Array.from(dbs.entries())
                .map(([db, entry]) => ({ db, complete: entry.complete }))
                .sort((a, b) => compareKeys(a.db, b.db));
            return { dbs: list };
        },
    };

    return async (method: string, argsJson: string): Promise<string> => {
        const handler = Object.prototype.hasOwnProperty.call(methods, method)
            ? methods[method]
            : undefined;
        if (!handler)
            return JSON.stringify({ error: `unknown method ${method}` });
        try {
            const args = JSON.parse(argsJson) as Record<string, unknown>;
            return JSON.stringify(handler(args));
        } catch (e) {
            return JSON.stringify({
                error: e instanceof Error ? e.message : String(e),
            });
        }
    };
}
