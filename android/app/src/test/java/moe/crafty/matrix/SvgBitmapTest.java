package moe.crafty.matrix;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import java.nio.charset.StandardCharsets;

import org.junit.Test;

public class SvgBitmapTest {

    private static boolean svg(String s) {
        return SvgBitmap.looksLikeSvg(s.getBytes(StandardCharsets.UTF_8));
    }

    @Test
    public void recognisesSvg() {
        assertTrue(svg("<svg xmlns=\"http://www.w3.org/2000/svg\"/>"));
        assertTrue(svg("\uFEFF\n<?xml version=\"1.0\"?><!-- made by hand --><svg/>"));
    }

    @Test
    public void ignoresOtherFiles() {
        assertFalse(svg(""));
        assertFalse(svg("<html></html>"));
        assertFalse(svg("RIFF <svg"));
    }

    @Test
    public void fitsTheLongerSide() {
        assertArrayEquals(new int[] { 800, 400 }, SvgBitmap.fit(24, 12, 800));
        assertArrayEquals(new int[] { 400, 800 }, SvgBitmap.fit(1000, 2000, 800));
        assertArrayEquals(new int[] { 800, 1 }, SvgBitmap.fit(100000, 1, 800));
        assertArrayEquals(new int[] { 800, 800 }, SvgBitmap.fit(0, 0, 800));
        assertArrayEquals(new int[] { 800, 800 }, SvgBitmap.fit(-1, 20, 800));
    }
}
