import Foundation
import CryptoKit
import zlib

/// iOS counterpart of android/app/src/main/java/moe/crafty/matrix/WebBundleFormat.java.
/// Verifies the `iosSignature` field (zam-web-bundle-ios-v1) using CryptoKit P-256
/// and streams gzipped "ZB1\n" web-bundle archives to disk with zlib.
enum WebBundleFormat {
    private static let magic: [UInt8] = [0x5A, 0x42, 0x31, 0x0A] // "ZB1\n"
    private static let maxFiles = 50_000
    private static let maxUnpackedBytes: Int64 = 1024 * 1024 * 1024
    private static let maxIndexBytes = 16 * 1024 * 1024
    private static let desktopOnlyEntry = "twemoji/svg.pack"

    static func verifyIosManifest(_ manifest: [String: Any], publicKeyBase64: String) -> Bool {
        guard let version = manifest["version"] as? String,
              let iosShellHash = manifest["iosShellHash"] as? String,
              let file = manifest["file"] as? String,
              let sha512 = manifest["sha512"] as? String,
              let sizeNumber = manifest["size"] as? NSNumber,
              let signatureBase64 = manifest["iosSignature"] as? String
        else {
            return false
        }
        // Reject booleans and non-integers for size.
        if CFGetTypeID(sizeNumber) == CFBooleanGetTypeID() { return false }
        let sizeDouble = sizeNumber.doubleValue
        if !sizeDouble.isFinite || floor(sizeDouble) != sizeDouble { return false }
        let size = sizeNumber.int64Value

        guard let pubData = Data(base64Encoded: publicKeyBase64, options: .ignoreUnknownCharacters),
              let sigData = Data(base64Encoded: signatureBase64, options: .ignoreUnknownCharacters),
              let publicKey = try? P256.Signing.PublicKey(derRepresentation: pubData),
              let signature = try? P256.Signing.ECDSASignature(derRepresentation: sigData)
        else {
            return false
        }

        let payload = [
            "zam-web-bundle-ios-v1",
            version,
            iosShellHash,
            file,
            sha512,
            String(size),
        ].joined(separator: "\n")
        guard let payloadData = payload.data(using: .utf8) else { return false }
        return publicKey.isValidSignature(signature, for: payloadData)
    }

    static func isSafeEntryPath(_ p: String) -> Bool {
        guard !p.isEmpty, p.count <= 400 else { return false }
        if p.hasPrefix("/") || p.contains("\\") || p.contains("\0") { return false }
        for part in p.split(separator: "/", omittingEmptySubsequences: false) {
            if part.isEmpty || part == "." || part == ".." { return false }
            if part.count >= 2 {
                let chars = Array(part)
                if chars[1] == ":" && chars[0].isASCII && chars[0].isLetter { return false }
            }
        }
        return true
    }

    static func unpack(archive: URL, destDir: URL) throws {
        let reader = try GzipFileReader(url: archive)
        defer { reader.close() }

        let magicBytes = try reader.readExact(4)
        if Array(magicBytes) != magic {
            throw WebBundleError("not a web bundle")
        }

        let lenBytes = try reader.readExact(4)
        let indexLen = lenBytes.reduce(UInt32(0)) { ($0 << 8) | UInt32($1) }
        guard indexLen <= UInt32(maxIndexBytes) else {
            throw WebBundleError("web bundle index is invalid")
        }

        let indexData = try reader.readExact(Int(indexLen))
        let rawIndex: Any
        do {
            rawIndex = try JSONSerialization.jsonObject(with: indexData, options: [])
        } catch {
            throw WebBundleError("web bundle index is invalid")
        }
        guard let index = rawIndex as? [[String: Any]], index.count <= maxFiles else {
            throw WebBundleError("web bundle index is invalid")
        }

        let fm = FileManager.default
        try fm.createDirectory(at: destDir, withIntermediateDirectories: true)
        let rootURL = destDir.standardizedFileURL.resolvingSymlinksInPath()
        let rootPrefix = rootURL.path.hasSuffix("/") ? rootURL.path : rootURL.path + "/"

        var seen = Set<String>()
        var total: Int64 = 0

        for entry in index {
            guard let p = entry["p"] as? String,
                  let sizeNum = entry["s"] as? NSNumber,
                  CFGetTypeID(sizeNum) != CFBooleanGetTypeID()
            else {
                throw WebBundleError("web bundle has an invalid entry")
            }
            let size = sizeNum.int64Value
            guard isSafeEntryPath(p), size >= 0, seen.insert(p).inserted else {
                throw WebBundleError("web bundle has an invalid entry")
            }
            total += size
            guard total <= maxUnpackedBytes else {
                throw WebBundleError("web bundle is too large")
            }

            let target = rootURL.appendingPathComponent(p, isDirectory: false)
                .standardizedFileURL.resolvingSymlinksInPath()
            guard target.path.hasPrefix(rootPrefix) else {
                throw WebBundleError("web bundle entry escapes its folder")
            }

            if p == desktopOnlyEntry {
                try reader.copy(bytes: size, to: nil)
                continue
            }

            let parent = target.deletingLastPathComponent()
            try fm.createDirectory(at: parent, withIntermediateDirectories: true)
            if !fm.createFile(atPath: target.path, contents: nil) {
                throw WebBundleError("cannot create \(target.path)")
            }
            let handle = try FileHandle(forWritingTo: target)
            defer { try? handle.close() }
            try reader.copy(bytes: size, to: handle)
        }

        guard seen.contains("index.html") else {
            throw WebBundleError("web bundle has no index.html")
        }
    }
}

