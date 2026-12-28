// The user's proxy for requests made outside the web view, and the settings
// behind it. Shared by the app and its extensions (each target compiles its own
// copy). The web view's half is ProxyPlugin.swift; the Android counterpart is
// ZamProxy.java.
//
// Every request that carries an access token must name its account: with
// circuit isolation it then takes that account's own Tor circuits, whichever
// account the app has open.
import Foundation
import Network
import CryptoKit

enum ZamProxy {
    private static let prefsKey = "zam_proxy_prefs"
    private static let lock = NSLock()

    // Isolation: credentials derive from this run's key and the account (per
    // account only; the system can't pick them per server).
    private static let isolationKey = SymmetricKey(size: .bits256)
    private static var activeAccount = UUID().uuidString
    private static var sessions: [String: URLSession] = [:]
    private static var sessionPrefs: ProxyPrefs?

    /// Whose traffic the web view's is ("" = signing in). False if unchanged.
    static func setActiveAccount(_ name: String) -> Bool {
        lock.lock()
        defer { lock.unlock() }
        if name == activeAccount { return false }
        activeAccount = name.isEmpty ? UUID().uuidString : name
        return true
    }

    // MARK: - Settings

    static func loadPrefs() -> ProxyPrefs {
        // The app's own copy is older than the shared one, which extensions read.
        for defaults in [AppGroup.defaults, UserDefaults.standard] {
            if let data = defaults.data(forKey: prefsKey),
               let saved = try? JSONDecoder().decode(ProxyPrefs.self, from: data) {
                return saved
            }
        }
        return ProxyPrefs(mode: nil, rules: nil, bypass: nil)
    }

    static func savePrefs(_ prefs: ProxyPrefs) {
        guard let data = try? JSONEncoder().encode(prefs) else { return }
        UserDefaults.standard.set(data, forKey: prefsKey)
        AppGroup.defaults.set(data, forKey: prefsKey)
    }

    /// Whether accounts really are kept on circuits of their own.
    static func isolated(_ prefs: ProxyPrefs) -> Bool {
        guard #available(iOS 17.0, *), prefs.mode == "manual", prefs.isolate,
              let hops = try? parseRules(prefs.rules) else { return false }
        for hop in hops {
            switch hop {
            case .direct: return false
            case let .server(socks, _, _): if socks { return true }
            }
        }
        return false
    }

    // MARK: - Requests

    /// The proxies for `prefs`, signed in to as `account` (nil: the active one).
    @available(iOS 17.0, *)
    static func configurations(for prefs: ProxyPrefs, account: String? = nil,
                               directHosts: [String] = []) throws -> [ProxyConfiguration] {
        lock.lock()
        let name = account ?? activeAccount
        lock.unlock()
        let mac = HMAC<SHA256>.authenticationCode(for: Data(name.utf8), using: isolationKey)
        let hex = mac.map { String(format: "%02x", $0) }.joined()
        return try proxyConfigurations(for: prefs, directHosts: directHosts,
                                       isolation: (String(hex.prefix(32)), String(hex.suffix(32))))
    }

    /// Send `config`'s requests through the user's proxy. Throws when the
    /// setting can't be used: the request must then fail, not go around it.
    /// Below iOS 17 there is no proxy, in the web view either.
    static func apply(to config: URLSessionConfiguration, account: String? = nil,
                      directHosts: [String] = []) throws {
        guard #available(iOS 17.0, *) else { return }
        config.proxyConfigurations = try configurations(for: loadPrefs(), account: account,
                                                        directHosts: directHosts)
    }

    /// A session for one account's requests, kept while the setting stays.
    static func session(account: String) throws -> URLSession {
        let prefs = loadPrefs()
        lock.lock()
        if prefs != sessionPrefs {
            sessions.values.forEach { $0.finishTasksAndInvalidate() }
            sessions = [:]
            sessionPrefs = prefs
        }
        let kept = sessions[account]
        lock.unlock()
        if let kept = kept { return kept }
        let config = URLSessionConfiguration.ephemeral
        try apply(to: config, account: account)
        let session = URLSession(configuration: config)
        lock.lock()
        defer { lock.unlock() }
        // The setting changed meanwhile: used once, not kept.
        if prefs == sessionPrefs { sessions[account] = session }
        return session
    }
}

