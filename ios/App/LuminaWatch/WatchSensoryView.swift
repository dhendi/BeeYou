import SwiftUI
import WatchKit

public struct WatchSensoryView: View {
    @ObservedObject var viewModel: WatchViewModel
    @State private var phase: String = "Breathe In"
    @State private var scale: CGFloat = 0.6
    @State private var secondsLeft: Int = 4
    @State private var timer: Timer?

    public var body: some View {
        ZStack {
            Color.black.edgesIgnoringSafeArea(.all)

            VStack(spacing: 6) {
                Text("BOX BREATHING")
                    .font(.system(size: 9, weight: .bold))
                    .foregroundColor(.purple)

                ZStack {
                    Circle()
                        .fill(Color.purple.opacity(0.4))
                        .frame(width: 80, height: 80)
                        .scaleEffect(scale)
                        .animation(.easeInOut(duration: 4.0), value: scale)

                    VStack(spacing: 2) {
                        Text(phase)
                            .font(.system(size: 10, weight: .black))
                            .foregroundColor(.white)
                        Text("\(secondsLeft)")
                            .font(.system(size: 20, weight: .black, design: .monospaced))
                            .foregroundColor(.white)
                    }
                }

                Button(action: {
                    WKInterfaceDevice.current().play(.notification)
                    viewModel.speakTile(WatchTileModel(id: "sos", label: "SOS", emoji: "🆘", spokenText: "I am feeling overwhelmed and need help.", color: "#ef4444"))
                }) {
                    Text("ALERT CAREGIVER")
                        .font(.system(size: 10, weight: .black))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 5)
                        .background(Color.red)
                        .foregroundColor(.white)
                        .cornerRadius(16)
                }
                .buttonStyle(PlainButtonStyle())
            }
            .padding(.horizontal, 6)
        }
        .onAppear {
            startBreathingCycle()
        }
        .onDisappear {
            timer?.invalidate()
        }
    }

    private func startBreathingCycle() {
        timer?.invalidate()
        var currentPhaseIndex = 0
        let phases = [("Breathe In", 4, CGFloat(1.2), WKHapticType.directionUp),
                      ("Hold", 4, CGFloat(1.2), WKHapticType.click),
                      ("Breathe Out", 4, CGFloat(0.6), WKHapticType.directionDown),
                      ("Rest", 4, CGFloat(0.6), WKHapticType.click)]

        func runPhase() {
            let p = phases[currentPhaseIndex]
            phase = p.0
            secondsLeft = p.1
            scale = p.2
            WKInterfaceDevice.current().play(p.3)
        }

        runPhase()

        timer = Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { _ in
            if secondsLeft > 1 {
                secondsLeft -= 1
            } else {
                currentPhaseIndex = (currentPhaseIndex + 1) % phases.count
                runPhase()
            }
        }
    }
}