struct WebBundleError: Error, LocalizedError {
    let message: String
    init(_ message: String) { self.message = message }
    var errorDescription: String? { message }
}

/// Streaming gzip reader backed by zlib (`inflateInit2_` with `16 + MAX_WBITS`).
private final class GzipFileReader {
    private let fileHandle: FileHandle
    private var stream = z_stream()
    private var closed = false
    private var eofInput = false
    private var eofStream = false
    private var inBuf = [UInt8](repeating: 0, count: 65536)
    private var inOffset = 0
    private var inCount = 0
    private var outBuf = [UInt8](repeating: 0, count: 65536)
    private var outOffset = 0
    private var outCount = 0

    init(url: URL) throws {
        fileHandle = try FileHandle(forReadingFrom: url)
        let rc = inflateInit2_(&stream, 16 + MAX_WBITS, ZLIB_VERSION, Int32(MemoryLayout<z_stream>.size))
        if rc != Z_OK {
            try? fileHandle.close()
            throw WebBundleError("gzip init failed")
        }
    }

    func close() {
        guard !closed else { return }
        closed = true
        inflateEnd(&stream)
        try? fileHandle.close()
    }

    deinit {
        close()
    }

    func readExact(_ count: Int) throws -> Data {
        var result = Data()
        result.reserveCapacity(count)
        while result.count < count {
            if outOffset == outCount {
                let got = try fillOutput()
                if got == 0 {
                    throw WebBundleError("web bundle is truncated")
                }
            }
            let take = min(count - result.count, outCount - outOffset)
            result.append(contentsOf: outBuf[outOffset..<(outOffset + take)])
            outOffset += take
        }
        return result
    }

    func copy(bytes: Int64, to output: FileHandle?) throws {
        var remaining = bytes
        while remaining > 0 {
            if outOffset == outCount {
                let got = try fillOutput()
                if got == 0 {
                    throw WebBundleError("web bundle is truncated")
                }
            }
            let take = Int(min(remaining, Int64(outCount - outOffset)))
            if let output = output {
                let slice = Data(outBuf[outOffset..<(outOffset + take)])
                try output.write(contentsOf: slice)
            }
            outOffset += take
            remaining -= Int64(take)
        }
    }

    private func fillOutput() throws -> Int {
        outOffset = 0
        outCount = 0
        while outCount == 0 && !eofStream {
            if inOffset == inCount && !eofInput {
                let chunk = try fileHandle.read(upToCount: inBuf.count) ?? Data()
                if chunk.isEmpty {
                    eofInput = true
                } else {
                    chunk.copyBytes(to: &inBuf, count: chunk.count)
                    inOffset = 0
                    inCount = chunk.count
                }
            }
            let remainingIn = inCount - inOffset
            let (status, consumed, written) = inBuf.withUnsafeMutableBufferPointer { inPtr -> (Int32, Int, Int) in
                stream.next_in = remainingIn > 0 ? inPtr.baseAddress!.advanced(by: inOffset) : nil
                stream.avail_in = uInt(remainingIn)
                return outBuf.withUnsafeMutableBufferPointer { outPtr in
                    stream.next_out = outPtr.baseAddress
                    stream.avail_out = uInt(outPtr.count)
                    let rc = inflate(&stream, Z_NO_FLUSH)
                    let used = remainingIn - Int(stream.avail_in)
                    let produced = outPtr.count - Int(stream.avail_out)
                    stream.next_in = nil
                    stream.next_out = nil
                    return (rc, used, produced)
                }
            }
            inOffset += consumed
            outCount = written
            if status == Z_STREAM_END {
                eofStream = true
            } else if status != Z_OK && status != Z_BUF_ERROR {
                throw WebBundleError("web bundle gzip is corrupted")
            } else if status == Z_BUF_ERROR && outCount == 0 && eofInput {
                throw WebBundleError("web bundle is truncated")
            }
        }
        return outCount
    }
}
