import Foundation
import CryptoKit

/// Network contract for WebBundleStore (implemented by WebBundlePlugin).
protocol WebBundleNet {
    func getText(url: String) throws -> String
    func download(url: String, dest: URL, maxBytes: Int64, progress: @escaping (Double) -> Void) throws
}

/// iOS counterpart of android/app/src/main/java/moe/crafty/matrix/WebBundleStore.java.
/// Manages staged bundles, active selection, bad-bundle bans, and boot-attempt rollback.
final class WebBundleStore {
    enum FoundKind: String {
        case none
        case shell
        case bundle
    }

    final class Found {
        var kind: FoundKind = .none
        var version: String?
        var staged: Bool = false
        var manifest: [String: Any]?
        var assetUrl: String?
    }

    static let releaseURL = "https://api.github.com/repos/az4521/Zam/releases/latest"
    static let assetURLPrefix = "https://github.com/az4521/Zam/releases/download/"
    private static let manifestAsset = "zam-bundle.json"
    private static let maxBundleBytes: Int64 = 300 * 1024 * 1024
    private static let safeVersionRegex = try! NSRegularExpression(
        pattern: "^\\d+\\.\\d+\\.\\d+(-[0-9A-Za-z.-]+)?$"
    )

    private let dir: URL
    private let shellVersion: String
    private let shellHash: String
    private let publicKey: String
    private let activeFile: URL
    private let badFile: URL
    private let bootFile: URL
    private let lock = NSLock()

    private var current: String

    init(dir: URL, shellVersion: String, shellHash: String, publicKey: String) {
        self.dir = dir
        self.shellVersion = shellVersion
        self.shellHash = shellHash
        self.publicKey = publicKey
        self.activeFile = dir.appendingPathComponent("active.json")
        self.badFile = dir.appendingPathComponent("bad.json")
        self.bootFile = dir.appendingPathComponent("boot-attempt.json")
        self.current = shellVersion
    }

    static func compareVersions(_ a: String, _ b: String) -> Int {
        let x = core(a)
        let y = core(b)
        for i in 0..<3 {
            if x[i] != y[i] { return x[i] < y[i] ? -1 : 1 }
        }
        let px = pre(a)
        let py = pre(b)
        if px == nil && py == nil { return 0 }
        if px == nil { return 1 }
        if py == nil { return -1 }
        if px! == py! { return 0 }
        return px! < py! ? -1 : 1
    }

    private static func core(_ v: String) -> [Int] {
        let c = v.split(separator: "-", maxSplits: 1, omittingEmptySubsequences: false).first.map(String.init) ?? v
        let parts = c.split(separator: ".", omittingEmptySubsequences: false)
        var n = [0, 0, 0]
        for i in 0..<min(3, parts.count) {
            n[i] = Int(parts[i]) ?? 0
        }
        return n
    }

    private static func pre(_ v: String) -> String? {
        let p = v.split(separator: "-", maxSplits: 1, omittingEmptySubsequences: false)
        return p.count > 1 ? String(p[1]) : nil
    }

    private static func isSafeVersion(_ v: String) -> Bool {
        let range = NSRange(v.startIndex..<v.endIndex, in: v)
        return safeVersionRegex.firstMatch(in: v, options: [], range: range) != nil
    }

    private func bundleDir(_ version: String) -> URL {
        return dir.appendingPathComponent(version, isDirectory: true)
    }

    private func ensureDir() throws {
        var base = dir
        try FileManager.default.createDirectory(at: base, withIntermediateDirectories: true)
        var vals = URLResourceValues()
        vals.isExcludedFromBackup = true
        try? base.setResourceValues(vals)
    }

    private static func readObject(_ url: URL) -> [String: Any]? {
        guard let data = try? Data(contentsOf: url),
              let obj = try? JSONSerialization.jsonObject(with: data, options: []) as? [String: Any]
        else { return nil }
        return obj
    }

    private static func writeAtomic(_ url: URL, json: Any) throws {
        let data = try JSONSerialization.data(withJSONObject: json, options: [])
        try data.write(to: url, options: .atomic)
    }

    private static func versionIn(_ url: URL) -> String? {
        return readObject(url)?["version"] as? String
    }

    private func bad() -> [String] {
        guard let data = try? Data(contentsOf: badFile),
              let arr = try? JSONSerialization.jsonObject(with: data, options: []) as? [String]
        else { return [] }
        return arr
    }

