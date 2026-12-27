# FaceClaw Reply P2.1 · G2 and R1 field test

**Start the timer when Listening appears.** Tap to review before one minute. At the limit, FaceClaw discards the recording and shows **Recording expired**. Once you reach review, take as long as you need. Nothing sends until you select **Send** and tap.

## Install on the OnePlus 15

1. Keep your working P2 installed for rollback. Disconnect and force-stop P2 and any other FaceClaw hosts. Leave the glasses firmware, My Relay and its companion unchanged.
2. Extract `FaceClaw-0.9.1-Reply-P2.1.apk` and install **FaceClaw Reply P2.1** (`com.faceclaw.app.reply091p21`). It installs alongside P2. Stop if Android offers to replace P2.
3. Connect the G2 and R1 in P2.1. Grant **Nearby devices**, **Microphone** and **Read Notifications** to this copy. Android's permission to show notifications is separate from read access.
4. In **Settings → Voice**, download **Moonshine (English)** again (141 MB). Under **Transcription Provider**, select **On-device (Moonshine)**. Alternatively, download **Whisper (English, base)** (161 MB) and select **On-device (Whisper)**. Whisper may wait until the finishing tap to show text.
5. Use the G2 microphones, stop other dictation and keep the phone unlocked for the first pass. Stay outside the conversation on the phone. Use a fresh direct message that has a free-form Android reply action. No PC is needed.

**Send delivers a real reply through the source app.** Use a second account or a consenting tester. Check the destination and draft before tapping. If delivery is unclear, check the conversation before trying again.

## What to look for

These examples use the P2.1 renderer, test data and Terminus 16 at 480 × 168. Depth and font settings affect how much text fits.

![Voice reply selected above Mark as read, Back and Dismiss](VoiceReplyP21-start.png)

**Mark as read** appears only when the app supplies it. Otherwise **Back** follows **Voice reply**. Replyable messages show just these shortcuts. Other app actions remain on the phone.

![Cancel selected above Send and Re-record](VoiceReplyP21-review.png)

One swipe down selects **Send**. Two select **Re-record**. A tap chooses the highlighted item. Double-tap still cancels recording or review.

![First page of a longer reply with Next page in the Send position](VoiceReplyP21-multi.png)

On longer drafts, **Next page** occupies the Send position until the final page. **Previous** appears below Re-record after page one. Each page starts on **Cancel**.

## Checks A–E

Use a fresh message for each attempt. Only D should send anything.

| Check | Steps | Pass condition |
| --- | --- | --- |
| A · Incoming menu | Open a replyable message. Check the order above. Try **Back**, then reopen it. Try **Mark as read** when offered. | Voice reply starts highlighted each time. Back leaves the notification on the phone. Mark as read invokes the source app's read action. |
| B · Gestures and replacement | Tap **Voice reply**. Wait for Listening, say “Meet at six” and tap. Choose **Re-record**, say “Meet at seven” after Listening, then tap. Tap the selected **Cancel**. Try double-tap during another recording and another review. | Only the replacement take appears. Each review starts on Cancel. Cancel and double-tap stop the reply without sending. |
| C · Long take and review | Speak for about 50–55 seconds after Listening. Tap before 60 seconds. With the phone unlocked and the same notification active, leave review untouched for at least 65 seconds. Read all pages and cancel. | The draft survives both the old recording limit and the old review deadline. The mic is off during review. Only the last page offers Send. |
| D · Send once | On SMS and then Discord, dictate a distinct short phrase. Tap to review. Leave one draft open for over 65 seconds. From Cancel swipe down once to **Send** and tap once. Check the phone and recipient again after 15 seconds. | The reply closes immediately after Android accepts it. There is no success screen or extra tap. The right recipient gets exactly the reviewed text once per app. |
| E · Expiry and dismissal | Let a recording reach one minute without tapping. On separate attempts dismiss the phone notification during recording and during review. | The timed take reports **Recording expired** and is discarded. Phone dismissal closes the corresponding view on the glasses. No outgoing message or active mic remains. |

The reply can keep the glasses awake while you review. Cancel when done. If the app replaces the notification or you leave the reply, the old draft may close. If Android refuses a send, the error stays visible. There are no automatic retries.

**Optional interruption checks.** Repeat B from the popup, tray and Notifications list. Try locking the phone before sending a controlled test draft. Try having the tester replace the notification while reviewing it. Neither a locked phone nor a stale draft should allow submission.

Report the test letters, app, model, exact error if any and recipient count. Omit names, numbers and message contents. Stop testing if a reply goes to the wrong conversation or arrives twice.

**Rollback.** Disconnect P2.1, revoke its notification access and force-stop it. Reopen **FaceClaw Reply P2** and reconnect.

[Build details and earlier test results](../../NOTIFICATION_REPLIES.md)
