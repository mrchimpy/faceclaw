# Notification replies for FaceClaw

## BT1.3 · Skip empty Android message cards

**December 30, 2026 · Initial G2 test passed.** The tester reported that the fix appears to work. Individual app results and the full dismissal sequence remain unconfirmed.

Built from [BT1.2](https://github.com/mrchimpy/faceclaw/commit/e4e7101e24543316f2580be1f592175b150346d0). FaceClaw now skips empty group summaries and empty message placeholders across Android apps without canceling them on the phone. It checks again when Android updates a notification. Cards with content, actions or media remain eligible. An unmarked blank post may still appear. Menu order, gestures, mic routing and lock checks are unchanged.

### BT1.3 verification

- All 64 focused tests passed locally. In a separate replay with simulated Android callbacks, 23 checks passed against the signed APK’s bundled notification code. Three of those checks failed against BT1.2.
- Verified the trial signature, alignment, eight ARM64 libraries, reply metadata and package `com.faceclaw.app.bt091t13`. Permissions match BT1.2 after accounting for the app ID. The hashes below identify the locally signed trial. Rebuilds use a fresh test key.

| File | SHA-256 |
| --- | --- |
| `FaceClaw-0.9.1-BT1.3.apk` | `83846d04f3d78039de4d687f7b64d23e4b58f6afb6963432b71c312db1ba0142` |
| `FaceClaw-0.9.1-BT1.3.zip` | `e96bab4cbf91f3efb44530ee67c75ec3e957a833e298b2a3de68c91303f3653d` |

### G2 field checks

1. Receive a fresh KakaoTalk message, then repeat with SMS or Discord. Look for the message and available actions on the first card.
2. Receive messages from two conversations. Double-tap to close one. Confirm both remain on the phone.
3. Choose **Voice reply**, dictate, tap to review and choose **Cancel**. Nothing should send.
4. Clear a test message on the phone and check that its G2 card closes. Dismiss another test message on the glasses and check that unrelated conversations remain.

If a blank card returns, double-tap or choose **Back**. Avoid **Dismiss** on that card. Record the app, lock state and which card appeared next without including private message text.

## BT1.2 · Voice replies while the phone is locked

[G2 test steps](tests/native/WornVoiceRepliesBT12.md) · [Trial branch](https://github.com/mrchimpy/faceclaw/tree/feature/worn-voice-replies-bt1-2) · [BT1.1 parent](https://github.com/mrchimpy/faceclaw/commit/2beb1efbb29a3adf67e9670f48bd7388418c5386)

**December 29, 2026 · Device test pending.** With **Settings → Display → Enable lock screen** on, a connected G2 that FaceClaw reports as worn, unlocked and off the charger can start, review and send a voice reply while the phone stays locked. FaceClaw checks the current state at each step. Locking the phone while wearing the glasses can leave recording active. If removing the glasses locks them, recording stops. The existing lock screen still controls when the glasses unlock.

After reconnecting, a fresh on-head reading counts immediately if FaceClaw shows the G2 as unlocked. No additional phone unlock is required. Wear detection establishes that someone is wearing the G2. It cannot identify the wearer. Turning the setting off keeps the previous phone-unlock requirement for replies. Android and messaging apps can still require authentication.

BT1.2 installs beside BT1.1 as `com.faceclaw.app.bt091t12`. Microphone routing, the menu order, gestures, recording limit, review and explicit Send are unchanged.

### BT1.2 Android verification

The [build source](https://github.com/mrchimpy/faceclaw/commit/bd59c9316fa0659cab447686cc6f62fc7ca6de9b) was compiled locally with the trial workflow's settings and a disposable signing key. The Android build workflow did not start on GitHub. The trial package contains the ARM64 APK and the two-page field test.

- The APK signature, alignment, version `0.9.1-bt.1.2`, all eight ARM64 libraries and notification bridge metadata were checked. The permission list matches BT1.1 after accounting for the new application ID.
- All 412 Android host tests and 66 focused notification, voice and lock tests passed. The signed bundle passed 19 reply tests with simulated native callbacks. The bundled eligibility check matched all 216 combinations of glasses type, connection phase, wear reading, charging state, lock state and setting.
- Nine local Robolectric tests on simulated Android 16 exercised the production reply logic with a test notification source. They covered a single successful submission while locked, explicit app authentication, loss of trust before review or Send, lock changes mid-recording, cancellation and stale notifications. No external messages were sent. Physical G2 and KakaoTalk results are pending.

| File | SHA-256 |
| --- | --- |
| `FaceClaw-0.9.1-BT1.2.apk` | `5e7a4dbcda05b74fa569786d678732e320c12109214d5caa968b59c9193098f2` |
| `FaceClaw-0.9.1-BT1.2.zip` | `7e00211173d2e2272523ebdf979827d4cae938e28f634da1d3bb31b5b5a137a8` |

## BT1.1 · Dismiss first in notification menus

[Install and test on the G2 and R1](tests/native/NotificationMenuBT11.md) · [Menu branch](https://github.com/mrchimpy/faceclaw/tree/feature/notification-menu-bt1-1) · [BT1 field result](https://github.com/mrchimpy/faceclaw/commit/be2dffea01c55a6fa69eb4923bf074670a9f2c3f)

**December 29, 2026 · G2 field test pending.** The popup, notification list and tray now use the same detail menu. A new notification opens with **Dismiss** highlighted. Scroll down once to reply to a supported message. Double-tap in the detail menu to leave the notification on the phone.

| Position | Action | Effect |
| --- | --- | --- |
| First | **Dismiss** | A single tap asks Android to clear the current notification. |
| Second, when supported | **Voice reply** | Starts dictation. Cancel returns focus to Voice reply. |
| Middle | **Mark as read** | Uses the messaging app’s read action if available. On posts without a reply shortcut, the original app actions stay in the middle with their Android action indices. |
| Second to last | **Don't show on glasses again** | Appears when the source app is known. Clears the current notification immediately. Choose Cancel to keep future popups or Turn off popups to mute this app. Restore them in Notifications → Notification filter. |
| Last | **Back** | Closes the detail view without dismissing the notification. |

The microphone selector, 90-second recording limit, untimed review and explicit Send are unchanged. Review still opens on **Cancel**, followed by **Send** and **Re-record**. BT1.1 installs beside BT1 with its own permissions, preferences and models. Use one host at a time.

### Android trial and verification

| Item | Value |
| --- | --- |
| App | FaceClaw BT1.1, `com.faceclaw.app.bt091t11`, `0.9.1-bt.1.1`, ARM64, separate trial signer |
| Source | [4b3631f](https://github.com/mrchimpy/faceclaw/commit/4b3631fb4c0946ca7bc56fe81c64de75590eb78e) · [Build and signing checks](https://github.com/mrchimpy/faceclaw/actions/runs/52593686596) · [Test changes](https://github.com/mrchimpy/faceclaw/commit/a65c1f05fbf6d09fa356ef50009db85f4f208ae0) |
| Test package | `FaceClaw-0.9.1-BT1.1.zip` contains `FaceClaw-0.9.1-BT1.1.apk` and `FaceClaw-BT1.1-Test-Protocol.pdf` |
| Distribution ZIP SHA-256 | `8e87512fc25914717ae518280a905cf6f27be647fca2f30b84419325281a973e` |
| APK SHA-256 | `0b5f46fccb48beaecbdd18cd3fa6deca8342c7db695323a1bff74c6bdd7bf9e4` |
| Signer SHA-256 | `c2c1d9cd513fe96e3adb73ebc7c4f3ce3fd9f653aa038e13eecc635d91498b30` |

- TypeScript and lint on the changed code passed. All 64 focused notification and reply checks passed. The full JavaScript run had 1,437 passes, six skips and the same 11 iOS Glanceboard failures as the BT1 baseline, which lacks a test double for `./ring-connection`.
- [Android host tests](https://github.com/mrchimpy/faceclaw/actions/runs/52594020766) passed 412 of 412. Local previews used a sample notification in the production renderer at six combinations of display size and font. In the smallest view with the largest font, the selected filter label wraps onto three lines and Back scrolls into view.
- The GitHub artifact, signed APK and signing certificate matched their recorded hashes. The APK passed signature, alignment and native library checks. Extracting the distribution ZIP reproduced the APK and field guide byte for byte.
- With the notification detail module extracted from the signed APK and Android callbacks simulated, the reply and filter suites passed all 28 tests. All 36 rendered frames matched the source previews across the six layouts, including every selected row and an alert without app actions.
- The [Android 16 notification check](https://github.com/mrchimpy/faceclaw/actions/runs/52594020927) launched the signed BT1.1 app beside BT1. With a temporary instrumented copy, Mark as read invoked only its own action. The local receiver got the reviewed text exactly once after a simulated 147-second capture and processing window followed by 65 seconds of review. Canceled, changed, removed and duplicate attempts were rejected. No external message was sent.
- The [Android 16 speech check](https://github.com/mrchimpy/faceclaw/actions/runs/52594020577) used an instrumented copy of the matching APK. Two attempts without a headset left the audio mode unchanged and returned no phone source. Moonshine and Whisper each recognized a synthetic replay with one final transcript. Physical headset pickup on BT1.1 still needs field testing.

## BT1 · Bluetooth microphone on P2.2

[Install and test on the G2 and R1](tests/native/BluetoothMicBT1.md) · [BT1 branch](https://github.com/mrchimpy/faceclaw/tree/feature/bluetooth-microphone-bt1) · [Tested P2.2 parent](https://github.com/mrchimpy/faceclaw/commit/2716b5c78d4494269cc5fd01cf7d71eb75df0c93)

**December 28, 2026 · Bluetooth recording passed on hardware.** On the OnePlus 15 and G2, the operator confirmed that Bluetooth recorded correctly across all native voice inputs tested with **Prefer Bluetooth** selected. This confirms headset pickup on that setup. G2 only with a connected headset, fallback without a headset, mid-take handoff and transcript preservation, reconnection and media audio restoration still await separate results.

BT1 builds directly on P2.2, which the operator reported worked throughout the day on December 27. The P2.2 branch and My Relay are unchanged.

Choose **Settings → Voice → Microphone** on the glasses or **gear → Microphone** under the phone mirror. **Prefer Bluetooth** is the default. **G2 only** skips headset routing. Both controls update one saved Android setting, applied when starting a new voice session. Stop continuous capture before changing the source if you want to test it immediately.

| Use case | BT1 behavior |
| --- | --- |
| Native dictation, assistant, AI Chat, Calculator, voice replies | Select once per capture. Show the verified input. Calculator uses a short BT or G2 label. Re-record starts a fresh selection. |
| Transcribe (one mixed mic), Translate, Teleprompter | Use the common live speech stream. Concurrent clients can share it. Save Recording, if already enabled, follows the selected input. Existing provider choices still apply. |
| Separate G2 temple feeds, raw Microphones tools and directional data | Keep the G2 path. A headset supplies mono speech without G2 direction data. Select G2 only for directional filtering. |
| Wake detection, EvenHub apps including My Relay, file replay and phone preview | Retain their existing capture paths. The phone mic remains available in explicit preview mode. A connected G2 voice session never selects it as a fallback. |

### How BT1 selects audio

On Android 12 or later the capture worker considers classic Bluetooth SCO and LE headset communication devices. It prioritizes Android's active headset and then a matched input and output. It can wait for an input exposed only after switching routes. A media-only output is ineligible. A single unambiguous match is required when device addresses are unavailable.

Before reporting **Recording over BT**, the worker discards startup samples and checks the recorder's actual route, active microphones and unsilenced recording configuration. It rechecks those signals around reads. Unverified samples are dropped. Setup has a five-second routing window and a one-second verification window. The audio route is released when capture ends, startup is canceled or verification fails. The phone can temporarily use call-quality audio.

If the headset is absent or cannot be verified, the session starts on G2. If the headset drops mid-take, FaceClaw attempts to switch to the G2 without restarting recognition or extending the original deadline. A short handoff gap is possible. A reconnect waits for a new take. If neither input is available, recording fails. For notification replies, empty or interrupted captures never send.

**P2.2 controls are preserved.** Tap to review early or let one 90-second timer stop recording. Cancel remains the default on an untimed review. Send is explicit, with no extra success screen. Dismissing the source on the phone closes it on the glasses. Only the downloaded on-device speech models can transcribe a notification reply.

### Trial build and verification

| Item | Value |
| --- | --- |
| Install identity | FaceClaw BT1, `com.faceclaw.app.bt091t1`, `0.9.1-bt.1`, ARM64, separate trial signing key |
| APK source | [bdd3e4b](https://github.com/mrchimpy/faceclaw/commit/bdd3e4b9c69965e370b01ed5f1c782e7d91fd79c) · [Android build and signing checks](https://github.com/mrchimpy/faceclaw/actions/runs/52176595834) |
| Test code | [91ecfc4](https://github.com/mrchimpy/faceclaw/commit/91ecfc42e102920edf583da47b6db21f2e23411f) · Production source matches the APK commit |
| ZIP contents | `FaceClaw-0.9.1-BT1.zip` contains the signed APK and `FaceClaw-BT1-Test-Protocol.pdf` |
| ZIP SHA-256 | `ca2ba0570c96c3a56e5e0aad1201d2827a73dcd1527d20dfca29b21519def6ed` |
| APK SHA-256 | `2e5f3c36b64c1da38f4dbd4370fd2f88647d3e0c682fc2725e88dd1863f38f7f` |
| Signer SHA-256 | `5b0f0c1bfb7f95e6f50cc964c24ab76fdc53e6ca678b25991dcdc0a8f7e06988` |

The signed APK passed Android package, signature, alignment and native-library checks. Local verification matched the GitHub artifact, APK and signer hashes. The distribution ZIP was compressed separately to include the mobile field guide. Extracting it reproduced the same APK byte for byte.

- [Android host tests](https://github.com/mrchimpy/faceclaw/actions/runs/52177235681) passed 412 of 412. The tests cover Bluetooth pairing and rejection rules, cancellation while connecting, forced G2, no headset, and one final on-device transcript after simulated BT and G2 audio. The fallback test waits for the listening signal because a pending startup can already report an active session.
- TypeScript and lint on the changed production files passed, along with 205 focused tests. The full JavaScript suite had 1,434 passes, six skips and the same 11 iOS Glanceboard failures as P2.2. Its test harness lacks a mock for `./ring-connection`.
- Six checks against the JavaScript extracted from the signed APK used simulated Android callbacks for the popup, tray and list with Moonshine and Whisper. In a separate real-time simulation, five takes switched inputs at 61 seconds. A manual stop at 87 seconds and four automatic stops at 90 seconds each produced one stop. A 200-word draft stayed available through 91 seconds of review and six pages. Only the selected test draft reached the mock receiver.
- The [Android 16 speech check](https://github.com/mrchimpy/faceclaw/actions/runs/52176846140) used an instrumented copy of the APK. Two attempts with no headset returned no phone source and left Android's audio mode unchanged. With the Bluetooth preference enabled, both Moonshine and Whisper recognized a synthetic replay and each produced exactly one final transcript before stop. This checks replay isolation and recognition but cannot establish real headset pickup.
- The [Android 16 notification check](https://github.com/mrchimpy/faceclaw/actions/runs/52176846154) installed and launched the signed trial beside P2.2. A temporary instrumented copy accepted a final after a 147-second capture window and submitted after another 65 seconds of review. The local fixture received the exact text once. Mark as read stayed separate. Cancellation, removal, a changed notification and duplicate submissions were rejected. No external message was sent.

## Phase 2.2 · Automatic review at 90 seconds

[Install and test P2.2 on the G2 and R1](tests/native/VoiceReplyP22.md) · [P2.2 branch](https://github.com/mrchimpy/faceclaw/tree/feature/notification-replies-phase2-2) · [P2.1 starting point](https://github.com/mrchimpy/faceclaw/commit/e56f34d06bbb7bdc9eda635c0ac91648dd45d7d4)

**Field result · December 27, 2026.** The operator confirmed that the signed P2.2 build works on the G2. This is an overall pass. Individual [checks A–E](tests/native/VoiceReplyP22.md) were not reported separately. The app-specific SMS and Discord results below belong to the original P2 trial.

**Tap to finish early or keep speaking for up to 90 seconds.** Both paths stop the microphone and open review after final transcription. The clock starts at **Listening**. Every re-recording gets its own 90 seconds. No tap is needed at the limit. Nothing sends until you choose **Send** and tap.

| Step | Behavior |
| --- | --- |
| Open a replyable message | **Voice reply** starts selected. Mark as read appears when available, followed by Back and Dismiss. |
| Record | A tap or the timer requests the same stop exactly once. Double-tap cancels, including during transcription. |
| Review | **Cancel** starts selected. Send is one swipe down. Re-record is two swipes down. On longer drafts, Next page replaces Send until the last page. |
| Send | Android checks the unlocked phone and the original notification. A successful handoff closes the view immediately. There is no success screen or automatic retry. |

Review has no timeout. The glasses can remain awake with the draft visible. Cancel when finished. Clearing the source on the phone still closes it on the glasses. A changed post, phone lock during finalization, missing final text or an overlong draft can prevent review. The 2,000 UTF-16 code unit ceiling is unchanged. The app keeps the final text for review without saving an audio file or promoting provisional words.

### Timing and verification

The controller accepts just the first finishing request for each take. The layer waits for the on-device recognizer's final text and stopped callback before showing a draft. Android gives abandoned captures a 165-second cleanup window covering microphone startup (up to 45 seconds), live speech (90 seconds), decoding (up to 12 seconds) and a scheduling margin. A new review ticket has no deadline.

TypeScript and lint on changed files passed. All 78 focused checks passed, including racing taps, cancellation during automatic finish, missing final speech, a hung decoder and the default selection across the popup, tray and list. The full suite produced 1,426 passes and six skips. The same 11 iOS Glanceboard failures were present on the baseline because of its missing `./ring-connection` test stub.

In a wall-clock test with simulated microphone controllers, four untapped takes stopped 90.025–90.031 seconds after Listening. An early tap stopped another take at 87.099 seconds. Canceling or dismissing while transcribing blocked late drafts. After 76 seconds of review the short draft was submitted once by an explicit Send. The 200-word test draft retained every word across six pages and was canceled. These timings reflect the test environment.

### Phase 2.2 build record

| Item | Verified value |
| --- | --- |
| Source | [aa235fe](https://github.com/mrchimpy/faceclaw/commit/aa235fef8fc7737d3c9bb4b19f72a4d8552da919) · [Android build](https://github.com/mrchimpy/faceclaw/actions/runs/52142408301) |
| Package | `com.faceclaw.app.reply091p22` · `0.9.1-reply.2.2` · ARM64 · separate, disposable test signer |
| APK | `FaceClaw-0.9.1-Reply-P2.2.apk` · 102,463,339 bytes |
| APK SHA-256 | `81344907bdd15833a270d83a7f88de83adc2c0a68fb3999f2eea1307183af4ec` |
| Trial signing certificate SHA-256 | `3443f40e6162f7298ce69ef0a1e9a43da7c6f20b3d9e1d630de557368fc4387e` |
| Distributed ZIP | `FaceClaw-0.9.1-Reply-P2.2.zip` · 49,990,522 bytes · one signed APK |
| ZIP SHA-256 | `544d5139b1a750c266749a3e60e8f94d488024bd80490981f52e53b0e8bbd195` |

The build verified APK v2 signing, alignment, install identity and ARM64 libraries. The ZIP extracted to the same signed APK byte for byte. Six checks ran the packaged JavaScript for Moonshine and Whisper across the list, tray and popup using simulated Android callbacks. P2.1 reproduced the previous discard at 60 seconds. P2.2 requested a final transcript at 90 seconds and opened review with Cancel selected. Only an explicit Send invoked submission.

The [Android 16 notification check](https://github.com/mrchimpy/faceclaw/actions/runs/52143195204) launched the original APK alongside P2.1. An instrumented copy simulated a 147-second delay for startup, a full recording and decoding, then staged the transcript and waited another 65 seconds. The local test receiver received the reviewed text exactly once after explicit submission. Cancellation, replacement, removal, replay and duplicate attempts were blocked. No external recipient was contacted.

The [Android 16 speech replay](https://github.com/mrchimpy/faceclaw/actions/runs/52143195205) used the same source APK. Moonshine and Whisper each recognized both target words in a short synthetic recording and produced a single final transcript before stopping. This checks recognition separately from the 90-second timing test.

## Phase 2.1 · Earlier one-minute trial

[Illustrated installation and field checks A–E](tests/native/VoiceReplyP21.md) · [P2.1 branch](https://github.com/mrchimpy/faceclaw/tree/feature/notification-replies-phase2-1) · [Reported P2 passes](https://github.com/mrchimpy/faceclaw/commit/9133d0dbb9fffaaccb776dcb3556a9fd3a09db4e)

P2.1 builds on the working P2 trial. It runs beside P2 as **FaceClaw Reply P2.1**, with its own permissions and on-device speech model. Use one active host at a time. The phone handles transcription and submission. No PC, glasses firmware update or My Relay changes are required.

| On the glasses | Choices from top to bottom |
| --- | --- |
| Incoming message with an eligible reply | **Voice reply** (selected), Mark as read if available, Back, Dismiss |
| Short draft or final page | **Cancel** (selected), Send, Re-record. A later page also offers Previous. |
| Earlier page of a long draft | **Cancel** (selected), Next page, Re-record, then Previous if available |

This order applies to popups, the tray and the Notifications list. Mark as read invokes the original app action when Android identifies it or when an untagged action is labeled “Mark as read” or “Mark read”. Other source actions stay on the phone for replyable messages. Notifications without voice reply keep their existing menus.

- **Record.** Tap Voice reply, wait for Listening, speak and tap to finish. The 60-second limit starts when listening begins. Model startup and final transcription have separate limits. Re-record starts a fresh take. At one minute an unfinished recording is discarded without submission. Double-tap still cancels.
- **Review.** The draft has no deadline. FaceClaw holds off its idle screen timeout during a reply, so cancel when done. Dismissing the notification on the phone still closes it on the glasses. Explicit sleep, leaving the reply and a replaced notification can discard a draft. The abandoned-capture cleanup timer cannot expire an active review.
- **Send.** On the last page, swipe down once from Cancel and tap. Android rechecks the unlocked phone and the live notification. On successful handoff, the reply closes immediately. Errors remain visible. There is no automatic retry. Check the recipient in the source app if delivery is in doubt.

### Phase 2.1 verification

| Item | Verified value |
| --- | --- |
| Source | [937c6fe](https://github.com/mrchimpy/faceclaw/commit/937c6fe187f6ad0de503bcb9c9e462e84d0eb9bc) · [Android build](https://github.com/mrchimpy/faceclaw/actions/runs/52139200478) |
| Package | `com.faceclaw.app.reply091p21` · `0.9.1-reply.2.1` · ARM64 · separate, disposable test signer |
| APK | `FaceClaw-0.9.1-Reply-P2.1.apk` · 102,463,323 bytes |
| APK SHA-256 | `e0adba9b4ed2a1f9049f22d58a38403925dcab98f95e80b22d6d7deefdfd6d9a` |
| Trial signing certificate SHA-256 | `26eb2afb6c7447aa5ccc74c8aac82f229b93d0b66d70db04963794451bf78f83` |
| Distributed ZIP | `FaceClaw-0.9.1-Reply-P2.1.zip` · 49,990,687 bytes · one signed APK |
| ZIP SHA-256 | `396fabf9469c6f130a5eb1dd4051e6da2b84f47f448b2879a2f849b98f4284a0` |

The Android build verified the v2 signature, alignment, package and native libraries. The APK extracted from the distributed ZIP matched the signed build byte for byte.

TypeScript and lint on changed files passed. All 74 focused tests passed, including the one-minute cutoff, independent startup timeout, review after 150 seconds of simulated inactivity, phone dismissal, long drafts, menu ordering and closing after submission. The full suite had 1,422 passes, six skips and the same 11 iOS Glanceboard failures as the untouched baseline (missing `./ring-connection` test stub).

A separate real-time check exercised the TypeScript reply flow with simulated native controllers. A tap at 59 seconds preserved a transcript that arrived after 61 seconds. The review waited another 65 seconds before a single Send closed it. An unfinished take expired without staging or sending.

The [Android 16 notification check](https://github.com/mrchimpy/faceclaw/actions/runs/52139318463) launched the original APK beside P2. An instrumented copy detected both forms of Mark as read and invoked the correct source action. It accepted a simulated transcript 61 seconds after opening capture and sent it to a local receiver after 65 more seconds of review. The receiver got exactly one copy. Cancellation, stale posts, removal, blank and oversized text, late results and duplicate attempts were rejected. This did not contact SMS or Discord.

The [Android 16 speech replay](https://github.com/mrchimpy/faceclaw/actions/runs/52140874641) passed using the same source APK. Moonshine and Whisper each recognized both target words in the synthetic recording and produced one final transcript before stopping. The [initial run](https://github.com/mrchimpy/faceclaw/actions/runs/52139318264) reported a crashed instrumentation process without enough detail to identify the cause. The rerun used a full installation of the test fixture, a 4 GB emulator and additional diagnostics. Only the test setup changed. Speech replay checks recognition and callback order. Long-form dictation needs a live G2 test.

**P2.1 still needs field checks on the actual phone, glasses and ring.**

## Phase 2 · Original local voice reply trial

The [Phase 2 branch](https://github.com/mrchimpy/faceclaw/tree/feature/notification-replies-phase2) starts from the [Phase 1 hardware results](https://github.com/mrchimpy/faceclaw/commit/917227a2cec7c26947e45a16d43e0fb2d7ae6f0e). The change lives in the Android phone host. It leaves the glasses firmware, My Relay plugin and relay companion unchanged. No always-on PC is needed.

**[Follow the illustrated Phase 2 field protocol](tests/native/VoiceReplyProtocol.md)** for setup, cancellation, review, recipient verification and rollback. **The operator reported all five Phase 2 field checks passed on December 27, 2026.** These results apply to the signed P2 trial listed below.

| Check | Reported result |
| --- | --- |
| A · Start and review | Pass. Dictation produced a reviewable draft. |
| B · Cancel | Pass. Cancellation worked. |
| C · Re-record and send | Pass. The replacement draft was sent. |
| D · Dismiss on phone | Pass. Dismissing the source closed it on the glasses. |
| E · Delivery | Pass. SMS and Discord both passed. |

The operator prefers the current tap-to-start, tap-to-review and double-tap-to-cancel controls. Keep them. The P2.1 revision above prioritizes Voice reply, moves Send directly below Cancel, removes the review deadline and closes immediately after successful submission. No separate F–L results or model comparison were reported.

### How to reply in the original P2 build

1. Download **Moonshine (English)** in Settings → Voice and select **On-device (Moonshine)**. The optional **On-device (Whisper)** provider uses a separate English base model. Both run on the phone. A connected session uses the G2 microphones. Preview-only mode uses the phone microphone.
2. Open an eligible notification with the phone unlocked. Choose **Voice reply**, wait for Listening, speak, then tap to finish. Double-tap cancels. The recording limit is 45 seconds from starting the take. A timeout discards the take.
3. Check the app, conversation title and exact wording. Scroll to **Re-record** to replace the entire draft. Each review page starts on **Cancel**. **Next page** leads through a long draft and **Previous** returns to an earlier page. Only the last page offers **Send**. Select it and tap within 60 seconds of the review opening to send a real message.

### Original P2 safeguards

- The action must pass the Phase 1 Android checks below. The listener rechecks the unlocked phone and live notification at the start of capture, when freezing the transcript and immediately before submission. Dismissing the source on the phone closes its view on the glasses. A replacement, removal or listener disconnect invalidates the outstanding ticket.
- Each recording uses its own speech controller, separate from assistant transcription. It refuses remote providers, missing models and a busy microphone. The app passes no cloud credentials, recording path or replay input for replies. It no longer logs transcript previews from the native decoder.
- Live words are provisional. A recording ticket cannot submit. Only a final result after the finishing tap can create a new, single-use review ticket. Android collapses whitespace, rejects empty text and drafts over 2,000 UTF-16 code units, then returns exactly the frozen text for display. Re-recording and canceling discard the current ticket. Late callbacks must match the active take.
- **Reply submitted** confirms local handoff to the notification's own action. The messaging app controls delivery. Check the recipient before retrying. The unchanged-post guard is scoped to the current listener session. There are no automatic retries.

### Phase 2 build record

| Item | Verified value |
| --- | --- |
| Source | [1b49e0d](https://github.com/mrchimpy/faceclaw/commit/1b49e0dc7d0fc2306b8848a4704ff17d1da20a18) · [Android build](https://github.com/mrchimpy/faceclaw/actions/runs/52134188635) |
| Package | `com.faceclaw.app.reply091p2` · `0.9.1-reply.2` · ARM64 · separate, disposable test signer |
| APK | `FaceClaw-0.9.1-Reply-P2.apk` · 102,463,075 bytes |
| APK SHA-256 | `c6b0050d8d0ceb298cadb14ef9e6c431bb7533a5197cdb53f61410ac1017b95c` |
| Trial signing certificate SHA-256 | `9d14352feb8cd05dbf970559b286bed9f054ad81bd432f30ae1f93c4de124616` |
| Distributed ZIP | `FaceClaw-0.9.1-Reply-P2.zip` · 49,990,200 bytes · one signed APK |
| ZIP SHA-256 | `2cd8a810d89aadc312bb309ea5cb4cb528a9e03ef54bb6d49176d97c857b90c9` |

TypeScript, changed-file lint and all 67 focused notification and voice tests passed. The full suite had 1,415 passes and six skips. The same 11 iOS Glanceboard tests failed on the untouched baseline and P2 because their harness lacks the `./ring-connection` stub. The build passed Android signature, alignment, package and library checks. The distributed ZIP was decompressed and compared byte for byte with the signed build.

The [Android 16 notification probe](https://github.com/mrchimpy/faceclaw/actions/runs/52134339773) launched the original P2 APK alongside P1. A separately signed, instrumented copy delivered the exact normalized draft once to a local receiver. The probe verified that a recording ticket cannot submit and a review cannot be overwritten. It rejected blank and oversized text, cancellation, late callbacks, a changed or removed post, expiry after 61 seconds, replay and duplicate attempts. There was no external recipient.

The [Android 16 speech replay](https://github.com/mrchimpy/faceclaw/actions/runs/52135947619) passed with both Moonshine and Whisper. Each recognized the two expected words in a synthetic English sentence and emitted one final transcript before stopping. The [first run](https://github.com/mrchimpy/faceclaw/actions/runs/52134905199) timed out during Moonshine's partial decoding under ARM64 translation. Only the test harness wait was extended. The APK and its time limits were unchanged. This checks recognition and callback order. The A–E results above cover live use. No handset performance measurements were reported.

## Phase 1 · Fixed replies

Android trial on `feature/notification-replies-phase1`, based on [the hardware-tested 0.9.1 WebView fix](https://github.com/mrchimpy/faceclaw/commit/d34e6949bce6d30afa6e0d882ee13128d6d92098).

**Phase 1 passed the core hardware trial on December 27, 2026.** The operator verified fixed-text replies on the OnePlus 15 with G2 and R1. These letters follow the short field checklist. The [extended protocol](tests/native/NotificationReplies.md) uses different letters for later checks.

| Field check | Operator observation |
| --- | --- |
| A · Detection | Pass. The test action appeared. |
| B · Cancellation | Pass. Both cancellation paths worked. |
| C · Transmission | Pass. The outgoing message appeared in Google Messages. |
| D · Phone dismissal | Pass. Dismissing the notification on the phone closed it on the glasses. Preserve this behavior. |
| E · Recipient verification | Pass. Recipients confirmed delivery over both SMS and Discord. |

The operator did not report separate lock, expiry, duplicate, same-key replacement or RCS tests. Keep these as follow-up checks.

### Phase 1 build record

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
| 2.1 · Reply menus and timing | Preserve the P2 tap gestures. Put Voice reply first and Send one step below Cancel. Allow 60 seconds to record, unlimited review and immediate return after submission. | [Run A–E](tests/native/VoiceReplyP21.md) on the G2 with SMS and Discord. Verify expiry never sends, phone dismissal still closes the draft and there is one delivery per approved reply. |
| 2.2 · Automatic review | Allow 90 seconds from Listening. Stop and preserve the final transcript for review at the limit. Keep explicit Send and the tested gesture layout. | Overall G2 field pass reported December 27, 2026. [Checks A–E](tests/native/VoiceReplyP22.md) cover the final words, extended review, early finish, cancellation and one delivery per approved reply. |
| 3 · G2 and R1 controls | Keep the tested tap gestures. Check focus changes and interruptions. | Exercise list, tray, popup, screen changes, app switching and interruptions. No text reaches the wrong window. |
| 4 · Bluetooth input · BT1 trial | Added the shared Prefer Bluetooth and G2 only controls to native Android G2 speech. P2.2 gestures are unchanged. | Bluetooth recording passed across the voice inputs tested on December 28. [Field checks](tests/native/BluetoothMicBT1.md) still cover forced G2, fallback, recovery, timing and delivery. |
| 4.1 · Notification menu · BT1.1 | Put Dismiss first, Voice reply second when supported, the app filter next to last and Back last. | [G2 checks A–D](tests/native/NotificationMenuBT11.md) pending for dismissal, dictation, navigation and app filtering. |
| 5 · Compatibility | Test SMS, RCS, Signal, WhatsApp and any other approved apps with inline replies. Exercise grouped threads, profile boundaries, lock policy, reconnect and stale actions. | Record results per app and OS version. Keep unsupported cases explicit. Recheck My Relay background launch and idle behavior. |
| 6 · Optional assistance | Consider opt-in rewriting of a draft. Keep the original available and require review of any changed text. | Separate decision on privacy and providers. No automatic sending or dependency on a PC for basic replies. |

## How the earlier Phase 1 trial works

The shared notification detail view labels an eligible action **Test reply**. The listener checks for one free-form input on a mutable pending intent owned by the same posting app, UID and Android user. It excludes group summaries and requires a nonblank notification title. It accepts Android's reply semantic or an untagged free-form action on a message notification or with the English label “Reply”. Android 12 or later is required for this trial's mutability check. Support depends on what each notification exposes, even within one app.

Opening the review reads the current notification again. Kotlin holds one short-lived ticket and sends the UI the exact fixed text. The user must move from Cancel to Send test and tap. The review has a 60-second lifetime measured on the phone's elapsed clock. The phone must be unlocked when opening the review and again when sending. This conservative trial policy also covers actions requesting authentication.

On confirmation, Kotlin consumes the ticket and rechecks the key, posting time, package, title, shortcut, action index, action label, result key and pending intent. Updates, removals and listener disconnects invalidate pending reviews. The listener fills the action's own result key with `RemoteInput.addResultsToIntent` and invokes the app's pending intent. The code adds no message logging, storage, network service, SMS permission or background retries.

**Reply submitted** means Android accepted the pending intent. The source app still handles delivery. The attempt guard is local to the current listener session and unchanged post. A new post, removal, app restart or listener reconnect can make a fresh review possible. Android does not give this host an atomic transaction with the messaging app or a guarantee of delivery. Always check the destination before sending.

## Development and verification

- [Phone build](.github/workflows/notification-replies.yml) produces an isolated ARM64 trial with a fresh disposable signer. Rebuilds with the same package ID cannot update a differently signed trial in place.
- Run `npm ci`, `npx tsc --noEmit`, then `npx tsc -p tests/tsconfig.json && node --test tests/notification*.test.cjs`. The reply UI tests exercise the real action parser, menus and detail layer with a simulated native service. Include `tests/reply-dictation.test.cjs tests/voice*.test.cjs tests/ios-notification-icons.test.cjs` in the Node invocation for the full focused set.
- [Android emulator probe](.github/workflows/reply-probe.yml) checks that the original P2.2 APK launches alongside P2.1. It uses a separately re-signed temporary copy for instrumentation with a local notification publisher. That fixture has no messaging account and is absent from the distributed APK.
- [Local recognition check](.github/workflows/reply-asr.yml) passes synthetic speech to the Android controller's replay input with the same checksum-verified models used by the phone. Its ARM64 binary runs under x86_64 translation. Emulator timing is not a measure of G2 or phone latency.
- [P2.2 field checks](tests/native/VoiceReplyP22.md) cover the phone, glasses, ring and recipient. Retain the [P2.1](tests/native/VoiceReplyP21.md), [P2](tests/native/VoiceReplyProtocol.md) and [P1](tests/native/NotificationReplies.md) protocols for earlier builds. Keep private message contents out of reports.
