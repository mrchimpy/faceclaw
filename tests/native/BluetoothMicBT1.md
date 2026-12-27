# FaceClaw BT1 · G2 and R1 field test

**Start with A–C.** They check which mic is actually picking up speech, whether the selector works, and what happens when the headset drops. Use harmless phrases and cancel each draft. Only test F deliberately sends a message.

## Set up the OnePlus 15

1. Leave **FaceClaw Reply P2.2** installed for rollback. Disconnect it from the glasses and force-stop it and any other FaceClaw host. Keep My Relay and the glasses firmware as they are.
2. Extract `FaceClaw-0.9.1-BT1.apk` and install **FaceClaw BT1**. Its package is `com.faceclaw.app.bt091t1`. P2.2 permissions, preferences, downloaded models and app data stay in P2.2.
3. Connect the G2 and R1 to BT1. Allow **Nearby devices** and **Microphone**. For replies, grant BT1 **Read Notifications** in Android's notification access settings. Use only one active glasses host.
4. In the glasses' **Settings → Voice**, download **Moonshine (English)** and choose **On-device (Moonshine)**. **On-device (Whisper)** also works with its downloaded English model. Whisper may show text only after recording stops. Notification replies need no PC or cloud key.
5. Start with one Bluetooth headset paired to the phone. Enable calls for it if Android offers that option. End calls, close other recorders and keep the phone unlocked. Use **Transcribe** with **Microphones** set to **1** for the first checks. Leave **Save Recording** off.

## Where to choose the microphone

| Where | How |
| --- | --- |
| Glasses | **Settings → Voice → Microphone** |
| Phone | Tap the gear under the mirror, then **Microphone** |

Both menus change the same saved choice. **Prefer Bluetooth** is the default. FaceClaw tries a call-capable Bluetooth headset and verifies its input. If unavailable, it uses the G2. **G2 only** skips Bluetooth discovery. Close any continuous voice sessions and start a fresh take to apply a change. Wait for **Recording over BT** or **Recording over G2** before speaking. Headset setup can take several seconds.

## Field checks

### A · Prove the source

With **Prefer Bluetooth** selected and the headset connected, open **Transcribe**. Expect **Recording over BT**. Check actual pickup as well as the label.

- Put the phone away from the glasses and headset. For a strong test, have a helper wear the headset several metres away while you wear the G2. Take turns quietly saying “blue bicycle” at the headset and “green garden” at the glasses. Use a quiet room and keep the devices connected.
- If testing alone, use a second device playing a spoken phrase quietly near just one mic at a time. Separate the headset and glasses enough to tell them apart. Keep the glasses awake and the headset's wear sensor active.
- **Pass** when the headset phrase dominates. Quiet speech near the phone alone should not become the main transcript. If the label and pickup disagree, stop here and report both observations.

### B · Force G2 and return to Bluetooth

Close Transcribe. Leave the headset connected. Choose **G2 only** on the glasses and check the phone setting. Open Transcribe again and repeat the same phrases. **Recording over G2** should appear and the glasses phrase should dominate. Close the session, choose **Prefer Bluetooth** on the phone and check the glasses setting. Relaunch BT1 and confirm the selection persists. Repeat A. This time the headset should win again.

### C · Lose and recover the headset

1. Close Transcribe. With the headset off and **Prefer Bluetooth** selected, begin a voice reply to a fresh test notification. Confirm **Recording over G2**. Double-tap to cancel. An output-only Bluetooth speaker should give the same result.
2. Reconnect the headset. Select **Voice reply**. At **Recording over BT**, say “first part, Monday morning.” Power off only the headset. Leave phone Bluetooth enabled so the G2 and R1 stay connected.
3. Wait for **Recording over G2**, then say “second part, Tuesday evening.” A short gap while switching is possible. Tap once to review. Expect both parts in one draft with **Cancel** highlighted. Nothing should send.
4. Reconnect the headset. Swipe down twice from Cancel to **Re-record** and tap. Expect **Recording over BT** on the new take. Speak a different phrase, tap once to review, then cancel. The new draft should replace the old one. Reconnecting alone must not seize an active G2 take.

If you have two headsets, try this again with both connected. Android's current call headset has priority. Verify which one is heard. BT1 selects the input type and has no individual device picker.

### D · Preserve the P2.2 controls

Use an individual SMS or Discord DM that offers a typed Android reply. Keep that conversation closed on the phone so the notification remains active.

- Start a stopwatch at **Recording over BT**. Speak at the start, after 60 seconds and around 85 seconds. To stress the handoff, switch off just the headset partway through. The mic should stop about **90 seconds from the initial recording label**. Allow a little extra time for decoding. The final draft should open automatically on **Cancel**.
- Leave the draft open for another 90 seconds. Expect no timeout, recording or send. Long drafts show **Next page** until **Send** appears on the final page. Cancel.
- Double-tap during another take to cancel. Try canceling during headset setup as well. No late draft should appear. Clear a new notification on the phone during review and confirm it closes on the G2.
- Check that normal media playback quality returns after stopping. If headset routing sticks or the phone's mic indicator stays active after all voice windows close, force-stop BT1 and record the circumstances.

### E · Try the other native voice features

Use a single active voice feature at a time. Try the headset first, then repeat one short check on **G2 only**. Keep prompts non-sensitive. AI Chat and translation may use their configured services.

| Feature | Expected result |
| --- | --- |
| Standard dictation and assistant voice input | The recording label follows the input. Dictate a harmless phrase and discard the draft where available. |
| AI Chat | Hold to speak. Verify the label, then release with a harmless prompt only if you intend to submit it. |
| Calculator | Dictate “seven plus five.” Look for the short **BT** or **G2** indicator and the answer 12. |
| Transcribe and Translate | Check live speech with one mixed microphone and an already configured provider. Confirm the source changes after closing and restarting capture. |
| Teleprompter | Start voice tracking on a short script and check the footer and tracking. Stop tracking afterward. |

**Scope.** The selector applies to live native speech on Android with G2 connected. The glasses' wake phrase, individual temple channels (2 or 4), raw Microphones tools, directional diagnostics and EvenHub plugins retain their own paths. Directional filtering needs G2 data. My Relay keeps its own microphone logic. File replay uses the file. Explicit phone preview mode still uses the phone mic, which is never selected as fallback for a connected G2 session. Bluetooth audio can temporarily switch to call quality during capture.

### F · Optional end-to-end delivery

With a consenting tester or second account, repeat one short reply over BT in SMS and one over G2 in Discord. Verify the exact text and conversation. From **Cancel** on the last page, move down once to **Send** and tap once. Expect the view to close immediately without another confirmation. Confirm exactly one delivery in each conversation before retrying.

## Report and rollback

Report A–F as pass, fail or skipped. Include the headset model, selected setting, label shown, which mic actually heard you, time to the first label and any gap during handoff. For D, separate time to mic stop from time to review. Omit private text and contact details.

If your Termux ADB session is still on the same port, this optional filter shows only BT1's headset routing log tag. Start it before the test and stop it with Ctrl+C. G2-only runs may produce no lines.

```sh
adb -s 127.0.0.1:5555 logcat -T 1 -s FaceClawMic:I
```

**Rollback** by disconnecting BT1, revoking its notification access and force-stopping it. Reopen P2.2 and reconnect. There is no need to change firmware or unpair the G2.

[BT1 branch](https://github.com/mrchimpy/faceclaw/tree/feature/bluetooth-microphone-bt1) · [Build record and roadmap](https://github.com/mrchimpy/faceclaw/blob/feature/bluetooth-microphone-bt1/NOTIFICATION_REPLIES.md)
