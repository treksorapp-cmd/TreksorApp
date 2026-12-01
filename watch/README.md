# Treksor on Apple Watch

The watch opens to the latest published Power Thought, with its editorial date. It fetches the public dashboard feed directly and keeps a dated copy for offline reading. A second view shows three optional seven-day totals from the paired iPhone: finished gym sessions, recorded sets and timed practice minutes. Progress sharing is off by default. Enable it in **Progress → Your connected life**. The watch sends a read-only request each time the progress view opens. It clears the response when the app backgrounds, the view closes or the connection drops.

Power Thought alerts are a separate opt-in on iPhone. Apple routes notifications to the iPhone or the unlocked paired watch based on settings and device state. Treksor provides a native notification view using its original mark, system type and Architect palette. A signed iPhone and watch build with working APNs credentials is required for end-to-end delivery verification.

## Gym on the watch — feature branch (not yet released)

The new **Gym workout** view complements Power Thoughts and Progress. Begin a session on the iPhone, then open Gym on the paired Apple Watch. The screen presents one exercise at a time, its prescribed sets and reps, previous weight, large kg/reps controls, a local elapsed stopwatch, and an optional **Watch technique** action. Tapping the video control requests a fresh, time-limited signed media URL from the connected iPhone; clips never autoplay while browsing exercises. Audio starts muted, and leaving the page stops playback. A live iPhone connection and network access are needed for videos and saving sets, but the stopwatch itself is local.

Saving a set uses the active session and a deterministic set ID, so retries cannot double-count the same set. A changed or missing workout refuses stale operations. The iPhone remains the authority for saved progress and the rest deadline. Gym sharing has a **separate, initially off** toggle in **Progress → Your connected life**, and can be revoked without affecting the existing watch-progress permission. No new Apple Health authorization, cloud table or background recording is introduced.

**Native validation required:** this branch changes watchOS SwiftUI source and the iPhone-side WatchConnectivity module's video-request timeout. It needs a signed watch+iPhone development build and real-device testing; refreshing Expo JavaScript alone cannot install a changed watch UI. Apple recommends short exercise clips (ideally ≤30 s) encoded for watchOS, so existing full-size MP4s may require a separate video encoding pipeline before production playback is reliable. The current watch media API uses the existing signed iPhone catalog URL and does not claim transcoding or offline downloads. Do not merge, deploy or reinstall without approval.


## Current integrated watch experience — The Architect refresh

- **Today** is an action-first dashboard: a local daily focus check-in, Gym, Progress, Guide reflection prompts, and the public Power Thought, with clear saved/offline states. The four focus directions correspond to Body, Mind, Balance, and Purpose. Selecting/completing a daily focus is local to this watch; it does **not** mark mobile Today or cloud goals complete.
- **Today's focus** provides four choices, a reversible same-day check-in, and an optional 7:00 PM daily *watch-local* reminder. Reminder permission is requested only after tapping the opt-in button; no journal text is included in its notification.
- **Guide prompts** are three short offline reflections, **not** a live AI chat. The Guide/Mentor conversation stays on iPhone.
- **Progress** shows only the three authenticated, consent-gated seven-day totals already supplied by the companion bridge; no fabricated heart rate, sleep scores, calories or steps.
- **Gym** retains exercise videos, set logging, weight/reps controls and a local stopwatch. When not connected, it explains the iPhone session/sharing requirement; it does not pretend sets have synced.
- **Power Thought / notification** retains its independent published-content feed. Watch asset and palette remain the existing The Architect mark, near-black, navy and gold.

### Native acceptance

A new signed **iPhone + watchOS** development build is required to see changed SwiftUI and notification assets on a physical Watch. Expo JS refresh does **not** replace a watchOS binary. Check Today, Focus (including midnight rollover and Undo), notification permission/enable/disable, Guide, offline thought, progress consent/refresh, gym offline/connected/record-set/video/stopwatch, font scaling, small/large Watch cases, reduced motion, account changes and iPhone reachability. No build or deployment was performed by the local source installer.
