import SwiftUI

public struct WatchAACView: View {
    @ObservedObject var viewModel: WatchViewModel

    public var body: some View {
        ZStack {
            Color.black.edgesIgnoringSafeArea(.all)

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
            .padding(2)

            // Spoken speech feedback overlay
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
            }
        }
    }

    private func aacButton(tile: WatchTileModel, bgColor: Color) -> some View {
        Button(action: {
            viewModel.speakTile(tile)
        }) {
            VStack(spacing: 2) {
                Text(tile.emoji)
                    .font(.system(size: 24))
                Text(tile.label)
                    .font(.system(size: 13, weight: .black))
                    .foregroundColor(.white)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(bgColor)
            .cornerRadius(12)
        }
        .buttonStyle(PlainButtonStyle())
    }
}
