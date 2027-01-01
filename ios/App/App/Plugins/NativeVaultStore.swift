import Foundation
import SQLite3

/// iOS counterpart of android/app/src/main/java/moe/crafty/matrix/NativeVaultStore.java.
/// An app-private SQLite file kept outside WKWebView storage so the account list
/// and encryption store survive WebKit evicting IndexedDB or localStorage.
/// All calls are serialized on `queue`.
final class NativeVaultStore {
    static let queue = DispatchQueue(label: "moe.crafty.matrix.native-vault")

    private static let dbName = "zam-vault.db"
    private static let maxLimit = 2000
    private static let sqliteTransient = unsafeBitCast(-1, to: sqlite3_destructor_type.self)

    private static var db: OpaquePointer?

    private init() {}

    /// Run one vault method. Returns a JSON string; errors come back as `{"error": "..."}`.
    /// Must be called on `queue`.
    static func call(method: String?, argsJson: String?) -> String {
        do {
            let argsData = (argsJson ?? "{}").data(using: .utf8) ?? Data("{}".utf8)
            let rawArgs = try JSONSerialization.jsonObject(with: argsData, options: [])
            guard let args = rawArgs as? [String: Any] else {
                return errorJSON("invalid args")
            }
            let handle = try openDatabase()
            let result: [String: Any]
            switch method ?? "" {
            case "kvGet": result = try kvGet(handle, args)
            case "kvSet": result = try kvSet(handle, args)
            case "kvDelete": result = try kvDelete(handle, args)
            case "mirrorInfo": result = try mirrorInfo(handle, args)
            case "mirrorBegin": result = try mirrorBegin(handle, args)
            case "mirrorSetSchema": result = try mirrorSetSchema(handle, args)
            case "mirrorApply": result = try mirrorApply(handle, args)
            case "mirrorComplete": result = try mirrorComplete(handle, args)
            case "mirrorRead": result = try mirrorRead(handle, args)
            case "mirrorDrop": result = try mirrorDrop(handle, args)
            case "mirrorList": result = try mirrorList(handle)
            default:
                return errorJSON("unknown method \(method ?? "")")
            }
            return try encodeJSON(result)
        } catch let vaultError as VaultError {
            return errorJSON(vaultError.message)
        } catch {
            return errorJSON(error.localizedDescription)
        }
    }

    // MARK: - Database lifecycle

    private static func openDatabase() throws -> OpaquePointer {
        if let existing = db { return existing }

        let fm = FileManager.default
        guard let base = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask).first else {
            throw VaultError("cannot locate application support directory")
        }
        try fm.createDirectory(at: base, withIntermediateDirectories: true)
        var dbURL = base.appendingPathComponent(dbName, isDirectory: false)

        var handle: OpaquePointer?
        let rc = sqlite3_open_v2(dbURL.path, &handle, SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE, nil)
        guard rc == SQLITE_OK, let opened = handle else {
            let msg = handle.map { String(cString: sqlite3_errmsg($0)) } ?? "sqlite3_open failed"
            if let handle = handle { sqlite3_close(handle) }
            throw VaultError(msg)
        }

        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try? dbURL.setResourceValues(values)

        do {
            try exec(opened, "PRAGMA journal_mode=WAL;")
            try exec(opened, "PRAGMA synchronous=NORMAL;")
            try exec(opened, "CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
            try exec(opened, "CREATE TABLE IF NOT EXISTS dbs (db TEXT PRIMARY KEY, schema TEXT NOT NULL, complete INTEGER NOT NULL DEFAULT 0)")
            try exec(opened, "CREATE TABLE IF NOT EXISTS records (db TEXT NOT NULL, store TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY (db, store, key))")
        } catch {
            sqlite3_close(opened)
            throw error
        }

        db = opened
        return opened
    }

    // MARK: - Methods

