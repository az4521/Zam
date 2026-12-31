// Shared by the app and its extensions (each target compiles its own copy).
//
// Decrypts one encrypted event for a notification while Zam isn't running.
// The page's crypto store lives inside WKWebView, where an extension can't
// reach it, so the page hands over the message keys it has (pushKeys.ts):
// one "megolm" key per sender and conversation, plus the key to the account's
// server-side key backup for ones this phone hasn't received yet.
//
// Read only: no key is ever created, sent or used up here, so the page's own
// encryption state can't get out of step.
import Foundation
#if canImport(CryptoKit)
import CryptoKit
#else
import Crypto
import _CryptoExtras
#endif
#if canImport(CommonCrypto)
import CommonCrypto
#endif
#if canImport(Security)
import Security
#endif

// MARK: - Megolm (https://spec.matrix.org, vodozemac/libolm wire format)

enum Megolm {
    /// A key exported by the page: version 1, index, 128-byte ratchet, Ed25519 key.
    struct SessionKey {
        var index: UInt32
        var ratchet: [Data]     // R0...R3
        let signingKey: Data

        init?(base64: String) {
            guard let raw = PushBase64.decode(base64), raw.count == 165, raw[0] == 1 else { return nil }
            index = raw[1..<5].reduce(0) { $0 << 8 | UInt32($1) }
            ratchet = (0..<4).map { Data(raw[(5 + $0 * 32)..<(37 + $0 * 32)]) }
            signingKey = Data(raw[133..<165])
        }

        var sessionId: String { PushBase64.encode(signingKey) }

        private mutating func rehash(from: Int, to: Int) {
            ratchet[to] = Data(HMAC<SHA256>.authenticationCode(for: Data([UInt8(to)]),
                                                               using: SymmetricKey(data: ratchet[from])))
        }

        /// Move forward to `target`. The ratchet can't go back.
        mutating func advance(to target: UInt32) -> Bool {
            guard target >= index else { return false }
            for j in 0..<4 {
                let shift = UInt32((3 - j) * 8)
                // Steps this part still has to take.
                var steps = ((target >> shift) &- (index >> shift)) & 0xff
                if steps == 0 {
                    // The parts above have moved past a full turn of this one.
                    if target < index { steps = 0x100 } else { continue }
                }
                // All but the last step change only this part.
                while steps > 1 {
                    rehash(from: j, to: j)
                    steps -= 1
                }
                // The last step also reseeds every part below it.
                for k in stride(from: 3, through: j, by: -1) { rehash(from: j, to: k) }
                index = shift == 0 ? target : (target >> shift) << shift
            }
            return index == target
        }
    }

    /// The decrypted payload of an m.megolm.v1.aes-sha2 ciphertext, or nil.
    static func decrypt(ciphertext: String, with key: SessionKey) -> Data? {
        guard let message = PushBase64.decode(ciphertext), message.count > 1 + 8 + 64, message[0] == 3 else {
            return nil
        }
        let signed = Data(message[0..<(message.count - 64)])
        let signature = Data(message[(message.count - 64)...])
        guard let publicKey = try? Curve25519.Signing.PublicKey(rawRepresentation: key.signingKey),
              publicKey.isValidSignature(signature, for: signed) else { return nil }

        let body = Data(signed[0..<(signed.count - 8)])
        let mac = Data(signed[(signed.count - 8)...])
        guard let (index, encrypted) = fields(body) else { return nil }

        var current = key
        guard current.advance(to: index) else { return nil }
        let keys = Array(HKDF<SHA256>.deriveKey(
            inputKeyMaterial: SymmetricKey(data: current.ratchet.reduce(Data(), +)),
            salt: Data(),
            info: Data("MEGOLM_KEYS".utf8),
            outputByteCount: 80
        ).withUnsafeBytes { Data($0) })
        let expected = Data(HMAC<SHA256>.authenticationCode(
            for: body, using: SymmetricKey(data: Data(keys[32..<64])))).prefix(8)
        guard expected == mac else { return nil }
        return PushAES.cbcDecrypt(encrypted, key: Data(keys[0..<32]), iv: Data(keys[64..<80]))
    }

