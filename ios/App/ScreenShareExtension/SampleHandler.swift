import Foundation
import Darwin
import ReplayKit
import VideoToolbox
import CoreMedia
import CoreVideo

/// ReplayKit Broadcast Upload Extension for Zam screen sharing.
/// Encodes captured screens to H.264 Annex-B via hardware VideoToolbox and streams
/// length-prefixed packets over a Unix domain socket in the shared App Group to
/// ScreenSharePlugin inside the main app.
///
/// Wire framing (both directions on Unix socket):
///   u8 type | u32 BE length | payload
///   type 1 (ext -> app): binary AU (13-byte header + Annex-B)
///   type 2 (ext -> app): UTF-8 JSON text ({"type":"info",...} or {"type":"ended",...})
///   type 2 (app -> ext): UTF-8 JSON command ({"cmd":"key"|"bitrate"|"fps"|"stop",...})
final class SampleHandler: RPBroadcastSampleHandler {
    private static let socketName = "ss.sock"
    private static let configKey = "screen_share_config"
    private static let startCode: [UInt8] = [0x00, 0x00, 0x00, 0x01]

    private var socketFd: Int32 = -1
    private let writeQueue = DispatchQueue(label: "moe.crafty.matrix.screenshare.write")
    private var readerThread: Thread?
    private var stopping = false
    private var writeBacklog = 0
    private let backlogLock = NSLock()
    private let maxBacklog = 6

    private var compressionSession: VTCompressionSession?
    private var currentWidth: Int32 = 0
    private var currentHeight: Int32 = 0
    private var targetFps: Int = 30
    private var targetBitrate: Int = 4_000_000
    private var maxWidth: Int = 1280
    private var maxHeight: Int = 720
    private var forceKeyFrame = true
    private var lastFrameNs: UInt64 = 0
    private var sentInfoForSize = false

    override func broadcastStarted(withSetupInfo setupInfo: [String: NSObject]?) {
        stopping = false
        loadConfig()
        guard connectSocket() else {
            finishBroadcastWithError(NSError(
                domain: "moe.crafty.matrix.screenshare",
                code: 1,
                userInfo: [NSLocalizedDescriptionKey: "Zam is not waiting for a screen share right now."]
            ))
            return
        }
        startReader()
    }

    override func broadcastFinished() {
        stopAll(sendEnded: true)
    }

    override func processSampleBuffer(_ sampleBuffer: CMSampleBuffer, with sampleBufferType: RPSampleBufferType) {
        guard !stopping, sampleBufferType == .video else { return }
        guard let pixelBuffer = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }

        // Respect target FPS cap to stay within the 50 MB extension memory budget.
        let nowNs = DispatchTime.now().uptimeNanoseconds
        let minIntervalNs = UInt64(1_000_000_000 / max(1, targetFps))
        if lastFrameNs != 0 && nowNs > lastFrameNs && (nowNs - lastFrameNs) < minIntervalNs {
            return
        }
        if currentBacklog() >= maxBacklog {
            return
        }
        lastFrameNs = nowNs

        let srcW = CVPixelBufferGetWidth(pixelBuffer)
        let srcH = CVPixelBufferGetHeight(pixelBuffer)
        let (encW, encH) = clampSize(width: srcW, height: srcH, maxW: maxWidth, maxH: maxHeight)
        guard encW >= 16, encH >= 16 else { return }

        if compressionSession == nil || encW != currentWidth || encH != currentHeight {
            createSession(width: encW, height: encH)
        }
        guard let session = compressionSession else { return }

        let pts = CMSampleBufferGetPresentationTimeStamp(sampleBuffer)
        let duration = CMTime(value: 1, timescale: CMTimeScale(max(1, targetFps)))

        var frameProps: CFDictionary?
        if forceKeyFrame {
            forceKeyFrame = false
            frameProps = [kVTEncodeFrameOptionKey_ForceKeyFrame: true] as CFDictionary
        }

