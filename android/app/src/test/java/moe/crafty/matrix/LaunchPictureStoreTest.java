package moe.crafty.matrix;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import java.io.File;
import java.nio.file.Files;
import java.util.Arrays;

/** Runs on the development JVM (./gradlew :app:testDebugUnitTest). */
public class LaunchPictureStoreTest {

    private static final long NOW = 1_800_000_000_000L;
    private static final String KEY = "1|400x800|1|420|1.0|32|de-DE";
    // With a line break inside, and the end marker every JPEG has.
    private static final byte[] JPEG = { (byte) 0xFF, (byte) 0xD8, '\n', 7, (byte) 0xFF, (byte) 0xD9 };

    @Rule
    public TemporaryFolder tmp = new TemporaryFolder();

    private LaunchPictureStore store;

    @Before
    public void setUp() {
        store = new LaunchPictureStore(tmp.getRoot());
    }

    private void save() {
        assertTrue(store.commit(store.begin(), JPEG, KEY, NOW));
    }

    private void assertNoFiles() {
        assertEquals(0, tmp.getRoot().list().length);
    }

    @Test
    public void aPictureIsUsedOnce() {
        save();
        assertArrayEquals(JPEG, store.take(KEY, NOW + 1000));
        assertNoFiles();
        assertNull(store.take(KEY, NOW + 1000));
    }

    @Test
    public void aNewPictureReplacesTheOldOne() {
        save();
        byte[] next = { 9, (byte) 0xFF, (byte) 0xD9 };
        assertTrue(store.commit(store.begin(), next, KEY, NOW));
        assertArrayEquals(next, store.take(KEY, NOW));
    }

    @Test
    public void anotherKeyGetsNothingAndDeletesIt() {
        save();
        assertNull(store.take(KEY + "x", NOW));
        assertNoFiles();
    }

    @Test
    public void onlyTheLastThreeDaysCount() {
        save();
        assertArrayEquals(JPEG, store.take(KEY, NOW + LaunchPictureStore.MAX_AGE_MS));
        save();
        assertNull(store.take(KEY, NOW + LaunchPictureStore.MAX_AGE_MS + 1));
        save();
        assertNull(store.take(KEY, NOW - 1));
        assertNoFiles();
    }

    @Test
    public void clearStopsACaptureThatStillRuns() {
        long gen = store.begin();
        store.clear();
        assertFalse(store.commit(gen, JPEG, KEY, NOW));
        assertNoFiles();
    }

    @Test
    public void clearDeletesTheSavedPicture() {
        save();
        store.clear();
        assertNoFiles();
    }

    @Test
    public void aCutOffFileGivesNothing() throws Exception {
        save();
        File file = new File(tmp.getRoot(), "launch-picture.bin");
        byte[] whole = Files.readAllBytes(file.toPath());
        for (int length = 0; length < whole.length; length++) {
            Files.write(file.toPath(), Arrays.copyOf(whole, length));
            assertNull("cut off at " + length, store.take(KEY, NOW));
            assertNoFiles();
        }
    }
}
