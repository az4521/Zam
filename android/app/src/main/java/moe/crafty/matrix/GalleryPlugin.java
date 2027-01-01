package moe.crafty.matrix;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.util.Size;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Lists the phone's photos and videos, newest first, for the grid in the
 * composer's attachment sheet. The page reads the picked file itself, through
 * Capacitor's local server for content:// URIs.
 */
@CapacitorPlugin(
    name = "Gallery",
    permissions = {
        @Permission(alias = GalleryPlugin.LEGACY, strings = { Manifest.permission.READ_EXTERNAL_STORAGE }),
        @Permission(
            alias = GalleryPlugin.MEDIA,
            strings = { Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO }
        ),
        // Android 14 on: the user may share only some photos. Without the third
        // permission the system would ask again on every start.
        @Permission(
            alias = GalleryPlugin.MEDIA_PARTIAL,
            strings = {
                Manifest.permission.READ_MEDIA_IMAGES,
                Manifest.permission.READ_MEDIA_VIDEO,
                Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED,
            }
        ),
    }
)
public class GalleryPlugin extends Plugin {

    static final String LEGACY = "galleryLegacy";
    static final String MEDIA = "galleryMedia";
    static final String MEDIA_PARTIAL = "galleryMediaPartial";

    private static final int MAX_PAGE = 200;
    private static final int MAX_THUMBNAIL_PX = 512;

    // Thumbnails take tens of milliseconds each. The bridge has one thread for
    // every plugin, so they get their own.
    private ExecutorService workers;

    @Override
    public void load() {
        workers = Executors.newFixedThreadPool(3);
        workers.execute(this::deleteOldCameraShots);
    }

