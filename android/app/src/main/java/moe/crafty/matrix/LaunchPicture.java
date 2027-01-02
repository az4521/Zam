package moe.crafty.matrix;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.BitmapDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Looper;
import android.os.Process;
import android.os.SystemClock;
import android.util.Log;
import android.view.PixelCopy;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.widget.ImageView;

import androidx.annotation.RequiresApi;
import androidx.core.view.OneShotPreDrawListener;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import java.io.ByteArrayOutputStream;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.FutureTask;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/**
 * Covers the empty window of a cold start with a picture of the screen the user
 * left, until the page has drawn its own (LaunchPicturePlugin). The picture is
 * saved when the app leaves the foreground, only while the page allows it, and
 * deleted when the app comes back or the picture is used.
 */
final class LaunchPicture {

    private static final String TAG = "ZamLaunchPicture";
    private static final long MAX_SHOW_MS = 5000;
    private static final long MAX_WAIT_MS = 100;
    private static final long FADE_MS = 120;
    private static final int JPEG_QUALITY = 85;

    private static LaunchPictureStore store;
    private static Handler worker;

    private final Activity activity;

    // What the page said last. A new page, and so a new activity, starts at no.
    private volatile boolean allowed = false;

    // UI thread only.
    private FutureTask<Bitmap> loading;
    private ImageView image;
    private boolean hiding = false;

    LaunchPicture(Activity activity) {
        this.activity = activity;
    }

    void setAllowed(boolean allowed) {
        this.allowed = allowed;
    }

    /** Forget the saved picture, take a shown one down, and save no other one. */
    void clear() {
        allowed = false;
        discard();
        hide("clear");
    }

    /** Delete the saved picture: the app is in front again, or signed out. */
    void discard() {
        store(activity).clear();
    }

    /**
     * Start reading the picture, for an opened app only: a notification tap, a
     * share or a sign-in link leads somewhere else. Before super.onCreate, which
     * takes longer than the reading.
     */
    void load(Bundle savedInstanceState, Intent intent) {
        if (
            savedInstanceState != null ||
            intent == null ||
            !Intent.ACTION_MAIN.equals(intent.getAction()) ||
            intent.hasExtra("room_id")
        ) return;
        String key = key(activity);
        loading = new FutureTask<>(() -> {
            byte[] jpeg = store(activity).take(key, System.currentTimeMillis());
            return jpeg == null ? null : BitmapFactory.decodeByteArray(jpeg, 0, jpeg.length);
        });
        new Thread(loading, "launch-picture-load").start();
    }

    /** Put the picture over everything, if there is one. */
    void show() {
        if (loading == null) return;
        Bitmap bitmap = null;
        try {
            bitmap = loading.get(MAX_WAIT_MS, TimeUnit.MILLISECONDS);
        } catch (TimeoutException | ExecutionException e) {
            Log.w(TAG, "not shown: " + e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        loading = null;
        if (bitmap == null) return;
        image = new ImageView(activity);
        image.setImageBitmap(bitmap);
        image.setScaleType(ImageView.ScaleType.FIT_XY);
        // Takes the taps, which would hit something else on the page below.
        image.setClickable(true);
        image.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        activity.addContentView(
            image,
            new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        );
        OneShotPreDrawListener.add(image, () -> Log.i(TAG, "shown at=" + sinceStart()));
        new Handler(Looper.getMainLooper()).postDelayed(() -> hide("timeout"), MAX_SHOW_MS);
    }

    /** Fade the picture out (at once when the system's animations are off). */
    void hide(String reason) {
        activity.runOnUiThread(() -> {
            if (image == null || hiding) return;
            hiding = true;
            Bitmap bitmap = ((BitmapDrawable) image.getDrawable()).getBitmap();
            image.animate().alpha(0f).setDuration(FADE_MS).withEndAction(() -> {
                ((ViewGroup) image.getParent()).removeView(image);
                image.setImageDrawable(null);
                image = null;
                bitmap.recycle();
                Log.i(TAG, "hidden at=" + sinceStart() + " reason=" + reason);
            });
        });
    }

    /** Save a picture of the window, which the user is leaving. */
    void capture() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        Window window = activity.getWindow();
        View decor = window.getDecorView();
        if (!allowed || keyboardVisible(decor)) {
            discard();
            return;
        }
        if (MainActivity.leftForAnotherScreen() || image != null) return;
        int width = decor.getWidth();
        int height = decor.getHeight();
        if (width <= 0 || height <= 0) return;
        String key = key(activity);
        LaunchPictureStore target = store(activity);
        // Before the thread runs, so that a sign-out from here on is noticed.
        long gen = target.begin();
        Handler handler = worker();
        handler.post(() -> copy(window, width, height, handler, (jpeg) ->
            target.commit(gen, jpeg, key, System.currentTimeMillis())));
    }

    private interface OnJpeg {
        void accept(byte[] jpeg);
    }

    @RequiresApi(Build.VERSION_CODES.O)
    private static void copy(Window window, int width, int height, Handler handler, OnJpeg done) {
        Bitmap bitmap = null;
        try {
            bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
            Bitmap target = bitmap;
            PixelCopy.request(window, target, (result) -> {
                if (result == PixelCopy.SUCCESS) {
                    ByteArrayOutputStream out = new ByteArrayOutputStream(512 * 1024);
                    if (target.compress(Bitmap.CompressFormat.JPEG, JPEG_QUALITY, out)) {
                        done.accept(out.toByteArray());
                    }
                } else {
                    Log.w(TAG, "not saved: copy result " + result);
                }
                target.recycle();
            }, handler);
        } catch (IllegalArgumentException | OutOfMemoryError e) {
            // The window has no surface any more, or there is no room for a copy.
            Log.w(TAG, "not saved: " + e);
            if (bitmap != null) bitmap.recycle();
        }
    }

    private static boolean keyboardVisible(View decor) {
        WindowInsetsCompat insets = ViewCompat.getRootWindowInsets(decor);
        return insets != null && insets.isVisible(WindowInsetsCompat.Type.ime());
    }

    /** All that changes how the same screen looks: another value, no picture. */
    private static String key(Context context) {
        Configuration c = context.getResources().getConfiguration();
        int version = 0;
        try {
            version = context.getPackageManager()
                .getPackageInfo(context.getPackageName(), 0).versionCode;
        } catch (PackageManager.NameNotFoundException e) {
            // Our own package is always there.
        }
        String locales = c.getLocales().toLanguageTags();
        return version
            + "|" + c.screenWidthDp + "x" + c.screenHeightDp
            + "|" + c.orientation
            + "|" + c.densityDpi
            + "|" + c.fontScale
            + "|" + (c.uiMode & Configuration.UI_MODE_NIGHT_MASK)
            + "|" + locales;
    }

    private static long sinceStart() {
        return SystemClock.elapsedRealtime() - Process.getStartElapsedRealtime();
    }

    private static synchronized LaunchPictureStore store(Context context) {
        if (store == null) store = new LaunchPictureStore(context.getCacheDir());
        return store;
    }

    private static synchronized Handler worker() {
        if (worker == null) {
            HandlerThread thread = new HandlerThread("launch-picture-save");
            thread.start();
            worker = new Handler(thread.getLooper());
        }
        return worker;
    }
}
