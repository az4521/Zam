import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SW = readFileSync(resolve(process.cwd(), "static/sw.js"), "utf8");

/**
 * `static/sw.js` is hand-written and lives outside the bundle, so it cannot be
 * imported and unit-tested. These assertions pin the behaviours that audit
 * finding PRIV-02 depends on, so a future edit that drops one fails here
 * instead of silently leaving a signed-out user's notifications on screen.
 */
describe("static/sw.js notification contract", () => {
    it("defines a single close-every-notification helper", () => {
        expect(SW).toMatch(/function\s+closeAllNotifications\s*\(/);
        // Unscoped: a tag filter here would only close one room's popups.
        expect(SW).toMatch(
            /self\.registration\s*\n?\s*\.getNotifications\(\)\s*\n?\s*\.then/,
        );
    });

    it("closes every notification when the page clears auth", () => {
        const clearAuth = SW.slice(SW.indexOf('=== "CLEAR_AUTH"'));
        const nextBranch = clearAuth.indexOf("else if (event.data?.type");
        // Guard the slice: if CLEAR_AUTH ever became the last branch this would
        // be -1, and slice(0, -1) would hand the rest of the FILE to the expects
        // below — which another branch's code could then satisfy.
        expect(nextBranch).toBeGreaterThan(0);
        const body = clearAuth.slice(0, nextBranch);
        expect(body).toContain("closeAllNotifications()");
        // The credentials must be gone before we spend time on notifications:
        // a rejection in the close path must not skip the token wipe.
        // Presence first: the ordering assertion below passes vacuously on a
        // deleted wipe (-1 < N), and this is the only thing pinning it.
        //
        // Targets the RECORD, not `dbSet("accessToken", null)`: SEC-01 replaced
        // the four per-key writes with one versioned record, and the record is
        // what holds the token now, so it is written first and alone. The
        // legacy per-key wipe still runs after it (LEGACY_SESSION_KEYS), but it
        // is a cleanup for upgraded installs — pinning the ordering on it would
        // pin the wrong thing.
        expect(body).toContain("dbSet(SESSION_KEY, null)");
        expect(body.indexOf("dbSet(SESSION_KEY, null)")).toBeLessThan(
            body.indexOf("closeAllNotifications()"),
        );
        // The pre-record copies must still be cleared, or an upgraded install
        // keeps a second copy of the token at rest right through logout.
        expect(body).toContain("LEGACY_SESSION_KEYS");
    });

    it("accepts a notification-only clear, for an account switch that keeps auth", () => {
        expect(SW).toContain('event.data?.type === "CLEAR_NOTIFICATIONS"');
        // The branch existing is not the contract — it has to actually close.
        const branch = SW.slice(SW.indexOf('=== "CLEAR_NOTIFICATIONS"'));
        const nextBranch = branch.indexOf("else if (event.data?.type");
        expect(nextBranch).toBeGreaterThan(0);
        expect(branch.slice(0, nextBranch)).toContain(
            "closeAllNotifications()",
        );
    });

    it("stamps the posting account onto every notification it shows", () => {
        const show = SW.slice(
            SW.indexOf("self.registration.showNotification("),
        );
        expect(show.slice(0, 500)).toMatch(/data:\s*notificationData\(/);
        expect(SW).toMatch(/function\s+notificationData\s*\(/);
    });

    it("omits the room id when it has no identity, so an unattributable notification is not routable", () => {
        const fn = SW.slice(SW.indexOf("function notificationData("));
        const fnEnd = fn.indexOf("\n}");
        // Same guard as the two above: on -1, slice(0, -1) would hand the rest
        // of the file to the expects below and another function could satisfy
        // them.
        expect(fnEnd).toBeGreaterThan(0);
        const body = fn.slice(0, fnEnd);
        // The identity is the account the push was resolved to (`postedBy`),
        // which is not always the active one.
        expect(body).toMatch(/if\s*\(\s*!postedBy\s*\)\s*return\s*\{\s*\}/);
        // …and when it DOES have an identity, that identity is what gets
        // stamped. Without this, dropping `userId` from the returned object
        // would unstamp every notification and every tap would fail open.
        expect(body).toMatch(/userId:\s*postedBy/);
    });

    it("forwards the posting account on the notification click", () => {
        const click = SW.slice(
            SW.indexOf('addEventListener("notificationclick"'),
        );
        const clickEnd = click.indexOf("self.addEventListener(", 1);
        expect(clickEnd).toBeGreaterThan(0);
        const clickBody = click.slice(0, clickEnd);
        expect(clickBody).toMatch(
            /postMessage\(\{[^}]*type:\s*"OPEN_ROOM"[^}]*userId/s,
        );
    });

    it("only counts a tap as taken when the window acknowledges it", () => {
        // A window still on its splash has no listener: a bare postMessage to
        // it was lost. The tap must be handed over on a reply port, with a
        // timeout that moves on to the next window (or opens one).
        const click = SW.slice(
            SW.indexOf('addEventListener("notificationclick"'),
        );
        const clickEnd = click.indexOf("self.addEventListener(", 1);
        const clickBody = click.slice(0, clickEnd);
        expect(clickBody).toMatch(/new\s+MessageChannel\(\)/);
        expect(clickBody).toMatch(/\[channel\.port2\]/);
        expect(clickBody).toMatch(/channel\.port1\.onmessage/);
        expect(clickBody).toMatch(
            /setTimeout\(\s*\(\)\s*=>\s*resolve\(false\)/,
        );
        expect(clickBody).toMatch(/if\s*\(taken\)\s*return;/);
    });

    it("the page acknowledges OPEN_ROOM on the reply port it was given", () => {
        const page = readFileSync(
            resolve(process.cwd(), "src/lib/components/layout/AppShell.svelte"),
            "utf8",
        );
        const handler = page.slice(page.indexOf("const onSwMessage ="));
        expect(handler.slice(0, 600)).toMatch(
            /e\.ports\?\.\[0\]\?\.postMessage\(\{\s*handled:\s*true\s*\}\)/,
        );
    });

    describe("notification quick-actions contract", () => {
        it("posts NOTIF_REPLY with text and userId when handling reply action", () => {
            expect(SW).toMatch(/type:\s*"NOTIF_REPLY"/);
            const replyHandler = SW.slice(
                SW.indexOf("function handleQuickReply("),
            );
            const replyEnd = replyHandler.indexOf(
                "async function handleQuickMarkRead(",
            );
            expect(replyEnd).toBeGreaterThan(0);
            const replyBody = replyHandler.slice(0, replyEnd);
            expect(replyBody).toMatch(/type:\s*"NOTIF_REPLY"/);
            expect(replyBody).toMatch(/text:\s*text/);
            // After NOTIF-02 fix, the parameter is named postedBy.
            expect(replyBody).toMatch(/userId:\s*postedBy/);
        });

        it("posts NOTIF_MARK_READ with userId when handling mark-read action", () => {
            expect(SW).toMatch(/type:\s*"NOTIF_MARK_READ"/);
            const markReadHandler = SW.slice(
                SW.indexOf("function handleQuickMarkRead("),
            );
            const markReadEnd = markReadHandler.indexOf(
                "\nself.addEventListener(",
                1,
            );
            expect(markReadEnd).toBeGreaterThan(0);
            const markReadBody = markReadHandler.slice(0, markReadEnd);
            expect(markReadBody).toMatch(/type:\s*"NOTIF_MARK_READ"/);
            // After NOTIF-02 fix, the parameter is named postedBy.
            expect(markReadBody).toMatch(/userId:\s*postedBy/);
        });

        it("never sends cleartext messages from SW (E2EE invariant)", () => {
            // The SW must NEVER POST/PUT to /send/m.room.message — message
            // sends always route through the page for crypto-correct handling.
            expect(SW).not.toMatch(/\/send\/m\.room\.message/);
        });

        it("uses mxPost only for read receipts", () => {
            expect(SW).toMatch(/function\s+mxPost\s*\(/);
            // The read-receipt endpoint IS allowed (plaintext receipt when no
            // page is open). After NOTIF-02 fix, this goes through
            // buildReadReceiptPath with a privacy-aware type.
            expect(SW).toMatch(/buildReadReceiptPath/);
        });

        it("mark-read uses privacy-aware receipt type (NOTIF-02)", () => {
            const markReadHandler = SW.slice(
                SW.indexOf("function handleQuickMarkRead("),
            );
            const markReadEnd = markReadHandler.indexOf(
                "\nself.addEventListener(",
                1,
            );
            expect(markReadEnd).toBeGreaterThan(0);
            const markReadBody = markReadHandler.slice(0, markReadEnd);
            // Uses swReceiptTypeFor instead of hardcoding m.read.
            expect(markReadBody).toMatch(/swReceiptTypeFor/);
            // No longer contains the literal /receipt/m.read/ path.
            expect(markReadBody).not.toMatch(/\/receipt\/m\.read\//);
        });

        it("quick-reply stashes text before posting (NOTIF-03)", () => {
            const replyHandler = SW.slice(
                SW.indexOf("function handleQuickReply("),
            );
            const replyEnd = replyHandler.indexOf(
                "async function handleQuickMarkRead(",
            );
            expect(replyEnd).toBeGreaterThan(0);
            const replyBody = replyHandler.slice(0, replyEnd);
            // Writes to quickReplyStashKey before posting.
            expect(replyBody).toMatch(/quickReplyStashKey/);
            expect(replyBody).toMatch(/buildQuickReplyStash/);
            // The stash write appears before the postMessage.
            const stashPos = replyBody.indexOf("quickReplyStashKey");
            const postPos = replyBody.indexOf("postMessage");
            expect(stashPos).toBeGreaterThan(0);
            expect(postPos).toBeGreaterThan(stashPos);
        });
    });

    it("push handler tags notifications by type (NOTIF-04)", () => {
        const showNotif = SW.slice(
            SW.indexOf("self.registration.showNotification("),
        );
        const showEnd = showNotif.indexOf("});", 500);
        expect(showEnd).toBeGreaterThan(0);
        const showBody = showNotif.slice(0, showEnd);
        // Ring notifications use ringNotificationTag.
        expect(showBody).toMatch(/ringNotificationTag/);
        // Message notifications use messageNotificationTag.
        expect(showBody).toMatch(/messageNotificationTag/);
    });

    it("clear-push closes both message and call tags (NOTIF-04)", () => {
        const clearPush = SW.slice(SW.indexOf("data.counts.unread === 0"));
        const clearEnd = clearPush.indexOf("return;", 1);
        expect(clearEnd).toBeGreaterThan(0);
        const clearBody = clearPush.slice(0, clearEnd);
        // Uses roomNotificationTags to close both tags.
        expect(clearBody).toMatch(/roomNotificationTags/);
    });

    it("closes read notifications when the page asks, then updates the badge", () => {
        const branch = SW.slice(SW.indexOf('=== "CLOSE_READ_NOTIFICATIONS"'));
        const nextBranch = branch.indexOf("else if (event.data?.type");
        expect(nextBranch).toBeGreaterThan(0);
        const body = branch.slice(0, nextBranch);
        // The stored accounts are only known once this has settled.
        expect(body.indexOf("await authReady")).toBeGreaterThan(0);
        const close = body.indexOf("await closeReadRoomNotifications(");
        expect(close).toBeGreaterThan(body.indexOf("await authReady"));
        expect(
            body.indexOf("await updateAppBadgeFromNotifications()"),
        ).toBeGreaterThan(close);
    });

    it("tells open pages that it set the badge", () => {
        const fn = SW.slice(
            SW.indexOf("async function updateAppBadgeFromNotifications("),
        );
        const body = fn.slice(0, fn.indexOf("\n}"));
        expect(body).toMatch(/postMessage\(\{ type: "APP_BADGE_SET" \}\)/);
        const page = readFileSync(
            resolve(
                process.cwd(),
                "src/lib/components/layout/PwaIntegration.svelte",
            ),
            "utf8",
        );
        expect(page).toContain('"APP_BADGE_SET"');
    });

    it("SET_RECEIPT_PRIVACY persists the privacy map (NOTIF-02)", () => {
        const receiptPrivacy = SW.slice(
            SW.indexOf('=== "SET_RECEIPT_PRIVACY"'),
        );
        // Find the closing brace of this handler (end of the else-if block).
        const closeBrace = receiptPrivacy.indexOf("\n\t\t\t}");
        expect(closeBrace).toBeGreaterThan(0);
        const body = receiptPrivacy.slice(0, closeBrace);
        expect(body).toMatch(/receiptPrivacyByUser/);
        expect(body).toMatch(/dbSet\(\s*"receiptPrivacyByUser"/);
        // Per-room overrides: the same message's `rooms` is validated and
        // persisted under its own key.
        expect(body).toMatch(/parseReceiptRoomPrivacy\(\s*event\.data\.rooms/);
        expect(body).toMatch(/dbSet\(\s*"receiptRoomPrivacyByUser"/);
    });
});
