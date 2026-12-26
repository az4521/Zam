package moe.crafty.matrix;

import android.content.Context;
import android.database.Cursor;
import android.database.DatabaseUtils;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The native vault: an app-private SQLite file kept outside the WebView's own
 * storage. Chromium's storage recovery deletes localStorage and IndexedDB after
 * write errors on a full disk, so the account list and the encryption store
 * live here instead. Only "Clear storage" or an uninstall removes this file.
 *
 * The web layer reaches it through call(), one JSON-in, JSON-out dispatch shared
 * with Electron (see ARCHITECTURE.md / the vault contract). Native code treats
 * every string as opaque; the TS side encodes keys and values.
 */
final class NativeVaultStore {

    private static final String DB_NAME = "zam-vault.db";
    private static final int DB_VERSION = 1;
    // Upper bound for one mirrorRead page, so a read never holds the whole store.
    private static final int MAX_LIMIT = 2000;

    private static Helper helper;

    private NativeVaultStore() {}

    private static final class Helper extends SQLiteOpenHelper {

        Helper(Context appContext) {
            // The default location is context.getDatabasePath(DB_NAME).
            super(appContext, DB_NAME, null, DB_VERSION);
            setWriteAheadLoggingEnabled(true);
        }

        @Override
        public void onConfigure(SQLiteDatabase db) {
            // WAL with NORMAL sync: durable across an app kill, far fewer fsyncs.
            db.execSQL("PRAGMA synchronous=NORMAL");
        }

        @Override
        public void onCreate(SQLiteDatabase db) {
            db.execSQL("CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
            db.execSQL("CREATE TABLE IF NOT EXISTS dbs (db TEXT PRIMARY KEY, schema TEXT NOT NULL, complete INTEGER NOT NULL DEFAULT 0)");
            db.execSQL("CREATE TABLE IF NOT EXISTS records (db TEXT NOT NULL, store TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY (db, store, key))");
        }

        @Override
        public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
            // Version 1 is the first schema; there is nothing to migrate yet.
        }
    }

    /** One lazily opened helper for the process; SQLiteDatabase is thread-safe. */
    private static synchronized Helper helper(Context ctx) {
        if (helper == null) helper = new Helper(ctx.getApplicationContext());
        return helper;
    }

    /**
     * Run one vault method. Success returns the method's result object; any
     * failure returns {"error": message}. Never throws, so the bridge always
     * gets a string back.
     */
    public static String call(Context ctx, String method, String argsJson) {
        try {
            JSONObject args = argsJson == null || argsJson.isEmpty()
                ? new JSONObject() : new JSONObject(argsJson);
            SQLiteDatabase db = helper(ctx).getWritableDatabase();
            JSONObject result;
            switch (method == null ? "" : method) {
                case "kvGet": result = kvGet(db, args); break;
                case "kvSet": result = kvSet(db, args); break;
                case "kvDelete": result = kvDelete(db, args); break;
                case "mirrorInfo": result = mirrorInfo(db, args); break;
                case "mirrorBegin": result = mirrorBegin(db, args); break;
                case "mirrorSetSchema": result = mirrorSetSchema(db, args); break;
                case "mirrorApply": result = mirrorApply(db, args); break;
                case "mirrorComplete": result = mirrorComplete(db, args); break;
                case "mirrorRead": result = mirrorRead(db, args); break;
                case "mirrorDrop": result = mirrorDrop(db, args); break;
                case "mirrorList": result = mirrorList(db); break;
                default: return error("unknown method " + method);
            }
            return result.toString();
        } catch (Throwable t) {
            return error(t.getMessage() != null ? t.getMessage() : t.getClass().getSimpleName());
        }
    }

    private static String error(String message) {
        JSONObject o = new JSONObject();
        try {
            o.put("error", message);
        } catch (JSONException ignored) {
            // A String value never fails to put.
        }
        return o.toString();
    }

    private static JSONObject kvGet(SQLiteDatabase db, JSONObject a) throws JSONException {
        Object value = JSONObject.NULL;
        try (Cursor c = db.rawQuery("SELECT value FROM kv WHERE key=?",
                new String[] { a.getString("key") })) {
            if (c.moveToFirst()) value = c.getString(0);
        }
        return new JSONObject().put("value", value);
    }

    private static JSONObject kvSet(SQLiteDatabase db, JSONObject a) throws JSONException {
        db.execSQL("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)",
            new Object[] { a.getString("key"), a.getString("value") });
        return new JSONObject();
    }

    private static JSONObject kvDelete(SQLiteDatabase db, JSONObject a) throws JSONException {
        db.execSQL("DELETE FROM kv WHERE key=?", new Object[] { a.getString("key") });
        return new JSONObject();
    }

    private static JSONObject mirrorInfo(SQLiteDatabase db, JSONObject a) throws JSONException {
        String name = a.getString("db");
        boolean exists = false;
        boolean complete = false;
        Object schema = JSONObject.NULL;
        try (Cursor c = db.rawQuery("SELECT schema, complete FROM dbs WHERE db=?",
                new String[] { name })) {
            if (c.moveToFirst()) {
                exists = true;
                schema = c.getString(0);
                complete = c.getInt(1) != 0;
            }
        }
        // Per the contract, count is only reported for a db that has a dbs row.
        long count = exists
            ? DatabaseUtils.queryNumEntries(db, "records", "db=?", new String[] { name })
            : 0L;
        return new JSONObject()
            .put("exists", exists)
            .put("complete", complete)
            .put("schema", schema)
            .put("count", count);
    }

