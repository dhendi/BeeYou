import SwiftUI
import WatchKit

public struct WatchSafetyView: View {
    @ObservedObject var viewModel: WatchViewModel
    @State private var safetyMode: Int = 0 // 0: Decibel, 1: Medical ICE

    public var body: some View {
        ZStack {
            Color.black.edgesIgnoringSafeArea(.all)

            VStack(spacing: 3) {
                // Header switcher
                HStack(spacing: 2) {
                    Button(action: {
                        safetyMode = 0
                        WKInterfaceDevice.current().play(.click)
                    }) {
                        Text("DECIBEL")
                            .font(.system(size: 7, weight: .black))
                            .foregroundColor(safetyMode == 0 ? .black : .gray)
                            .padding(.horizontal, 4)
                            .padding(.vertical, 2)
                            .background(safetyMode == 0 ? Color.yellow : Color.gray.opacity(0.2))
                            .cornerRadius(6)
                    }
                    .buttonStyle(PlainButtonStyle())

                    Spacer()

                    Button(action: {
                        safetyMode = 1
                        WKInterfaceDevice.current().play(.click)
                    }) {
                        Text("MEDICAL ICE")
                            .font(.system(size: 7, weight: .black))
                            .foregroundColor(safetyMode == 1 ? .black : .gray)
                            .padding(.horizontal, 4)
                            .padding(.vertical, 2)
                            .background(safetyMode == 1 ? Color.yellow : Color.gray.opacity(0.2))
                            .cornerRadius(6)
                    }
                    .buttonStyle(PlainButtonStyle())
                }
                .padding(.horizontal, 6)

                if safetyMode == 0 {
                    // Decibel Noise Guard
                    VStack(spacing: 4) {
                        ZStack {
                            Circle()
                                .stroke(Color.gray.opacity(0.3), lineWidth: 5)
                                .frame(width: 65, height: 65)

                            VStack(spacing: 0) {
                                Text("\(viewModel.simulatedDb)")
                                    .font(.system(size: 16, weight: .black, design: .monospaced))
                                    .foregroundColor(.white)
                                Text("dB SPL")
                                    .font(.system(size: 7, weight: .bold))
                                    .foregroundColor(.gray)
                            }
                        }

                        HStack(spacing: 3) {
                            Image(systemName: "headphones")
                                .font(.system(size: 8))
                            Text(viewModel.simulatedDb > 80 ? "Loud! Headphones" : "Safe Volume")
                                .font(.system(size: 8, weight: .black))
                        }
                        .padding(.horizontal, 6)
                        .padding(.vertical, 3)
                        .background(viewModel.simulatedDb > 80 ? Color.red.opacity(0.8) : Color.green.opacity(0.8))
                        .foregroundColor(.white)
                        .cornerRadius(10)
                    }
                } else {
                    // Medical ICE Card
                    VStack(alignment: .leading, spacing: 3) {
                        HStack {
                            Text("🆘 ICE")
                                .font(.system(size: 8, weight: .black))
                                .foregroundColor(.red)
                            Spacer()
                            Text(viewModel.iceProfile.childName)
                                .font(.system(size: 8, weight: .bold))
                                .foregroundColor(.white)
                        }

                        Text(viewModel.iceProfile.medicalNotes)
                            .font(.system(size: 7, weight: .medium))
                            .foregroundColor(.yellow)
                            .lineLimit(2)

                        Button(action: {
                            WKInterfaceDevice.current().play(.notification)
                        }) {
                            HStack(spacing: 3) {
                                Image(systemName: "phone.fill")
                                    .font(.system(size: 8))
                                Text(viewModel.iceProfile.emergencyContactPhone)
                                    .font(.system(size: 8, weight: .black))
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 4)
                            .background(Color.red)
                            .foregroundColor(.white)
                            .cornerRadius(10)
                        }
                        .buttonStyle(PlainButtonStyle())
                    }
                    .padding(5)
                    .background(Color.gray.opacity(0.2))
                    .cornerRadius(10)
                }
            }
            .padding(.horizontal, 4)
        }
    }
}
