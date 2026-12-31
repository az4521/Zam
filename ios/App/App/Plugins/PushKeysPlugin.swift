import Foundation
import Capacitor

/// Receives the message keys the notification extension decrypts with
/// (src/lib/pushKeys.ts, Shared/PushDecrypt.swift).
@objc(PushKeysPlugin)
class PushKeysPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "PushKeysPlugin"
    let jsName = "PushKeys"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clear", returnType: CAPPluginReturnPromise),
    ]

    @objc func save(_ call: CAPPluginCall) {
        guard let userId = call.getString("userId"), !userId.isEmpty else {
            call.reject("push keys: no user")
            return
        }
        let given = (call.getValue("keys") as? [Any]) ?? []
        let keys: [(room: String, session: String, key: String)] = given.compactMap { item in
            guard let entry = item as? [String: Any],
                  let room = entry["room"] as? String,
                  let session = entry["session"] as? String,
                  let key = entry["key"] as? String else { return nil }
            return (room, session, key)
        }
        // Present but null: there is no usable backup any more.
        let hasBackup = call.getValue("backup") != nil
        let backup = call.getValue("backup") as? [String: Any]
        let version = backup?["version"] as? String
        let privateKey = backup?["privateKey"] as? String
        DispatchQueue.global(qos: .utility).async {
            PushKeyStore.update(userId: userId) { store in
                for item in keys { store.add(item.key, room: item.room, session: item.session) }
                if let version = version, let privateKey = privateKey {
                    store.backup = PushKeys.Backup(version: version, privateKey: privateKey)
                } else if hasBackup {
                    store.backup = nil
                }
            }
            call.resolve()
        }
    }

    @objc func clear(_ call: CAPPluginCall) {
        PushKeyStore.removeAll()
        call.resolve()
    }
}
