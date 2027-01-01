package moe.crafty.matrix;

import android.annotation.SuppressLint;
import android.content.Context;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.WebResourceRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Decrypts a pushed event when the app UI is NOT running.
 *
 * The E2EE keys live in the WebView's IndexedDB crypto store, which only
 * WebView JavaScript can open. So this starts a hidden WebView on the app's
 * own origin (https://localhost, the same origin Capacitor serves the app
 * from, hence the same IndexedDB), loads the small decryptor page built by
 * scripts/build-push-decrypt.mjs, and waits for its answer.
 *
 * The app's service worker (static/sw.js) controls this origin, this page
 * included, and its requests bypass the WebViewClient below. Capacitor answers
 * them while the app UI runs; in a process the app UI never started in nobody
 * does, so installServiceWorkerClient() steps in.
 *
 * The page only touches the store while holding its Web Lock exclusively;
 * the app holds the same lock while it runs, so if the UI starts meanwhile
 * the two never open the store together.
 */
final class HeadlessDecryptor {

    private static final String TAG = "PushDecrypt";
    private static final String ORIGIN = "https://localhost";
    private static final String PAGE = ORIGIN + "/push-decrypt/index.html";
    // The app's hashed crypto WASM, which decrypt.js loads instead of its own copy.
    private static final String CRYPTO_WASM = "/_app/immutable/assets/matrix_sdk_crypto_wasm_bg.";
    // Capacitor copies the built web app here (webDir → assets/public).
    private static final String ASSET_ROOT = "public";
    private static final Object DECRYPT_LOCK = new Object();

    private HeadlessDecryptor() {}

    /**
     * Blocking (up to timeoutMs): must run off the main thread. Null when the
     * event cannot be decrypted here or the page does not answer in time.
     * `quoted`, the encrypted message it replies to or null, is decrypted with
     * it when its key is at hand (Result.quoted).
     */
    static PushDecryptPlugin.Result decrypt(Context ctx, String hs, String token,
            String userId, String deviceId, String roomId, JSONObject event,
            JSONObject quoted, long timeoutMs) {
        if (Looper.myLooper() == Looper.getMainLooper()) return null;
        if (deviceId == null || deviceId.isEmpty()) {
            Log.i(TAG, "no device id in the session record");
            PushLog.log(ctx, "headless decrypt skipped: no device id");
            return null;
        }
        final String params;
        try {
            JSONObject p = new JSONObject();
            p.put("homeserverUrl", hs);
            p.put("accessToken", token);
            p.put("userId", userId);
            p.put("deviceId", deviceId);
            p.put("roomId", roomId);
            p.put("event", event);
            if (quoted != null) p.put("quoted", quoted);
            params = p.toString();
        } catch (Throwable t) {
            return null;
        }

        final AtomicReference<String> lastStage = new AtomicReference<>("");
        final long started;
        final String json;
        synchronized (DECRYPT_LOCK) {
            started = SystemClock.elapsedRealtime();
            json = runPage(ctx, params, timeoutMs, started, 0L, lastStage);
        }
        long elapsed = SystemClock.elapsedRealtime() - started;
        String stage = lastStage.get();
        String stageSuffix = stage != null && !stage.isEmpty() ? " (" + stage + ")" : "";
        if (json == null || json.isEmpty()) {
            PushLog.log(ctx, "headless decrypt failed in " + elapsed + "ms" + stageSuffix);
            return null;
        }
        try {
            JSONObject r = new JSONObject(json);
            String type = r.optString("type", "");
            JSONObject content = r.optJSONObject("content");
            if (type.isEmpty() || "m.room.encrypted".equals(type) || content == null) {
                PushLog.log(ctx, "headless decrypt failed in " + elapsed + "ms" + stageSuffix);
                return null;
            }
            PushLog.log(ctx, "headless decrypt ok in " + elapsed + "ms" + stageSuffix);
            JSONObject q = r.optJSONObject("quoted");
            JSONObject qContent = q != null ? q.optJSONObject("content") : null;
            return new PushDecryptPlugin.Result(type, content, qContent == null ? null
                : new PushDecryptPlugin.Result(q.optString("type", ""), qContent));
        } catch (Throwable t) {
            PushLog.log(ctx, "headless decrypt parse error in " + elapsed + "ms" + stageSuffix);
            return null;
        }
    }