    private static JSONObject mirrorBegin(SQLiteDatabase db, JSONObject a) throws JSONException {
        String name = a.getString("db");
        String schema = a.getString("schema");
        db.beginTransaction();
        try {
            db.execSQL("DELETE FROM records WHERE db=?", new Object[] { name });
            db.execSQL("INSERT OR REPLACE INTO dbs (db, schema, complete) VALUES (?, ?, 0)",
                new Object[] { name, schema });
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
        return new JSONObject();
    }

    private static JSONObject mirrorSetSchema(SQLiteDatabase db, JSONObject a) throws JSONException {
        String name = a.getString("db");
        String schema = a.getString("schema");
        db.beginTransaction();
        try {
            // A fresh row starts incomplete; an existing row keeps its complete flag.
            db.execSQL("INSERT OR IGNORE INTO dbs (db, schema, complete) VALUES (?, ?, 0)",
                new Object[] { name, schema });
            db.execSQL("UPDATE dbs SET schema=? WHERE db=?", new Object[] { schema, name });
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
        return new JSONObject();
    }

    private static JSONObject mirrorApply(SQLiteDatabase db, JSONObject a) throws JSONException {
        String name = a.getString("db");
        JSONArray ops = a.getJSONArray("ops");
        int applied = 0;
        // All or nothing: any failing op throws before setTransactionSuccessful.
        db.beginTransaction();
        try {
            for (int i = 0; i < ops.length(); i++) {
                JSONObject op = ops.getJSONObject(i);
                String t = op.getString("t");
                String store = op.getString("s");
                switch (t) {
                    case "put":
                        db.execSQL("INSERT OR REPLACE INTO records (db, store, key, value) VALUES (?, ?, ?, ?)",
                            new Object[] { name, store, op.getString("k"), op.getString("v") });
                        break;
                    case "del":
                        db.execSQL("DELETE FROM records WHERE db=? AND store=? AND key=?",
                            new Object[] { name, store, op.getString("k") });
                        break;
                    case "clear":
                        db.execSQL("DELETE FROM records WHERE db=? AND store=?",
                            new Object[] { name, store });
                        break;
                    default:
                        throw new IllegalArgumentException("unknown op " + t);
                }
                applied++;
            }
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
        return new JSONObject().put("applied", applied);
    }

    private static JSONObject mirrorComplete(SQLiteDatabase db, JSONObject a) throws JSONException {
        db.execSQL("UPDATE dbs SET complete=1 WHERE db=?", new Object[] { a.getString("db") });
        return new JSONObject();
    }

    private static JSONObject mirrorRead(SQLiteDatabase db, JSONObject a) throws JSONException {
        String name = a.getString("db");
        String store = a.getString("store");
        String after = a.isNull("after") ? null : a.getString("after");
        // The limit is clamped to an int literal, so inlining it into the SQL is safe.
        int limit = Math.max(1, Math.min(MAX_LIMIT, a.optInt("limit", MAX_LIMIT)));
        String sql = "SELECT key, value FROM records WHERE db=? AND store=?"
            + (after != null ? " AND key > ?" : "")
            + " ORDER BY key LIMIT " + limit;
        String[] bind = after != null
            ? new String[] { name, store, after }
            : new String[] { name, store };
        JSONArray records = new JSONArray();
        String lastKey = null;
        try (Cursor c = db.rawQuery(sql, bind)) {
            while (c.moveToNext()) {
                lastKey = c.getString(0);
                records.put(new JSONObject().put("k", lastKey).put("v", c.getString(1)));
            }
        }
        // A short page means the end; a full page may have more after its last key.
        Object next = records.length() == limit ? lastKey : JSONObject.NULL;
        return new JSONObject().put("records", records).put("next", next);
    }

    private static JSONObject mirrorDrop(SQLiteDatabase db, JSONObject a) throws JSONException {
        String name = a.getString("db");
        int deleted;
        db.beginTransaction();
        try {
            deleted = db.delete("records", "db=?", new String[] { name })
                + db.delete("dbs", "db=?", new String[] { name });
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
        if (deleted > 0) eraseDeleted(db);
        return new JSONObject();
    }

    /**
     * SQLite can leave deleted rows readable in the file until something
     * reuses their pages. A signed-out account's keys must be gone, so the
     * file is rewritten without them and the write-ahead log emptied.
     * Best-effort: the rows themselves are deleted either way.
     */
    private static void eraseDeleted(SQLiteDatabase db) {
        try {
            db.execSQL("VACUUM");
            try (Cursor c = db.rawQuery("PRAGMA wal_checkpoint(TRUNCATE)", null)) {
                c.moveToFirst();
            }
        } catch (RuntimeException e) {
            // Another connection is reading, or the disk is full; the next
            // drop tries again.
        }
    }

    private static JSONObject mirrorList(SQLiteDatabase db) throws JSONException {
        JSONArray dbs = new JSONArray();
        try (Cursor c = db.rawQuery("SELECT db, complete FROM dbs", null)) {
            while (c.moveToNext()) {
                dbs.put(new JSONObject()
                    .put("db", c.getString(0))
                    .put("complete", c.getInt(1) != 0));
            }
        }
        return new JSONObject().put("dbs", dbs);
    }
}