/// Same normalisation as ZamProxy.Prefs on Android.
struct ProxyPrefs: Codable, Equatable {
    var mode: String
    var rules: String
    var bypass: String
    var calls: String
    var username: String
    var password: String
    /// Random SOCKS5 credentials per account, so Tor separates their circuits.
    var isolate: Bool

    init(mode: String?, rules: String?, bypass: String?, calls: String? = nil,
         username: String? = nil, password: String? = nil, isolate: Bool? = nil) {
        let m = mode ?? "system"
        self.mode = (m == "direct" || m == "manual") ? m : "system"
        self.rules = cleanText(rules, limit: 1000)
        self.bypass = cleanText(bypass, limit: 4000)
        self.calls = calls == "direct" ? "direct" : "default"
        self.username = cleanCredential(username)
        self.password = cleanCredential(password)
        self.isolate = isolate ?? false
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        self.init(
            mode: try container.decodeIfPresent(String.self, forKey: .mode),
            rules: try container.decodeIfPresent(String.self, forKey: .rules),
            bypass: try container.decodeIfPresent(String.self, forKey: .bypass),
            calls: try container.decodeIfPresent(String.self, forKey: .calls),
            username: try container.decodeIfPresent(String.self, forKey: .username),
            password: try container.decodeIfPresent(String.self, forKey: .password),
            isolate: try container.decodeIfPresent(Bool.self, forKey: .isolate)
        )
    }
}

enum ProxyHop {
    case direct
    case server(socks: Bool, host: String, port: UInt16)
}

struct ProxyRuleError: Error {
    let message: String
}

private func cleanText(_ value: String?, limit: Int) -> String {
    guard let value = value else { return "" }
    let flat = value
        .replacingOccurrences(of: "\r", with: " ")
        .replacingOccurrences(of: "\n", with: " ")
    let trimmed = flat.trimmingCharacters(in: .whitespacesAndNewlines)
    return String(trimmed.prefix(limit))
}

/// As typed: a password may start or end with a space.
private func cleanCredential(_ value: String?) -> String {
    let flat = (value ?? "")
        .replacingOccurrences(of: "\r", with: "")
        .replacingOccurrences(of: "\n", with: "")
    return String(flat.prefix(255))
}

/// Chromium-style rules, as Android parses them: "socks5://h:p", "h:p" (HTTP),
/// fallbacks separated by commas or spaces, and "http=..." / "https=..." scopes.
private func parseRules(_ rules: String) throws -> [ProxyHop] {
    var hops: [ProxyHop] = []
    for rawPart in rules.components(separatedBy: ";") {
        var part = rawPart.trimmingCharacters(in: .whitespacesAndNewlines)
        if part.isEmpty { continue }
        // WebKit has no per-scheme proxy, so a scope is checked and then ignored.
        if let eq = part.firstIndex(of: "=") {
            let scheme = part[..<eq].trimmingCharacters(in: .whitespaces).lowercased()
            if !scheme.isEmpty && scheme.allSatisfy({ $0.isLetter }) {
                if scheme != "http" && scheme != "https" {
                    throw ProxyRuleError(message: "Unsupported rule scheme: \(scheme)")
                }
                part = String(part[part.index(after: eq)...])
                    .trimmingCharacters(in: .whitespacesAndNewlines)
            }
        }
        let separators = CharacterSet(charactersIn: ", \t\r\n")
        for url in part.components(separatedBy: separators) where !url.isEmpty {
            hops.append(try parseHop(url))
        }
    }
    if hops.isEmpty {
        throw ProxyRuleError(message: "No proxy server given")
    }
    return hops
}