    /** Capacitor leaves each photo taken for an attachment in this folder. */
    private void deleteOldCameraShots() {
        File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_PICTURES);
        File[] shots = dir == null ? null : dir.listFiles((d, name) -> name.startsWith("JPEG_"));
        if (shots == null) return;
        long yesterday = System.currentTimeMillis() - 24L * 60 * 60 * 1000;
        for (File shot : shots) {
            if (shot.lastModified() < yesterday) shot.delete();
        }
    }

    @Override
    protected void handleOnDestroy() {
        workers.shutdownNow();
    }

    private static String alias() {
        if (Build.VERSION.SDK_INT >= 34) return MEDIA_PARTIAL;
        return Build.VERSION.SDK_INT >= 33 ? MEDIA : LEGACY;
    }

    private boolean has(String permission) {
        return ContextCompat.checkSelfPermission(getContext(), permission) == PackageManager.PERMISSION_GRANTED;
    }

    private String accessLevel() {
        if (Build.VERSION.SDK_INT < 33) {
            return has(Manifest.permission.READ_EXTERNAL_STORAGE) ? "granted" : "denied";
        }
        boolean images = has(Manifest.permission.READ_MEDIA_IMAGES);
        boolean videos = has(Manifest.permission.READ_MEDIA_VIDEO);
        if (images && videos) return "granted";
        if (images || videos) return "limited";
        if (Build.VERSION.SDK_INT >= 34 && has(Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED)) {
            return "limited";
        }
        return "denied";
    }

    @PluginMethod
    public void access(PluginCall call) {
        call.resolve(new JSObject().put("access", accessLevel()));
    }

    /** Ask for access. On Android 14 this also changes which photos are shared. */
    @PluginMethod
    public void requestAccess(PluginCall call) {
        requestPermissionForAlias(alias(), call, "accessAnswered");
    }

    @PermissionCallback
    private void accessAnswered(PluginCall call) {
        call.resolve(new JSObject().put("access", accessLevel()));
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        Intent intent = new Intent(
            Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
            Uri.fromParts("package", getContext().getPackageName(), null)
        );
        getActivity().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void list(PluginCall call) {
        int offset = Math.max(0, call.getInt("offset", 0));
        int limit = Math.max(1, Math.min(MAX_PAGE, call.getInt("limit", 60)));
        if (accessLevel().equals("denied")) {
            call.reject("no access to photos");
            return;
        }
        workers.execute(() -> {
            try {
                call.resolve(new JSObject().put("items", readPage(offset, limit)));
            } catch (Exception e) {
                call.reject("could not list photos: " + e.getMessage(), e);
            }
        });
    }

    private JSArray readPage(int offset, int limit) {
        Uri files = MediaStore.Files.getContentUri("external");
        String[] columns = {
            MediaStore.Files.FileColumns._ID,
            MediaStore.Files.FileColumns.MEDIA_TYPE,
            MediaStore.MediaColumns.DISPLAY_NAME,
            MediaStore.MediaColumns.MIME_TYPE,
            MediaStore.MediaColumns.SIZE,
            // A Files column on every version; only its constant is newer.
            "duration",
        };
        String where =
            MediaStore.Files.FileColumns.MEDIA_TYPE + " IN (" +
            MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE + "," +
            MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO + ")";
        String order =
            MediaStore.MediaColumns.DATE_ADDED + " DESC, " +
            MediaStore.Files.FileColumns._ID + " DESC";
        ContentResolver resolver = getContext().getContentResolver();
        // Android 11 on takes the page as arguments; before, skip to it.
        boolean paged = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R;
        Cursor cursor;
        if (paged) {
            Bundle query = new Bundle();
            query.putString(ContentResolver.QUERY_ARG_SQL_SELECTION, where);
            query.putString(ContentResolver.QUERY_ARG_SQL_SORT_ORDER, order);
            query.putInt(ContentResolver.QUERY_ARG_LIMIT, limit);
            query.putInt(ContentResolver.QUERY_ARG_OFFSET, offset);
            cursor = resolver.query(files, columns, query, null);
        } else {
            cursor = resolver.query(files, columns, where, null, order);
        }
        JSArray items = new JSArray();
        if (cursor == null) return items;
        try (Cursor c = cursor) {
            c.moveToPosition(paged ? -1 : offset - 1);
            while (items.length() < limit && c.moveToNext()) {
                boolean video = c.getInt(1) == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO;
                Uri base = video
                    ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI
                    : MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
                JSObject item = new JSObject();
                item.put("uri", ContentUris.withAppendedId(base, c.getLong(0)).toString());
                item.put("video", video);
                item.put("name", c.getString(2));
                item.put("mimeType", c.getString(3));
                item.put("size", c.getLong(4));
                if (video) item.put("durationMs", c.getLong(5));
                items.put(item);
            }
        }
        return items;
    }

    @PluginMethod
    public void thumbnail(PluginCall call) {
        String raw = call.getString("uri");
        int size = Math.max(32, Math.min(MAX_THUMBNAIL_PX, call.getInt("size", 320)));
        Uri uri = raw == null ? null : Uri.parse(raw);
        if (uri == null || !"content".equals(uri.getScheme()) || !MediaStore.AUTHORITY.equals(uri.getAuthority())) {
            call.reject("not a gallery item");
            return;
        }
        workers.execute(() -> {
            try {
                Bitmap bitmap = loadThumbnail(getContext(), uri, size);
                if (bitmap == null) throw new IllegalStateException("no thumbnail");
                ByteArrayOutputStream jpeg = new ByteArrayOutputStream();
                bitmap.compress(Bitmap.CompressFormat.JPEG, 80, jpeg);
                bitmap.recycle();
                call.resolve(
                    new JSObject().put("data", Base64.encodeToString(jpeg.toByteArray(), Base64.NO_WRAP))
                );
            } catch (Exception | OutOfMemoryError e) {
                call.reject("could not read the thumbnail: " + e.getMessage());
            }
        });
    }

    @SuppressWarnings("deprecation")
    private static Bitmap loadThumbnail(Context context, Uri uri, int size) throws Exception {
        ContentResolver resolver = context.getContentResolver();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            return resolver.loadThumbnail(uri, new Size(size, size), null);
        }
        long id = ContentUris.parseId(uri);
        return uri.toString().startsWith(MediaStore.Video.Media.EXTERNAL_CONTENT_URI.toString())
            ? MediaStore.Video.Thumbnails.getThumbnail(resolver, id, MediaStore.Video.Thumbnails.MINI_KIND, null)
            : MediaStore.Images.Thumbnails.getThumbnail(resolver, id, MediaStore.Images.Thumbnails.MINI_KIND, null);
    }
}
