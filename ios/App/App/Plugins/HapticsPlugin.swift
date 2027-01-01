import Foundation
import Capacitor
import UIKit

/// Taps of the Taptic Engine. WebKit has no Vibration API, so
/// `src/lib/iosHaptics.ts` implements navigator.vibrate through here. iOS
/// plays nothing when System Haptics is off, and while the microphone records.
@objc(HapticsPlugin)
public class HapticsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "HapticsPlugin"
    public let jsName = "Haptics"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "impact", returnType: CAPPluginReturnPromise),
    ]

    @objc func impact(_ call: CAPPluginCall) {
        let style: UIImpactFeedbackGenerator.FeedbackStyle
        switch call.getString("style") {
        case "light": style = .light
        case "heavy": style = .heavy
        default: style = .medium
        }
        DispatchQueue.main.async {
            UIImpactFeedbackGenerator(style: style).impactOccurred()
            call.resolve()
        }
    }
}