    private static func kvGet(_ db: OpaquePointer, _ a: [String: Any]) throws -> [String: Any] {
        let key = try requireString(a, "key")
        let stmt = try prepare(db, "SELECT value FROM kv WHERE key=?")
        defer { sqlite3_finalize(stmt) }
        try bindText(db, stmt, 1, key)
        if sqlite3_step(stmt) == SQLITE_ROW, let value = columnText(stmt, 0) {
            return ["value": value]
        }
        return ["value": NSNull()]
    }

    private static func kvSet(_ db: OpaquePointer, _ a: [String: Any]) throws -> [String: Any] {
        let key = try requireString(a, "key")
        let value = try requireString(a, "value")
        let stmt = try prepare(db, "INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)")
        defer { sqlite3_finalize(stmt) }
        try bindText(db, stmt, 1, key)
        try bindText(db, stmt, 2, value)
        try stepDone(db, stmt)
        return [:]
    }

    private static func kvDelete(_ db: OpaquePointer, _ a: [String: Any]) throws -> [String: Any] {
        let key = try requireString(a, "key")
        let stmt = try prepare(db, "DELETE FROM kv WHERE key=?")
        defer { sqlite3_finalize(stmt) }
        try bindText(db, stmt, 1, key)
        try stepDone(db, stmt)
        return [:]
    }

    private static func mirrorInfo(_ db: OpaquePointer, _ a: [String: Any]) throws -> [String: Any] {
        let name = try requireString(a, "db")
        var exists = false
        var complete = false
        var schema: Any = NSNull()

        do {
            let stmt = try prepare(db, "SELECT schema, complete FROM dbs WHERE db=?")
            defer { sqlite3_finalize(stmt) }
            try bindText(db, stmt, 1, name)
            if sqlite3_step(stmt) == SQLITE_ROW {
                exists = true
                if let s = columnText(stmt, 0) { schema = s }
                complete = sqlite3_column_int64(stmt, 1) != 0
            }
        }

        var count: Int64 = 0
        if exists {
            let stmt = try prepare(db, "SELECT COUNT(*) FROM records WHERE db=?")
            defer { sqlite3_finalize(stmt) }
            try bindText(db, stmt, 1, name)
            if sqlite3_step(stmt) == SQLITE_ROW {
                count = sqlite3_column_int64(stmt, 0)
            }
        }

        return [
            "exists": exists,
            "complete": complete,
            "schema": schema,
            "count": count,
        ]
    }

    private static func mirrorBegin(_ db: OpaquePointer, _ a: [String: Any]) throws -> [String: Any] {
        let name = try requireString(a, "db")
        let schema = try requireString(a, "schema")
        try withTransaction(db) {
            do {
                let del = try prepare(db, "DELETE FROM records WHERE db=?")
                defer { sqlite3_finalize(del) }
                try bindText(db, del, 1, name)
                try stepDone(db, del)
            }
            do {
                let ins = try prepare(db, "INSERT OR REPLACE INTO dbs (db, schema, complete) VALUES (?, ?, 0)")
                defer { sqlite3_finalize(ins) }
                try bindText(db, ins, 1, name)
                try bindText(db, ins, 2, schema)
                try stepDone(db, ins)
            }
        }
        return [:]
    }

    private static func mirrorSetSchema(_ db: OpaquePointer, _ a: [String: Any]) throws -> [String: Any] {
        let name = try requireString(a, "db")
        let schema = try requireString(a, "schema")
        try withTransaction(db) {
            do {
                let ins = try prepare(db, "INSERT OR IGNORE INTO dbs (db, schema, complete) VALUES (?, ?, 0)")
                defer { sqlite3_finalize(ins) }
                try bindText(db, ins, 1, name)
                try bindText(db, ins, 2, schema)
                try stepDone(db, ins)
            }
            do {
                let upd = try prepare(db, "UPDATE dbs SET schema=? WHERE db=?")
                defer { sqlite3_finalize(upd) }
                try bindText(db, upd, 1, schema)
                try bindText(db, upd, 2, name)
                try stepDone(db, upd)
            }
        }
        return [:]
    }

