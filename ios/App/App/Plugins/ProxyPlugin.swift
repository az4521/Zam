import Foundation
import Darwin
import CFNetwork
import WebKit
import Capacitor

// Port of android/app/src/main/java/moe/crafty/matrix/ProxyPlugin.java and the
// WebView half of ZamProxy.java (the rest is Shared/ZamProxy.swift). Contract: src/lib/proxyBridge.ts, and
// DesktopProxyPrefs / DesktopProxyInfo in src/app.d.ts.
//
// WebKit only takes proxies through WKWebsiteDataStore.proxyConfigurations
// (iOS 17+). Below 17 the plugin still stores the prefs but reports
// supported: false and an error for any mode other than "system".
//
// Native code calls ProxyPlugin.applySaved(to:) once the web view exists, so a
// saved setting is in force before the first page loads.

private func errorText(_ error: Error) -> String {
    if let rule = error as? ProxyRuleError { return rule.message }
    return String(describing: error)
}

/// Hostname check for call-server bypass targets (same rules as ZamProxy.addCallTargets).
private func isValidBypassHost(_ raw: String) -> String? {
    let host = raw.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
    guard !host.isEmpty, host.count <= 255 else { return nil }
    let allowed = CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyz0123456789.-")
    guard host.unicodeScalars.allSatisfy({ allowed.contains($0) }) else { return nil }
    var v4 = in_addr()
    var v6 = in6_addr()
    if inet_pton(AF_INET, host, &v4) == 1 || inet_pton(AF_INET6, host, &v6) == 1 {
        return nil
    }
    return host
}

/// Tor answers only once a circuit is up. The page gives up sooner.
private let accountRequestTimeout: TimeInterval = 120
private let maxAccountBody = 32 * 1024 * 1024

/// Hands a redirect back: the page drops the token before another host.
private final class ReturnRedirects: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest,
                    completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

/// Running accountRequests, by the page's id.
private enum AccountTasks {
    private static let lock = NSLock()
    private static var tasks: [String: URLSessionTask] = [:]

    static func add(_ id: String, _ task: URLSessionTask) {
        lock.lock()
        defer { lock.unlock() }
        tasks[id] = task
    }

    @discardableResult
    static func remove(_ id: String) -> URLSessionTask? {
        lock.lock()
        defer { lock.unlock() }
        return tasks.removeValue(forKey: id)
    }
}