    /**
     * Send a reply typed into a message notification through the page
     * (replyHeadless in pushReplyHeadless.ts): encrypted with the account's
     * keys when the room is encrypted. Only works while no app page holds
     * that account's crypto store. The sent event's id, or null when it was
     * not sent (or the page did not answer in time). Blocking: off the main
     * thread only.
     */
    static String sendReply(Context ctx, String hs, String token, String userId,
            String deviceId, String roomId, String eventId, String text, String txnId,
            long timeoutMs) {
        if (Looper.myLooper() == Looper.getMainLooper()) return null;
        final String params;
        try {
            JSONObject p = new JSONObject();
            p.put("mode", "reply");
            p.put("homeserverUrl", hs);
            p.put("accessToken", token);
            p.put("userId", userId);
            p.put("deviceId", deviceId != null ? deviceId : "");
            p.put("roomId", roomId);
            if (eventId != null && !eventId.isEmpty()) p.put("eventId", eventId);
            p.put("text", text);
            p.put("txnId", txnId);
            params = p.toString();
        } catch (Throwable t) {
            return null;
        }
        final AtomicReference<String> lastStage = new AtomicReference<>("");
        final long started;
        final String json;
        // One hidden page at a time: a push decrypt may be running.
        synchronized (DECRYPT_LOCK) {
            started = SystemClock.elapsedRealtime();
            json = runPage(ctx, params, timeoutMs, started, 0L, lastStage);
        }
        long elapsed = SystemClock.elapsedRealtime() - started;
        String stage = lastStage.get();
        String stageSuffix = stage != null && !stage.isEmpty() ? " (" + stage + ")" : "";
        String sent = null;
        try {
            if (json != null && !json.isEmpty()) {
                Object id = new JSONObject(json).opt("eventId");
                if (id instanceof String && !((String) id).isEmpty()) sent = (String) id;
            }
        } catch (Throwable ignored) {}
        PushLog.log(ctx, "headless reply " + (sent != null ? "sent" : "failed") + " in "
            + elapsed + "ms" + stageSuffix);
        return sent;
    }

    /**
     * Load the page with these params and wait (up to timeoutMs) for its
     * answer. Null on timeout or when the WebView cannot start. Blocking.
     */
    private static String runPage(Context ctx, final String params, long timeoutMs,
            long started) {
        return runPage(ctx, params, timeoutMs, started, 0L, null);
    }

    /**
     * As above; when the page has not answered by timeoutMs, it is left
     * running (unseen) for up to lingerMs more before it is torn down. The
     * token refresh needs that: a page killed between the provider's answer
     * and the registry write would lose the rotated refresh token.
     */
    private static String runPage(Context ctx, final String params, long timeoutMs,
            long started, long lingerMs) {
        return runPage(ctx, params, timeoutMs, started, lingerMs, null);
    }

