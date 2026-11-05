import SwiftUI
import WatchKit

public struct WatchAACView: View {
    @ObservedObject var viewModel: WatchViewModel
    @State private var isPartnerFlipped: Bool = false
    @State private var isMotorStackMode: Bool = false

    public var body: some View {
        ZStack {
            Color.black.edgesIgnoringSafeArea(.all)

            VStack(spacing: 2) {
                // Top Mini Header with Mode and Flip for Partner Toggle
                HStack {
                    Button(action: {
                        isMotorStackMode.toggle()
                        WKInterfaceDevice.current().play(.click)
                    }) {
                        Text(isMotorStackMode ? "4-TILE" : "2-TILE")
                            .font(.system(size: 8, weight: .bold))
                            .foregroundColor(.yellow)
                            .padding(.horizontal, 5)
                            .padding(.vertical, 2)
                            .background(Color.gray.opacity(0.3))
                            .cornerRadius(8)
                    }
                    .buttonStyle(PlainButtonStyle())

                    Spacer()

                    Button(action: {
                        isPartnerFlipped.toggle()
                        WKInterfaceDevice.current().play(.click)
                    }) {
                        HStack(spacing: 2) {
                            Image(systemName: "arrow.triangle.2.circlepath")
                                .font(.system(size: 8))
                            Text(isPartnerFlipped ? "FACING PARTNER" : "FLIP")
                                .font(.system(size: 8, weight: .bold))
                        }
                        .foregroundColor(isPartnerFlipped ? .black : .white)
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2)
                        .background(isPartnerFlipped ? Color.yellow : Color.gray.opacity(0.3))
                        .cornerRadius(8)
                    }
                    .buttonStyle(PlainButtonStyle())
                }
                .padding(.horizontal, 4)

                // AAC Buttons (Rotated if Facing Partner)
                Group {
                    if !isMotorStackMode {
                        // 4-Quadrant Grid
                        VStack(spacing: 4) {
                            HStack(spacing: 4) {
                                if viewModel.aacTiles.indices.contains(0) {
                                    aacButton(tile: viewModel.aacTiles[0], bgColor: Color.green.opacity(0.85))
                                }
                                if viewModel.aacTiles.indices.contains(1) {
                                    aacButton(tile: viewModel.aacTiles[1], bgColor: Color.red.opacity(0.85))
                                }
                            }
                            HStack(spacing: 4) {
                                if viewModel.aacTiles.indices.contains(2) {
                                    aacButton(tile: viewModel.aacTiles[2], bgColor: Color.orange.opacity(0.85))
                                }
                                if viewModel.aacTiles.indices.contains(3) {
                                    aacButton(tile: viewModel.aacTiles[3], bgColor: Color.blue.opacity(0.85))
                                }
                            }
                        }
                    } else {
                        // 2-Tile High Target Motor Stack
                        VStack(spacing: 4) {
                            Button(action: {
                                viewModel.speakTile(WatchTileModel(id: "yes", label: "YES", emoji: "✓", spokenText: "Yes", color: "#22c55e"))
                            }) {
                                HStack(spacing: 8) {
                                    Text("✓").font(.system(size: 26, weight: .bold))
                                    Text("YES").font(.system(size: 18, weight: .black))
                                }
                                .frame(maxWidth: .infinity, maxHeight: .infinity)
                                .background(Color.green.opacity(0.9))
                                .cornerRadius(16)
                            }
                            .buttonStyle(PlainButtonStyle())

                            Button(action: {
                                viewModel.speakTile(WatchTileModel(id: "no", label: "NO", emoji: "✗", spokenText: "No", color: "#ef4444"))
                            }) {
                                HStack(spacing: 8) {
                                    Text("✗").font(.system(size: 26, weight: .bold))
                                    Text("NO").font(.system(size: 18, weight: .black))
                                }
                                .frame(maxWidth: .infinity, maxHeight: .infinity)
                                .background(Color.red.opacity(0.9))
                                .cornerRadius(16)
                            }
                            .buttonStyle(PlainButtonStyle())
                        }
                    }
                }
                .rotationEffect(.degrees(isPartnerFlipped ? 180 : 0))
                .animation(.easeInOut(duration: 0.35), value: isPartnerFlipped)
            }
            .padding(2)

            // Spoken speech feedback overlay (rotates if partner mode is on)
            if let toast = viewModel.lastSpokenToast {
                VStack {
                    Text("🗣️")
                        .font(.title)
                    Text(toast)
                        .font(.headline)
                        .fontWeight(.black)
                        .foregroundColor(.yellow)
                        .multilineTextAlignment(.center)
                }
                .padding()
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Color.black.opacity(0.92))
                .rotationEffect(.degrees(isPartnerFlipped ? 180 : 0))
            }
        }
    }

    private func aacButton(tile: WatchTileModel, bgColor: Color) -> some View {
        Button(action: {
            viewModel.speakTile(tile)
        }) {
            VStack(spacing: 2) {
                Text(tile.emoji)
                    .font(.system(size: 22))
                Text(tile.label)
                    .font(.system(size: 12, weight: .black))
                    .foregroundColor(.white)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(bgColor)
            .cornerRadius(12)
        }
        .buttonStyle(PlainButtonStyle())
    }
}
