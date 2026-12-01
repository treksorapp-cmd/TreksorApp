import SwiftUI
import UserNotifications

// Watch-only actions. They never change iPhone goals or claim a synced completion.
enum WatchFocus {
    static let choices = [
        ("Move with intention", "BODY", "figure.strengthtraining.traditional"),
        ("Find clarity", "MIND", "brain.head.profile"),
        ("Make room for calm", "BALANCE", "circle.dotted"),
        ("Act on purpose", "PURPOSE", "scope")
    ]
    static func date() -> String {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        return formatter.string(from: Date())
    }
}

struct WatchFocusView: View {
    @AppStorage("treksor.watch.focus.choice.v1") private var selected = 0
    @AppStorage("treksor.watch.focus.day.v1") private var completedDay = ""
    @AppStorage("treksor.watch.focus.reminder.v1") private var reminderEnabled = false
    @State private var notice = ""
    @State private var scheduling = false
    private var completed: Bool { completedDay == WatchFocus.date() }
    private var choice: Int { min(max(selected, 0), WatchFocus.choices.count - 1) }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                Text("TODAY / PURPOSE").font(.caption2.weight(.semibold)).tracking(1)
                    .foregroundStyle(TreksorBrand.gold)
                Text("One clear action.").font(.headline).foregroundStyle(TreksorBrand.text)
                Text("Choose your direction for today. This check-in stays on your watch.")
                    .font(.caption).foregroundStyle(TreksorBrand.secondary)
                ForEach(WatchFocus.choices.indices, id: \.self) { index in
                    Button {
                        selected = index
                        if completed { completedDay = "" }
                    } label: {
                        HStack(spacing: 8) {
                            Image(systemName: WatchFocus.choices[index].2)
                                .foregroundStyle(TreksorBrand.gold).frame(width: 22)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(WatchFocus.choices[index].1)
                                    .font(.system(size: 9, weight: .semibold)).tracking(0.7)
                                    .foregroundStyle(TreksorBrand.gold)
                                Text(WatchFocus.choices[index].0)
                                    .font(.caption.weight(.medium))
                                    .foregroundStyle(TreksorBrand.text)
                            }
                            Spacer(minLength: 0)
                            if choice == index { Image(systemName: "checkmark.circle.fill").foregroundStyle(TreksorBrand.gold) }
                        }.padding(.vertical, 8).padding(.horizontal, 9)
                            .background(choice == index ? TreksorBrand.surfaceRaised : TreksorBrand.surface,
                                        in: RoundedRectangle(cornerRadius: 12))
                    }.buttonStyle(.plain)
                        .accessibilityLabel("Choose \(WatchFocus.choices[index].0)")
                }
                Button {
                    completedDay = completed ? "" : WatchFocus.date()
                } label: {
                    Label(completed ? "Completed · Undo" : "Mark today's action done",
                          systemImage: completed ? "checkmark.circle.fill" : "circle")
                        .frame(maxWidth: .infinity)
                }.buttonStyle(.borderedProminent).tint(TreksorBrand.gold)
                    .foregroundStyle(TreksorBrand.background)
                Text("This is a private watch check-in, not a synced goal or workout.")
                    .font(.caption2).foregroundStyle(TreksorBrand.muted)
                Divider().overlay(TreksorBrand.gold.opacity(0.25))
                Text("GENTLE REMINDER").font(.caption2.weight(.semibold))
                    .tracking(1).foregroundStyle(TreksorBrand.gold)
                Text("Optional daily nudge at 7:00 PM on this watch.")
                    .font(.caption2).foregroundStyle(TreksorBrand.secondary)
                Button(reminderEnabled ? "Turn reminder off" : "Set daily reminder") {
                    Task { await changeReminder() }
                }.disabled(scheduling)
                if !notice.isEmpty { Text(notice).font(.caption2).foregroundStyle(TreksorBrand.secondary) }
            }.padding(.horizontal, 3).padding(.bottom, 12)
        }.background(TreksorBrand.background)
            .navigationTitle("Today's focus")
    }

    @MainActor private func changeReminder() async {
        guard !scheduling else { return }
        scheduling = true
        defer { scheduling = false }
        let center = UNUserNotificationCenter.current()
        if reminderEnabled {
            center.removePendingNotificationRequests(withIdentifiers: ["treksor.watch.focus.daily.v1"])
            reminderEnabled = false
            notice = "Reminder removed."
            return
        }
        do {
            let allowed = try await center.requestAuthorization(options: [.alert, .sound])
            guard allowed else { notice = "Notifications are disabled. Enable them in Watch Settings."; return }
            let content = UNMutableNotificationContent()
            content.title = "Treksor · Your direction"
            content.body = "Make room for one intentional action today."
            content.sound = .default
            var time = DateComponents()
            time.hour = 19
            time.minute = 0
            let trigger = UNCalendarNotificationTrigger(dateMatching: time, repeats: true)
            let request = UNNotificationRequest(identifier: "treksor.watch.focus.daily.v1", content: content, trigger: trigger)
            try await center.add(request)
            reminderEnabled = true
            notice = "Reminder set for 7:00 PM."
        } catch {
            notice = "Could not schedule the reminder. Try again."
        }
    }
}

struct WatchGuidePromptsView: View {
    private let prompts = [
        ("CLARITY", "What deserves my attention today?"),
        ("DISCIPLINE", "What small action can I finish?"),
        ("PURPOSE", "What would make today meaningful?")
    ]
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                Text("GUIDE / REFLECTION").font(.caption2.weight(.semibold))
                    .tracking(1).foregroundStyle(TreksorBrand.gold)
                Text("A question worth carrying.").font(.headline)
                    .foregroundStyle(TreksorBrand.text)
                ForEach(0..<prompts.count, id: \.self) { index in
                    let item = prompts[index]
                    VStack(alignment: .leading, spacing: 5) {
                        Text(item.0).font(.system(size: 9, weight: .semibold))
                            .tracking(1).foregroundStyle(TreksorBrand.gold)
                        Text(item.1).font(.body).foregroundStyle(TreksorBrand.text)
                    }.frame(maxWidth: .infinity, alignment: .leading).padding(12)
                        .background(TreksorBrand.surface, in: RoundedRectangle(cornerRadius: 13))
                }
                Text("For a conversation with Guide or Mentor, open Treksor on your iPhone.")
                    .font(.caption2).foregroundStyle(TreksorBrand.secondary)
            }.padding(.horizontal, 3).padding(.bottom, 12)
        }.background(TreksorBrand.background).navigationTitle("Guide")
    }
}