    private func writeBad(_ list: [String]) throws {
        try WebBundleStore.writeAtomic(badFile, json: list)
    }

    private func stagedOk(_ version: String?) -> Bool {
        guard let version = version, WebBundleStore.isSafeVersion(version) else { return false }
        let folder = bundleDir(version)
        guard let meta = WebBundleStore.readObject(folder.appendingPathComponent("meta.json")) else {
            return false
        }
        return (meta["version"] as? String) == version
            && (meta["shellHash"] as? String) == shellHash
            && FileManager.default.fileExists(atPath: folder.appendingPathComponent("index.html").path)
    }

    private func newestStaged() -> String? {
        guard let names = try? FileManager.default.contentsOfDirectory(atPath: dir.path) else {
            return nil
        }
        let banned = Set(bad())
        var best: String?
        for name in names {
            if !stagedOk(name) || banned.contains(name) { continue }
            if best == nil || WebBundleStore.compareVersions(name, best!) > 0 {
                best = name
            }
        }
        return best
    }

    private func prune(keep: [String]) {
        let kept = Set(keep)
        guard let names = try? FileManager.default.contentsOfDirectory(atPath: dir.path) else {
            return
        }
        for name in names where !kept.contains(name) {
            if WebBundleStore.isSafeVersion(name) || name.hasPrefix(".dl-") || name.hasPrefix(".tmp-") {
                try? FileManager.default.removeItem(at: dir.appendingPathComponent(name))
            }
        }
    }

    // MARK: - Lifecycle

    func launchRoot(applyStaged: Bool) throws -> String? {
        lock.lock()
        defer { lock.unlock() }
        try ensureDir()
        let fm = FileManager.default

        if fm.fileExists(atPath: bootFile.path) {
            var list = bad()
            if let attempt = WebBundleStore.versionIn(bootFile), !list.contains(attempt) {
                list.append(attempt)
            }
            try writeBad(list)
            try? fm.removeItem(at: bootFile)
            try? fm.removeItem(at: activeFile)
        }

        var version = WebBundleStore.versionIn(activeFile)
        if applyStaged, let newest = newestStaged() {
            let baseline = version ?? shellVersion
            if WebBundleStore.compareVersions(newest, baseline) > 0 {
                version = newest
                try WebBundleStore.writeAtomic(activeFile, json: ["version": newest])
                try WebBundleStore.writeAtomic(bootFile, json: ["version": newest])
            }
        }

        let banned = Set(bad())
        guard let chosen = version,
              stagedOk(chosen),
              !banned.contains(chosen),
              WebBundleStore.compareVersions(chosen, shellVersion) > 0
        else {
            if version != nil {
                try? fm.removeItem(at: activeFile)
            }
            if let staged = newestStaged() {
                prune(keep: [staged])
            } else {
                prune(keep: [])
            }
            return nil
        }

        current = chosen
        if let staged = newestStaged(), staged != chosen {
            prune(keep: [chosen, staged])
        } else {
            prune(keep: [chosen])
        }
        return bundleDir(chosen).path
    }

    func markReady() {
        lock.lock()
        defer { lock.unlock() }
        try? FileManager.default.removeItem(at: bootFile)
    }

    func stagedVersion() -> String? {
        lock.lock()
        defer { lock.unlock() }
        guard let v = newestStaged(),
              WebBundleStore.compareVersions(v, current) > 0
        else { return nil }
        return v
    }

    // MARK: - Check / Download / Apply

