import Foundation
import UIKit
import UniformTypeIdentifiers
import Capacitor

/// iOS counterpart of android/app/src/main/java/moe/crafty/matrix/FolderPickerPlugin.java.
/// Picks a folder via UIDocumentPickerViewController and returns every file inside it
/// base64-encoded with a security-scoped bookmark string so "Reload" can re-read the folder.
/// Skips `node_modules` and `.git`, and caps total bytes at 64 MiB.
@objc(FolderPickerPlugin)
public class FolderPickerPlugin: CAPPlugin, CAPBridgedPlugin, UIDocumentPickerDelegate {
    public let identifier = "FolderPickerPlugin"
    public let jsName = "FolderPicker"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "pick", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
    ]

    private static let maxTotalBytes: Int64 = 64 * 1024 * 1024
    private static let skippedDirs: Set<String> = ["node_modules", ".git"]

    private var pendingCall: CAPPluginCall?

    @objc func pick(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                call.reject("plugin unavailable")
                return
            }
            if let existing = self.pendingCall {
                existing.resolve(["cancelled": true])
                self.pendingCall = nil
            }
            guard let presenter = self.bridge?.viewController else {
                call.reject("no view controller to present picker")
                return
            }
            self.pendingCall = call
            let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.folder])
            picker.delegate = self
            picker.allowsMultipleSelection = false
            presenter.present(picker, animated: true)
        }
    }

    @objc func read(_ call: CAPPluginCall) {
        guard let encoded = call.getString("uri"),
              let bookmarkData = Data(base64Encoded: encoded)
        else {
            call.reject("missing or invalid uri")
            return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            var isStale = false
            do {
                let url = try URL(
                    resolvingBookmarkData: bookmarkData,
                    options: [],
                    relativeTo: nil,
                    bookmarkDataIsStale: &isStale
                )
                let files = try FolderPickerPlugin.readFolder(at: url)
                let outUri: String
                if isStale, let refreshed = try? url.bookmarkData(options: .minimalBookmark, includingResourceValuesForKeys: nil, relativeTo: nil) {
                    outUri = refreshed.base64EncodedString()
                } else {
                    outUri = encoded
                }
                call.resolve([
                    "uri": outUri,
                    "files": files,
                ])
            } catch {
                call.reject("could not read the folder: \(error.localizedDescription)", nil, error)
            }
        }
    }

    // MARK: - UIDocumentPickerDelegate

    public func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        let call = pendingCall
        pendingCall = nil
        call?.resolve(["cancelled": true])
    }

    public func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        let call = pendingCall
        pendingCall = nil
        guard let call = call else { return }
        guard let url = urls.first else {
            call.resolve(["cancelled": true])
            return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            let scoped = url.startAccessingSecurityScopedResource()
            defer {
                if scoped { url.stopAccessingSecurityScopedResource() }
            }
            do {
                let bookmark = try url.bookmarkData(
                    options: .minimalBookmark,
                    includingResourceValuesForKeys: nil,
                    relativeTo: nil
                )
                let files = try FolderPickerPlugin.walkFolder(at: url)
                call.resolve([
                    "uri": bookmark.base64EncodedString(),
                    "files": files,
                ])
            } catch {
                call.reject("could not read the folder: \(error.localizedDescription)", nil, error)
            }
        }
    }

    // MARK: - Folder walking

    private static func readFolder(at url: URL) throws -> [[String: String]] {
        let scoped = url.startAccessingSecurityScopedResource()
        defer {
            if scoped { url.stopAccessingSecurityScopedResource() }
        }
        return try walkFolder(at: url)
    }

    private static func walkFolder(at root: URL) throws -> [[String: String]] {
        var total: Int64 = 0
        var files: [[String: String]] = []
        try walk(dir: root, prefix: "", out: &files, total: &total)
        return files
    }

    private static func walk(
        dir: URL,
        prefix: String,
        out: inout [[String: String]],
        total: inout Int64
    ) throws {
        let fm = FileManager.default
        let items = try fm.contentsOfDirectory(
            at: dir,
            includingPropertiesForKeys: [.isDirectoryKey, .isRegularFileKey, .fileSizeKey],
            options: []
        )
        for item in items {
            let name = item.lastPathComponent
            if name.isEmpty || name.contains("/") { continue }
            let values = try item.resourceValues(forKeys: [.isDirectoryKey, .isRegularFileKey, .fileSizeKey])
            let rel = prefix + name
            if values.isDirectory == true {
                if skippedDirs.contains(name) { continue }
                try walk(dir: item, prefix: rel + "/", out: &out, total: &total)
                continue
            }
            guard values.isRegularFile == true else { continue }
            if let size = values.fileSize {
                let next = total + Int64(size)
                if next > maxTotalBytes {
                    throw NSError(
                        domain: "FolderPickerPlugin",
                        code: 1,
                        userInfo: [NSLocalizedDescriptionKey: "folder is larger than 64 MB"]
                    )
                }
            }
            let data = try Data(contentsOf: item)
            total += Int64(data.count)
            if total > maxTotalBytes {
                throw NSError(
                    domain: "FolderPickerPlugin",
                    code: 1,
                    userInfo: [NSLocalizedDescriptionKey: "folder is larger than 64 MB"]
                )
            }
            out.append([
                "path": rel,
                "data": data.base64EncodedString(),
            ])
        }
    }
}