    /// The message index (field 1) and ciphertext (field 2) after the version byte.
    private static func fields(_ data: Data) -> (UInt32, Data)? {
        let bytes = [UInt8](data)
        var at = 1
        func varint() -> UInt64? {
            var value: UInt64 = 0
            var shift: UInt64 = 0
            while at < bytes.count, shift < 64 {
                let byte = bytes[at]
                at += 1
                value |= UInt64(byte & 0x7f) << shift
                if byte & 0x80 == 0 { return value }
                shift += 7
            }
            return nil
        }
        var index: UInt32?
        var encrypted: Data?
        while at < bytes.count {
            guard let tag = varint() else { return nil }
            switch tag & 7 {
            case 0:
                guard let value = varint() else { return nil }
                if tag == 0x08 {
                    guard let small = UInt32(exactly: value) else { return nil }
                    index = small
                }
            case 2:
                guard let length = varint(), length <= UInt64(bytes.count - at) else { return nil }
                if tag == 0x12 { encrypted = Data(bytes[at..<(at + Int(length))]) }
                at += Int(length)
            default:
                return nil
            }
        }
        guard let i = index, let e = encrypted else { return nil }
        return (i, e)
    }
}

// MARK: - Server-side key backup (m.megolm_backup.v1.curve25519-aes-sha2)

enum KeyBackup {
    /// The session key inside one backed-up session's `session_data`, or nil.
    static func sessionKey(ephemeral: String, ciphertext: String, privateKey: Data) -> String? {
        guard let ephemeralKey = PushBase64.decode(ephemeral),
              let encrypted = PushBase64.decode(ciphertext),
              let own = try? Curve25519.KeyAgreement.PrivateKey(rawRepresentation: privateKey),
              let theirs = try? Curve25519.KeyAgreement.PublicKey(rawRepresentation: ephemeralKey),
              let shared = try? own.sharedSecretFromKeyAgreement(with: theirs) else { return nil }
        let keys = Array(shared.hkdfDerivedSymmetricKey(
            using: SHA256.self, salt: Data(), sharedInfo: Data(), outputByteCount: 80
        ).withUnsafeBytes { Data($0) })
        // The backup format's own MAC doesn't cover the ciphertext, so there is
        // nothing useful to check here: the caller checks that the key inside
        // belongs to the session, and Megolm checks the message's signature.
        guard let clear = PushAES.cbcDecrypt(encrypted, key: Data(keys[0..<32]), iv: Data(keys[64..<80])),
              let object = (try? JSONSerialization.jsonObject(with: clear)) as? [String: Any] else { return nil }
        return object["session_key"] as? String
    }
}

// MARK: - Helpers

enum PushBase64 {
    /// Matrix uses unpadded base64.
    static func decode(_ text: String) -> Data? {
        let bare = text.replacingOccurrences(of: "=", with: "")
        return Data(base64Encoded: bare + String(repeating: "=", count: (4 - bare.count % 4) % 4))
    }

    static func encode(_ data: Data) -> String {
        data.base64EncodedString().replacingOccurrences(of: "=", with: "")
    }
}

enum PushAES {
    static func cbcDecrypt(_ data: Data, key: Data, iv: Data) -> Data? {
        guard !data.isEmpty, data.count % 16 == 0 else { return nil }
        #if canImport(CommonCrypto)
        var out = [UInt8](repeating: 0, count: data.count + kCCBlockSizeAES128)
        let capacity = out.count
        var written = 0
        let status = CCCrypt(CCOperation(kCCDecrypt), CCAlgorithm(kCCAlgorithmAES), CCOptions(kCCOptionPKCS7Padding),
                             [UInt8](key), key.count, [UInt8](iv), [UInt8](data), data.count,
                             &out, capacity, &written)
        guard status == CCCryptorStatus(kCCSuccess) else { return nil }
        return Data(out[0..<written])
        #else
        guard let ivec = try? AES._CBC.IV(ivBytes: iv) else { return nil }
        return try? AES._CBC.decrypt(data, using: SymmetricKey(data: key), iv: ivec)
        #endif
    }
}

// MARK: - The handed-over keys

/// One account's keys, in the App Group, encrypted with a key that only this
/// phone's keychain holds.
struct PushKeys: Codable {
    struct Entry: Codable {
        var key: String
        var savedAt: Double
    }
    struct Backup: Codable {
        var version: String
        var privateKey: String
    }

    var sessions: [String: Entry] = [:]
    var backup: Backup?

    static let maxSessions = 3000

    static func name(room: String, session: String) -> String { room + "|" + session }

