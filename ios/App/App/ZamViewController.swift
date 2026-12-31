import UIKit
import Capacitor
import WebKit

/// Passes the page's messages on to Capacitor. Only the main frame is the app;
/// embedded pages share the message handler and are ignored, as Capacitor does
/// on Android.
private final class MainFrameMessages: NSObject, WKScriptMessageHandler {
    private let target: WKScriptMessageHandler

    init(target: WKScriptMessageHandler) {
        self.target = target
    }

    func userContentController(
        _ controller: WKUserContentController,
        didReceive message: WKScriptMessage
    ) {
        guard message.frameInfo.isMainFrame else { return }
        target.userContentController(controller, didReceive: message)
    }
}

/// The bridge view controller (Main.storyboard points here). Registers the
/// app's own Capacitor plugins, the iOS counterparts of the ones
/// android/.../MainActivity.java registers. Android-only plugins (ApkUpdater,
/// UnifiedPush, PushDecrypt) and PluginNative (native code inside Zam plugins)
/// have no iOS counterpart; the web layer gates them off by platform.
class ZamViewController: CAPBridgeViewController {
    override open func instanceDescriptor() -> InstanceDescriptor {
        let descriptor = super.instanceDescriptor()
        if let root = WebBundleHost.prepareLaunch() {
            descriptor.appLocation = URL(fileURLWithPath: root, isDirectory: true)
        }
        return descriptor
    }

    override func capacitorDidLoad() {
        // Capacitor's delegate receives the "bridge" messages itself.
        if let webView = webView,
           let handler = webView.navigationDelegate as? WKScriptMessageHandler {
            let controller = webView.configuration.userContentController
            controller.removeScriptMessageHandler(forName: "bridge")
            controller.add(MainFrameMessages(target: handler), name: "bridge")
        }

        bridge?.registerPluginInstance(LinkPagePlugin())
        bridge?.registerPluginInstance(MediaSaverPlugin())
        bridge?.registerPluginInstance(DebugToolsPlugin())
        bridge?.registerPluginInstance(SharedFilePlugin())
        bridge?.registerPluginInstance(FileTransferPlugin())
        bridge?.registerPluginInstance(HistoryPrefetchPlugin())
        bridge?.registerPluginInstance(PluginSocketsPlugin())
        bridge?.registerPluginInstance(ProxyPlugin())
        bridge?.registerPluginInstance(CallServicePlugin())
        bridge?.registerPluginInstance(AppBadgePlugin())
        bridge?.registerPluginInstance(GitRefsPlugin())
        bridge?.registerPluginInstance(NativeVaultPlugin())
        bridge?.registerPluginInstance(FolderPickerPlugin())
        bridge?.registerPluginInstance(GalleryPlugin())
        bridge?.registerPluginInstance(WebBundlePlugin())
        bridge?.registerPluginInstance(ScreenSharePlugin())
        bridge?.registerPluginInstance(PushKeysPlugin())

        DebugToolsPlugin.applySaved(to: webView)
        ProxyPlugin.applySaved(to: webView)
        NotificationActions.install()
        ShareInbox.shared.attach(to: self)

        DispatchQueue.global(qos: .utility).async {
            SharedFilePlugin.sweepStale()
        }
    }
}