    private static func mirrorApply(_ db: OpaquePointer, _ a: [String: Any]) throws -> [String: Any] {
        let name = try requireString(a, "db")
        guard let ops = a["ops"] as? [[String: Any]] else {
            throw VaultError("missing ops")
        }
        var applied = 0
        try withTransaction(db) {
            for op in ops {
                let t = try requireString(op, "t")
                let store = try requireString(op, "s")
                switch t {
                case "put":
                    let key = try requireString(op, "k")
                    let value = try requireString(op, "v")
                    let stmt = try prepare(db, "INSERT OR REPLACE INTO records (db, store, key, value) VALUES (?, ?, ?, ?)")
                    defer { sqlite3_finalize(stmt) }
                    try bindText(db, stmt, 1, name)
                    try bindText(db, stmt, 2, store)
                    try bindText(db, stmt, 3, key)
                    try bindText(db, stmt, 4, value)
                    try stepDone(db, stmt)
                case "del":
                    let key = try requireString(op, "k")
                    let stmt = try prepare(db, "DELETE FROM records WHERE db=? AND store=? AND key=?")
                    defer { sqlite3_finalize(stmt) }
                    try bindText(db, stmt, 1, name)
                    try bindText(db, stmt, 2, store)
                    try bindText(db, stmt, 3, key)
                    try stepDone(db, stmt)
                case "clear":
                    let stmt = try prepare(db, "DELETE FROM records WHERE db=? AND store=?")
                    defer { sqlite3_finalize(stmt) }
                    try bindText(db, stmt, 1, name)
                    try bindText(db, stmt, 2, store)
                    try stepDone(db, stmt)
                default:
                    throw VaultError("unknown op \(t)")
                }
                applied += 1
            }
        }
        return ["applied": applied]
    }

    private static func mirrorComplete(_ db: OpaquePointer, _ a: [String: Any]) throws -> [String: Any] {
        let name = try requireString(a, "db")
        let stmt = try prepare(db, "UPDATE dbs SET complete=1 WHERE db=?")
        defer { sqlite3_finalize(stmt) }
        try bindText(db, stmt, 1, name)
        try stepDone(db, stmt)
        return [:]
    }

    private static func mirrorRead(_ db: OpaquePointer, _ a: [String: Any]) throws -> [String: Any] {
        let name = try requireString(a, "db")
        let store = try requireString(a, "store")
        let after = a["after"] as? String
        let rawLimit: Int
        if let n = a["limit"] as? Int {
            rawLimit = n
        } else if let n = a["limit"] as? NSNumber {
            rawLimit = n.intValue
        } else {
            rawLimit = maxLimit
        }
        let limit = max(1, min(maxLimit, rawLimit))
        let sql = "SELECT key, value FROM records WHERE db=? AND store=?"
            + (after != nil ? " AND key > ?" : "")
            + " ORDER BY key LIMIT \(limit)"
        let stmt = try prepare(db, sql)
        defer { sqlite3_finalize(stmt) }
        try bindText(db, stmt, 1, name)
        try bindText(db, stmt, 2, store)
        if let after = after {
            try bindText(db, stmt, 3, after)
        }
        var records: [[String: Any]] = []
        var lastKey: String?
        while true {
            let rc = sqlite3_step(stmt)
            if rc == SQLITE_DONE { break }
            if rc != SQLITE_ROW {
                throw VaultError(lastError(db))
            }
            let key = columnText(stmt, 0) ?? ""
            let value = columnText(stmt, 1) ?? ""
            lastKey = key
            records.append(["k": key, "v": value])
        }
        let next: Any = (records.count == limit && lastKey != nil) ? lastKey! : NSNull()
        return ["records": records, "next": next]
    }

