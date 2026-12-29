# FaceClaw BT1.1 · Notification menu field test

Use a disposable SMS or Discord notification. **One tap now dismisses a newly opened notification.** To reply, scroll down once and tap. To leave the notification on the phone, double-tap from the detail menu or select **Back**.

## Set up the OnePlus 15

1. Keep **FaceClaw BT1** installed. Disconnect it from the G2 and force-stop it. Run only one glasses host at a time.
2. Extract `FaceClaw-0.9.1-BT1.1.apk` from the ZIP and install **FaceClaw BT1.1** (`com.faceclaw.app.bt091t11`). This separate Android app starts with its own permissions, preferences and downloaded models.
3. Connect the G2 and R1. Allow **Nearby devices** and **Microphone** and give BT1.1 **Read Notifications** access. Leave the headset paired to Android.
4. For voice replies, open **Settings → Voice**. Download and select **On-device (Moonshine)** or **On-device (Whisper)** with its English model. Keep **Microphone → Prefer Bluetooth** for the headset test. Keep the phone unlocked.

## Checks

| Test | What to do | Expected result |
| --- | --- | --- |
| A · Dismiss | Open a fresh, clearable message with reply and read actions. Tap once without scrolling. | Dismiss starts highlighted. The notification clears on the phone and glasses. No recording starts. |
| B · Reply | On the next message, scroll down once and tap. Wait for **Recording over BT**, say a test phrase, then tap to review. Tap **Cancel**. | Review shows Cancel, Send, Re-record. Nothing sends. You return to **Voice reply**. Double-tap to exit and leave the phone notification intact. |
| C · Menu and Back | Reopen the notification from the list and tray. Scroll to the bottom. Select **Back**. Try a notification without a reply action too. | The order is Dismiss, Voice reply, Mark as read, Don't show on glasses again, Back. Back leaves the phone notification in place. Only supported actions appear. Other apps keep their own actions in the middle. |
| D · App filter | Use a disposable notification from an app you want to keep seeing. Select **Don't show on glasses again**, then **Cancel**. Trigger a new notification from that app. | The first notification clears immediately. Cancel keeps future popups enabled and the new one should appear. Choosing **Turn off popups** instead mutes future popups for that app. Restore them in **Notifications → Notification filter**. |

**Mark as read** appears only when the messaging app provides it. The filter is available when the source app can be identified. Smaller views scroll to show the full filter label and Back.

The 90-second recording limit, untimed review and explicit Send remain in place. No test here requires sending a reply.

**To roll back**, disconnect and force-stop BT1.1, then reopen BT1 and reconnect the G2. To report results, give A–D a pass or fail and mention the source app and which view you used for any failure.
