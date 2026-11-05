import Foundation
import SwiftUI
import WatchConnectivity
import AVFoundation
import WatchKit

public struct WatchTileModel: Identifiable, Codable {
    public var id: String
    public var label: String
    public var emoji: String
    public var spokenText: String
    public var color: String
}

public struct WatchRoutineModel: Codable {
    public var routineId: String
    public var routineTitle: String
    public var stepIndex: Int
    public var totalSteps: Int
    public var currentStepTitle: String
    public var currentStepEmoji: String
    public var durationSeconds: Int
    public var secondsLeft: Int
    public var isRunning: Bool
}

public struct WatchIceModel: Codable {
    public var childName: String
    public var emergencyContactPhone: String
    public var emergencyContactName: String
    public var medicalNotes: String
}

public class WatchViewModel: NSObject, ObservableObject, WCSessionDelegate {
    @Published public var aacTiles: [WatchTileModel] = [
        WatchTileModel(id: "yes", label: "YES", emoji: "✓", spokenText: "Yes", color: "#22c55e"),
        WatchTileModel(id: "no", label: "NO", emoji: "✗", spokenText: "No", color: "#ef4444"),
        WatchTileModel(id: "help", label: "HELP", emoji: "🆘", spokenText: "I need help please", color: "#f59e0b"),
        WatchTileModel(id: "water", label: "WATER", emoji: "💧", spokenText: "I would like water", color: "#3b82f6")
    ]

    @Published public var activeRoutine: WatchRoutineModel? = WatchRoutineModel(
        routineId: "morning",
        routineTitle: "Morning Routine",
        stepIndex: 0,
        totalSteps: 4,
        currentStepTitle: "Brush Teeth",
        currentStepEmoji: "🪥",
        durationSeconds: 180,
        secondsLeft: 180,
        isRunning: true
    )

    @Published public var iceProfile: WatchIceModel = WatchIceModel(
        childName: "Alex",
        emergencyContactPhone: "(555) 019-2834",
        emergencyContactName: "Mom (Sarah)",
        medicalNotes: "Autistic / Non-Verbal. Speak gently."
    )

    @Published public var simulatedDb: Int = 68
    @Published public var secondsRemaining: Int = 180
    @Published public var lastSpokenToast: String? = nil
    @Published public var graceToast: String? = nil

    private var speechSynthesizer = AVSpeechSynthesizer()
    private var countdownTimer: Timer?

    public override init() {
        super.init()
        if WCSession.isSupported() {
            let session = WCSession.default
            session.delegate = self
            session.activate()
        }
        startLocalTimer()
    }

    private func startLocalTimer() {
        countdownTimer?.invalidate()
        countdownTimer = Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { [weak self] _ in
            guard let self = self, let routine = self.activeRoutine, routine.isRunning else { return }
            if self.secondsRemaining > 0 {
                self.secondsRemaining -= 1
            } else {
                WKInterfaceDevice.current().play(.notification)
            }
        }
    }

    // MARK: - Actions

