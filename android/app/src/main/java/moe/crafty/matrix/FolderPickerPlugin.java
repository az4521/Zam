package moe.crafty.matrix;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.util.Base64;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * Picks a folder and reads every file in it, for loading a plugin from a
 * folder (plugin development). The WebView has neither `showDirectoryPicker`
 * nor `<input webkitdirectory>`, so the Storage Access Framework's tree picker
 * stands in. The grant is made persistable, so "Reload" can re-read the same
 * folder by its tree URI without asking again.
 *
 * Files come back base64-encoded with their path relative to the picked
 * folder. node_modules and .git are skipped, and reading stops at a total
 * size cap so picking a huge folder cannot exhaust memory.
 */
@CapacitorPlugin(name = "FolderPicker")
public class FolderPickerPlugin extends Plugin {

    private static final long MAX_TOTAL_BYTES = 64L * 1024 * 1024;

    @PluginMethod
    public void pick(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        startActivityForResult(call, intent, "folderPicked");
    }

    @ActivityCallback
    private void folderPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result == null || result.getResultCode() != Activity.RESULT_OK
                || result.getData() == null || result.getData().getData() == null) {
            call.resolve(new JSObject().put("cancelled", true));
            return;
        }
        Uri tree = result.getData().getData();
        try {
            getContext().getContentResolver().takePersistableUriPermission(
                    tree, Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } catch (SecurityException ignored) {
            // Not persistable: this read still works, Reload asks again.
        }
        readInBackground(call, tree);
    }

    /** Re-read a folder picked earlier. Rejects when the grant is gone. */
    @PluginMethod
    public void read(PluginCall call) {
        String uri = call.getString("uri");
        if (uri == null) {
            call.reject("missing uri");
            return;
        }
        readInBackground(call, Uri.parse(uri));
    }

    private void readInBackground(PluginCall call, Uri tree) {
        getBridge().execute(() -> {
            try {
                JSArray files = new JSArray();
                long[] total = {0};
                String rootId = DocumentsContract.getTreeDocumentId(tree);
                walk(getContext().getContentResolver(), tree, rootId, "", files, total);
                JSObject ret = new JSObject();
                ret.put("uri", tree.toString());
                ret.put("files", files);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("could not read the folder: " + e.getMessage(), e);
            }
        });
    }

    private void walk(ContentResolver cr, Uri tree, String docId, String prefix,
                      JSArray out, long[] total) throws Exception {
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, docId);
        String[] cols = {
                DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                DocumentsContract.Document.COLUMN_MIME_TYPE,
        };
        try (Cursor c = cr.query(children, cols, null, null, null)) {
            if (c == null) return;
            while (c.moveToNext()) {
                String id = c.getString(0);
                String name = c.getString(1);
                String mime = c.getString(2);
                if (name == null || name.isEmpty() || name.contains("/")) continue;
                String rel = prefix + name;
                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) {
                    if (name.equals("node_modules") || name.equals(".git")) continue;
                    walk(cr, tree, id, rel + "/", out, total);
                    continue;
                }
                Uri doc = DocumentsContract.buildDocumentUriUsingTree(tree, id);
                byte[] bytes = readAll(cr, doc, total);
                JSObject f = new JSObject();
                f.put("path", rel);
                f.put("data", Base64.encodeToString(bytes, Base64.NO_WRAP));
                out.put(f);
            }
        }
    }

    private static byte[] readAll(ContentResolver cr, Uri doc, long[] total) throws Exception {
        try (InputStream in = cr.openInputStream(doc)) {
            if (in == null) throw new IllegalStateException("cannot open " + doc);
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] chunk = new byte[64 * 1024];
            int n;
            while ((n = in.read(chunk)) > 0) {
                total[0] += n;
                if (total[0] > MAX_TOTAL_BYTES)
                    throw new IllegalStateException("folder is larger than 64 MB");
                buf.write(chunk, 0, n);
            }
            return buf.toByteArray();
        }
    }
}