    private static func mirrorDrop(_ db: OpaquePointer, _ a: [String: Any]) throws -> [String: Any] {
        let name = try requireString(a, "db")
        try withTransaction(db) {
            do {
                let delRecords = try prepare(db, "DELETE FROM records WHERE db=?")
                defer { sqlite3_finalize(delRecords) }
                try bindText(db, delRecords, 1, name)
                try stepDone(db, delRecords)
            }
            do {
                let delDb = try prepare(db, "DELETE FROM dbs WHERE db=?")
                defer { sqlite3_finalize(delDb) }
                try bindText(db, delDb, 1, name)
                try stepDone(db, delDb)
            }
        }
        // SQLite can leave deleted rows readable in the file until something
        // reuses their pages. A signed-out account's keys must be gone, so the
        // file is rewritten without them and the write-ahead log emptied.
        // Best-effort: the rows themselves are deleted either way.
        try? exec(db, "VACUUM;")
        try? exec(db, "PRAGMA wal_checkpoint(TRUNCATE);")
        return [:]
    }

    private static func mirrorList(_ db: OpaquePointer) throws -> [String: Any] {
        let stmt = try prepare(db, "SELECT db, complete FROM dbs")
        defer { sqlite3_finalize(stmt) }
        var dbs: [[String: Any]] = []
        while true {
            let rc = sqlite3_step(stmt)
            if rc == SQLITE_DONE { break }
            if rc != SQLITE_ROW {
                throw VaultError(lastError(db))
            }
            let name = columnText(stmt, 0) ?? ""
            let complete = sqlite3_column_int64(stmt, 1) != 0
            dbs.append(["db": name, "complete": complete])
        }
        return ["dbs": dbs]
    }

    // MARK: - SQLite helpers

    private static func withTransaction(_ db: OpaquePointer, _ body: () throws -> Void) throws {
        try exec(db, "BEGIN IMMEDIATE")
        do {
            try body()
            try exec(db, "COMMIT")
        } catch {
            try? exec(db, "ROLLBACK")
            throw error
        }
    }

    private static func exec(_ db: OpaquePointer, _ sql: String) throws {
        var errMsg: UnsafeMutablePointer<CChar>?
        let rc = sqlite3_exec(db, sql, nil, nil, &errMsg)
        if rc != SQLITE_OK {
            let msg = errMsg.map { String(cString: $0) } ?? lastError(db)
            if let errMsg = errMsg { sqlite3_free(errMsg) }
            throw VaultError(msg)
        }
    }

    private static func prepare(_ db: OpaquePointer, _ sql: String) throws -> OpaquePointer {
        var stmt: OpaquePointer?
        if sqlite3_prepare_v2(db, sql, -1, &stmt, nil) != SQLITE_OK || stmt == nil {
            throw VaultError(lastError(db))
        }
        return stmt!
    }

    private static func bindText(_ db: OpaquePointer, _ stmt: OpaquePointer, _ index: Int32, _ value: String) throws {
        let rc = value.withCString { cStr in
            sqlite3_bind_text(stmt, index, cStr, -1, sqliteTransient)
        }
        if rc != SQLITE_OK {
            throw VaultError(lastError(db))
        }
    }

    private static func stepDone(_ db: OpaquePointer, _ stmt: OpaquePointer) throws {
        let rc = sqlite3_step(stmt)
        if rc != SQLITE_DONE {
            throw VaultError(lastError(db))
        }
    }

    private static func columnText(_ stmt: OpaquePointer, _ col: Int32) -> String? {
        guard let ptr = sqlite3_column_text(stmt, col) else { return nil }
        return String(cString: ptr)
    }

    private static func lastError(_ db: OpaquePointer) -> String {
        return String(cString: sqlite3_errmsg(db))
    }

    private static func requireString(_ dict: [String: Any], _ key: String) throws -> String {
        guard let value = dict[key] as? String else {
            throw VaultError("missing \(key)")
        }
        return value
    }

    private static func encodeJSON(_ obj: [String: Any]) throws -> String {
        let data = try JSONSerialization.data(withJSONObject: obj, options: [])
        guard let text = String(data: data, encoding: .utf8) else {
            throw VaultError("failed to encode JSON")
        }
        return text
    }

    private static func errorJSON(_ message: String) -> String {
        let encoded = try? encodeJSON(["error": message])
        return encoded ?? "{\"error\":\"vault error\"}"
    }
}

private struct VaultError: Error {
    let message: String
    init(_ message: String) { self.message = message }
}
