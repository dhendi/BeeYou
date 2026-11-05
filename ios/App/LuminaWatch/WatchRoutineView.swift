import SwiftUI

public struct WatchRoutineView: View {
    @ObservedObject var viewModel: WatchViewModel

    public var body: some View {
        ZStack {
            Color.black.edgesIgnoringSafeArea(.all)

            if let routine = viewModel.activeRoutine {
                VStack(spacing: 4) {
                    Text("STEP \(routine.stepIndex + 1) OF \(routine.totalSteps)")
                        .font(.system(size: 9, weight: .bold))
                        .foregroundColor(.blue)

                    Text(routine.currentStepTitle)
                        .font(.system(size: 13, weight: .black))
                        .foregroundColor(.white)
                        .lineLimit(1)

                    // Circular Progress Ring
                    ZStack {
                        Circle()
                            .stroke(Color.gray.opacity(0.3), lineWidth: 6)
                            .frame(width: 70, height: 70)

                        let progress = Double(routine.durationSeconds - viewModel.secondsRemaining) / Double(max(1, routine.durationSeconds))
                        Circle()
                            .trim(from: 0, to: CGFloat(min(1.0, max(0.0, progress))))
                            .stroke(Color.blue, style: StrokeStyle(lineWidth: 6, lineCap: .round))
                            .rotationEffect(.degrees(-90))
                            .frame(width: 70, height: 70)

                        VStack(spacing: 0) {
                            Text(routine.currentStepEmoji)
                                .font(.system(size: 16))
                            Text(formatTime(viewModel.secondsRemaining))
                                .font(.system(size: 12, weight: .black, design: .monospaced))
                                .foregroundColor(.white)
                        }
                    }

                    // 1-Tap Done Button
                    Button(action: {
                        viewModel.completeCurrentStep()
                    }) {
                        HStack(spacing: 4) {
                            Image(systemName: "checkmark")
                                .font(.system(size: 11, weight: .black))
                            Text("DONE")
                                .font(.system(size: 12, weight: .black))
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 6)
                        .background(Color.green)
                        .foregroundColor(.black)
                        .cornerRadius(20)
                    }
                    .buttonStyle(PlainButtonStyle())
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
        }
    }

    private func formatTime(_ totalSecs: Int) -> String {
        let mins = totalSecs / 60
        let secs = totalSecs % 60
        return String(format: "%d:%02d", mins, secs)
    }
}
