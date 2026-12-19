import Foundation
import Capacitor

/// iOS counterpart of android/app/src/main/java/moe/crafty/matrix/NativeVaultPlugin.java.
/// Bridge for NativeVaultStore: accepts one method name and JSON args, runs on the
/// store's serial queue so calls execute in order off the bridge thread, and returns JSON.
@objc(NativeVaultPlugin)
public class NativeVaultPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NativeVaultPlugin"
    public let jsName = "NativeVault"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "call", returnType: CAPPluginReturnPromise),
    ]

    @objc func call(_ call: CAPPluginCall) {
        let method = call.getString("method")
        let args = call.getString("args") ?? "{}"
        NativeVaultStore.queue.async {
            let result = NativeVaultStore.call(method: method, argsJson: args)
            call.resolve(["result": result])
        }
    }
}
