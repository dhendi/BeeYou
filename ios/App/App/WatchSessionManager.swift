import Foundation
import WatchConnectivity
import AVFoundation

/**
 * WatchSessionManager
 * Coordinates bidirectional communication between the iPhone (Capacitor App)
 * and paired Apple Watches (watchOS) via WatchConnectivity (WCSession).
 */
@objc public class WatchSessionManager: NSObject, WCSessionDelegate {
    @objc public static let shared = WatchSessionManager()

    public static let notificationWatchActionReceived = Notification.Name("LuminaWatchActionReceived")
    private var speechSynthesizer = AVSpeechSynthesizer()

    private override init() {
        super.init()
    }

    @objc public func startSession() {
        if WCSession.isSupported() {
            let session = WCSession.default
            session.delegate = self
            session.activate()
            print("[WatchSessionManager] WCSession activated on iOS.")
        }
    }

    @objc public func sendPayloadToWatch(jsonString: String) {
        guard WCSession.isSupported() else { return }
        let session = WCSession.default
        guard session.activationState == .activated else {
            session.activate()
            return
        }

        let context: [String: Any] = [
            "payload_json": jsonString,
            "timestamp": Date().timeIntervalSince1970
        ]

        do {
            try session.updateApplicationContext(context)
            print("[WatchSessionManager] Sent updated application context to Apple Watch.")
        } catch {
            print("[WatchSessionManager] Error updating application context:", error)
        }

        // Also push complication update if watch app is installed
        if session.isComplicationEnabled {
            session.transferCurrentComplicationUserInfo(context)
        }
    }

    @objc public func isWatchConnected() -> Bool {
        guard WCSession.isSupported() else { return false }
        let session = WCSession.default
        return session.isPaired && session.isWatchAppInstalled
    }

    // MARK: - WCSessionDelegate (iOS)

    public func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        if let error = error {
            print("[WatchSessionManager] Activation failed:", error.localizedDescription)
        } else {
            print("[WatchSessionManager] Activation state: \(activationState.rawValue)")
        }
    }

    public func sessionDidBecomeInactive(_ session: WCSession) {
        print("[WatchSessionManager] Session became inactive.")
    }

    public func sessionDidDeactivate(_ session: WCSession) {
        print("[WatchSessionManager] Session deactivated, reactivating...")
        WCSession.default.activate()
    }

    public func session(_ session: WCSession, didReceiveMessage message: [String : Any], replyHandler: @escaping ([String : Any]) -> Void) {
        print("[WatchSessionManager] Received message from Apple Watch:", message)

        if let actionType = message["actionType"] as? String {
            let payload = message["payload"] as? String ?? ""

            // 1. Direct vocalization on iPhone if requested
            if actionType == "SPEAK_AAC", !payload.isEmpty {
                DispatchQueue.main.async {
                    let utterance = AVSpeechUtterance(string: payload)
                    utterance.rate = AVSpeechUtteranceDefaultSpeechRate
                    self.speechSynthesizer.speak(utterance)
                }
            }

            // 2. Broadcast to Capacitor App so UI updates immediately
            DispatchQueue.main.async {
                NotificationCenter.default.post(
                    name: WatchSessionManager.notificationWatchActionReceived,
                    object: nil,
                    userInfo: ["actionType": actionType, "payload": payload]
                )
            }

            replyHandler(["success": true])
        } else {
            replyHandler(["success": false, "error": "Unknown action"])
        }
    }
}
