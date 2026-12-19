import Foundation

/// Process-wide pieces of the iOS web-bundle updater: the single WebBundleStore,
/// the "automatic updates" preference, and launch-time selection before the
/// WKWebView starts loading.
enum WebBundleHost {
    private static let autoKey = "zam_web_bundle_auto"
    private static let lock = NSLock()
    private static var storeResolved = false
    private static var cachedStore: WebBundleStore?

    static func store() -> WebBundleStore? {
        lock.lock()
        defer { lock.unlock() }
        if storeResolved { return cachedStore }
        storeResolved = true

        guard let url = Bundle.main.url(
            forResource: "shell-hash",
            withExtension: "json",
            subdirectory: "public"
        ),
              let data = try? Data(contentsOf: url),
              let obj = try? JSONSerialization.jsonObject(with: data, options: []) as? [String: Any],
              let hash = obj["hash"] as? String,
              !hash.isEmpty
        else {
            return nil
        }

        let version = (Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String) ?? "0.0.0"
        guard let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first else {
            return nil
        }
        let dir = base.appendingPathComponent("web-bundles", isDirectory: true)
        cachedStore = WebBundleStore(
            dir: dir,
            shellVersion: version,
            shellHash: hash,
            publicKey: WebBundleKey.publicKey
        )
        return cachedStore
    }

    static func autoEnabled() -> Bool {
        if UserDefaults.standard.object(forKey: autoKey) == nil { return true }
        return UserDefaults.standard.bool(forKey: autoKey)
    }

    static func setAuto(_ enabled: Bool) {
        UserDefaults.standard.set(enabled, forKey: autoKey)
    }

    static func prepareLaunch() -> String? {
        guard let s = store() else { return nil }
        return try? s.launchRoot(applyStaged: autoEnabled())
    }

    static func applyStaged() throws -> String? {
        guard let s = store(), let version = s.stagedVersion() else { return nil }
        return try s.apply(version: version)
    }
}