@objc(ProxyPlugin)
public class ProxyPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ProxyPlugin"
    public let jsName = "Proxy"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "info", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "callTargets", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "account", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "accountRequest", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "accountCancel", returnType: CAPPluginReturnPromise),
    ]

    /// Main thread only (plugin calls and applySaved both run there).
    private static var prefs: ProxyPrefs = ZamProxy.loadPrefs()
    /// Call-server hosts excluded from the proxy when calls == "direct" (max 64).
    private static var directHosts: [String] = []
    /// Shown as `error` in info(). Nil when the setting is in force.
    private static var lastError: String? = nil

    /// True where WebKit accepts proxy configurations.
    private static var supported: Bool {
        if #available(iOS 17.0, *) {
            return true
        }
        return false
    }

    // MARK: - Native entry point

    /// Apply the saved setting to a web view's data store. Call once the web
    /// view exists, before its first load.
    public static func applySaved(to webView: WKWebView?) {
        // Extensions read the shared copy, which older versions did not write.
        ZamProxy.savePrefs(prefs)
        do {
            lastError = try push(prefs, to: webView?.configuration.websiteDataStore)
        } catch {
            lastError = errorText(error)
        }
    }

    // MARK: - Plugin methods

    @objc func info(_ call: CAPPluginCall) {
        call.resolve(ProxyPlugin.infoPayload())
    }

    @objc func set(_ call: CAPPluginCall) {
        let next = ProxyPrefs(
            mode: call.getString("mode"),
            rules: call.getString("rules"),
            bypass: call.getString("bypass"),
            calls: call.getString("calls"),
            username: call.getString("username"),
            password: call.getString("password"),
            isolate: call.getBool("isolate")
        )
        ProxyPlugin.commit(next, store: bridge?.webView?.configuration.websiteDataStore)
        call.resolve(ProxyPlugin.infoPayload())
    }

    /// Whose traffic follows, for circuit isolation ("" = signing in).
    @objc func account(_ call: CAPPluginCall) {
        if ZamProxy.setActiveAccount(call.getString("name") ?? ""), ProxyPlugin.prefs.isolate {
            do {
                ProxyPlugin.lastError = try ProxyPlugin.push(
                    ProxyPlugin.prefs,
                    to: bridge?.webView?.configuration.websiteDataStore
                )
            } catch {
                ProxyPlugin.lastError = errorText(error)
            }
        }
        call.resolve()
    }

    /// A request for an account that isn't the active one, on its own circuits.
    /// No answer when accounts aren't kept apart: the page then sends it itself.
    /// Requests and answers: src/lib/utils/hostFetch.ts.
    @objc func accountRequest(_ call: CAPPluginCall) {
        guard ZamProxy.isolated(ProxyPlugin.prefs) else {
            call.resolve()
            return
        }
        func fail(_ error: String) {
            call.resolve(["answer": ["ok": false, "error": error] as [String: Any]])
        }
        guard let id = call.getString("id"), !id.isEmpty,
              let account = call.getString("account"), !account.isEmpty,
              let url = URL(string: call.getString("url") ?? ""),
              ["http", "https"].contains(url.scheme?.lowercased() ?? ""),
              let method = call.getString("method") else {
            fail("bad request")
            return
        }
        let config = URLSessionConfiguration.ephemeral
        config.httpShouldSetCookies = false
        config.httpCookieStorage = nil
        config.urlCache = nil
        config.timeoutIntervalForRequest = accountRequestTimeout
        do {
            try ZamProxy.apply(to: config, account: account, directHosts: ProxyPlugin.directHosts)
        } catch {
            fail(errorText(error))
            return
        }
        var request = URLRequest(url: url)
        request.httpMethod = method
        for header in call.getArray("headers", [String].self) ?? [] where header.count == 2 {
            request.setValue(header[1], forHTTPHeaderField: header[0])
        }
        if let body = call.getString("body") { request.httpBody = Data(body.utf8) }

        let session = URLSession(configuration: config, delegate: ReturnRedirects(), delegateQueue: nil)
        let task = session.dataTask(with: request) { data, response, error in
            AccountTasks.remove(id)
            guard let http = response as? HTTPURLResponse, error == nil else {
                fail(error?.localizedDescription ?? "no response")
                return
            }
            let body = data ?? Data()
            guard body.count <= maxAccountBody else {
                fail("response too large")
                return
            }
            var headers: [[String]] = []
            for (name, value) in http.allHeaderFields {
                headers.append([String(describing: name), String(describing: value)])
            }
            call.resolve(["answer": [
                "ok": true,
                "status": http.statusCode,
                "headers": headers,
                "body": body.base64EncodedString(),
            ] as [String: Any]])
        }
        AccountTasks.add(id, task)
        task.resume()
        session.finishTasksAndInvalidate()
    }

    @objc func accountCancel(_ call: CAPPluginCall) {
        AccountTasks.remove(call.getString("id") ?? "")?.cancel()
        call.resolve()
    }

    @objc func callTargets(_ call: CAPPluginCall) {
        if ProxyPlugin.prefs.calls == "direct" {
            let hosts = call.getArray("hosts", String.self) ?? []
            var changed = false
            for raw in hosts {
                if ProxyPlugin.directHosts.count >= 64 { break }
                guard let host = isValidBypassHost(raw) else { continue }
                if !ProxyPlugin.directHosts.contains(host) {
                    ProxyPlugin.directHosts.append(host)
                    changed = true
                }
            }
            if changed {
                do {
                    ProxyPlugin.lastError = try ProxyPlugin.push(
                        ProxyPlugin.prefs,
                        to: bridge?.webView?.configuration.websiteDataStore
                    )
                } catch {
                    ProxyPlugin.lastError = errorText(error)
                }
            }
        }
        call.resolve()
    }

    // MARK: - State

    private static func infoPayload() -> [String: Any] {
        var error: Any = NSNull()
        if let text = lastError {
            error = text
        }
        return [
            "mode": prefs.mode,
            "rules": prefs.rules,
            "bypass": prefs.bypass,
            "username": prefs.username,
            "password": prefs.password,
            "isolate": prefs.isolate,
            "pacUrl": "",
            "calls": prefs.calls,
            "launchFlags": [String](),
            "callBypassAddresses": directHosts,
            "callBypassAvailable": supported,
            "error": error,
            "isolated": ZamProxy.isolated(prefs),
            "accountRequests": true,
            "supported": supported,
            "modes": ["system", "direct", "manual"],
            "callModes": supported ? ["default", "direct"] : ["default"],
        ]
    }

    /// Store `next` and persist it, unless its rules can't be used. Then the
    /// previous setting stays in force and the error is reported.
    private static func commit(_ next: ProxyPrefs, store: WKWebsiteDataStore?) {
        do {
            lastError = try push(next, to: store)
            prefs = next
            ZamProxy.savePrefs(next)
        } catch {
            lastError = errorText(error)
        }
    }

    /// Push `p` into the data store. Throws (and leaves the store as it was)
    /// when the rules can't be used. Returns the note to report, or nil.
    private static func push(_ p: ProxyPrefs, to store: WKWebsiteDataStore?) throws -> String? {
        if #available(iOS 17.0, *) {
            let configs = try ZamProxy.configurations(for: p, directHosts: directHosts)
            store?.proxyConfigurations = configs
            return directNote(for: p)
        }
        return p.mode == "system" ? nil : "Proxy needs iOS 17 or later"
    }

    /// "direct" can't override an OS proxy, so say so when one is configured.
    private static func directNote(for p: ProxyPrefs) -> String? {
        guard p.mode == "direct", systemProxyEnabled() else { return nil }
        return "An OS proxy is set. iOS keeps using it, so direct can't bypass it."
    }

    private static func systemProxyEnabled() -> Bool {
        guard let settings = CFNetworkCopySystemProxySettings()?.takeRetainedValue() as? [String: Any] else {
            return false
        }
        for key in ["HTTPEnable", "HTTPSEnable", "SOCKSEnable", "ProxyAutoConfigEnable"] {
            if let flag = settings[key] as? NSNumber, flag.intValue != 0 {
                return true
            }
        }
        return false
    }
}
