# FaceClaw Reply P2 · G2 and R1 test protocol

**Goal** — Dictate a message with the G2, review it on the glasses, and send the approved text exactly once to the intended conversation. The Android phone handles transcription. You can leave the PC off.

**Send sends a real message.** Use your own second account or a consenting tester in a direct conversation. Skip group, sensitive, work and automated threads. If the app, conversation title or draft is unclear, double-tap to cancel. Stop testing if anything sends unexpectedly, twice, or to the wrong conversation.

## Set up the OnePlus 15

1. Keep the working P1 build installed for rollback. Disconnect and force-stop other FaceClaw hosts before connecting P2. Leave My Relay, its companion and the glasses firmware alone.
2. Extract `FaceClaw-0.9.1-Reply-P2.apk` from the ZIP and install **FaceClaw Reply P2** (`com.faceclaw.app.reply091p2`). It installs alongside P1 with its own permissions and settings. Stop if the installer offers to replace P1.
3. Complete G2 and R1 onboarding. Allow Bluetooth / Nearby devices and **Microphone**. In Android notification access, grant **Read Notifications** to **FaceClaw Reply P2**. The regular permission to show notifications does not grant read access. Check that P2 is the host connected to your glasses. Stop if prompted to flash firmware.
4. On Wi-Fi, open FaceClaw **Settings → Voice → On-device model: Moonshine (English) → Download (141MB)**. Wait for the download to finish. In **Transcription Provider**, choose **On-device (Moonshine)**. P2 needs its own copy of the model. No API key is required.
5. Stop other dictation or continuous transcription. For this first run keep the phone **unlocked**, disconnect any headset, and use the G2 microphones. Preview-only mode uses the phone microphone. Headset routing and hold-to-talk are later phases.
6. Receive a fresh SMS in Google Messages. Stay out of the thread on your OnePlus so the notification remains active. Expand it on Android and check that Reply offers a text field. Start from **Notifications** on the G2. A swipe moves the selection and a tap chooses it.

## Run A–E first

| Check | What to do | Pass condition |
| --- | --- | --- |
| A · Start | Select **Voice reply** on the incoming message and wait for **Listening (Moonshine)**. Say “Here in five minutes, see you soon.” Tap once to finish. | The draft shows the correct app and conversation title. **Cancel** is highlighted. No message has left the phone. |
| B · Cancel | Tap the selected **Cancel**. Start another take and double-tap while recording. Repeat once more, this time highlighting **Send** in review and double-tapping. | Each attempt returns to the notification. The mic stops. Nothing arrives, even after a few seconds. |
| C · Re-record and send | Dictate “Meet at six.” Tap to review. Choose **Re-record**, wait for Listening, then say “Meet at seven.” Tap to review again. Confirm only the second take is visible, swipe down twice from Cancel to **Send**, and tap once. | Check **Reply submitted** and the outgoing bubble in Messages. Have the recipient verify the exact approved preview arrived once, with no part of the first take. Check again after 15 seconds. |
| D · Dismiss on phone | Get a fresh message. During recording, swipe its notification away on the phone. Repeat with another fresh message while reviewing. | The glasses close that notification, just as in P1. No stale draft, open mic or outgoing message remains. |
| E · Discord | Use a fresh direct message from a consenting Discord tester. Repeat A and C with a different, short sentence. | The correct DM receives exactly the reviewed words once. There is no extra SMS, duplicate reply or assistant message. |

**Reply submitted** confirms that Android accepted the action. Only the messaging app and recipient can confirm delivery. Check both before retrying. A normal **Reply** action without the **Voice reply** label is outside this test.

### What the glasses should show

These examples use the P2 renderer with synthetic data and Terminus 16 at 480 × 168. The app supplies the conversation label. The glasses may show fewer lines at a different depth or font size.

![Listening with a partial transcript and the tap and double-tap controls](VoiceReply-listen.png)

![Final draft with Cancel selected and Re-record and Send available](VoiceReply-review.png)

![Page one of two with Next page in place of Send](VoiceReply-multi.png)

## Additional checks

Use a fresh incoming message for each check. Unless the row calls for a send, the recipient should receive **zero** messages.

| Check | What to do | Pass condition |
| --- | --- | --- |
| F · Paging | Dictate several sentences in under 45 seconds. Tap to review. Read each page using **Next page**, then go back with **Previous**. Cancel. | Page numbers advance in order and the entire draft is readable. Send only appears on the final page. Every page starts on Cancel. |
| G · Silence and expiry | Tap to finish without speaking. Separately, let capture run past 45 seconds. On a new take, keep review open for 65 seconds, swiping occasionally without tapping. | Empty recognition cannot be sent. A false transcription of silence should be canceled and reported. Capture and review expire or close without sending. |
| H · Lock | Try starting with the phone locked. Also lock it after entering review. Only on the controlled thread, try Send while still locked if review remains visible. | Opening or sending is blocked, or the draft closes. Unlocking never submits it. |
| I · Changed thread | While reviewing, have the other account send a second message that replaces the same notification. | The old review closes or reports **Notification changed**. A new separate notification can coexist with the original. |
| J · Other controls | From a popup and the notification tray, dictate and cancel. On a harmless ordinary notification try Dismiss or Mark as read. | Both entry points support cancellation. Ordinary actions still work. No **Voice reply** appears on a notification without eligible text input. |
| K · Local recognition | After downloading the model and receiving a test notification, switch off mobile data and Wi-Fi while keeping Bluetooth connected. Dictate, review and cancel before reconnecting. | A local draft is possible without internet or a PC. There is nothing queued to send. |
| L · Whisper, optional | Download **Whisper (English, base)** (161 MB) in the same menu. Select **On-device (Whisper)**. Repeat A and cancel. | The review appears after the finishing tap. Whisper may show no live words. Cloud or self-hosted providers are blocked for replies. |

## If a check fails

- **No Voice reply** — Check the P2 notification access toggle and try a fresh, individual message with a free-form Android reply box. Hidden content, group summaries and unsupported actions are poor first tests.
- **Microphone busy** — Stop other captures or wait until the previous take has finished releasing the microphone.
- **Download Moonshine** or **Download Whisper** — Open the model entry in P2 and finish its download. Confirm the matching on-device provider is selected.
- **Notification changed**, **Review expired** or **Already attempted** — Check the conversation before retrying. Start from a fresh incoming notification.

Report the transport (SMS, RCS or Discord), model, check letters, exact status, recipient count and any unexpected delay. An example is `SMS / Moonshine · A–D pass · 1 received · Discord E pass · 1 received`. Omit names, numbers and message contents.

To roll back, disconnect P2, revoke its notification access, force-stop it, then reopen **FaceClaw Reply P1**. Only P2 needs to be uninstalled if you want to remove the trial.

[Build record and roadmap](../../NOTIFICATION_REPLIES.md)
