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

/// Mirrors Low Power Mode onto the page as `data-low-power` on <html>, which
/// it treats like Reduce Motion (motionPreference.ts, app.css). Sent when a
/// page finishes loading, since a reload forgets it, and on every change.
private final class LowPowerMode: NSObject {
    private weak var webView: WKWebView?
    private var loading: NSKeyValueObservation?

    init(webView: WKWebView) {
        self.webView = webView
        super.init()
        loading = webView.observe(\.isLoading) { [weak self] webView, _ in
            if !webView.isLoading { self?.send() }
        }
        NotificationCenter.default.addObserver(
            self, selector: #selector(changed),
            name: .NSProcessInfoPowerStateDidChange, object: nil)
        send()
    }

    // Posted on whichever thread changed the setting.
    @objc private func changed() {
        DispatchQueue.main.async { [weak self] in self?.send() }
    }

    private func send() {
        let on = ProcessInfo.processInfo.isLowPowerModeEnabled
        webView?.evaluateJavaScript(
            "document.documentElement.toggleAttribute('data-low-power',\(on));0")
    }
}

/// The bridge view controller (Main.storyboard points here). Registers the
/// app's own Capacitor plugins, the iOS counterparts of the ones
/// android/.../MainActivity.java registers. Android-only plugins (ApkUpdater,
/// UnifiedPush, PushDecrypt) and PluginNative (native code inside Zam plugins)
/// have no iOS counterpart; the web layer gates them off by platform.
class ZamViewController: CAPBridgeViewController {
    private var offsetObserver: NSKeyValueObservation?
    private weak var occlusionView: OcclusionView?

    /// iOS 27.1 reports exactly what the clock and camera cover, so the page
    /// can lay itself out edge to edge around them (utils/edgeToEdge.ts).
    /// Only in builds made with Xcode 27.1 or later (Swift 6.4): older SDKs
    /// don't have the API, and the page keeps the whole safe area then.
    private var edgeToEdge: Bool {
        #if compiler(>=6.4)
        if #available(iOS 27.1, *) { return true }
        #endif
        return false
    }

    override func viewWillTransition(to size: CGSize, with coordinator: UIViewControllerTransitionCoordinator) {
        super.viewWillTransition(to: size, with: coordinator)
        // The regions change as the rotation starts, before WebKit has laid the
        // page out at the new size. Send them again once it has.
        coordinator.animate(alongsideTransition: nil) { [weak self] _ in
            self?.occlusionView?.refresh()
        }
    }

    override open func instanceDescriptor() -> InstanceDescriptor {
        let descriptor = super.instanceDescriptor()
        if let root = WebBundleHost.prepareLaunch() {
            descriptor.appLocation = URL(fileURLWithPath: root, isDirectory: true)
        }
        return descriptor
    }

    private var lowPower: LowPowerMode?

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
        bridge?.registerPluginInstance(HapticsPlugin())
        bridge?.registerPluginInstance(GitRefsPlugin())
        bridge?.registerPluginInstance(NativeVaultPlugin())
        bridge?.registerPluginInstance(FolderPickerPlugin())
        bridge?.registerPluginInstance(GalleryPlugin())
        bridge?.registerPluginInstance(WebBundlePlugin())
        bridge?.registerPluginInstance(ScreenSharePlugin())
        bridge?.registerPluginInstance(PushKeysPlugin())

        if let webView = webView { lowPower = LowPowerMode(webView: webView) }
        DebugToolsPlugin.applySaved(to: webView)
        ProxyPlugin.applySaved(to: webView)
        NotificationActions.install()
        ShareInbox.shared.attach(to: self)
        if edgeToEdge, let webView = webView {
            // Before any of the page's own scripts, so it lays itself out
            // edge to edge from its first frame. Added here, not in
            // webViewConfiguration(for:): Capacitor swaps in its own content
            // controller after that. The page loads after capacitorDidLoad.
            webView.configuration.userContentController.addUserScript(WKUserScript(
                source: "window.__zamEdge=true",
                injectionTime: .atDocumentStart,
                forMainFrameOnly: true))
            occlusionView = OcclusionView.attach(to: webView)
            // The page never scrolls as a whole (its lists do), and it sizes
            // itself above the keyboard. WebKit still moves it to show the
            // field being typed in, which pushes it off screen, so keep it put.
            webView.scrollView.isScrollEnabled = false
            offsetObserver = webView.scrollView.observe(\.contentOffset, options: [.new]) { scrollView, _ in
                if scrollView.contentOffset != .zero {
                    scrollView.setContentOffset(.zero, animated: false)
                }
            }
        }

        DispatchQueue.global(qos: .utility).async {
            SharedFilePlugin.sweepStale()
        }
    }
}

/// Tells the page (utils/edgeToEdge.ts) which parts of the screen the clock,
/// camera and Live Activities cover (iOS 27.1 and later). Invisible and untouchable. UIKit runs
/// updateConstraints() again whenever the regions read in it change. iOS draws
/// its own glass pill behind the clock, so nothing is drawn here.
///
/// It also reports how much of the screen the keyboard covers, from
/// keyboardLayoutGuide: a hidden marker pinned to the guide makes UIKit lay this
/// view out again whenever the keyboard moves.
final class OcclusionView: UIView {
    private weak var webView: WKWebView?
    private var loading: NSKeyValueObservation?
    private var script = "window.__zamOcclusions=[]"
    /// The keyboard top last sent (nil: down), and whether anything was sent.
    private var sentTop: Double?
    private var sentKeyboard = false
    /// Sends a lowering keyboard's final position if iOS never says it's done.
    private var settle: DispatchWorkItem?
    private var keyboardObservers: [NSObjectProtocol] = []
    /// Between keyboardWillHide and keyboardDidHide: already reported as gone.
    private var hiding = false