        VTCompressionSessionEncodeFrame(
            session,
            imageBuffer: pixelBuffer,
            presentationTimeStamp: pts,
            duration: duration,
            frameProperties: frameProps,
            sourceFrameRefcon: nil,
            infoFlagsOut: nil
        )
    }

    // MARK: - Config

    private func loadConfig() {
        guard let raw = AppGroup.defaults.string(forKey: SampleHandler.configKey),
              let data = raw.data(using: .utf8),
              let obj = try? JSONSerialization.jsonObject(with: data, options: []) as? [String: Any]
        else { return }
        if let fps = obj["fps"] as? Int { targetFps = max(1, min(60, fps)) }
        if let bps = obj["bitrate"] as? Int { targetBitrate = max(200_000, min(20_000_000, bps)) }
        if let w = obj["maxWidth"] as? Int { maxWidth = max(96, min(4096, w)) }
        if let h = obj["maxHeight"] as? Int { maxHeight = max(96, min(4096, h)) }
    }

    private func clampSize(width: Int, height: Int, maxW: Int, maxH: Int) -> (Int32, Int32) {
        guard width > 0, height > 0 else { return (0, 0) }
        let scale = min(1.0, min(Double(maxW) / Double(width), Double(maxH) / Double(height)))
        var w = Int((Double(width) * scale).rounded()) & ~1
        var h = Int((Double(height) * scale).rounded()) & ~1
        if w < 16 { w = 16 }
        if h < 16 { h = 16 }
        return (Int32(w), Int32(h))
    }

    // MARK: - VideoToolbox encoder

    private func createSession(width: Int32, height: Int32) {
        destroySession()
        var session: VTCompressionSession?
        let refcon = Unmanaged.passUnretained(self).toOpaque()
        let status = VTCompressionSessionCreate(
            allocator: nil,
            width: width,
            height: height,
            codecType: kCMVideoCodecType_H264,
            encoderSpecification: nil,
            imageBufferAttributes: nil,
            compressedDataAllocator: nil,
            outputCallback: SampleHandler.compressionCallback,
            refcon: refcon,
            compressionSessionOut: &session
        )
        guard status == noErr, let created = session else { return }

        VTSessionSetProperty(created, key: kVTCompressionPropertyKey_RealTime, value: kCFBooleanTrue)
        VTSessionSetProperty(created, key: kVTCompressionPropertyKey_ProfileLevel, value: kVTProfileLevel_H264_Baseline_AutoLevel)
        VTSessionSetProperty(created, key: kVTCompressionPropertyKey_AllowFrameReordering, value: kCFBooleanFalse)
        VTSessionSetProperty(created, key: kVTCompressionPropertyKey_AverageBitRate, value: NSNumber(value: targetBitrate))
        VTSessionSetProperty(created, key: kVTCompressionPropertyKey_ExpectedFrameRate, value: NSNumber(value: targetFps))
        VTSessionSetProperty(created, key: kVTCompressionPropertyKey_MaxKeyFrameInterval, value: NSNumber(value: max(1, targetFps * 2)))
        VTCompressionSessionPrepareToEncodeFrames(created)

        compressionSession = created
        currentWidth = width
        currentHeight = height
        forceKeyFrame = true
        sentInfoForSize = false
    }

    private func destroySession() {
        if let session = compressionSession {
            VTCompressionSessionInvalidate(session)
            compressionSession = nil
        }
    }

    private static let compressionCallback: VTCompressionOutputCallback = { refcon, _, status, _, sampleBuffer in
        guard status == noErr,
              let refcon = refcon,
              let sampleBuffer = sampleBuffer
        else { return }
        let handler = Unmanaged<SampleHandler>.fromOpaque(refcon).takeUnretainedValue()
        handler.handleEncodedSample(sampleBuffer)
    }

    private func handleEncodedSample(_ sampleBuffer: CMSampleBuffer) {
        guard !stopping else { return }
        if !sentInfoForSize {
            sentInfoForSize = true
            sendText([
                "type": "info",
                "info": [
                    "width": Int(currentWidth),
                    "height": Int(currentHeight),
                    "encoder": "VideoToolbox",
                    "hardware": true,
                ],
            ])
        }

        var isKey = true
        if let attachments = CMSampleBufferGetSampleAttachmentsArray(sampleBuffer, createIfNecessary: false) as? [[CFString: Any]],
           let first = attachments.first,
           let notSync = first[kCMSampleAttachmentKey_NotSync] as? Bool {
            isKey = !notSync
        }

        var annexB = Data()
        if isKey, let format = CMSampleBufferGetFormatDescription(sampleBuffer) {
            var count = 0
            CMVideoFormatDescriptionGetH264ParameterSetAtIndex(
                format,
                parameterSetIndex: 0,
                parameterSetPointerOut: nil,
                parameterSetSizeOut: nil,
                parameterSetCountOut: &count,
                nalUnitHeaderLengthOut: nil
            )
            for idx in 0..<count {
                var ptr: UnsafePointer<UInt8>?
                var len = 0
                let rc = CMVideoFormatDescriptionGetH264ParameterSetAtIndex(
                    format,
                    parameterSetIndex: idx,
                    parameterSetPointerOut: &ptr,
                    parameterSetSizeOut: &len,
                    parameterSetCountOut: nil,
                    nalUnitHeaderLengthOut: nil
                )
                if rc == noErr, let ptr = ptr, len > 0 {
                    annexB.append(contentsOf: SampleHandler.startCode)
                    annexB.append(ptr, count: len)
                }
            }
        }

        guard let block = CMSampleBufferGetDataBuffer(sampleBuffer) else { return }
        var totalLength = 0
        var dataPointer: UnsafeMutablePointer<Int8>?
        let status = CMBlockBufferGetDataPointer(
            block,
            atOffset: 0,
            lengthAtOffsetOut: nil,
            totalLengthOut: &totalLength,
            dataPointerOut: &dataPointer
        )
        guard status == noErr, let rawPtr = dataPointer, totalLength > 4 else { return }

        // Convert AVCC 4-byte length-prefixed NALUs to Annex-B.
        var offset = 0
        while offset + 4 <= totalLength {
            var naluLenBE: UInt32 = 0
            memcpy(&naluLenBE, rawPtr.advanced(by: offset), 4)
            let naluLen = Int(UInt32(bigEndian: naluLenBE))
            offset += 4
            guard naluLen > 0, offset + naluLen <= totalLength else { break }
            annexB.append(contentsOf: SampleHandler.startCode)
            let u8 = UnsafeRawPointer(rawPtr.advanced(by: offset)).assumingMemoryBound(to: UInt8.self)
            annexB.append(u8, count: naluLen)
            offset += naluLen
        }
        guard !annexB.isEmpty else { return }

        let pts = CMSampleBufferGetPresentationTimeStamp(sampleBuffer)
        let tsUs: Int64 = pts.isValid ? Int64((CMTimeGetSeconds(pts) * 1_000_000.0).rounded()) : 0
        var header = Data(capacity: 13 + annexB.count)
        header.append(isKey ? 1 : 0)
        var tsLE = tsUs.littleEndian
        header.append(Data(bytes: &tsLE, count: 8))
        var wLE = UInt16(clamping: Int(currentWidth)).littleEndian
        header.append(Data(bytes: &wLE, count: 2))
        var hLE = UInt16(clamping: Int(currentHeight)).littleEndian
        header.append(Data(bytes: &hLE, count: 2))
        header.append(annexB)

        sendFrame(type: 1, payload: header)
    }

    // MARK: - Unix socket IPC

    private func connectSocket() -> Bool {
        guard let path = AppGroup.container?.appendingPathComponent(SampleHandler.socketName).path else {
            return false
        }
        let fd = socket(AF_UNIX, SOCK_STREAM, 0)
        guard fd >= 0 else { return false }
        var noSigPipe: Int32 = 1
        setsockopt(fd, SOL_SOCKET, SO_NOSIGPIPE, &noSigPipe, socklen_t(MemoryLayout<Int32>.size))

        var addr = sockaddr_un()
        addr.sun_family = sa_family_t(AF_UNIX)
        let utf8 = Array(path.utf8)
        let maxLen = MemoryLayout.size(ofValue: addr.sun_path) - 1
        guard utf8.count <= maxLen else {
            close(fd)
            return false
        }
        withUnsafeMutablePointer(to: &addr.sun_path) { ptr in
            let raw = UnsafeMutableRawPointer(ptr).assumingMemoryBound(to: UInt8.self)
            for i in 0..<utf8.count { raw[i] = utf8[i] }
            raw[utf8.count] = 0
        }
        let rc = withUnsafePointer(to: &addr) { ptr in
            ptr.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                connect(fd, $0, socklen_t(MemoryLayout<sockaddr_un>.size))
            }
        }
        guard rc == 0 else {
            close(fd)
            return false
        }
        socketFd = fd
        return true
    }

    private func startReader() {
        let thread = Thread { [weak self] in
            self?.readLoop()
        }
        thread.name = "zam-screenshare-reader"
        readerThread = thread
        thread.start()
    }

    private func readLoop() {
        while !stopping {
            let fd = socketFd
            guard fd >= 0 else { break }
            guard let header = readExact(fd: fd, count: 5) else { break }
            let type = header[0]
            let len = (UInt32(header[1]) << 24) | (UInt32(header[2]) << 16) | (UInt32(header[3]) << 8) | UInt32(header[4])
            guard len <= 65536 else { break }
            guard let payload = readExact(fd: fd, count: Int(len)) else { break }
            if type == 2, let obj = try? JSONSerialization.jsonObject(with: payload, options: []) as? [String: Any] {
                handleCommand(obj)
            }
        }
    }

    private func handleCommand(_ obj: [String: Any]) {
        guard let cmd = obj["cmd"] as? String else { return }
        switch cmd {
        case "key":
            forceKeyFrame = true
        case "bitrate":
            if let bps = (obj["bps"] as? NSNumber)?.intValue {
                targetBitrate = max(200_000, min(20_000_000, bps))
                if let session = compressionSession {
                    VTSessionSetProperty(session, key: kVTCompressionPropertyKey_AverageBitRate, value: NSNumber(value: targetBitrate))
                }
            }
        case "fps":
            if let fps = (obj["fps"] as? NSNumber)?.intValue {
                targetFps = max(1, min(60, fps))
                if let session = compressionSession {
                    VTSessionSetProperty(session, key: kVTCompressionPropertyKey_ExpectedFrameRate, value: NSNumber(value: targetFps))
                    VTSessionSetProperty(session, key: kVTCompressionPropertyKey_MaxKeyFrameInterval, value: NSNumber(value: max(1, targetFps * 2)))
                }
            }
        case "stop":
            stopAll(sendEnded: true)
            finishBroadcastWithError(NSError(
                domain: "moe.crafty.matrix.screenshare",
                code: 0,
                userInfo: [NSLocalizedDescriptionKey: "Screen sharing stopped."]
            ))
        default:
            break
        }
    }

    private func sendText(_ obj: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: obj, options: []) else { return }
        sendFrame(type: 2, payload: data)
    }

    private func sendFrame(type: UInt8, payload: Data) {
        incrementBacklog(1)
        writeQueue.async { [weak self] in
            defer { self?.incrementBacklog(-1) }
            guard let self = self, self.socketFd >= 0 else { return }
            let fd = self.socketFd
            var frame = Data(capacity: 5 + payload.count)
            frame.append(type)
            var lenBE = UInt32(payload.count).bigEndian
            frame.append(Data(bytes: &lenBE, count: 4))
            frame.append(payload)
            let ok = SampleHandler.writeAll(fd: fd, data: frame)
            if !ok {
                self.stopAll(sendEnded: false)
            }
        }
    }

    private func stopAll(sendEnded: Bool) {
        guard !stopping else { return }
        stopping = true
        if sendEnded, socketFd >= 0, let data = try? JSONSerialization.data(withJSONObject: ["type": "ended", "reason": "stop"], options: []) {
            var frame = Data(capacity: 5 + data.count)
            frame.append(2)
            var lenBE = UInt32(data.count).bigEndian
            frame.append(Data(bytes: &lenBE, count: 4))
            frame.append(data)
            _ = SampleHandler.writeAll(fd: socketFd, data: frame)
        }
        destroySession()
        if socketFd >= 0 {
            close(socketFd)
            socketFd = -1
        }
    }

    private func currentBacklog() -> Int {
        backlogLock.lock()
        defer { backlogLock.unlock() }
        return writeBacklog
    }

    private func incrementBacklog(_ delta: Int) {
        backlogLock.lock()
        writeBacklog += delta
        backlogLock.unlock()
    }

    private func readExact(fd: Int32, count: Int) -> Data? {
        if count == 0 { return Data() }
        var buf = [UInt8](repeating: 0, count: count)
        var offset = 0
        while offset < count {
            let n = buf.withUnsafeMutableBytes { ptr in
                read(fd, ptr.baseAddress!.advanced(by: offset), count - offset)
            }
            if n <= 0 { return nil }
            offset += n
        }
        return Data(buf)
    }

    private static func writeAll(fd: Int32, data: Data) -> Bool {
        return data.withUnsafeBytes { raw in
            guard let base = raw.baseAddress else { return true }
            var offset = 0
            while offset < data.count {
                let n = write(fd, base.advanced(by: offset), data.count - offset)
                if n <= 0 { return false }
                offset += n
            }
            return true
        }
    }
}
