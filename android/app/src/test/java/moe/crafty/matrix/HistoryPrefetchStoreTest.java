package moe.crafty.matrix;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.json.JSONArray;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import java.io.File;
import java.util.Arrays;
import java.util.Collections;

/** Runs on the development JVM (./gradlew :app:testDebugUnitTest). */
public class HistoryPrefetchStoreTest {

    @Rule
    public TemporaryFolder tmp = new TemporaryFolder();

    private static HistoryPrefetchStore.Plan makePlan(String accountKey) {
        HistoryPrefetchStore.Plan p = new HistoryPrefetchStore.Plan();
        p.accountKey = accountKey;
        p.baseUrl = "https://hs.example";
        p.accessToken = "tok_" + accountKey;
        p.filter = "{}";
        p.pageSize = 100;
        return p;
    }

    @Test
    public void hasPendingWorkIsFalseWhenEmptyOrRoomsEmpty() throws Exception {
        File root = tmp.newFolder("prefetch");
        assertFalse(HistoryPrefetchStore.hasPendingWork(root, HistoryPrefetchStore.STORAGE_CAP_BYTES));

        HistoryPrefetchStore.setPlan(
            root,
            makePlan("acct1"),
            Collections.emptyList()
        );
        assertFalse(HistoryPrefetchStore.hasPendingWork(root, HistoryPrefetchStore.STORAGE_CAP_BYTES));
    }

    @Test
    public void hasPendingWorkTracksChainCompletionAndFinishRoom() throws Exception {
        File root = tmp.newFolder("prefetch");
        HistoryPrefetchStore.setPlan(
            root,
            makePlan("acct1"),
            Arrays.asList(
                new HistoryPrefetchStore.RoomStart("!r1:hs.example", "t1"),
                new HistoryPrefetchStore.RoomStart("!r2:hs.example", "t2")
            )
        );
        assertTrue(HistoryPrefetchStore.hasPendingWork(root, HistoryPrefetchStore.STORAGE_CAP_BYTES));

        File acctDir = HistoryPrefetchStore.accountDir(root, "acct1");
        File r1Dir = HistoryPrefetchStore.roomDir(acctDir, "!r1:hs.example");
        HistoryPrefetchStore.Chain c1 = HistoryPrefetchStore.loadChain(r1Dir);
        HistoryPrefetchStore.Commit cm = HistoryPrefetchStore.commitPage(
            r1Dir, c1.gen, "t1", null, new JSONArray(), 1000L
        );
        assertTrue(cm.stored);
        assertTrue(cm.done);
        // !r2 is still unfinished.
        assertTrue(HistoryPrefetchStore.hasPendingWork(root, HistoryPrefetchStore.STORAGE_CAP_BYTES));

        File r2Dir = HistoryPrefetchStore.roomDir(acctDir, "!r2:hs.example");
        HistoryPrefetchStore.Chain c2 = HistoryPrefetchStore.loadChain(r2Dir);
        HistoryPrefetchStore.finishRoom(r2Dir, c2.gen);
        assertFalse(HistoryPrefetchStore.hasPendingWork(root, HistoryPrefetchStore.STORAGE_CAP_BYTES));
    }

    @Test
    public void hasPendingWorkIsFalseWhenTokenInvalidOrStorageCapReached() throws Exception {
        File root = tmp.newFolder("prefetch");
        HistoryPrefetchStore.Plan p = makePlan("acct1");
        HistoryPrefetchStore.setPlan(
            root,
            p,
            Collections.singletonList(new HistoryPrefetchStore.RoomStart("!r1:hs.example", "t1"))
        );
        assertTrue(HistoryPrefetchStore.hasPendingWork(root, HistoryPrefetchStore.STORAGE_CAP_BYTES));

        // Storage cap hit: totalBytes >= cap returns false.
        long bytes = HistoryPrefetchStore.totalBytes(root);
        assertTrue(bytes > 0);
        assertFalse(HistoryPrefetchStore.hasPendingWork(root, bytes));

        // Invalid token: skipped even when chains are unfinished.
        HistoryPrefetchStore.markTokenInvalid(p, "token-invalid");
        assertFalse(HistoryPrefetchStore.hasPendingWork(root, HistoryPrefetchStore.STORAGE_CAP_BYTES));
    }

    @Test
    public void clearAllRemovesAllAccountsAndPendingWork() throws Exception {
        File root = tmp.newFolder("prefetch");
        HistoryPrefetchStore.setPlan(
            root,
            makePlan("acct1"),
            Collections.singletonList(new HistoryPrefetchStore.RoomStart("!r1:hs.example", "t1"))
        );
        HistoryPrefetchStore.setPlan(
            root,
            makePlan("acct2"),
            Collections.singletonList(new HistoryPrefetchStore.RoomStart("!r2:hs.example", "t2"))
        );
        assertTrue(HistoryPrefetchStore.hasPendingWork(root, HistoryPrefetchStore.STORAGE_CAP_BYTES));

        HistoryPrefetchStore.clearAll(root);
        assertFalse(HistoryPrefetchStore.hasPendingWork(root, HistoryPrefetchStore.STORAGE_CAP_BYTES));
        assertTrue(HistoryPrefetchStore.loadPlans(root).isEmpty());
    }
}