    public func speakTile(_ tile: WatchTileModel) {
        let text = tile.spokenText.isEmpty ? tile.label : tile.spokenText
        lastSpokenToast = text
        WKInterfaceDevice.current().play(.click)

        let utterance = AVSpeechUtterance(string: text)
        utterance.rate = AVSpeechUtteranceDefaultSpeechRate
        speechSynthesizer.speak(utterance)

        // Send to iPhone in background
        sendMessageToPhone(actionType: "SPEAK_AAC", payload: text)

        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
            self.lastSpokenToast = nil
        }
    }

    public func completeCurrentStep() {
        WKInterfaceDevice.current().play(.success)

        if var routine = activeRoutine {
            let nextIndex = routine.stepIndex + 1
            if nextIndex < routine.totalSteps {
                routine.stepIndex = nextIndex
                routine.currentStepTitle = sampleStepTitle(nextIndex)
                routine.currentStepEmoji = sampleStepEmoji(nextIndex)
                routine.secondsLeft = 120
                self.secondsRemaining = 120
                self.activeRoutine = routine
            } else {
                self.activeRoutine = nil
            }
        }

        sendMessageToPhone(actionType: "COMPLETE_ROUTINE_STEP", payload: activeRoutine?.routineId ?? "")
    }

    public func addGraceTime(_ seconds: Int = 60) {
        WKInterfaceDevice.current().play(.click)
        self.secondsRemaining += seconds
        if var routine = activeRoutine {
            routine.durationSeconds += seconds
            routine.secondsLeft += seconds
            self.activeRoutine = routine
        }
        self.graceToast = "+1 Min Grace Added"
        sendMessageToPhone(actionType: "ADD_ROUTINE_GRACE", payload: "\(seconds)")
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.0) {
            self.graceToast = nil
        }
    }

    public func recordMoodCheckIn(_ mood: String) {
        WKInterfaceDevice.current().play(mood == "red" ? .failure : .click)
        sendMessageToPhone(actionType: "RECORD_MOOD_CHECKIN", payload: mood)
    }

    public func toggleTimer() {
        WKInterfaceDevice.current().play(.click)
        if var routine = activeRoutine {
            routine.isRunning.toggle()
            self.activeRoutine = routine
        }
    }

    private func sendMessageToPhone(actionType: String, payload: String) {
        guard WCSession.isSupported() else { return }
        let session = WCSession.default
        if session.activationState == .activated {
            session.sendMessage(["actionType": actionType, "payload": payload], replyHandler: nil) { error in
                print("[WatchViewModel] Failed to send message to iPhone:", error)
            }
        }
    }

    // MARK: - WCSessionDelegate (watchOS)

    public func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        print("[WatchViewModel] watchOS WCSession activation: \(activationState.rawValue)")
    }

    public func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String : Any]) {
        guard let jsonString = applicationContext["payload_json"] as? String else { return }
        parseAndUpdatePayload(jsonString)
    }

    public func session(_ session: WCSession, didReceiveUserInfo userInfo: [String : Any] = [:]) {
        if let jsonString = userInfo["payload_json"] as? String {
            parseAndUpdatePayload(jsonString)
        }
    }

    private func parseAndUpdatePayload(_ jsonString: String) {
        DispatchQueue.main.async {
            guard let data = jsonString.data(using: .utf8) else { return }
            do {
                if let dict = try JSONSerialization.jsonObject(with: data) as? [String: Any] {
                    if let routineDict = dict["activeRoutine"] as? [String: Any] {
                        let stepIdx = routineDict["stepIndex"] as? Int ?? 0
                        let total = routineDict["totalSteps"] as? Int ?? 4
                        let title = routineDict["currentStepTitle"] as? String ?? "Task"
                        let emoji = routineDict["currentStepEmoji"] as? String ?? "📋"
                        let duration = routineDict["durationSeconds"] as? Int ?? 180
                        let remaining = routineDict["secondsLeft"] as? Int ?? 180
                        let running = routineDict["isRunning"] as? Bool ?? true

                        self.activeRoutine = WatchRoutineModel(
                            routineId: routineDict["routineId"] as? String ?? "default",
                            routineTitle: routineDict["routineTitle"] as? String ?? "Routine",
                            stepIndex: stepIdx,
                            totalSteps: total,
                            currentStepTitle: title,
                            currentStepEmoji: emoji,
                            durationSeconds: duration,
                            secondsLeft: remaining,
                            isRunning: running
                        )
                        self.secondsRemaining = remaining
                    }
                }
            } catch {
                print("[WatchViewModel] Error decoding payload JSON:", error)
            }
        }
    }

    private func sampleStepTitle(_ index: Int) -> String {
        let titles = ["Brush Teeth", "Wash Face", "Get Dressed", "Pack Backpack"]
        return index < titles.count ? titles[index] : "Task \(index + 1)"
    }

    private func sampleStepEmoji(_ index: Int) -> String {
        let emojis = ["🪥", "🧼", "👕", "🎒"]
        return index < emojis.count ? emojis[index] : "📋"
    }
}