private func parseHop(_ rule: String) throws -> ProxyHop {
    var scheme = "http"
    var rest = rule
    if let range = rule.range(of: "://") {
        scheme = rule[..<range.lowerBound].lowercased()
        rest = String(rule[range.upperBound...])
    }
    if let slash = rest.firstIndex(of: "/") {
        rest = String(rest[..<slash])
    }
    if scheme == "direct" { return .direct }

    let socks: Bool
    switch scheme {
    case "http":
        socks = false
    case "socks", "socks5":
        socks = true
    default:
        // https needs TLS to the proxy, which the iOS API call used here does not set up.
        throw ProxyRuleError(message: "Unsupported proxy scheme: \(scheme)")
    }

    let bad = ProxyRuleError(message: "Bad proxy address: \(rule)")
    var host = rest
    var port = socks ? 1080 : 80
    if rest.hasPrefix("[") {
        guard let close = rest.firstIndex(of: "]") else { throw bad }
        host = String(rest[rest.index(after: rest.startIndex)..<close])
        let after = String(rest[rest.index(after: close)...])
        if !after.isEmpty {
            guard after.hasPrefix(":"), let p = Int(after.dropFirst()) else { throw bad }
            port = p
        }
    } else {
        let pieces = rest.split(separator: ":", omittingEmptySubsequences: false)
        if pieces.count == 2 {
            host = String(pieces[0])
            guard let p = Int(pieces[1]) else { throw bad }
            port = p
        } else if pieces.count != 1 {
            throw bad
        }
    }
    guard !host.isEmpty, port >= 1, port <= 65535 else { throw bad }
    return .server(socks: socks, host: host, port: UInt16(port))
}

/// Bypass list to WebKit's excludedDomains. CIDR ranges and <local> have no
/// equivalent and are dropped.
private func excludedDomains(_ bypass: String) -> [String] {
    var out: [String] = []
    let separators = CharacterSet(charactersIn: ",; \t\r\n")
    for raw in bypass.components(separatedBy: separators) {
        var entry = raw.lowercased()
        if entry.isEmpty || entry == "<local>" { continue }
        if let range = entry.range(of: "://") {
            entry = String(entry[range.upperBound...])
        }
        if entry.contains("/") { continue }
        if entry.hasPrefix("*.") {
            entry = String(entry.dropFirst(2))
        }
        if entry.isEmpty || entry.contains("*") { continue }
        out.append(entry)
    }
    return out
}

/// The proxy list for `prefs`. Empty means WebKit's own handling: system proxy
/// settings in "system", and "direct" (and manual with no rules) go direct.
@available(iOS 17.0, *)
private func proxyConfigurations(for prefs: ProxyPrefs, directHosts: [String],
                                 isolation: (username: String, password: String)) throws -> [ProxyConfiguration] {
    guard prefs.mode == "manual", !prefs.rules.isEmpty else { return [] }
    var excluded = excludedDomains(prefs.bypass)
    if prefs.calls == "direct" {
        var seen = Set(excluded)
        for host in directHosts where seen.insert(host).inserted {
            excluded.append(host)
        }
    }
    var configs: [ProxyConfiguration] = []
    for hop in try parseRules(prefs.rules) {
        switch hop {
        case .direct:
            // A direct rule ends the list: anything after it is never needed.
            return configs
        case let .server(socks, host, port):
            guard let nwPort = NWEndpoint.Port(rawValue: port) else { continue }
            let endpoint = NWEndpoint.hostPort(host: NWEndpoint.Host(host), port: nwPort)
            var config = socks
                ? ProxyConfiguration(socksv5Proxy: endpoint)
                : ProxyConfiguration(httpCONNECTProxy: endpoint)
            if socks && prefs.isolate {
                config.applyCredential(username: isolation.username, password: isolation.password)
            } else if !prefs.username.isEmpty || !prefs.password.isEmpty {
                config.applyCredential(username: prefs.username, password: prefs.password)
            }
            config.excludedDomains = excluded
            configs.append(config)
        }
    }
    return configs
}
