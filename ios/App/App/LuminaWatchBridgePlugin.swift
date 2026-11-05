import Foundation
import Capacitor

@objc(LuminaWatchBridgePlugin)
public class LuminaWatchBridgePlugin: CAPPlugin {

    public override func load() {
        super.load()

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleWatchActionNotification(_:)),
            name: WatchSessionManager.notificationWatchActionReceived,
            object: nil
        )
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    @objc private func handleWatchActionNotification(_ notification: Notification) {
        guard let userInfo = notification.userInfo else { return }
        let actionType = userInfo["actionType"] as? String ?? ""
        let payload = userInfo["payload"] as? String ?? ""

        notifyListeners("watchActionReceived", data: [
            "type": actionType,
            "payload": payload,
            "timestamp": Int(Date().timeIntervalSince1970 * 1000)
        ])
    }

    @PluginMethod
    public func sendToWatch(_ call: CAPPluginCall) {
        guard let payload = call.getString("payload") else {
            call.reject("Payload is required")
            return
        }

        WatchSessionManager.shared.sendPayloadToWatch(jsonString: payload)
        call.resolve(["success": true])
    }

    @PluginMethod
    public func checkConnectedWatches(_ call: CAPPluginCall) {
        let isConnected = WatchSessionManager.shared.isWatchConnected()
        call.resolve([
            "connectedCount": isConnected ? 1 : 0,
            "isPaired": isConnected
        ])
    }
}
