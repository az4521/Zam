package moe.crafty.matrix;

import org.json.JSONObject;

/**
 * The line of a notification that says what a message replies to. Mirrors
 * src/lib/utils/replyQuote.ts.
 */
final class ReplyQuote {

    private static final int MAX_LENGTH = 80;

    private ReplyQuote() {}

    /** The event a message replies to, or null (a thread's fallback is no reply). */
    static String targetOf(JSONObject content) {
        JSONObject rel = content != null ? content.optJSONObject("m.relates_to") : null;
        if (rel == null) return null;
        if ("m.thread".equals(rel.optString("rel_type", ""))
                && rel.optBoolean("is_falling_back", false)) return null;
        JSONObject reply = rel.optJSONObject("m.in_reply_to");
        Object id = reply != null ? reply.opt("event_id") : null;
        return id instanceof String && !((String) id).isEmpty() ? (String) id : null;
    }

    /** One short line for a replied-to message; "" when it can't be read. */
    static String textOf(String type, JSONObject content) {
        if (content == null) return "";
        if ("m.sticker".equals(type)) return "Sticker";
        // The marker of src/lib/utils/hiddenHistory.ts: its body is only "_".
        if ("m.room.encrypted".equals(type)
                || content.optBoolean("moe.crafty.hidden_history", false)) return "";
        String body = content.optString("body", "");
        String label = mediaLabel(content.optString("msgtype", ""));
        if (label != null) {
            // The body is the file name, unless a separate one makes it a caption.
            String name = content.optString("filename", "");
            if (name.isEmpty() || name.equals(body) || body.isEmpty()) return label;
        }
        String[] lines = body.split("\n", -1);
        int from = 0;
        while (from < lines.length && lines[from].startsWith("> ")) from++;
        StringBuilder rest = new StringBuilder();
        for (int i = from; i < lines.length; i++) rest.append(lines[i]).append(' ');
        String text = rest.toString().replaceAll("\\s+", " ").trim();
        if (text.codePointCount(0, text.length()) <= MAX_LENGTH) return text;
        return text.substring(0, text.offsetByCodePoints(0, MAX_LENGTH)).trim() + "\u2026";
    }

    static String line(String name, String text) {
        return "\u21a9 " + name + (text.isEmpty() ? "" : ": " + text);
    }

    private static String mediaLabel(String msgtype) {
        switch (msgtype) {
            case "m.image": return "Image";
            case "m.video": return "Video";
            case "m.audio": return "Audio";
            case "m.file": return "File";
            default: return null;
        }
    }
}
