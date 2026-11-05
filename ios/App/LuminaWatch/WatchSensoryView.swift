import SwiftUI
import WatchKit

public struct WatchSensoryView: View {
    @ObservedObject var viewModel: WatchViewModel
    @State private var sensoryMode: Int = 0 // 0: Mood, 1: Breathing, 2: Pebble
    @State private var phase: String = "Breathe In"
    @State private var scale: CGFloat = 0.6
    @State private var secondsLeft: Int = 4
    @State private var timer: Timer?
    @State private var pebbleCount: Int = 0

    public var body: some View {
        ZStack {
            Color.black.edgesIgnoringSafeArea(.all)

            VStack(spacing: 4) {
                // Mode switcher bar
                HStack(spacing: 2) {
                    modeButton(title: "MOOD", mode: 0)
                    modeButton(title: "BREATHE", mode: 1)
                    modeButton(title: "PEBBLE", mode: 2)
                }
                .padding(.horizontal, 4)

                if sensoryMode == 0 {
                    // 3-Zone Mood Thermometer
                    VStack(spacing: 3) {
                        Button(action: {
                            viewModel.recordMoodCheckIn("green")
                        }) {
                            HStack {
                                Text("🟢")
                                Text("I'M OKAY").font(.system(size: 9, weight: .black))
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 5)
                            .background(Color.green.opacity(0.85))
                            .foregroundColor(.black)
                            .cornerRadius(12)
                        }
                        .buttonStyle(PlainButtonStyle())

                        Button(action: {
                            viewModel.recordMoodCheckIn("yellow")
                        }) {
                            HStack {
                                Text("🟡")
                                Text("FEELING TENSE").font(.system(size: 9, weight: .black))
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 5)
                            .background(Color.yellow.opacity(0.85))
                            .foregroundColor(.black)
                            .cornerRadius(12)
                        }
                        .buttonStyle(PlainButtonStyle())

                        Button(action: {
                            viewModel.recordMoodCheckIn("red")
                        }) {
                            HStack {
                                Text("🔴")
                                Text("OVERWHELMED").font(.system(size: 9, weight: .black))
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 5)
                            .background(Color.red.opacity(0.9))
                            .foregroundColor(.white)
                            .cornerRadius(12)
                        }
                        .buttonStyle(PlainButtonStyle())
                    }
                    .padding(.horizontal, 4)
                } else if sensoryMode == 1 {
                    // Box Breathing Pacer
                    VStack(spacing: 4) {
                        ZStack {
                            Circle()
                                .fill(Color.purple.opacity(0.4))
                                .frame(width: 68, height: 68)
                                .scaleEffect(scale)
                                .animation(.easeInOut(duration: 4.0), value: scale)

                            VStack(spacing: 1) {
                                Text(phase)
                                    .font(.system(size: 9, weight: .black))
                                    .foregroundColor(.white)
                                Text("\(secondsLeft)")
                                    .font(.system(size: 16, weight: .black, design: .monospaced))
                                    .foregroundColor(.white)
                            }
                        }

                        Text("Box Breathing 4-4-4")
                            .font(.system(size: 7))
                            .foregroundColor(.gray)
                    }
                } else {
                    // Calming Pebble
                    VStack(spacing: 4) {
                        Button(action: {
                            pebbleCount += 1
                            WKInterfaceDevice.current().play(.click)
                        }) {
                            Circle()
                                .fill(LinearGradient(gradient: Gradient(colors: [.teal, .indigo]), startPoint: .topLeading, endPoint: .bottomTrailing))
                                .frame(width: 65, height: 65)
                                .overlay(
                                    VStack(spacing: 2) {
                                        Text("🪨").font(.system(size: 18))
                                        Text("TAP").font(.system(size: 8, weight: .black)).foregroundColor(.white)
                                    }
                                )
                        }
                        .buttonStyle(PlainButtonStyle())

                        Text("Touches: \(pebbleCount)")
                            .font(.system(size: 8, weight: .bold))
                            .foregroundColor(.teal)
                    }
                }
            }
            .padding(.horizontal, 4)
        }
        .onAppear {
            startBreathingCycle()
        }
        .onDisappear {
            timer?.invalidate()
        }
    }

    private func modeButton(title: String, mode: Int) -> some View {
        Button(action: {
            sensoryMode = mode
            WKInterfaceDevice.current().play(.click)
        }) {
            Text(title)
                .font(.system(size: 7, weight: .black))
                .foregroundColor(sensoryMode == mode ? .black : .gray)
                .padding(.horizontal, 4)
                .padding(.vertical, 2)
                .background(sensoryMode == mode ? Color.yellow : Color.gray.opacity(0.2))
                .cornerRadius(6)
        }
        .buttonStyle(PlainButtonStyle())
    }

    private func startBreathingCycle() {
        timer = Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { _ in
            if secondsLeft > 1 {
                secondsLeft -= 1
            } else {
                secondsLeft = 4
                switch phase {
                case "Breathe In":
                    phase = "Hold"
                    scale = 1.0
                    WKInterfaceDevice.current().play(.directionUp)
                case "Hold":
                    phase = "Exhale"
                    scale = 0.6
                case "Exhale":
                    phase = "Rest"
                    scale = 0.6
                    WKInterfaceDevice.current().play(.directionDown)
                default:
                    phase = "Breathe In"
                    scale = 1.0
                    WKInterfaceDevice.current().play(.start)
                }
            }
        }
    }
}
