import Foundation
import UIKit
import Capacitor

/// iOS counterpart of android/app/src/main/java/moe/crafty/matrix/WebBundlePlugin.java.
/// Checks GitHub's latest release for a signed web bundle matching this shell's
/// fingerprint, downloads and verifies it, and points Capacitor's server base path
/// at it. Staged bundles apply on launch or when entering the background (when
/// automatic updates are enabled and no call is active).
@objc(WebBundlePlugin)
public class WebBundlePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WebBundlePlugin"
    public let jsName = "WebBundle"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "check", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "download", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "apply", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ready", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setAuto", returnType: CAPPluginReturnPromise),
    ]

    private static let lock = NSLock()
    private static var busy = false
    private static var lastFound: WebBundleStore.Found?
    private var backgroundObserver: NSObjectProtocol?

    public override func load() {
        backgroundObserver = NotificationCenter.default.addObserver(
            forName: UIApplication.didEnterBackgroundNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            self?.applyOnBackground()
        }
    }

    deinit {
        if let observer = backgroundObserver {
            NotificationCenter.default.removeObserver(observer)
        }
    }

    @objc func check(_ call: CAPPluginCall) {
        guard let store = WebBundleHost.store() else {
            call.resolve(["kind": "none"])
            return
        }
        DispatchQueue.global(qos: .utility).async {
            do {
                let found = try store.check(net: IosWebBundleNet())
                WebBundlePlugin.lock.lock()
                WebBundlePlugin.lastFound = found
                WebBundlePlugin.lock.unlock()
                var out: [String: Any] = [
                    "kind": found.kind.rawValue,
                    "staged": found.staged,
                ]
                if let version = found.version {
                    out["version"] = version
                }
                call.resolve(out)
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func download(_ call: CAPPluginCall) {
        guard let store = WebBundleHost.store() else {
            call.reject("No web bundle to download")
            return
        }
        WebBundlePlugin.lock.lock()
        let found = WebBundlePlugin.lastFound
        if found == nil || found?.kind != .bundle {
            WebBundlePlugin.lock.unlock()
            call.reject("No web bundle to download")
            return
        }
        if found!.staged {
            let version = found!.version ?? ""
            WebBundlePlugin.lock.unlock()
            call.resolve(["version": version])
            return
        }
        if WebBundlePlugin.busy {
            WebBundlePlugin.lock.unlock()
            call.reject("A web bundle is already downloading")
            return
        }
        WebBundlePlugin.busy = true
        WebBundlePlugin.lock.unlock()

        DispatchQueue.global(qos: .utility).async { [weak self] in
            defer {
                WebBundlePlugin.lock.lock()
                WebBundlePlugin.busy = false
                WebBundlePlugin.lock.unlock()
            }
            var lastPercent = -1
            do {
                try store.download(found: found!, net: IosWebBundleNet()) { fraction in
                    let percent = Int((fraction * 100.0).rounded())
                    if percent == lastPercent { return }
                    lastPercent = percent
                    self?.notifyListeners("progress", data: ["percent": percent])
                }
                found!.staged = true
                call.resolve(["version": found!.version ?? ""])
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func apply(_ call: CAPPluginCall) {
        do {
            guard let root = try WebBundleHost.applyStaged() else {
                call.reject("No staged web bundle")
                return
            }
            WebBundlePlugin.lock.lock()
            WebBundlePlugin.lastFound = nil
            WebBundlePlugin.lock.unlock()
            switchBasePath(to: root)
            call.resolve()
        } catch {
            call.reject(error.localizedDescription)
        }
    }

    @objc func ready(_ call: CAPPluginCall) {
        WebBundleHost.store()?.markReady()
        call.resolve()
    }

    @objc func setAuto(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? true
        WebBundleHost.setAuto(enabled)
        call.resolve()
    }

    private func switchBasePath(to root: String) {
        DispatchQueue.main.async { [weak self] in
            (self?.bridge?.viewController as? CAPBridgeViewController)?.setServerBasePath(path: root)
        }
    }

    private func applyOnBackground() {
        guard WebBundleHost.autoEnabled() else { return }
        guard !CallServicePlugin.hasActiveCall else { return }
        if let root = try? WebBundleHost.applyStaged() {
            WebBundlePlugin.lock.lock()
            WebBundlePlugin.lastFound = nil
            WebBundlePlugin.lock.unlock()
            switchBasePath(to: root)
        }
    }
}

private final class IosWebBundleNet: NSObject, WebBundleNet, URLSessionTaskDelegate {
    private static let maxRedirects = 5
    private static let maxTextBytes = 2 * 1024 * 1024
    private static let connectTimeout: TimeInterval = 15
    private static let readTimeout: TimeInterval = 30
    private var redirects = 0

    private static func allowedHost(_ url: URL) -> Bool {
        guard url.scheme?.lowercased() == "https", let host = url.host?.lowercased() else {
            return false
        }
        return host == "api.github.com" || host == "github.com" || host.hasSuffix(".githubusercontent.com")
    }

    func urlSession(
        _ session: URLSession,
        task: URLSessionTask,
        willPerformHTTPRedirection response: HTTPURLResponse,
        newRequest request: URLRequest,
        completionHandler: @escaping (URLRequest?) -> Void
    ) {
        redirects += 1
        guard redirects <= IosWebBundleNet.maxRedirects,
              let url = request.url,
              IosWebBundleNet.allowedHost(url)
        else {
            completionHandler(nil)
            return
        }
        var next = request
        next.setValue("application/json, application/octet-stream", forHTTPHeaderField: "Accept")
        next.setValue("Zam-iOS", forHTTPHeaderField: "User-Agent")
        completionHandler(next)
    }

    func getText(url urlString: String) throws -> String {
        guard let url = URL(string: urlString), IosWebBundleNet.allowedHost(url) else {
            throw WebBundleError("host not allowed")
        }
        redirects = 0
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = IosWebBundleNet.connectTimeout
        config.timeoutIntervalForResource = IosWebBundleNet.readTimeout
        try ZamProxy.apply(to: config)
        let session = URLSession(configuration: config, delegate: self, delegateQueue: nil)
        defer { session.finishTasksAndInvalidate() }

        var req = URLRequest(url: url)
        req.setValue("application/json, application/octet-stream", forHTTPHeaderField: "Accept")
        req.setValue("Zam-iOS", forHTTPHeaderField: "User-Agent")

        let sem = DispatchSemaphore(value: 0)
        var outData: Data?
        var outResp: URLResponse?
        var outErr: Error?
        session.dataTask(with: req) { data, resp, err in
            outData = data
            outResp = resp
            outErr = err
            sem.signal()
        }.resume()
        sem.wait()

        if let err = outErr { throw err }
        guard let http = outResp as? HTTPURLResponse, http.statusCode == 200 else {
            let code = (outResp as? HTTPURLResponse)?.statusCode ?? 0
            throw WebBundleError("server answered \(code)")
        }
        guard let data = outData, data.count <= IosWebBundleNet.maxTextBytes,
              let text = String(data: data, encoding: .utf8)
        else {
            throw WebBundleError("response is too large")
        }
        return text
    }

    func download(url urlString: String, dest: URL, maxBytes: Int64, progress: @escaping (Double) -> Void) throws {
        guard let url = URL(string: urlString), IosWebBundleNet.allowedHost(url) else {
            throw WebBundleError("host not allowed")
        }
        redirects = 0
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = IosWebBundleNet.connectTimeout
        config.timeoutIntervalForResource = 300
        let downloader = StreamingDownloader(dest: dest, maxBytes: maxBytes, progress: progress)
        try ZamProxy.apply(to: config)
        let session = URLSession(configuration: config, delegate: downloader, delegateQueue: nil)
        defer { session.finishTasksAndInvalidate() }

        var req = URLRequest(url: url)
        req.setValue("application/octet-stream", forHTTPHeaderField: "Accept")
        req.setValue("Zam-iOS", forHTTPHeaderField: "User-Agent")

        session.dataTask(with: req).resume()
        downloader.wait()
        if let err = downloader.error { throw err }
    }
}

private final class StreamingDownloader: NSObject, URLSessionDataDelegate {
    private let dest: URL
    private let maxBytes: Int64
    private let progress: (Double) -> Void
    private let sem = DispatchSemaphore(value: 0)
    private var handle: FileHandle?
    private var received: Int64 = 0
    private var total: Int64 = 0
    private var redirects = 0
    private(set) var error: Error?

    init(dest: URL, maxBytes: Int64, progress: @escaping (Double) -> Void) {
        self.dest = dest
        self.maxBytes = maxBytes
        self.progress = progress
        self.total = maxBytes
    }

    func wait() {
        sem.wait()
    }

    func urlSession(
        _ session: URLSession,
        task: URLSessionTask,
        willPerformHTTPRedirection response: HTTPURLResponse,
        newRequest request: URLRequest,
        completionHandler: @escaping (URLRequest?) -> Void
    ) {
        redirects += 1
        guard redirects <= 5,
              let url = request.url,
              url.scheme?.lowercased() == "https",
              let host = url.host?.lowercased(),
              host == "api.github.com" || host == "github.com" || host.hasSuffix(".githubusercontent.com")
        else {
            completionHandler(nil)
            return
        }
        completionHandler(request)
    }

    func urlSession(
        _ session: URLSession,
        dataTask: URLSessionDataTask,
        didReceive response: URLResponse,
        completionHandler: @escaping (URLSession.ResponseDisposition) -> Void
    ) {
        guard let http = response as? HTTPURLResponse, http.statusCode == 200 else {
            let code = (response as? HTTPURLResponse)?.statusCode ?? 0
            error = WebBundleError("server answered \(code)")
            completionHandler(.cancel)
            return
        }
        if response.expectedContentLength > 0 {
            total = response.expectedContentLength
        }
        FileManager.default.createFile(atPath: dest.path, contents: nil)
        do {
            handle = try FileHandle(forWritingTo: dest)
            completionHandler(.allow)
        } catch let e {
            error = e
            completionHandler(.cancel)
        }
    }

    func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
        received += Int64(data.count)
        if received > maxBytes {
            error = WebBundleError("web bundle is larger than expected")
            dataTask.cancel()
            return
        }
        do {
            try handle?.write(contentsOf: data)
            if total > 0 {
                progress(min(1.0, Double(received) / Double(total)))
            }
        } catch let e {
            error = e
            dataTask.cancel()
        }
    }

    func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError err: Error?) {
        try? handle?.close()
        handle = nil
        if error == nil, let err = err {
            error = err
        }
        sem.signal()
    }
}
