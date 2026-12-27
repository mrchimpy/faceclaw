# Notification replies for FaceClaw

Android trial on `feature/notification-replies-phase1`, based on [the hardware-tested 0.9.1 WebView fix](https://github.com/mrchimpy/faceclaw/commit/d34e6949bce6d30afa6e0d882ee13128d6d92098). The change lives in the phone host. It leaves the glasses firmware, My Relay plugin, and relay companion untouched.

**Phase 1 passed the core hardware trial on December 27, 2026.** The operator verified fixed-text replies on the OnePlus 15 with G2 and R1. These letters follow the short field checklist. The [extended protocol](tests/native/NotificationReplies.md) uses different letters for later checks.

| Field check | Operator observation |
| --- | --- |
| A · Detection | Pass. The test action appeared. |
| B · Cancellation | Pass. Both cancellation paths worked. |
| C · Transmission | Pass. The outgoing message appeared in Google Messages. |
| D · Phone dismissal | Pass. Dismissing the notification on the phone closed it on the glasses. Preserve this behavior. |
| E · Recipient verification | Pass. Recipients confirmed delivery over both SMS and Discord. |

The operator did not report separate lock, expiry, duplicate, same-key replacement or RCS tests. Keep these as follow-up checks.

## Trial build record

| Item | Verified value |
| --- | --- |
| Source | [a0d5788](https://github.com/mrchimpy/faceclaw/commit/a0d5788e23fe9691899f333e8f9224582898d403) · [Android build](https://github.com/mrchimpy/faceclaw/actions/runs/52127906554) |
| Package | `com.faceclaw.app.reply091p1` · `0.9.1-reply.1` · ARM64 |
| APK | `FaceClaw-0.9.1-Reply-P1.apk` · 102,461,015 bytes |
| APK SHA-256 | `a745dd7c8d695739bc5c53c3ad2524f8e349a06cc9e40fb214c65ab789b9b8ce` |
| Trial signing certificate SHA-256 | `b3eb5798b9a67f38ed275d1aaf65d36d134c5076f4a2c79cb89e0b2165e9b9ec` |

TypeScript and changed-file lint passed. All 37 notification-related tests passed, including six new Phase 1 tests. The full test run had 1,404 passes, 6 skips and 11 iOS Glanceboard failures. All 11 also failed on the unchanged 0.9.1 parent because its test harness lacks a stub for `./ring-connection`.

The [Android 16 emulator run](https://github.com/mrchimpy/faceclaw/actions/runs/52129613671) passed. The distributed APK reached onboarding alongside WebView Test. In the instrumented copy, the local receiver got **FaceClaw test reply.** exactly once. The probe checked plain, choice-only and non-message actions, untagged messages, Android's rejection of an immutable action, cancellation, same-key replacement, removal and duplicate attempts.

## Roadmap

| Phase | Scope | Evidence needed to finish |
| --- | --- | --- |
| 1 · Fixed text | Detect eligible notification actions, review one fixed message, and submit through Android RemoteInput. | A controlled recipient gets the exact text once. Cancel, lock, stale and replay cases send nothing. Ordinary actions still work. |
| 2 · Local dictation | Replace the fixed string with an on-device transcript. Reuse Moonshine or Whisper. Show the recipient and full draft, with Send, Re-record and Cancel. | No PC or cloud transcription. Empty, partial or canceled captures never submit. Long replies remain reviewable. |
| 3 · G2 and R1 controls | Add hold to record, release to review and double-tap to cancel. Route voice capture to the requesting notification even when a popup owns focus. | Exercise list, tray, popup, screen changes, app switching and interruptions. No text reaches the wrong window. |
| 4 · Bluetooth input | Prefer a working headset input, show the active source and fall back to G2 microphones when appropriate. | Verify actual audio source with headset present, absent, removed during capture and reconnected. |
| 5 · Compatibility | Test SMS, RCS, Signal, WhatsApp and any other approved apps with inline replies. Exercise grouped threads, profile boundaries, lock policy, reconnect and stale actions. | Record results per app and OS version. Keep unsupported cases explicit. Recheck My Relay background launch and idle behavior. |
| 6 · Optional assistance | Consider opt-in rewriting of a draft. Keep the original available and require review of any changed text. | Separate decision on privacy and providers. No automatic sending or dependency on a PC for basic replies. |

## How Phase 1 works

The shared notification detail view labels an eligible action **Test reply**. The listener checks for one free-form input on a mutable pending intent owned by the same posting app, UID and Android user. It excludes group summaries and requires a nonblank notification title. It accepts Android's reply semantic or an untagged free-form action on a message notification or with the English label “Reply”. Android 12 or later is required for this trial's mutability check. Support depends on what each notification exposes, even within one app.

Opening the review reads the current notification again. Kotlin holds one short-lived ticket and sends the UI the exact fixed text. The user must move from Cancel to Send test and tap. The review has a 60-second lifetime measured on the phone's elapsed clock. The phone must be unlocked when opening the review and again when sending. This conservative trial policy also covers actions requesting authentication.

On confirmation, Kotlin consumes the ticket and rechecks the key, posting time, package, title, shortcut, action index, action label, result key and pending intent. Updates, removals and listener disconnects invalidate pending reviews. The listener fills the action's own result key with `RemoteInput.addResultsToIntent` and invokes the app's pending intent. The code adds no message logging, storage, network service, SMS permission or background retries.

**Reply submitted** means Android accepted the pending intent. The source app still handles delivery. The attempt guard is local to the current listener session and unchanged post. A new post, removal, app restart or listener reconnect can make a fresh review possible. Android does not give this host an atomic transaction with the messaging app or a guarantee of delivery. Always check the destination before sending.

## Development and verification

- [Phone build](.github/workflows/notification-replies.yml) produces an isolated ARM64 trial with a fresh disposable signer. Rebuilds with the same package ID cannot update a differently signed trial in place.
- Run `npm ci`, `npx tsc --noEmit`, then `npx tsc -p tests/tsconfig.json && node --test tests/notification*.test.cjs`. The reply UI tests exercise the real action parser, menus and detail layer with a simulated native service.
- [Android emulator probe](.github/workflows/reply-probe.yml) checks the original APK's launch next to the earlier WebView test. It uses a separately re-signed temporary copy for instrumentation with a local notification publisher. That fixture has no messaging account and is absent from the distributed APK.
- [Hardware protocol](tests/native/NotificationReplies.md) covers the actual phone, glasses and recipient. Record results without private message contents.
