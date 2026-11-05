import SwiftUI

public struct WatchContentView: View {
    @StateObject private var viewModel = WatchViewModel()
    @State private var selectedTab: Int = 0

    public var body: some View {
        TabView(selection: $selectedTab) {
            WatchAACView(viewModel: viewModel)
                .tag(0)

            WatchRoutineView(viewModel: viewModel)
                .tag(1)

            WatchSensoryView(viewModel: viewModel)
                .tag(2)

            WatchSafetyView(viewModel: viewModel)
                .tag(3)
        }
        .tabViewStyle(PageTabViewStyle())
    }
}
