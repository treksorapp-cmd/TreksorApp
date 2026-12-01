import SwiftUI
import WatchKit
import UserNotifications

@main struct TreksorWatchApp: App {
    @StateObject private var link = WatchLink()
    @StateObject private var feed = ThoughtFeed()
    @Environment(\.scenePhase) private var phase
    var body: some Scene {
        WindowGroup {
            NavigationStack { TodayView(feed:feed,link:link) }
                .tint(TreksorBrand.gold).task(id:phase) { if phase == .active { await feed.load() } else if phase == .background { link.close() } }
        }
        WKNotificationScene(controller: ThoughtNotification.self, category: "TREKSOR_POWER_THOUGHT")
    }
}
struct TodayView: View {
    @ObservedObject var feed: ThoughtFeed
    @ObservedObject var link: WatchLink
    @AppStorage("treksor.watch.focus.choice.v1") private var focusChoice = 0
    @AppStorage("treksor.watch.focus.day.v1") private var focusCompletedDay = ""
    private var focusIndex: Int { min(max(focusChoice, 0), WatchFocus.choices.count - 1) }
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 11) {
                TreksorWatchBrandHeader()
                Text("TODAY / YOUR DIRECTION")
                    .font(.caption2.weight(.semibold)).tracking(1.1)
                    .foregroundStyle(TreksorBrand.gold)
                NavigationLink { WatchFocusView() } label: {
                    HStack(alignment: .center, spacing: 10) {
                        Image(systemName: focusCompletedDay == WatchFocus.date() ? "checkmark.circle.fill" : "scope")
                            .font(.title3).foregroundStyle(TreksorBrand.gold)
                        VStack(alignment: .leading, spacing: 4) {
                            Text("ONE ACTION TODAY").font(.system(size: 9, weight: .semibold))
                                .tracking(1).foregroundStyle(TreksorBrand.gold)
                            Text(WatchFocus.choices[focusIndex].0).font(.headline)
                                .foregroundStyle(TreksorBrand.text)
                            Text(focusCompletedDay == WatchFocus.date() ? "Completed on this watch" : "Choose · Focus · Complete")
                                .font(.caption2).foregroundStyle(TreksorBrand.secondary)
                        }
                        Spacer(minLength: 0)
                    }.padding(11).frame(maxWidth: .infinity, alignment: .leading)
                        .background(TreksorBrand.surfaceRaised, in: RoundedRectangle(cornerRadius: 14))
                }.buttonStyle(.plain).accessibilityLabel("Open today's focus")
                HStack(spacing: 7) {
                    NavigationLink { WatchWorkoutView(link: link) } label: {
                        watchTile("Gym", icon: "dumbbell")
                    }.accessibilityLabel("Open gym workout")
                    NavigationLink { ProgressView(link: link) } label: {
                        watchTile("Progress", icon: "chart.bar")
                    }.accessibilityLabel("Open seven-day progress")
                }
                NavigationLink { WatchGuidePromptsView() } label: {
                    HStack(spacing: 7) {
                        Image(systemName: "bubble.left.and.text.bubble.right").foregroundStyle(TreksorBrand.gold)
                        Text("Guide prompts").font(.caption.weight(.medium))
                        Spacer()
                        Image(systemName: "chevron.right").font(.caption2).foregroundStyle(TreksorBrand.muted)
                    }.padding(10).background(TreksorBrand.surface, in: RoundedRectangle(cornerRadius: 12))
                }.buttonStyle(.plain)
                Text("MIND / POWER THOUGHT").font(.caption2.weight(.semibold))
                    .tracking(1).foregroundStyle(TreksorBrand.gold)
                if let thought = feed.thought {
                    ThoughtCard(text: thought.thought, date: thought.formattedDate)
                    if feed.offline { Text("Saved on this watch · Connect to refresh")
                        .font(.caption2).foregroundStyle(TreksorBrand.secondary) }
                } else {
                    Text(feed.message).font(.caption).foregroundStyle(TreksorBrand.secondary)
                }
                if feed.offline { Button("Retry thought") { Task { await feed.load() } } }
            }.padding(.horizontal, 3).padding(.bottom, 12)
        }.background(TreksorBrand.background)
            .navigationTitle("Today")
    }
    private func watchTile(_ title: String, icon: String) -> some View {
        VStack(alignment: .leading, spacing: 7) {
            Image(systemName: icon).font(.title3).foregroundStyle(TreksorBrand.gold)
            Text(title).font(.caption.weight(.semibold)).foregroundStyle(TreksorBrand.text)
        }.frame(maxWidth: .infinity, minHeight: 62, alignment: .leading).padding(10)
            .background(TreksorBrand.surface, in: RoundedRectangle(cornerRadius: 12))
    }
}
struct ThoughtCard: View {
    let text: String
    let date: String
    var body: some View {
        VStack(alignment:.leading,spacing:10) {
            Text("POWER THOUGHT").font(.caption2.weight(.semibold)).tracking(1.1).foregroundStyle(TreksorBrand.gold)
            Text(text).font(.system(.headline).weight(.medium)).lineSpacing(3).foregroundStyle(TreksorBrand.text).fixedSize(horizontal:false,vertical:true)
            if !date.isEmpty { Text(date).font(.caption2).foregroundStyle(TreksorBrand.secondary) }
        }.padding(12).frame(maxWidth:.infinity,alignment:.leading)
         .background(LinearGradient(colors:[TreksorBrand.surfaceRaised,TreksorBrand.surface],startPoint:.topLeading,endPoint:.bottomTrailing),in:RoundedRectangle(cornerRadius:15,style:.continuous))
         .overlay(RoundedRectangle(cornerRadius:15,style:.continuous).strokeBorder(TreksorBrand.gold.opacity(0.29),lineWidth:1))
    }
}
struct ProgressView: View {
    @ObservedObject var link: WatchLink
    @Environment(\.scenePhase) private var phase
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 11) {
                Text("PROGRESS / LAST 7 DAYS")
                    .font(.caption2.weight(.semibold)).tracking(1)
                    .foregroundStyle(TreksorBrand.gold)
                if let p = link.totals {
                    row("Gym sessions", count: p.sessions, symbol: "dumbbell")
                    row("Saved sets", count: p.sets, symbol: "checkmark.circle")
                    row("Practice minutes", count: p.minutes, symbol: "timer")
                    Text("From your saved iPhone activity. No estimated metrics.")
                        .font(.caption2).foregroundStyle(TreksorBrand.secondary)
                } else {
                    Image(systemName: "iphone.gen3.radiowaves.left.and.right")
                        .foregroundStyle(TreksorBrand.gold).font(.title3)
                    Text(link.loading ? "Connecting to iPhone…" : link.message)
                        .font(.caption).foregroundStyle(TreksorBrand.secondary)
                }
                Button(link.loading ? "Syncing…" : "Refresh progress") { link.refresh() }
                    .disabled(link.loading)
            }.padding(.horizontal, 3).padding(.bottom, 12)
        }.background(TreksorBrand.background).navigationTitle("Progress")
            .onAppear { link.open() }.onDisappear { link.close() }
            .onChange(of: phase) { p in if p == .active { link.open() } else if p == .background { link.close() } }
    }
    private func row(_ name: String, count: Int, symbol: String) -> some View {
        HStack(spacing: 10) {
            Image(systemName: symbol).foregroundStyle(TreksorBrand.gold).frame(width: 22)
            VStack(alignment: .leading, spacing: 2) {
                Text(String(count)).font(.title2.weight(.semibold))
                    .monospacedDigit().foregroundStyle(TreksorBrand.text)
                Text(name).font(.caption2).foregroundStyle(TreksorBrand.secondary)
            }
            Spacer(minLength: 0)
        }.padding(10).frame(maxWidth: .infinity, alignment: .leading)
            .background(TreksorBrand.surface, in: RoundedRectangle(cornerRadius: 12))
            .accessibilityElement(children: .combine)
    }
}
struct AlertCard: View {
    let thought:String
    var body: some View { VStack(alignment:.leading,spacing:8){TreksorWatchBrandHeader();ThoughtCard(text:thought,date:"")} }
}
final class ThoughtNotification: WKUserNotificationHostingController<AlertCard> {
    private var text = "Open Treksor for your Power Thought."
    override var body: AlertCard { AlertCard(thought:text) }
    override func didReceive(_ notification:UNNotification) { text=notification.request.content.body }
}
