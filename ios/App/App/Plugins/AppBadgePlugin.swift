import Foundation
import Capacitor
import UIKit
import UserNotifications

/// The app icon badge. WKWebView has no Badging API (navigator.setAppBadge),
/// so `src/lib/utils/appBadge.ts` sets it through here on iOS. Needs the
/// notification permission with the badge option, which push.ts asks for
/// through @capacitor/push-notifications; without it iOS ignores the count.
@objc(AppBadgePlugin)
public class AppBadgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AppBadgePlugin"
    public let jsName = "AppBadge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise),
    ]

    @objc func set(_ call: CAPPluginCall) {
        let count = max(0, call.getInt("count", 0))
        if #available(iOS 16.0, *) {
            UNUserNotificationCenter.current().setBadgeCount(count) { error in
                if let error = error {
                    call.reject(error.localizedDescription)
                } else {
                    call.resolve()
                }
            }
        } else {
            DispatchQueue.main.async {
                UIApplication.shared.applicationIconBadgeNumber = count
                call.resolve()
            }
        }
    }
}
