import WidgetKit
import SwiftUI

public struct WatchComplicationEntry: TimelineEntry {
    public let date: Date
    public let taskTitle: String
    public let taskEmoji: String
    public let timeRemaining: String
}

public struct WatchComplicationProvider: TimelineProvider {
    public func placeholder(in context: Context) -> WatchComplicationEntry {
        WatchComplicationEntry(date: Date(), taskTitle: "Brush Teeth", taskEmoji: "🪥", timeRemaining: "2:45")
    }

    public func getSnapshot(in context: Context, completion: @escaping (WatchComplicationEntry) -> Void) {
        let entry = WatchComplicationEntry(date: Date(), taskTitle: "Brush Teeth", taskEmoji: "🪥", timeRemaining: "2:45")
        completion(entry)
    }

    public func getTimeline(in context: Context, completion: @escaping (Timeline<WatchComplicationEntry>) -> Void) {
        let entry = WatchComplicationEntry(date: Date(), taskTitle: "Brush Teeth", taskEmoji: "🪥", timeRemaining: "2:45")
        let nextUpdate = Calendar.current.date(byAdding: .minute, value: 5, to: Date())!
        let timeline = Timeline(entries: [entry], policy: .after(nextUpdate))
        completion(timeline)
    }
}

public struct LuminaWatchComplicationEntryView: View {
    public var entry: WatchComplicationProvider.Entry
    @Environment(\.widgetFamily) var family

    public var body: some View {
        switch family {
        case .accessoryCircular:
            ZStack {
                AccessoryWidgetBackground()
                VStack(spacing: 0) {
                    Text(entry.taskEmoji)
                        .font(.system(size: 14))
                    Text(entry.timeRemaining)
                        .font(.system(size: 9, weight: .black, design: .monospaced))
                }
            }
        case .accessoryCorner:
            Text(entry.taskEmoji)
                .font(.title2)
                .widgetLabel {
                    Text(entry.taskTitle)
                }
        default:
            VStack(alignment: .leading, spacing: 1) {
                HStack(spacing: 2) {
                    Text(entry.taskEmoji)
                    Text(entry.taskTitle)
                        .font(.system(size: 11, weight: .bold))
                        .lineLimit(1)
                }
                Text("Remaining: \(entry.timeRemaining)")
                    .font(.system(size: 9, design: .monospaced))
                    .foregroundColor(.secondary)
            }
        }
    }
}

public struct LuminaWatchComplications: Widget {
    public let kind: String = "LuminaWatchComplications"

    public var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: WatchComplicationProvider()) { entry in
            LuminaWatchComplicationEntryView(entry: entry)
        }
        .configurationDisplayName("Lumina Routine Glance")
        .description("Displays current visual routine task and countdown timer directly on your Apple Watch face.")
        .supportedFamilies([.accessoryCircular, .accessoryCorner, .accessoryRectangular])
    }
}
