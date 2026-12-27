# FaceClaw Reply P2.2 · G2 and R1 field test

**Recording stops at 90 seconds and opens review automatically.** The timer starts at **Listening**. Tap once to finish early. Both paths wait for the final transcript and open on **Cancel**. Only a deliberate **Send** submits a reply.

## Set up the OnePlus 15

1. Keep your current working FaceClaw build installed for rollback. Disconnect and force-stop it and any other FaceClaw hosts. Leave the glasses firmware and My Relay unchanged.
2. Extract `FaceClaw-0.9.1-Reply-P2.2.apk` from the ZIP and install **FaceClaw Reply P2.2** (`com.faceclaw.app.reply091p22`). This copy installs alongside P2 and P2.1. It has separate permissions and voice models.
3. Connect the G2 and R1 to P2.2. Allow **Nearby devices**, **Microphone** and **Read Notifications**. Android grants notification read access separately from permission to display notifications.
4. In **Settings → Voice**, download **Moonshine (English)** (141 MB) and choose **On-device (Moonshine)** as the transcription provider. **Whisper (English, base)** (161 MB) and **On-device (Whisper)** also work. Whisper can wait until the mic stops before displaying text.
5. Use an individual SMS or Discord notification that offers a typed Android reply. Keep the phone unlocked through transcription and sending. Leave the conversation closed on the phone so its notification stays active. Use a second account or a consenting tester. No PC is needed.

## Run A–E

Use the same draft for A and B, then start each remaining check with a fresh message. Only E sends real replies.

| Check | What to do | Pass condition |
| --- | --- | --- |
| A · Automatic review | Tap **Voice reply** and start a stopwatch at **Listening**. Dictate a harmless message at a natural pace. Include distinct words near the start, after one minute and around 85 seconds. Let the clock run without tapping. | Recording continues past 60 seconds. At about 90 seconds the mic stops. After transcription, the draft opens with **Cancel** selected. Check the beginning, middle and end across all pages. Nothing sends. |
| B · Preserve and cancel | Leave the draft from A untouched for another 90 seconds. Keep the phone unlocked and the same source notification active. Read through it again, then tap **Cancel**. | Review stays open without recording. The text remains available. Cancel returns to the notification and sends nothing. |
| C · Early finish and re-record | Dictate “Meet at six” and tap to finish early. Swipe down twice to **Re-record**, dictate “Meet at seven” and tap again. Double-tap to cancel. | Each take opens on Cancel. The second draft replaces the first. No message is sent. |
| D · Interruption | Double-tap during a recording. In a new attempt dismiss the notification on your phone during recording or review. | The mic stops and the abandoned draft never reopens. Dismissal on the phone still closes that notification on the glasses. |
| E · Explicit send | Use a controlled SMS and then a Discord DM. Let one take finish automatically and tap to finish the other. Check the recipient and exact wording. On the final page, swipe down once from **Cancel** to **Send** and tap once. | Neither draft leaves the phone before Send. The view closes on successful submission with no confirmation screen. Verify each recipient got the reviewed text exactly once. |

For the quickest check, run A and B together. Report the time to microphone stop and any extra delay before review separately. Unexpected behavior worth reporting includes lost words near the cutoff, a missing draft, an early stop or a duplicate. Omit names, numbers and private message text.

## Review controls

The menu layout is unchanged from P2.1. The examples below use synthetic text.

![Cancel selected above Send and Re-record](VoiceReplyP21-review.png)

For long replies, use **Next page** until **Send** appears on the last page. **Previous** goes back. Every page starts on **Cancel**.

![First page of a long reply with Next page in the Send position](VoiceReplyP21-multi.png)

FaceClaw can keep the glasses awake while reviewing. Cancel when finished. A missing final transcript, a locked phone at finalization, a replaced notification or a draft over the existing 2,000 UTF-16 code unit limit can block review. A partial preview is never submitted. Check the conversation before retrying an uncertain delivery.

**Rollback.** Disconnect P2.2, revoke its notification access, force-stop it, then reconnect your previous host.

[Build record and roadmap](../../NOTIFICATION_REPLIES.md)
