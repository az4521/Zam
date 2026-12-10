package moe.crafty.matrix;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

/**
 * Reads a plugin repo's git ref advertisement
 * (github.com/owner/repo.git/info/refs?service=git-upload-pack) so the web layer
 * can resolve a branch to a commit SHA without the rate-limited GitHub REST API.
 * A WebView cannot read it (no CORS headers), so this runs natively, through the
 * user's proxy (ZamProxy), with the git User-Agent.
 *
 * Only https://github.com is ever contacted; redirects are followed by hand and
 * only to that host. Every failure resolves { text: null }; the method never rejects.
 */
@CapacitorPlugin(name = "GitRefs")
public class GitRefsPlugin extends Plugin {

    static final String USER_AGENT = "git/2.45.0";
    static final int MAX_BYTES = 4 * 1024 * 1024;
    static final int MAX_REDIRECTS = 3;
    static final int TIMEOUT_MS = 15000;
    static final long DEADLINE_NANOS = 15_000_000_000L;
    private static final Pattern NAME = Pattern.compile("^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$");

    @PluginMethod
    public void fetch(PluginCall call) {
        final String owner;
        final String repo;
        try {
            owner = call.getString("owner");
            repo = call.getString("repo");
            if (!validName(owner) || !validName(repo)) {
                call.resolve(result(null));
                return;
            }
        } catch (Throwable t) {
            call.resolve(result(null));
            return;
        }
        getBridge().execute(() -> {
            String text;
            try {
                text = doFetch(owner, repo, System.nanoTime() + DEADLINE_NANOS);
            } catch (Throwable t) {
                text = null;
            }
            call.resolve(result(text));
        });
    }

    static JSObject result(String text) {
        JSObject o = new JSObject();
        o.put("text", text);
        return o;
    }

    /** Same rule as electron/gitRefs.cjs: a GitHub owner or repo name, no "..". */
    static boolean validName(String name) {
        return name != null && NAME.matcher(name).matches() && !name.contains("..");
    }

    private static String doFetch(String owner, String repo, long deadline) throws Exception {
        URL url = new URL(
            "https://github.com/" + owner + "/" + repo + ".git/info/refs?service=git-upload-pack"
        );
        int redirects = 0;
        while (true) {
            if (pastDeadline(deadline)) return null;
            if (!isGithubTarget(url)) return null;

            // Through the user's proxy setting, like the app's other native requests.
            HttpURLConnection conn = ZamProxy.open(url);
            try {
                conn.setInstanceFollowRedirects(false);
                conn.setUseCaches(false);
                conn.setConnectTimeout(TIMEOUT_MS);
                conn.setReadTimeout(TIMEOUT_MS);
                conn.setRequestProperty("User-Agent", USER_AGENT);
                conn.setRequestProperty("Accept", "*/*");

                int code = conn.getResponseCode();
                if (isRedirect(code)) {
                    String location = conn.getHeaderField("Location");
                    if (location == null || location.isEmpty()) return null;
                    if (++redirects > MAX_REDIRECTS) return null;
                    url = new URL(url, location);
                    continue;
                }
                if (code != 200) return null;

                try (InputStream in = conn.getInputStream()) {
                    byte[] bytes = readBounded(in, MAX_BYTES, deadline);
                    if (bytes == null) return null;
                    return new String(bytes, StandardCharsets.UTF_8);
                }
            } finally {
                conn.disconnect();
            }
        }
    }

    /** Only https to exactly github.com. */
    static boolean isGithubTarget(URL url) {
        return "https".equals(url.getProtocol()) && "github.com".equals(url.getHost());
    }

    private static boolean pastDeadline(long deadline) {
        return System.nanoTime() - deadline > 0;
    }

    private static boolean isRedirect(int code) {
        return code == 301 || code == 302 || code == 303 || code == 307 || code == 308;
    }

    /** Reads the whole body, or null when it is over MAX_BYTES or past the deadline. */
    private static byte[] readBounded(InputStream in, int max, long deadline) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[16 * 1024];
        while (true) {
            if (pastDeadline(deadline)) return null;
            int n = in.read(buf);
            if (n < 0) break;
            if (out.size() + n > max) return null;
            out.write(buf, 0, n);
        }
        return out.toByteArray();
    }
}
