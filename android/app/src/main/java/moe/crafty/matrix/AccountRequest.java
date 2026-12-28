package moe.crafty.matrix;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * HTTP requests the web layer makes as one signed-in account while another
 * may be active: over that account's own Tor circuits (ZamProxy.open). The
 * counterpart of electron/accountRequests.cjs; the page's half and the shape
 * of requests and answers are in src/lib/utils/hostFetch.ts.
 */
final class AccountRequest {

    interface Callback {
        /** Null: accounts aren't kept apart, the page can use its own fetch. */
        void done(JSONObject answer);
    }

    /** Tor answers only once a circuit is up. The page gives up sooner. */
    private static final int TIMEOUT_MS = 120_000;
    private static final int MAX_BODY_BYTES = 32 * 1024 * 1024;

    private static final Map<String, AccountRequest> running = new ConcurrentHashMap<>();

    private volatile boolean cancelled;
    private volatile HttpURLConnection conn;

    private AccountRequest() {}

    /** Make the request on a thread of its own; `callback` runs there too. */
    static void start(JSONObject request, Callback callback) {
        if (!ZamProxy.isolated()) {
            callback.done(null);
            return;
        }
        final String id = request.optString("id");
        final AccountRequest run = new AccountRequest();
        running.put(id, run);
        new Thread(() -> {
            JSONObject answer;
            try {
                answer = run.send(request);
            } catch (Exception e) {
                answer = failure(String.valueOf(e.getMessage()));
            } finally {
                running.remove(id);
            }
            callback.done(answer);
        }, "account-request").start();
    }

    static void cancel(String id) {
        AccountRequest run = running.get(id);
        if (run == null) return;
        run.cancelled = true;
        HttpURLConnection c = run.conn;
        // Not here: closing a connection can write to the network.
        if (c != null) new Thread(c::disconnect, "account-request-cancel").start();
    }

    private static JSONObject failure(String error) {
        try {
            return new JSONObject().put("ok", false).put("error", error);
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    private JSONObject send(JSONObject request) throws IOException, JSONException {
        String account = request.getString("account");
        if (account.isEmpty()) throw new IOException("bad account");
        URL url = new URL(request.getString("url"));
        if (!url.getProtocol().matches("(?i)https?")) throw new IOException("bad url");
        HttpURLConnection c = ZamProxy.open(url, account);
        conn = c;
        try {
            c.setConnectTimeout(TIMEOUT_MS);
            c.setReadTimeout(TIMEOUT_MS);
            // Handed back: the page drops the token before another host.
            c.setInstanceFollowRedirects(false);
            c.setUseCaches(false);
            c.setRequestMethod(request.getString("method"));
            JSONArray headers = request.getJSONArray("headers");
            for (int i = 0; i < headers.length(); i++) {
                JSONArray h = headers.getJSONArray(i);
                c.addRequestProperty(h.getString(0), h.getString(1));
            }
            byte[] body = request.isNull("body") ? null
                : request.getString("body").getBytes(StandardCharsets.UTF_8);
            if (body != null) {
                c.setDoOutput(true);
                c.setFixedLengthStreamingMode(body.length);
            }
            c.connect();
            // Not sent at all then: a token refresh the page has given up on
            // must not use up the refresh token.
            if (cancelled) throw new IOException("cancelled");
            if (body != null) {
                try (OutputStream out = c.getOutputStream()) {
                    out.write(body);
                }
            }
            int status = c.getResponseCode();
            JSONArray responseHeaders = new JSONArray();
            for (Map.Entry<String, List<String>> e : c.getHeaderFields().entrySet()) {
                if (e.getKey() == null) continue; // the status line
                for (String value : e.getValue()) {
                    responseHeaders.put(new JSONArray().put(e.getKey()).put(value));
                }
            }
            return new JSONObject()
                .put("ok", true)
                .put("status", status)
                .put("headers", responseHeaders)
                .put("body", ProxyRelay.base64(
                    read(status >= 400 ? c.getErrorStream() : c.getInputStream())));
        } finally {
            c.disconnect();
        }
    }

    private static byte[] read(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        if (in == null) return out.toByteArray();
        try (InputStream is = in) {
            byte[] buf = new byte[16384];
            for (int n; (n = is.read(buf)) != -1; ) {
                out.write(buf, 0, n);
                if (out.size() > MAX_BODY_BYTES) throw new IOException("response too large");
            }
        }
        return out.toByteArray();
    }
}
