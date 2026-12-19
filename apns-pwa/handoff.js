// Runs before anything else on the page (a blocking script in <head>): when a
// notification tap opened this window (sw.js adds open=1), go straight to Zam
// instead of waiting for app.js to load and start. app.ts reads
// window.__zamHandoffKey so it does not hand the same tap off twice, and still
// shows the "Open in Zam" card as the fallback.
(function () {
    try {
        var params = new URLSearchParams(window.location.search);
        if (params.get("open") !== "1") return;
        var room = params.get("room");
        if (!room || room.charAt(0) !== "!") return;
        var link = new URLSearchParams();
        link.set("room", room);
        ["event", "account", "tag"].forEach(function (key) {
            var value = params.get(key);
            if (value) link.set(key, value);
        });
        if (params.get("call") === "1") link.set("call", "1");
        window.__zamHandoffKey = "url:" + window.location.search;
        window.location.href = "moe.crafty.matrix://open?" + link.toString();
    } catch (e) {
        // app.ts handles the hand-off when this could not.
    }
})();
