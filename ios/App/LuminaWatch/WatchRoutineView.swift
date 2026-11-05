import SwiftUI

public struct WatchRoutineView: View {
    @ObservedObject var viewModel: WatchViewModel
    @State private var showFirstThen: Bool = false

    public var body: some View {
        ZStack {
            Color.black.edgesIgnoringSafeArea(.all)

            if let routine = viewModel.activeRoutine {
                VStack(spacing: 3) {
                    // Header with mode toggle (Ring vs First-Then)
                    HStack {
                        Text("STEP \(routine.stepIndex + 1)/\(routine.totalSteps)")
                            .font(.system(size: 8, weight: .bold))
                            .foregroundColor(.blue)

                        Spacer()

                        Button(action: {
                            showFirstThen.toggle()
                        }) {
                            Text(showFirstThen ? "TIMER" : "FIRST/THEN")
                                .font(.system(size: 7, weight: .black))
                                .foregroundColor(.cyan)
                                .padding(.horizontal, 4)
                                .padding(.vertical, 1)
                                .background(Color.gray.opacity(0.3))
                                .cornerRadius(6)
                        }
                        .buttonStyle(PlainButtonStyle())
                    }
                    .padding(.horizontal, 4)

                    if !showFirstThen {
                        Text(routine.currentStepTitle)
                            .font(.system(size: 12, weight: .black))
                            .foregroundColor(.white)
                            .lineLimit(1)

                        // Circular Progress Ring
                        ZStack {
                            Circle()
                                .stroke(Color.gray.opacity(0.3), lineWidth: 5)
                                .frame(width: 62, height: 62)

                            let progress = Double(routine.durationSeconds - viewModel.secondsRemaining) / Double(max(1, routine.durationSeconds))
                            Circle()
                                .trim(from: 0, to: CGFloat(min(1.0, max(0.0, progress))))
                                .stroke(Color.blue, style: StrokeStyle(lineWidth: 5, lineCap: .round))
                                .rotationEffect(.degrees(-90))
                                .frame(width: 62, height: 62)

                            VStack(spacing: 0) {
                                Text(routine.currentStepEmoji)
                                    .font(.system(size: 15))
                                Text(formatTime(viewModel.secondsRemaining))
                                    .font(.system(size: 11, weight: .black, design: .monospaced))
                                    .foregroundColor(.white)
                            }
                        }

                        // Action Controls: +1 Min Grace & 1-Tap Done
                        HStack(spacing: 4) {
                            Button(action: {
                                viewModel.addGraceTime(60)
                            }) {
                                HStack(spacing: 2) {
                                    Image(systemName: "plus.circle.fill")
                                        .font(.system(size: 8))
                                    Text("+1 MIN")
                                        .font(.system(size: 9, weight: .bold))
                                }
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 5)
                                .background(Color.yellow.opacity(0.25))
                                .foregroundColor(.yellow)
                                .cornerRadius(14)
                            }
                            .buttonStyle(PlainButtonStyle())

                            Button(action: {
                                viewModel.completeCurrentStep()
                            }) {
                                HStack(spacing: 2) {
                                    Image(systemName: "checkmark")
                                        .font(.system(size: 9, weight: .black))
                                    Text("DONE")
                                        .font(.system(size: 10, weight: .black))
                                }
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 5)
                                .background(Color.green)
                                .foregroundColor(.black)
                                .cornerRadius(14)
                            }
                            .buttonStyle(PlainButtonStyle())
                        }
                    } else {
                        // First-Then Wrist Card
                        VStack(spacing: 4) {
                            HStack(spacing: 6) {
                                Text("🪥").font(.system(size: 16))
                                VStack(alignment: .leading, spacing: 0) {
                                    Text("FIRST").font(.system(size: 7, weight: .bold)).foregroundColor(.blue)
                                    Text(routine.currentStepTitle).font(.system(size: 10, weight: .black)).foregroundColor(.white)
                                }
                                Spacer()
                                Image(systemName: "checkmark.circle.fill").foregroundColor(.green).font(.system(size: 12))
                            }
                            .padding(5)
                            .background(Color.blue.opacity(0.2))
                            .cornerRadius(10)

                            Image(systemName: "arrow.down").font(.system(size: 8)).foregroundColor(.gray)

                            HStack(spacing: 6) {
                                Text("📖").font(.system(size: 16))
                                VStack(alignment: .leading, spacing: 0) {
                                    Text("THEN").font(.system(size: 7, weight: .bold)).foregroundColor(.purple)
                                    Text("Bedtime Story").font(.system(size: 10, weight: .black)).foregroundColor(.white)
                                }
                                Spacer()
                                Text("NEXT").font(.system(size: 7, weight: .black)).foregroundColor(.yellow)
                            }
                            .padding(5)
                            .background(Color.purple.opacity(0.2))
                            .cornerRadius(10)
                        }
                        .padding(.vertical, 2)
                    }
                }
                .padding(.horizontal, 6)
            } else {
                VStack(spacing: 6) {
                    Text("🎉")
                        .font(.system(size: 32))
                    Text("All Done!")
                        .font(.system(size: 15, weight: .black))
                        .foregroundColor(.green)
                    Text("Great job on your routine.")
                        .font(.system(size: 10))
                        .foregroundColor(.gray)
                }
            }

            // Grace added toast overlay
            if let toast = viewModel.graceToast {
                VStack {
                    Text("⏱️")
                        .font(.title2)
                    Text(toast)
                        .font(.system(size: 11, weight: .black))
                        .foregroundColor(.yellow)
                }
                .padding()
                .background(Color.black.opacity(0.92))
                .cornerRadius(14)
            }
        }
    }

    private func formatTime(_ totalSecs: Int) -> String {
        let mins = totalSecs / 60
        let secs = totalSecs % 60
        return String(format: "%d:%02d", mins, secs)
    }
}
