# FaceClaw Reply P1 · G2 and R1 test protocol

**Goal** — Confirm that one approved reply reaches the correct conversation exactly once, with no PC bridge. The only outgoing text in this trial is **FaceClaw test reply.** including the period. There is no dictation in Phase 1.

Use a second number or an account you control, or a consenting tester. **Send test sends a real message.** Avoid work, group, emergency and automated-service threads. Stop if the destination is unclear, clipped, hidden or unexpected.

## Set up the OnePlus 15

1. Keep your working FaceClaw 091 Test installed. Disconnect or force-stop the other FaceClaw hosts so only one controls the glasses. Leave My Relay and its companion unchanged.
2. Install `FaceClaw-0.9.1-Reply-P1.apk`. Look for **FaceClaw Reply P1** (`com.faceclaw.app.reply091p1`). It has separate settings and permissions. If Android offers to replace the working app, stop and verify the package.
3. Complete onboarding for the G2 and R1. Allow Bluetooth and grant **Read Notifications** to **FaceClaw Reply P1** in Android's notification access settings. The separate **Send Notifications** permission alone won't let the app read incoming notifications. No SMS database permission, microphone setup, PC service or sensitive-notification override is needed for this test.
4. The existing compatible firmware should be detected. The phone may download fonts. Stop if prompted to flash the glasses. Keep the phone unlocked except for the lock test.
5. Start with a direct Google Messages conversation. Leave that conversation on the receiving phone. Send a fresh, ordinary text from the other device. Expand the Android notification and confirm that Reply offers a text field. Leave the notification active. Do not open the thread or mark it read yet.

## First run

Use **Notifications** on the G2 so a timed popup does not interrupt review. Swipe to move, tap to select. Wait for each screen before advancing.

![The review shows Messages, Test conversation and FaceClaw test reply. Cancel is selected above Send test.](ReplyReview.png)

*Example from the Phase 1 renderer with synthetic data, Terminus 16 and a 480 × 168 viewport. The notification title is the posting app's label for the conversation. Check it before choosing Send test.*

| Check | Action | Expected result |
| --- | --- | --- |
| A · Detect | Open the incoming notification. Inspect its actions. | **Test reply** appears. A plain **Reply** label alone does not count. No message is sent. |
| B · Cancel | Select **Test reply**. Check the app, title and exact text. Tap the initially selected **Cancel**. Reopen, highlight **Send test** and double-tap. | Both attempts return to the notification with zero messages sent. |
| C · Send | Reopen **Test reply**, confirm the destination and text, swipe down from Cancel to **Send test**, then tap once within 60 seconds. | **Reply submitted** appears. The other device receives exactly one **FaceClaw test reply.** in the intended thread. Tap to close the status. |
| D · Duplicate | Check both devices after another 15 seconds. If the exact unchanged post remains, select **Test reply** once more without confirming a new draft. | Still one message. The unchanged post reports **Already attempted**. An app may instead withdraw or replace the post. Cancel any fresh review. |

**Reply submitted** only confirms local handoff. If nothing arrives, inspect the sending app and recipient before retrying. Do not assume an error means it is safe to send again.

## Safety and regression checks

Use a new incoming test message for each case. Check the recipient after each one.

| Check | Action | Expected result |
| --- | --- | --- |
| E · Removed | With the review open, dismiss the original notification on the phone. If the same review remains visible, try to confirm it. | It closes or reports **Notification changed**. No message. |
| F · Replaced | During review, receive a second message in the same thread that updates the original notification. Try to send the old review only if its screen remains. | Same-key update invalidates the review. No message. A separate new notification ID does not invalidate an unrelated post. |
| G · Locked | Open a review, then lock the phone and verify it really requires unlocking. Try to confirm while locked. | **Unlock phone first** or the review closes. No message. Unlocking must not send anything. |
| H · Expired | Keep the phone unlocked and the review open for at least 65 seconds. If needed, swipe between options without selecting. Then try to confirm. | **Review expired** or the view has closed. No message. |
| I · Ordinary action | Open a harmless non-reply notification. Try Dismiss or Mark as read on test data. | No **Test reply** without an eligible action. Original action still works. |
| J · Other views | Open a fresh message from a popup, then the notification tray. Review and cancel in each. Repeat A–C for one other app or RCS if available. | Same review controls. Only an explicitly approved send reaches the other device. |

## Results and rollback

Report the app and transport (SMS, RCS, Signal, etc.), check letters, exact status text and recipient count. Example — `Google Messages / SMS · A–D pass · E Notification changed · F separate post · G blocked · H expired · I–J pass · 1 received`. Leave names, numbers and message bodies out. Stop testing immediately on any unsolicited, duplicate or wrong-thread reply.

To roll back, revoke **Read Notifications** for FaceClaw Reply P1, force-stop it and reopen **FaceClaw 091 Test**. You can uninstall just the P1 package. The trial has its own disposable signing key and does not migrate settings from the previous app.

[Back to the six-phase roadmap](../../NOTIFICATION_REPLIES.md)