    @discardableResult
    static func attach(to webView: WKWebView) -> OcclusionView {
        let view = OcclusionView(frame: webView.bounds)
        view.webView = webView
        view.isUserInteractionEnabled = false
        view.isAccessibilityElement = false
        view.backgroundColor = .clear
        view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        webView.addSubview(view)
        let marker = UIView()
        marker.isHidden = true
        marker.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(marker)
        NSLayoutConstraint.activate([
            marker.topAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor),
            marker.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            marker.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            marker.widthAnchor.constraint(equalToConstant: 0),
        ])
        // A page (re)load forgets the values, so send them again.
        view.loading = webView.observe(\.isLoading) { [weak view] webView, _ in
            if !webView.isLoading {
                view?.send()
                view?.flushKeyboard(force: true)
            }
        }
        // A keyboard going away is reported as gone the moment it starts to
        // go, so the page is already full height when it has slid off. One
        // that only gets shorter is reported once it has stopped moving.
        let center = NotificationCenter.default
        view.keyboardObservers = [
            center.addObserver(forName: UIResponder.keyboardWillHideNotification, object: nil, queue: .main) { [weak view] _ in
                MainActor.assumeIsolated {
                    view?.hiding = true
                    view?.post(nil)
                }
            },
            center.addObserver(forName: UIResponder.keyboardWillShowNotification, object: nil, queue: .main) { [weak view] _ in
                MainActor.assumeIsolated { view?.hiding = false }
            },
            center.addObserver(forName: UIResponder.keyboardDidHideNotification, object: nil, queue: .main) { [weak view] _ in
                MainActor.assumeIsolated {
                    view?.hiding = false
                    view?.flushKeyboard()
                }
            },
            center.addObserver(forName: UIResponder.keyboardDidChangeFrameNotification, object: nil, queue: .main) { [weak view] _ in
                MainActor.assumeIsolated { view?.flushKeyboard() }
            },
        ]
        return view
    }

    deinit {
        keyboardObservers.forEach(NotificationCenter.default.removeObserver)
    }

    /// Where the keyboard's top edge is in this view, or nil when it's down.
    /// With no keyboard the guide stands for the bottom safe area, which isn't
    /// one. The page sizes itself from this, not from its own height, which
    /// WebKit may or may not have shrunk for the keyboard already.
    private var keyboardTop: Double? {
        let top = keyboardLayoutGuide.layoutFrame.minY
        return bounds.maxY - top > safeAreaInsets.bottom + 1 ? Double(top) : nil
    }

    /// Runs on every layout pass, so on every step of the keyboard's movement.
    /// A rising keyboard is followed at once, or it would cover the composer.
    /// A lowering one (the ^ ✓ bar goes first, then the keys) is reported only
    /// when it has stopped, so the page moves down in one step.
    private func sendKeyboard() {
        if hiding { return }
        let top = keyboardTop
        guard !sentKeyboard || top != sentTop else { return }
        let rising = top != nil && (sentTop == nil || top! < sentTop!)
        if rising || !sentKeyboard {
            flushKeyboard()
        } else {
            settle?.cancel()
            let item = DispatchWorkItem { [weak self] in self?.flushKeyboard() }
            settle = item
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.6, execute: item)
        }
    }

    fileprivate func flushKeyboard(force: Bool = false) {
        if hiding && !force { return }
        let top = keyboardTop
        guard force || !sentKeyboard || top != sentTop else { return }
        post(top)
    }

    /// Tells the page where the keyboard's top is (nil: down).
    fileprivate func post(_ top: Double?) {
        settle?.cancel()
        settle = nil
        sentKeyboard = true
        sentTop = top
        let value = top.map { "{top:\($0)}" } ?? "null"
        webView?.evaluateJavaScript(
            "window.__zamKeyboard=\(value);window.dispatchEvent(new Event('zam-keyboard'));0",
            completionHandler: nil)
    }

    /// Reads the regions again and sends them, even if they haven't changed.
    func refresh() {
        setNeedsUpdateConstraints()
        updateConstraintsIfNeeded()
    }

    override class var requiresConstraintBasedLayout: Bool { true }

    override func layoutSubviews() {
        super.layoutSubviews()
        setNeedsUpdateConstraints()
        sendKeyboard()
    }

    override func safeAreaInsetsDidChange() {
        super.safeAreaInsetsDidChange()
        setNeedsUpdateConstraints()
    }

    override func updateConstraints() {
        var frames: [CGRect] = []
        #if compiler(>=6.4)
        if #available(iOS 27.1, *) {
            frames = reservedRegions(kind: .occlusion).map { $0.frame }
        }
        #endif
        let list = frames
            .filter { !$0.isNull && !$0.isInfinite }
            .map { "[\(Double($0.minX)),\(Double($0.minY)),\(Double($0.width)),\(Double($0.height))]" }
            .joined(separator: ",")
        script = "window.__zamOcclusions=[\(list)]"
        send()
        super.updateConstraints()
    }

    private func send() {
        webView?.evaluateJavaScript(script + ";window.dispatchEvent(new Event('zam-occlusions'));0", completionHandler: nil)
    }
}
