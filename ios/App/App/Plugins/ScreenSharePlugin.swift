import Foundation
import Darwin
import UIKit
import Network
import ReplayKit
import Security
import Capacitor

/// iOS counterpart of android/app/src/main/java/moe/crafty/matrix/ScreenSharePlugin.java.
/// Hosts a Unix domain socket in the shared App Group to receive H.264 Annex-B AUs
/// from ScreenShareExtension (ReplayKit Broadcast Upload Extension), and bridges them
/// to the WKWebView over a token-authenticated loopback WebSocket server.
@objc(ScreenSharePlugin)
public class ScreenSharePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ScreenSharePlugin"
    public let jsName = "ScreenShare"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isAvailable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
    ]

    private static let socketName = "ss.sock"
    private static let configKey = "screen_share_config"

    private let stateLock = NSLock()
    private var serverFd: Int32 = -1
    private var clientFd: Int32 = -1
    private var wsListener: NWListener?
    private var wsConnection: NWConnection?
    private var wsToken: String = ""
    private var wsAuthenticated = false
    private var wsPort: UInt16 = 0
    private var startCall: CAPPluginCall?
    private var startTimeoutWork: DispatchWorkItem?
    private var pickerView: RPSystemBroadcastPickerView?
    private var running = false
    private var shareWidth = 0
    private var shareHeight = 0

    @objc func isAvailable(_ call: CAPPluginCall) {
        call.resolve(["available": true])
    }

    @objc func start(_ call: CAPPluginCall) {
        let fps = max(1, min(60, call.getInt("fps") ?? 30))
        let bitrate = max(200_000, min(20_000_000, call.getInt("bitrate") ?? 4_000_000))
        let maxWidth = max(96, min(4096, call.getInt("maxWidth") ?? 1280))
        let maxHeight = max(96, min(4096, call.getInt("maxHeight") ?? 720))

        guard let socketURL = AppGroup.container?.appendingPathComponent(ScreenSharePlugin.socketName) else {
            call.reject("App Group container is unavailable")
            return
        }

        tearDown()

        let config: [String: Any] = [
            "fps": fps,
            "bitrate": bitrate,
            "maxWidth": maxWidth,
            "maxHeight": maxHeight,
        ]
        if let configData = try? JSONSerialization.data(withJSONObject: config, options: []),
           let configText = String(data: configData, encoding: .utf8) {
            AppGroup.defaults.set(configText, forKey: ScreenSharePlugin.configKey)
        }

        guard let token = ScreenSharePlugin.randomHexToken(byteCount: 32) else {
            call.reject("could not generate session token")
            return
        }
        stateLock.lock()
        wsToken = token
        wsAuthenticated = false
        startCall = call
        running = true
        shareWidth = maxWidth
        shareHeight = maxHeight
        stateLock.unlock()

        guard startUnixListener(at: socketURL.path) else {
            resolveStart(["started": false])
            tearDown()
            return
        }

        startWebSocketServer { [weak self] port in
            guard let self = self else { return }
            guard let port = port else {
                self.resolveStart(["started": false])
                self.tearDown()
                return
            }
            self.stateLock.lock()
            self.wsPort = port
            self.stateLock.unlock()

            let timeout = DispatchWorkItem { [weak self] in
                self?.resolveStart(["started": false])
                self?.tearDown()
            }
            self.stateLock.lock()
            self.startTimeoutWork = timeout
            self.stateLock.unlock()
            DispatchQueue.main.asyncAfter(deadline: .now() + 30, execute: timeout)

            self.presentBroadcastPicker()
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        sendCommandToExtension(["cmd": "stop"])
        tearDown()
        call.resolve()
    }

    deinit {
        tearDown()
    }

    // MARK: - Picker presentation

    private func presentBroadcastPicker() {
        DispatchQueue.main.async { [weak self] in
            guard let self = self,
                  let root = self.bridge?.viewController?.view else {
                self?.resolveStart(["started": false])
                self?.tearDown()
                return
            }
            self.pickerView?.removeFromSuperview()
            let picker = RPSystemBroadcastPickerView(frame: CGRect(x: 0, y: 0, width: 1, height: 1))
            picker.alpha = 0.01
            picker.isUserInteractionEnabled = false
            picker.showsMicrophoneButton = false
            let appBundleId = Bundle.main.bundleIdentifier ?? "moe.crafty.matrix"
            picker.preferredExtension = "\(appBundleId).ScreenShareExtension"
            root.addSubview(picker)
            self.pickerView = picker

            for subview in picker.subviews {
                if let button = subview as? UIButton {
                    button.sendActions(for: .allTouchEvents)
                    break
                }
            }
        }
    }

    // MARK: - Unix socket listener

    private func startUnixListener(at path: String) -> Bool {
        unlink(path)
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
        let bindRC = withUnsafePointer(to: &addr) { ptr in
            ptr.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                bind(fd, $0, socklen_t(MemoryLayout<sockaddr_un>.size))
            }
        }
        guard bindRC == 0, listen(fd, 1) == 0 else {
            close(fd)
            return false
        }

        stateLock.lock()
        serverFd = fd
        stateLock.unlock()

        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            self?.acceptLoop(listenFd: fd)
        }
        return true
    }

    private func acceptLoop(listenFd: Int32) {
        let accepted = accept(listenFd, nil, nil)
        guard accepted >= 0 else { return }
        var noSigPipe: Int32 = 1
        setsockopt(accepted, SOL_SOCKET, SO_NOSIGPIPE, &noSigPipe, socklen_t(MemoryLayout<Int32>.size))

        stateLock.lock()
        let active = running
        if active {
            clientFd = accepted
            startTimeoutWork?.cancel()
            startTimeoutWork = nil
        }
        let port = wsPort
        let token = wsToken
        let w = shareWidth
        let h = shareHeight
        stateLock.unlock()

        guard active else {
            close(accepted)
            return
        }

        resolveStart([
            "started": true,
            "wsUrl": "ws://127.0.0.1:\(port)",
            "wsToken": token,
            "width": w,
            "height": h,
        ])

        readFromExtension(fd: accepted)
    }

    private func readFromExtension(fd: Int32) {
        while true {
            guard let header = readExact(fd: fd, count: 5) else { break }
            let type = header[0]
            let len = (UInt32(header[1]) << 24) | (UInt32(header[2]) << 16) | (UInt32(header[3]) << 8) | UInt32(header[4])
            guard len <= 8 * 1024 * 1024 else { break }
            guard let payload = readExact(fd: fd, count: Int(len)) else { break }
            forwardToWebSocket(type: type, payload: payload)
        }
        forwardToWebSocket(
            type: 2,
            payload: Data("{\"type\":\"ended\",\"reason\":\"stop\"}".utf8)
        )
        tearDown()
    }

    private func sendCommandToExtension(_ obj: [String: Any]) {
        guard let json = try? JSONSerialization.data(withJSONObject: obj, options: []) else { return }
        sendRawToExtension(json)
    }

    private func sendRawToExtension(_ json: Data) {
        stateLock.lock()
        let fd = clientFd
        stateLock.unlock()
        guard fd >= 0 else { return }

        var frame = Data(capacity: 5 + json.count)
        frame.append(2)
        var lenBE = UInt32(json.count).bigEndian
        frame.append(Data(bytes: &lenBE, count: 4))
        frame.append(json)
        _ = ScreenSharePlugin.writeAll(fd: fd, data: frame)
    }

    // MARK: - Loopback WebSocket server

    private func startWebSocketServer(onReady: @escaping (UInt16?) -> Void) {
        let params = NWParameters.tcp
        params.requiredLocalEndpoint = NWEndpoint.hostPort(host: "127.0.0.1", port: .any)
        let wsOptions = NWProtocolWebSocket.Options()
        wsOptions.autoReplyPing = true
        params.defaultProtocolStack.applicationProtocols.insert(wsOptions, at: 0)

        let listener: NWListener
        do {
            listener = try NWListener(using: params)
        } catch {
            onReady(nil)
            return
        }

        var reported = false
        listener.stateUpdateHandler = { state in
            if reported { return }
            switch state {
            case .ready:
                reported = true
                onReady(listener.port?.rawValue)
            case .failed, .cancelled:
                reported = true
                onReady(nil)
            default:
                break
            }
        }
        listener.newConnectionHandler = { [weak self] conn in
            self?.handleWebSocketConnection(conn)
        }

        stateLock.lock()
        wsListener = listener
        stateLock.unlock()

        listener.start(queue: .global(qos: .userInitiated))
    }

    private func handleWebSocketConnection(_ conn: NWConnection) {
        stateLock.lock()
        let previous = wsConnection
        wsConnection = conn
        wsAuthenticated = false
        stateLock.unlock()
        previous?.cancel()

        conn.start(queue: .global(qos: .userInitiated))
        receiveWebSocketMessage(conn)
    }

    private func receiveWebSocketMessage(_ conn: NWConnection) {
        conn.receiveMessage { [weak self] data, context, _, error in
            guard let self = self, error == nil else {
                conn.cancel()
                return
            }
            if let data = data,
               let meta = context?.protocolMetadata(definition: NWProtocolWebSocket.definition) as? NWProtocolWebSocket.Metadata,
               meta.opcode == .text {
                self.handleWebSocketText(data, conn: conn)
            }
            self.receiveWebSocketMessage(conn)
        }
    }

    private func handleWebSocketText(_ data: Data, conn: NWConnection) {
        stateLock.lock()
        let isAuth = wsAuthenticated
        let expected = wsToken
        stateLock.unlock()

        if !isAuth {
            guard let obj = try? JSONSerialization.jsonObject(with: data, options: []) as? [String: Any],
                  let provided = obj["auth"] as? String,
                  ScreenSharePlugin.constantTimeEquals(provided, expected)
            else {
                conn.cancel()
                return
            }
            stateLock.lock()
            wsAuthenticated = true
            stateLock.unlock()
            return
        }

        sendRawToExtension(data)
    }

    private func forwardToWebSocket(type: UInt8, payload: Data) {
        stateLock.lock()
        let conn = wsConnection
        let authed = wsAuthenticated
        stateLock.unlock()
        guard let conn = conn, authed else { return }

        let opcode: NWProtocolWebSocket.Opcode = (type == 1) ? .binary : .text
        let meta = NWProtocolWebSocket.Metadata(opcode: opcode)
        let context = NWConnection.ContentContext(identifier: "zam-ss", metadata: [meta])
        conn.send(content: payload, contentContext: context, isComplete: true, completion: .contentProcessed { _ in })
    }

    // MARK: - Helpers

    private func resolveStart(_ result: [String: Any]) {
        stateLock.lock()
        let call = startCall
        startCall = nil
        startTimeoutWork?.cancel()
        startTimeoutWork = nil
        stateLock.unlock()
        call?.resolve(result)
    }

    private func tearDown() {
        stateLock.lock()
        running = false
        let sFd = serverFd
        let cFd = clientFd
        let listener = wsListener
        let conn = wsConnection
        let timeout = startTimeoutWork
        serverFd = -1
        clientFd = -1
        wsListener = nil
        wsConnection = nil
        wsAuthenticated = false
        startTimeoutWork = nil
        stateLock.unlock()

        timeout?.cancel()
        conn?.cancel()
        listener?.cancel()
        if cFd >= 0 { close(cFd) }
        if sFd >= 0 { close(sFd) }
        if let path = AppGroup.container?.appendingPathComponent(ScreenSharePlugin.socketName).path {
            unlink(path)
        }
        DispatchQueue.main.async { [weak self] in
            self?.pickerView?.removeFromSuperview()
            self?.pickerView = nil
        }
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

    private static func randomHexToken(byteCount: Int) -> String? {
        var bytes = [UInt8](repeating: 0, count: byteCount)
        let rc = SecRandomCopyBytes(kSecRandomDefault, byteCount, &bytes)
        guard rc == errSecSuccess else { return nil }
        return bytes.map { String(format: "%02x", $0) }.joined()
    }

    private static func constantTimeEquals(_ a: String, _ b: String) -> Bool {
        let ab = Array(a.utf8)
        let bb = Array(b.utf8)
        if ab.count != bb.count { return false }
        var diff: UInt8 = 0
        for i in 0..<ab.count {
            diff |= ab[i] ^ bb[i]
        }
        return diff == 0
    }
}
