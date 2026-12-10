// Loaded into a widget's own window (a pop-out or picture-in-picture window,
// see src/lib/stores/widgetWindows.svelte.ts). The widget API runs in the main
// app window, but a widget frame in this window has this window as its parent,
// and widgets commonly accept messages only from window.parent. The app asks
// this script to post each message into the frame, so the message's source is
// the frame's parent. It must run as a script of this window: a listener the
// app attached from its own window would still post as the app window.
(function () {
    window.addEventListener("message", function (ev) {
        // self.origin: an about:blank window inherits the app's origin, but its
        // location.origin is "null".
        if (ev.origin !== self.origin) return;
        var d = ev.data;
        if (!d || d.type !== "zam-widget-relay" || typeof d.frame !== "string")
            return;
        var frames = document.getElementsByTagName("iframe");
        for (var i = 0; i < frames.length; i++) {
            if (frames[i].getAttribute("data-zam-relay") !== d.frame) continue;
            var target = frames[i].contentWindow;
            if (target) target.postMessage(d.message, d.targetOrigin);
            return;
        }
    });
})();