    func check(net: WebBundleNet) throws -> Found {
        let out = Found()
        let releaseText = try net.getText(url: WebBundleStore.releaseURL)
        guard let releaseData = releaseText.data(using: .utf8),
              let release = try? JSONSerialization.jsonObject(with: releaseData, options: []) as? [String: Any]
        else {
            throw WebBundleError("release feed is unreadable")
        }
        guard let assets = release["assets"] as? [[String: Any]] else { return out }
        guard let manifestUrl = WebBundleStore.assetUrl(assets, name: WebBundleStore.manifestAsset) else {
            return out
        }
        guard manifestUrl.hasPrefix(WebBundleStore.assetURLPrefix) else {
            throw WebBundleError("web bundle manifest is not on the release host")
        }

        let manifestText = try net.getText(url: manifestUrl)
        guard let manifestData = manifestText.data(using: .utf8),
              let manifest = try? JSONSerialization.jsonObject(with: manifestData, options: []) as? [String: Any]
        else {
            throw WebBundleError("web bundle manifest is unreadable")
        }
        guard WebBundleFormat.verifyIosManifest(manifest, publicKeyBase64: publicKey) else {
            throw WebBundleError("web bundle manifest signature is invalid")
        }
        guard let version = manifest["version"] as? String, WebBundleStore.isSafeVersion(version) else {
            throw WebBundleError("web bundle manifest has a bad version")
        }

        lock.lock()
        let cur = current
        let banned = Set(bad())
        lock.unlock()

        if WebBundleStore.compareVersions(version, cur) <= 0 { return out }
        if banned.contains(version) { return out }

        let manifestIosHash = manifest["iosShellHash"] as? String ?? ""
        if manifestIosHash != shellHash {
            out.kind = .shell
            out.version = version
            return out
        }

        out.kind = .bundle
        out.version = version
        if stagedOk(version) {
            out.staged = true
            return out
        }
        guard let fileName = manifest["file"] as? String,
              let url = WebBundleStore.assetUrl(assets, name: fileName),
              url.hasPrefix(WebBundleStore.assetURLPrefix)
        else {
            throw WebBundleError("web bundle file is missing from the release")
        }
        out.manifest = manifest
        out.assetUrl = url
        return out
    }

    private static func assetUrl(_ assets: [[String: Any]], name: String) -> String? {
        for a in assets {
            if (a["name"] as? String) == name {
                return a["browser_download_url"] as? String
            }
        }
        return nil
    }

    func download(found: Found, net: WebBundleNet, progress: @escaping (Double) -> Void) throws {
        guard let version = found.version,
              let manifest = found.manifest,
              let assetUrl = found.assetUrl,
              let sizeNum = manifest["size"] as? NSNumber,
              let expectedSha = manifest["sha512"] as? String
        else {
            throw WebBundleError("No web bundle to download")
        }
        let expectedSize = sizeNum.int64Value
        try ensureDir()

        let fm = FileManager.default
        let archive = dir.appendingPathComponent(".dl-\(version)")
        let unpacked = dir.appendingPathComponent(".tmp-\(version)", isDirectory: true)
        let finalDir = bundleDir(version)

        try? fm.removeItem(at: unpacked)
        try? fm.removeItem(at: archive)
        defer {
            try? fm.removeItem(at: archive)
            try? fm.removeItem(at: unpacked)
        }

        let maxBytes = min(expectedSize, WebBundleStore.maxBundleBytes)
        try net.download(url: assetUrl, dest: archive, maxBytes: maxBytes, progress: progress)

        let attrs = try fm.attributesOfItem(atPath: archive.path)
        let actualSize = (attrs[.size] as? NSNumber)?.int64Value ?? -1
        guard actualSize == expectedSize else {
            throw WebBundleError("web bundle does not match its manifest")
        }
        guard WebBundleStore.sha512Matches(file: archive, expectedBase64: expectedSha) else {
            throw WebBundleError("web bundle does not match its manifest")
        }

        try WebBundleFormat.unpack(archive: archive, destDir: unpacked)
        try WebBundleStore.writeAtomic(
            unpacked.appendingPathComponent("meta.json"),
            json: ["version": version, "shellHash": shellHash]
        )

        try? fm.removeItem(at: finalDir)
        try fm.moveItem(at: unpacked, to: finalDir)

        lock.lock()
        let cur = current
        lock.unlock()
        prune(keep: [cur, version])
    }

    private static func sha512Matches(file: URL, expectedBase64: String) -> Bool {
        guard let expected = Data(base64Encoded: expectedBase64, options: .ignoreUnknownCharacters),
              let handle = try? FileHandle(forReadingFrom: file)
        else { return false }
        defer { try? handle.close() }
        var hasher = SHA512()
        while true {
            let chunk = (try? handle.read(upToCount: 65536)) ?? nil
            guard let chunk = chunk, !chunk.isEmpty else { break }
            hasher.update(data: chunk)
        }
        let digest = Data(hasher.finalize())
        return digest == expected
    }

    func apply(version: String) throws -> String {
        lock.lock()
        defer { lock.unlock() }
        guard stagedOk(version) else {
            throw WebBundleError("no such staged bundle")
        }
        try WebBundleStore.writeAtomic(activeFile, json: ["version": version])
        try WebBundleStore.writeAtomic(bootFile, json: ["version": version])
        current = version
        return bundleDir(version).path
    }
}
