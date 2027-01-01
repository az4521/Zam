// Native vault: an app-private SQLite database kept outside Chromium's own
// storage. Chromium deletes localStorage and IndexedDB after write errors on a
// full disk, which is how a user's account list used to vanish. This file has
// no such failure mode, so it holds the account registry and the encryption
// store. The wire format is the generic call(method, argsJson) contract shared
// with Android (see the vault contract notes); every reply is a JSON string.

const { DatabaseSync } = require("node:sqlite");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS dbs (db TEXT PRIMARY KEY, schema TEXT NOT NULL, complete INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS records (db TEXT NOT NULL, store TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL,
    PRIMARY KEY (db, store, key));
`;

const READ_LIMIT_MAX = 2000;

// Arguments arrive as untyped JSON from the page, so every field is checked
// before it reaches SQLite. A bad value fails the one call, never the vault.
function str(value, name) {
    if (typeof value !== "string") throw new Error(`${name} must be a string`);
    return value;
}

function parseArgs(argsJson) {
    let args;
    try {
        args = JSON.parse(argsJson);
    } catch {
        throw new Error("invalid JSON args");
    }
    if (!args || typeof args !== "object" || Array.isArray(args)) {
        throw new Error("args must be an object");
    }
    return args;
}

function createVault(filePath) {
    let db = null;
    // Prepared statements are compiled once per open database and reused.
    let stmts = null;

    // Opens the file on first use, so a vault that is never touched costs
    // nothing at startup and a broken file only fails the calls that need it.
    function open() {
        if (db) return;
        db = new DatabaseSync(filePath);
        // WAL with NORMAL sync keeps commits durable across an app crash while
        // avoiding an fsync per write.
        db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;");
        db.exec(SCHEMA);
        stmts = {
            kvGet: db.prepare("SELECT value FROM kv WHERE key = ?"),
            kvSet: db.prepare(
                "INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)",
            ),
            kvDelete: db.prepare("DELETE FROM kv WHERE key = ?"),
            dbsGet: db.prepare("SELECT schema, complete FROM dbs WHERE db = ?"),
            recordCount: db.prepare(
                "SELECT COUNT(*) AS n FROM records WHERE db = ?",
            ),
            recordsDeleteDb: db.prepare("DELETE FROM records WHERE db = ?"),
            dbsBegin: db.prepare(
                "INSERT INTO dbs (db, schema, complete) VALUES (?, ?, 0) " +
                    "ON CONFLICT(db) DO UPDATE SET schema = excluded.schema, complete = 0",
            ),
            dbsSetSchema: db.prepare(
                "INSERT INTO dbs (db, schema, complete) VALUES (?, ?, 0) " +
                    "ON CONFLICT(db) DO UPDATE SET schema = excluded.schema",
            ),
            dbsComplete: db.prepare("UPDATE dbs SET complete = 1 WHERE db = ?"),
            dbsDelete: db.prepare("DELETE FROM dbs WHERE db = ?"),
            dbsList: db.prepare("SELECT db, complete FROM dbs ORDER BY db"),
            recordPut: db.prepare(
                "INSERT OR REPLACE INTO records (db, store, key, value) VALUES (?, ?, ?, ?)",
            ),
            recordDel: db.prepare(
                "DELETE FROM records WHERE db = ? AND store = ? AND key = ?",
            ),
            storeClear: db.prepare(
                "DELETE FROM records WHERE db = ? AND store = ?",
            ),
            readFirst: db.prepare(
                "SELECT key, value FROM records WHERE db = ? AND store = ? " +
                    "ORDER BY key ASC LIMIT ?",
            ),
            readAfter: db.prepare(
                "SELECT key, value FROM records WHERE db = ? AND store = ? AND key > ? " +
                    "ORDER BY key ASC LIMIT ?",
            ),
        };
    }

    // Runs fn inside one transaction: all of it commits or none of it does.
    // The rollback is best-effort so a failed ROLLBACK cannot hide the error
    // that caused it.
    function inTransaction(fn) {
        db.exec("BEGIN");
        try {
            const result = fn();
            db.exec("COMMIT");
            return result;
        } catch (err) {
            try {
                db.exec("ROLLBACK");
            } catch {
                // No transaction was open (SQLite already rolled it back).
            }
            throw err;
        }
    }

    // SQLite leaves deleted rows readable in the file until something reuses
    // their pages. A signed-out account's keys must be gone, so the file is
    // rewritten without them and the write-ahead log emptied. Best-effort: the
    // rows themselves are deleted either way.
    function eraseDeleted() {
        try {
            db.exec("VACUUM; PRAGMA wal_checkpoint(TRUNCATE);");
        } catch {
            // Another reader or a full disk; the next drop tries again.
        }
    }

    // One mirror op against database db_. The db name comes from the call,
    // never from the op, so a batch cannot touch another database's records.
    function applyOp(db_, op) {
        if (!op || typeof op !== "object")
            throw new Error("op must be an object");
        if (op.t === "put") {
            stmts.recordPut.run(
                db_,
                str(op.s, "s"),
                str(op.k, "k"),
                str(op.v, "v"),
            );
        } else if (op.t === "del") {
            stmts.recordDel.run(db_, str(op.s, "s"), str(op.k, "k"));
        } else if (op.t === "clear") {
            stmts.storeClear.run(db_, str(op.s, "s"));
        } else {
            throw new Error(`unknown op ${op.t}`);
        }
    }

    const handlers = {
        kvGet(a) {
            const row = stmts.kvGet.get(str(a.key, "key"));
            return { value: row ? row.value : null };
        },
        kvSet(a) {
            stmts.kvSet.run(str(a.key, "key"), str(a.value, "value"));
            return {};
        },
        kvDelete(a) {
            stmts.kvDelete.run(str(a.key, "key"));
            return {};
        },
        mirrorInfo(a) {
            const db_ = str(a.db, "db");
            const row = stmts.dbsGet.get(db_);
            const count = stmts.recordCount.get(db_).n;
            if (!row) {
                return { exists: false, complete: false, schema: null, count };
            }
            return {
                exists: true,
                complete: row.complete === 1,
                schema: row.schema,
                count,
            };
        },
        mirrorBegin(a) {
            const db_ = str(a.db, "db");
            const schema = str(a.schema, "schema");
            inTransaction(() => {
                stmts.recordsDeleteDb.run(db_);
                stmts.dbsBegin.run(db_, schema);
            });
            return {};
        },
        mirrorSetSchema(a) {
            stmts.dbsSetSchema.run(str(a.db, "db"), str(a.schema, "schema"));
            return {};
        },
        mirrorApply(a) {
            const db_ = str(a.db, "db");
            if (!Array.isArray(a.ops)) throw new Error("ops must be an array");
            inTransaction(() => {
                for (const op of a.ops) applyOp(db_, op);
            });
            return { applied: a.ops.length };
        },
        mirrorComplete(a) {
            stmts.dbsComplete.run(str(a.db, "db"));
            return {};
        },
        mirrorRead(a) {
            const db_ = str(a.db, "db");
            const store = str(a.store, "store");
            const after =
                a.after === null || a.after === undefined
                    ? null
                    : str(a.after, "after");
            // Clamped so one call can never pull an unbounded result set into
            // the renderer.
            const limit = Math.min(
                READ_LIMIT_MAX,
                Math.max(1, Math.floor(Number(a.limit)) || 1),
            );
            const rows =
                after === null
                    ? stmts.readFirst.all(db_, store, limit)
                    : stmts.readAfter.all(db_, store, after, limit);
            const records = rows.map((row) => ({ k: row.key, v: row.value }));
            // A full page means there may be more; the caller pages from the
            // last key it got back.
            const next =
                rows.length === limit ? rows[rows.length - 1].key : null;
            return { records, next };
        },
        mirrorDrop(a) {
            const db_ = str(a.db, "db");
            const deleted = inTransaction(
                () =>
                    stmts.recordsDeleteDb.run(db_).changes +
                    stmts.dbsDelete.run(db_).changes,
            );
            if (deleted > 0) eraseDeleted();
            return {};
        },
        mirrorList() {
            const dbs = stmts.dbsList
                .all()
                .map((row) => ({ db: row.db, complete: row.complete === 1 }));
            return { dbs };
        },
    };

    return {
        call(method, argsJson) {
            try {
                if (!Object.prototype.hasOwnProperty.call(handlers, method)) {
                    return JSON.stringify({
                        error: `unknown method ${method}`,
                    });
                }
                const args = parseArgs(argsJson);
                open();
                return JSON.stringify(handlers[method](args));
            } catch (err) {
                return JSON.stringify({
                    error: err && err.message ? err.message : String(err),
                });
            }
        },
        close() {
            if (!db) return;
            try {
                db.close();
            } catch {
                // Closing on quit; nothing useful to do if it fails.
            }
            db = null;
            stmts = null;
        },
    };
}

module.exports = { createVault };
