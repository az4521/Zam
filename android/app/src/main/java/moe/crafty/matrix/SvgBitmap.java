package moe.crafty.matrix;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.RectF;

import com.caverock.androidsvg.SVG;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;

/**
 * Draws an SVG to a bitmap for a notification, which Android's own decoders
 * cannot do. The SVG is untrusted: scripts are never run, nothing outside the
 * file is loaded (no external file resolver is registered) and entities are
 * not expanded.
 */
final class SvgBitmap {
    /** How far in the root element may start (editors write long comments first). */
    private static final int SNIFF_BYTES = 64 * 1024;

    private SvgBitmap() {}

    static boolean looksLikeSvg(byte[] data) {
        String head = new String(data, 0, Math.min(data.length, SNIFF_BYTES),
            StandardCharsets.ISO_8859_1);
        int first = 0;
        // Skip a UTF-8 byte order mark and leading space.
        if (head.startsWith("\u00EF\u00BB\u00BF")) first = 3;
        while (first < head.length() && Character.isWhitespace(head.charAt(first))) first++;
        return first < head.length() && head.charAt(first) == '<' && head.contains("<svg");
    }

    /**
     * Width and height that fit a picture of this shape in maxPx, its longer
     * side filling it. An unknown shape is drawn square.
     */
    static int[] fit(float width, float height, int maxPx) {
        if (!(width > 0) || !(height > 0)
                || Float.isInfinite(width) || Float.isInfinite(height)) {
            return new int[] { maxPx, maxPx };
        }
        float scale = maxPx / Math.max(width, height);
        return new int[] {
            Math.max(1, Math.round(width * scale)),
            Math.max(1, Math.round(height * scale)),
        };
    }

    /** The drawing with its longer side at maxPx, or null when it is not a usable SVG. */
    static Bitmap decode(byte[] data, int maxPx) {
        if (!looksLikeSvg(data)) return null;
        try {
            SVG.setInternalEntitiesEnabled(false);
            SVG svg = SVG.getFromInputStream(new ByteArrayInputStream(data));
            float width = svg.getDocumentWidth();
            float height = svg.getDocumentHeight();
            RectF box = svg.getDocumentViewBox();
            if (width <= 0 || height <= 0) {
                // Sized in percent, or not at all: the view box gives the shape.
                width = box != null ? box.width() : 0;
                height = box != null ? box.height() : 0;
            } else if (box == null) {
                // Without a view box the drawing would not scale.
                svg.setDocumentViewBox(0, 0, width, height);
            }
            int[] size = fit(width, height, maxPx);
            svg.setDocumentWidth("100%");
            svg.setDocumentHeight("100%");
            Bitmap out = Bitmap.createBitmap(size[0], size[1], Bitmap.Config.ARGB_8888);
            svg.renderToCanvas(new Canvas(out));
            return out;
        } catch (Throwable t) {
            // Malformed, or nested too deep to draw.
            return null;
        }
    }
}