    mutating func add(_ key: String, room: String, session: String, now: Double = Date().timeIntervalSince1970) {
        // Only a key that really is this session's, and never one that can
        // read less than the one already there.
        guard let parsed = Megolm.SessionKey(base64: key), parsed.sessionId == session else { return }
        let name = Self.name(room: room, session: session)
        if let old = sessions[name], let known = Megolm.SessionKey(base64: old.key), known.index <= parsed.index {
            sessions[name]?.savedAt = now
            return
        }
        sessions[name] = Entry(key: key, savedAt: now)
        if sessions.count > Self.maxSessions {
            let keep = sessions.sorted { $0.value.savedAt > $1.value.savedAt }.prefix(Self.maxSessions * 9 / 10)
            sessions = Dictionary(uniqueKeysWithValues: keep.map { ($0.key, $0.value) })
        }
    }

    /// The clear {type, content} of an m.room.encrypted event, or nil.
    func decrypt(event: [String: Any], room: String) -> (type: String, content: [String: Any])? {
        guard let content = event["content"] as? [String: Any],
              (content["algorithm"] as? String) == "m.megolm.v1.aes-sha2",
              let session = content["session_id"] as? String,
              let ciphertext = content["ciphertext"] as? String,
              let entry = sessions[Self.name(room: room, session: session)],
              let key = Megolm.SessionKey(base64: entry.key),
              let clear = Megolm.decrypt(ciphertext: ciphertext, with: key),
              let object = (try? JSONSerialization.jsonObject(with: clear)) as? [String: Any],
              (object["room_id"] as? String) == room,
              let type = object["type"] as? String, type != "m.room.encrypted",
              var inner = object["content"] as? [String: Any] else { return nil }
        // Replies and threads are named outside the encrypted part.
        if inner["m.relates_to"] == nil, let relation = content["m.relates_to"] {
            inner["m.relates_to"] = relation
        }
        return (type, inner)
    }
}

#if canImport(Security)
enum PushKeyStore {
    private static let queue = DispatchQueue(label: "zam.push-keys")
    private static let service = "zam.push-keys"

    static func load(userId: String) -> PushKeys {
        queue.sync { read(userId) }
    }

    static func update(userId: String, _ change: (inout PushKeys) -> Void) {
        queue.sync {
            var keys = read(userId)
            change(&keys)
            write(keys, userId)
        }
    }

    /// Signing out: the files and the key that opens them.
    static func removeAll() {
        queue.sync {
            if let old = folder { try? FileManager.default.removeItem(at: old) }
            SecItemDelete(query as CFDictionary)
        }
    }

    private static var folder: URL? {
        AppGroup.container?.appendingPathComponent("PushKeys", isDirectory: true)
    }

    private static func location(_ userId: String) -> URL? {
        let name = SHA256.hash(data: Data(userId.utf8)).map { String(format: "%02x", $0) }.joined()
        return folder?.appendingPathComponent(name)
    }

    private static func read(_ userId: String) -> PushKeys {
        guard let file = location(userId), let sealed = try? Data(contentsOf: file),
              let key = secret(create: false),
              let box = try? AES.GCM.SealedBox(combined: sealed),
              let clear = try? AES.GCM.open(box, using: key, authenticating: Data(userId.utf8)),
              let keys = try? JSONDecoder().decode(PushKeys.self, from: clear) else { return PushKeys() }
        return keys
    }

    private static func write(_ keys: PushKeys, _ userId: String) {
        guard var target = folder, let file = location(userId), let key = secret(create: true),
              let clear = try? JSONEncoder().encode(keys),
              let sealed = try? AES.GCM.seal(clear, using: key, authenticating: Data(userId.utf8)).combined
        else { return }
        // Readable while locked (that's when pushes come), but not before the
        // first unlock after a restart, and never in a backup.
        try? FileManager.default.createDirectory(at: target, withIntermediateDirectories: true)
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try? target.setResourceValues(values)
        try? sealed.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    /// The App Group doubles as a keychain group, so the app and the
    /// notification extension share this item and nothing else can read it.
    private static var query: [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: "file-key",
            kSecAttrAccessGroup as String: AppGroup.id,
        ]
    }

    private static func secret(create: Bool) -> SymmetricKey? {
        var find = query
        find[kSecReturnData as String] = true
        var found: CFTypeRef?
        let status = SecItemCopyMatching(find as CFDictionary, &found)
        if status == errSecSuccess, let data = found as? Data, data.count == 32 { return SymmetricKey(data: data) }
        guard create, status == errSecItemNotFound else { return nil }
        let key = SymmetricKey(size: .bits256)
        var add = query
        add[kSecValueData as String] = key.withUnsafeBytes { Data($0) }
        add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        return SecItemAdd(add as CFDictionary, nil) == errSecSuccess ? key : nil
    }
}
#endif
