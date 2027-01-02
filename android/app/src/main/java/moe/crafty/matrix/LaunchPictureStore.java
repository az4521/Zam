package moe.crafty.matrix;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.concurrent.TimeUnit;

/**
 * The one saved picture of the last screen (LaunchPicture), as a file: the key
 * on the first line, the time it was saved on the second, then the JPEG. Plain
 * Java, so it can be tested without a phone.
 */
final class LaunchPictureStore {

    static final long MAX_AGE_MS = TimeUnit.DAYS.toMillis(3);

    private final File file;
    private final File temp;
    private long generation = 0;

    LaunchPictureStore(File dir) {
        file = new File(dir, "launch-picture.bin");
        temp = new File(dir, "launch-picture.bin.tmp");
    }

    /** Start of a capture. Its commit is refused once clear() has run. */
    synchronized long begin() {
        return generation;
    }

    /** Save a picture. False when it was cleared meanwhile or can't be written. */
    synchronized boolean commit(long gen, byte[] jpeg, String key, long now) {
        if (gen != generation) return false;
        try (FileOutputStream out = new FileOutputStream(temp)) {
            out.write((key + "\n" + now + "\n").getBytes(StandardCharsets.UTF_8));
            out.write(jpeg);
        } catch (IOException e) {
            temp.delete();
            return false;
        }
        file.delete();
        if (temp.renameTo(file)) return true;
        temp.delete();
        return false;
    }

    /**
     * The picture, if it was saved for this key in the last three days. It is
     * deleted first in every case: a start that crashes must not show it again.
     */
    synchronized byte[] take(String key, long now) {
        byte[] data = read();
        if (file.exists() && !file.delete()) return null;
        if (data == null) return null;
        int keyEnd = lineEnd(data, 0);
        int timeEnd = keyEnd < 0 ? -1 : lineEnd(data, keyEnd + 1);
        if (timeEnd < 0) return null;
        if (!key.equals(new String(data, 0, keyEnd, StandardCharsets.UTF_8))) return null;
        long age;
        try {
            age = now - Long.parseLong(
                new String(data, keyEnd + 1, timeEnd - keyEnd - 1, StandardCharsets.UTF_8)
            );
        } catch (NumberFormatException e) {
            return null;
        }
        if (age < 0 || age > MAX_AGE_MS) return null;
        byte[] jpeg = Arrays.copyOfRange(data, timeEnd + 1, data.length);
        return isWhole(jpeg) ? jpeg : null;
    }

    /** Delete the picture, and refuse the one a running capture would save. */
    synchronized void clear() {
        generation++;
        file.delete();
        temp.delete();
    }

    private byte[] read() {
        if (!file.isFile()) return null;
        try (InputStream in = new FileInputStream(file)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream((int) file.length());
            byte[] buf = new byte[64 * 1024];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return out.toByteArray();
        } catch (IOException e) {
            return null;
        }
    }

    private static int lineEnd(byte[] data, int from) {
        for (int i = from; i < data.length; i++) {
            if (data[i] == '\n') return i;
        }
        return -1;
    }

    /** A JPEG ends with an end marker; a write cut off by a power loss does not. */
    private static boolean isWhole(byte[] jpeg) {
        int n = jpeg.length;
        return n >= 2 && jpeg[n - 2] == (byte) 0xFF && jpeg[n - 1] == (byte) 0xD9;
    }
}
