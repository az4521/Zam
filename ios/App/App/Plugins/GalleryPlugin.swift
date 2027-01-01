import Foundation
import AVFoundation
import Capacitor
import ImageIO
import Photos
import PhotosUI
import UIKit
import UniformTypeIdentifiers

// Counterpart of android/app/src/main/java/moe/crafty/matrix/GalleryPlugin.java.
// Contract: src/lib/nativeGallery.ts.
//
// Lists the photo library, newest first, for the grid in the composer's
// attachment sheet. The page cannot read a PHAsset, so `open` writes the picked
// one into SharedFilePlugin's staging folder, and the page releases it there.
@objc(GalleryPlugin)
public class GalleryPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "GalleryPlugin"
    public let jsName = "Gallery"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "access", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestAccess", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openSettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "list", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "thumbnail", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise),
    ]

    private static let uriPrefix = "ph://"

    // MARK: Access

    private static func accessLevel(_ status: PHAuthorizationStatus) -> String {
        switch status {
        case .authorized: return "granted"
        case .limited: return "limited"
        default: return "denied"
        }
    }

    private static var currentAccess: String {
        return accessLevel(PHPhotoLibrary.authorizationStatus(for: .readWrite))
    }

    @objc func access(_ call: CAPPluginCall) {
        call.resolve(["access": GalleryPlugin.currentAccess])
    }

    /// Asks for access, or lets the user change which photos are shared.
    @objc func requestAccess(_ call: CAPPluginCall) {
        guard PHPhotoLibrary.authorizationStatus(for: .readWrite) == .limited else {
            PHPhotoLibrary.requestAuthorization(for: .readWrite) { status in
                call.resolve(["access": GalleryPlugin.accessLevel(status)])
            }
            return
        }
        DispatchQueue.main.async {
            guard let controller = self.bridge?.viewController else {
                call.reject("no view controller")
                return
            }
            PHPhotoLibrary.shared().presentLimitedLibraryPicker(from: controller) { _ in
                call.resolve(["access": GalleryPlugin.currentAccess])
            }
        }
    }

    @objc func openSettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let url = URL(string: UIApplication.openSettingsURLString) {
                UIApplication.shared.open(url)
            }
            call.resolve()
        }
    }

    // MARK: List

    @objc func list(_ call: CAPPluginCall) {
        let offset = max(0, call.getInt("offset") ?? 0)
        let limit = max(1, min(200, call.getInt("limit") ?? 60))
        guard GalleryPlugin.currentAccess != "denied" else {
            call.reject("no access to photos")
            return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            let options = PHFetchOptions()
            options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
            options.predicate = NSPredicate(format: "mediaType == %d OR mediaType == %d",
                                            PHAssetMediaType.image.rawValue,
                                            PHAssetMediaType.video.rawValue)
            let assets = PHAsset.fetchAssets(with: options)
            var items: [[String: Any]] = []
            var index = offset
            while index < assets.count && items.count < limit {
                let asset = assets.object(at: index)
                let video = asset.mediaType == .video
                // The name and size need a slow lookup per asset: `open` has them.
                var item: [String: Any] = [
                    "uri": GalleryPlugin.uriPrefix + asset.localIdentifier,
                    "video": video,
                    "size": 0,
                ]
                if video { item["durationMs"] = Int(asset.duration * 1000) }
                items.append(item)
                index += 1
            }
            call.resolve(["items": items])
        }
    }

    private static func asset(_ call: CAPPluginCall) -> PHAsset? {
        guard let uri = call.getString("uri"), uri.hasPrefix(uriPrefix) else { return nil }
        let id = String(uri.dropFirst(uriPrefix.count))
        return PHAsset.fetchAssets(withLocalIdentifiers: [id], options: nil).firstObject
    }

    // MARK: Thumbnail

    @objc func thumbnail(_ call: CAPPluginCall) {
        let size = CGFloat(max(32, min(512, call.getInt("size") ?? 320)))
        DispatchQueue.global(qos: .userInitiated).async {
            guard let asset = GalleryPlugin.asset(call) else {
                call.reject("not a gallery item")
                return
            }
            let options = PHImageRequestOptions()
            // One answer, not a blurry one first.
            options.deliveryMode = .highQualityFormat
            options.resizeMode = .fast
            options.isNetworkAccessAllowed = true
            PHImageManager.default().requestImage(for: asset,
                                                  targetSize: CGSize(width: size, height: size),
                                                  contentMode: .aspectFill,
                                                  options: options) { image, _ in
                DispatchQueue.global(qos: .userInitiated).async {
                    guard let jpeg = image?.jpegData(compressionQuality: 0.8) else {
                        call.reject("could not read the thumbnail")
                        return
                    }
                    call.resolve(["data": jpeg.base64EncodedString()])
                }
            }
        }
    }

    // MARK: Open

    @objc func open(_ call: CAPPluginCall) {
        DispatchQueue.global(qos: .userInitiated).async {
            guard let asset = GalleryPlugin.asset(call) else {
                call.reject("not a gallery item")
                return
            }
            let original = PHAssetResource.assetResources(for: asset).first?.originalFilename
            let base = ((original ?? "") as NSString).deletingPathExtension
            if asset.mediaType == .video {
                GalleryPlugin.exportVideo(asset, name: (base.isEmpty ? "video" : base) + ".mp4", call)
            } else {
                GalleryPlugin.exportImage(asset, base: base.isEmpty ? "photo" : base, call)
            }
        }
    }

    /// A staged file. Not named after its type: Capacitor's file server answers
    /// fetch() for video extensions without an HTTP status.
    private static func stagedURL() -> URL {
        return SharedFilePlugin.stagingDir.appendingPathComponent("gallery-" + UUID().uuidString + ".bin")
    }

    private static func finish(_ call: CAPPluginCall, _ url: URL, name: String, mimeType: String) {
        let size = (try? url.resourceValues(forKeys: [.fileSizeKey]))?.fileSize ?? 0
        call.resolve(["path": url.path, "name": name, "mimeType": mimeType, "size": size])
    }

    private static func exportImage(_ asset: PHAsset, base: String, _ call: CAPPluginCall) {
        let options = PHImageRequestOptions()
        options.version = .current
        options.deliveryMode = .highQualityFormat
        options.isNetworkAccessAllowed = true
        PHImageManager.default().requestImageDataAndOrientation(for: asset, options: options) { data, uti, _, _ in
            DispatchQueue.global(qos: .userInitiated).async {
                guard var bytes = data else {
                    call.reject("could not read the photo")
                    return
                }
                var type = uti.flatMap { UTType($0) } ?? .jpeg
                // Few other clients show HEIC. The system's picker converts it too.
                if type.conforms(to: .heic) || type.conforms(to: .heif) {
                    guard let jpeg = jpegCopy(of: bytes) else {
                        call.reject("could not convert the photo")
                        return
                    }
                    bytes = jpeg
                    type = .jpeg
                }
                let url = stagedURL()
                do {
                    try bytes.write(to: url)
                } catch {
                    call.reject("could not store the photo: \(error.localizedDescription)")
                    return
                }
                let ext = type.preferredFilenameExtension ?? "jpg"
                finish(call, url, name: base + "." + ext, mimeType: type.preferredMIMEType ?? "image/jpeg")
            }
        }
    }

    /// The image as JPEG, with its orientation but without its location.
    private static func jpegCopy(of data: Data) -> Data? {
        let out = NSMutableData()
        guard let source = CGImageSourceCreateWithData(data as CFData, nil),
              let destination = CGImageDestinationCreateWithData(
                  out, UTType.jpeg.identifier as CFString, 1, nil) else {
            return nil
        }
        let properties: [CFString: Any] = [
            kCGImageDestinationLossyCompressionQuality: 0.9,
            kCGImagePropertyGPSDictionary: kCFNull as Any,
        ]
        CGImageDestinationAddImageFromSource(destination, source, 0, properties as CFDictionary)
        return CGImageDestinationFinalize(destination) ? out as Data : nil
    }

    /// H.264 in MP4, which every client plays; iPhones record HEVC.
    private static func exportVideo(_ asset: PHAsset, name: String, _ call: CAPPluginCall) {
        let options = PHVideoRequestOptions()
        options.version = .current
        options.deliveryMode = .highQualityFormat
        options.isNetworkAccessAllowed = true
        PHImageManager.default().requestExportSession(forVideo: asset,
                                                      options: options,
                                                      exportPreset: AVAssetExportPresetHighestQuality) { session, _ in
            guard let session = session else {
                call.reject("could not read the video")
                return
            }
            let url = stagedURL()
            session.outputURL = url
            session.outputFileType = .mp4
            session.shouldOptimizeForNetworkUse = true
            session.metadataItemFilter = AVMetadataItemFilter.forSharing()
            session.exportAsynchronously {
                guard session.status == .completed else {
                    try? FileManager.default.removeItem(at: url)
                    call.reject("could not export the video: "
                        + (session.error?.localizedDescription ?? "unknown error"))
                    return
                }
                finish(call, url, name: name, mimeType: "video/mp4")
            }
        }
    }
}
