package moe.crafty.matrix;

import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;

import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;

import java.io.ByteArrayInputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Answers the page's CORS preflights for the homeserver API inside the app.
 *
 * The page is on https://localhost, so the WebView asks the homeserver for
 * permission before every request with a token. It remembers the answer per
 * exact URL, and a sync's URL changes each time, so every sync, sent message
 * and receipt cost two round trips. A homeserver allows these for any origin
 * (the spec requires it), and the real request's answer is still checked, so
 * nothing is readable that was not before.
 *
 * Only for our own page (not a widget's frame), and not for media, which the
 * page loads without a preflight where it can.
 */
final class PreflightAnswer extends BridgeWebViewClient {

    private static final String ORIGIN = "https://localhost";

    PreflightAnswer(Bridge bridge) {
        super(bridge);
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        WebResourceResponse answer = answer(request);
        return answer != null ? answer : super.shouldInterceptRequest(view, request);
    }

    private static WebResourceResponse answer(WebResourceRequest request) {
        if (!"OPTIONS".equalsIgnoreCase(request.getMethod())) return null;
        Uri url = request.getUrl();
        String path = url.getPath();
        if (path == null || !path.contains("/_matrix/client/")) return null;
        Map<String, String> asked = request.getRequestHeaders();
        if (!ORIGIN.equals(header(asked, "Origin"))) return null;
        String method = header(asked, "Access-Control-Request-Method");
        if (method == null) return null;
        String headers = header(asked, "Access-Control-Request-Headers");

        Map<String, String> allow = new HashMap<>();
        allow.put("Access-Control-Allow-Origin", ORIGIN);
        allow.put("Access-Control-Allow-Methods", method);
        if (headers != null) allow.put("Access-Control-Allow-Headers", headers);
        allow.put("Access-Control-Max-Age", "7200");
        return new WebResourceResponse("text/plain", "utf-8", 200, "OK", allow,
            new ByteArrayInputStream(new byte[0]));
    }

    private static String header(Map<String, String> headers, String name) {
        if (headers == null) return null;
        for (Map.Entry<String, String> e : headers.entrySet()) {
            if (name.equalsIgnoreCase(e.getKey())) return e.getValue();
        }
        return null;
    }
}