    private static String runPage(Context ctx, final String params, long timeoutMs,
            long started, long lingerMs, AtomicReference<String> lastStage) {
        final Context app = ctx.getApplicationContext();
        final CountDownLatch done = new CountDownLatch(1);
        final AtomicReference<String> answer = new AtomicReference<>(null);
        final AtomicReference<WebView> view = new AtomicReference<>(null);
        Handler main = new Handler(Looper.getMainLooper());

        main.post(() -> {
            try {
                installServiceWorkerClient(app);
                view.set(createWebView(app, params, answer, done, lastStage));
                view.get().loadUrl(PAGE);
            } catch (Throwable t) {
                Log.w(TAG, "could not start the WebView", t);
                done.countDown();
            }
        });

        try {
            if (!done.await(timeoutMs, TimeUnit.MILLISECONDS)) {
                Log.i(TAG, "timed out after " + timeoutMs + "ms");
            } else {
                Log.i(TAG, "answered in " + (SystemClock.elapsedRealtime() - started) + "ms");
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }

        // Tear down either way: destroying the WebView also ends its JS, which
        // releases the store lock if the page was still working.
        final Runnable teardown = () -> {
            WebView w = view.getAndSet(null);
            if (w != null) {
                try {
                    w.stopLoading();
                    w.destroy();
                } catch (Throwable ignored) {}
            }
        };
        if (lingerMs > 0 && done.getCount() > 0) {
            new Thread(() -> {
                try {
                    done.await(lingerMs, TimeUnit.MILLISECONDS);
                } catch (InterruptedException ignored) {}
                main.post(teardown);
            }, "push-page-linger").start();
        } else {
            main.post(teardown);
        }

        return answer.get();
    }

    /** How long a refresh page that missed its timeout may still finish. */
    private static final long REFRESH_LINGER_MS = 20000L;

    /** A refreshed OAuth access token: refreshToken's answer. */
    static final class Token {
        final String accessToken;
        /** Epoch ms it stops working; 0 when the provider did not say. */
        final long expiresAt;

        Token(String accessToken, long expiresAt) {
            this.accessToken = accessToken;
            this.expiresAt = expiresAt;
        }
    }

    /**
     * Refresh an account's expired OAuth access token through the page
     * (refreshHeadless in pushDecryptHeadless.ts), which keeps the rotated
     * refresh token in the registry the app reads. Only works while no app
     * page runs: the page refuses otherwise, since the running app owns the
     * refresh. Null on refusal, failure or timeout. Blocking: off the main
     * thread only.
     */
    static Token refreshToken(Context ctx, String userId, String staleToken, long timeoutMs) {
        if (Looper.myLooper() == Looper.getMainLooper()) return null;
        final long started = SystemClock.elapsedRealtime();
        final String params;
        try {
            JSONObject p = new JSONObject();
            p.put("mode", "refresh");
            p.put("userId", userId);
            p.put("accessToken", staleToken);
            params = p.toString();
        } catch (Throwable t) {
            return null;
        }
        String json = runPage(ctx, params, timeoutMs, started, REFRESH_LINGER_MS);
        if (json == null || json.isEmpty()) return null;
        try {
            JSONObject r = new JSONObject(json);
            Object token = r.opt("accessToken");
            if (!(token instanceof String) || ((String) token).isEmpty()) return null;
            Object expires = r.opt("expiresAt");
            long expiresAt = expires instanceof Number ? ((Number) expires).longValue() : 0L;
            return new Token((String) token, expiresAt);
        } catch (Throwable t) {
            return null;
        }
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private static WebView createWebView(Context app, String params,
            AtomicReference<String> answer, CountDownLatch done,
            AtomicReference<String> lastStage) {
        WebView w = new WebView(app);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        w.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public String params() {
                return params;
            }

            @JavascriptInterface
            public void done(String result) {
                answer.set(result);
                done.countDown();
            }

            /** A homeserver request, on the account's own circuits. The page
             *  gets the answer through zamHostAnswer (build-push-decrypt.mjs);
             *  null when it is to send the request itself. */
            @JavascriptInterface
            public void request(String json) {
                final JSONObject request;
                try {
                    request = new JSONObject(json);
                } catch (org.json.JSONException e) {
                    return;
                }
                AccountRequest.start(request, result -> {
                    String js = "zamHostAnswer(" + JSONObject.quote(request.optString("id"))
                        + "," + result + ")";
                    // Not w.post(): this view is never attached to a window,
                    // and until then View.post only queues.
                    new Handler(Looper.getMainLooper()).post(() -> {
                        try {
                            w.evaluateJavascript(js, null);
                        } catch (Throwable ignored) {
                            // torn down meanwhile
                        }
                    });
                });
            }

            @JavascriptInterface
            public void cancel(String id) {
                AccountRequest.cancel(id);
            }
        }, "PushDecryptHost");
        // The hidden push page mirrors crypto-store changes and the account list
        // into the native vault (window.ZamVault.call), so they survive a WebView
        // storage recovery. Synchronous: the page waits for the result.
        w.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public String call(String method, String argsJson) {
                return NativeVaultStore.call(app, method, argsJson);
            }
        }, "ZamVault");
        // The page's console carries its progress (stage names only, see
        // trace() in pushDecryptHeadless.ts): the one window into a failure.
        w.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                String msg = m.message();
                Log.i(TAG, msg);
                if (lastStage != null && msg != null && msg.startsWith("[push-decrypt] ")) {
                    lastStage.set(msg.substring("[push-decrypt] ".length()));
                }
                return true;
            }
        });
        w.setWebViewClient(new WebViewClient() {
            // The page holds the access token: never let it leave our assets.
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                return serveLocal(app, req);
            }
        });
        return w;
    }

    /**
     * Answer the service worker's requests when the app UI has not started
     * in this process. Capacitor's own client (installed by the Bridge, which
     * the activity creates) serves the whole app; it replaces this one if the
     * app opens afterwards, and this never replaces it.
     */
    private static void installServiceWorkerClient(Context app) {
        if (MainActivity.bridgeStarted()) return;
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebResourceRequest req) {
                return serveLocal(app, req);
            }
        });
    }

    /** The decryptor's own files; null (the network) for any other origin. */
    private static WebResourceResponse serveLocal(Context app, WebResourceRequest req) {
        Uri url = req.getUrl();
        if (!"https".equals(url.getScheme()) || !"localhost".equals(url.getHost())) {
            return null; // homeserver requests go to the network
        }
        String path = url.getPath();
        if (path == null || !(path.startsWith("/push-decrypt/") || path.startsWith(CRYPTO_WASM))
                || path.contains("..")) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                null, null);
        }
        String bundleRoot = WebBundleHost.activeServerPath(app);
        if (bundleRoot != null) {
            try {
                File root = new File(bundleRoot).getCanonicalFile();
                File f = new File(root, path.substring(1)).getCanonicalFile();
                if (f.getPath().startsWith(root.getPath() + File.separator) && f.isFile()) {
                    return new WebResourceResponse(mimeFor(path), null, new FileInputStream(f));
                }
            } catch (Throwable t) {
                Log.w(TAG, "bundle asset read failed " + path, t);
            }
        }
        try {
            InputStream in = app.getAssets().open(ASSET_ROOT + path);
            return new WebResourceResponse(mimeFor(path), null, in);
        } catch (Throwable t) {
            Log.w(TAG, "missing asset " + path);
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                null, null);
        }
    }

    private static String mimeFor(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "text/javascript";
        // instantiateStreaming refuses anything else.
        if (path.endsWith(".wasm")) return "application/wasm";
        return "application/octet-stream";
    }
}
