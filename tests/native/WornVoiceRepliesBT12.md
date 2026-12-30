# FaceClaw BT1.2 · Voice replies with the phone locked

## Set up

1. Keep BT1.1 installed for rollback. Disconnect and force-stop it before connecting BT1.2. Run one FaceClaw host at a time.
2. Install `FaceClaw-0.9.1-BT1.2.apk` on the phone. BT1.2 has its own settings, model downloads and permissions. Allow Nearby devices, Microphone and notification access for **FaceClaw BT1.2**. Connect your G2 and R1.
3. In **Settings → Voice**, choose an on-device model (Moonshine or Whisper), download it and select your usual microphone. Leave **Settings → Display → Enable lock screen** on.
4. Use fresh test messages from a consenting contact. Dismiss is highlighted first. Scroll down once to **Voice reply** and tap. Tap again to review, then choose **Send** only for a message you want delivered. Cancel is highlighted first in review.

## Checks

| Test | Action | Expected result |
| --- | --- | --- |
| A · Baseline | With the phone unlocked, try a KakaoTalk voice reply. Choose Cancel in review. | Recording and review work. Nothing sends. |
| B · Phone locked | Keep the G2 on, lock the phone, then try a new KakaoTalk message. Repeat with SMS or Discord as a control. | For a supported reply without an app authentication requirement, record and review with the phone still locked. If you choose Send, confirm one copy arrives. |
| C · Mid-recording | Start with the phone unlocked. Lock it while still wearing the G2 and speaking. Tap to review, then Cancel. | Recording continues through phone lock. No message sends. |
| D · Removal | With the phone locked, remove the G2 during recording. Put it back on without disconnecting. | The glasses lock and recording stops. Nothing sends. Use the normal FaceClaw unlock procedure to resume. |
| E · Reconnect | With the phone still locked and G2 worn, reconnect. Once FaceClaw shows the G2 worn and unlocked, try a fresh reply and Cancel. | The existing unlocked state counts immediately after a positive wear reading. An unknown reading or locked glasses do not authorize a reply. |
| F · Setting off | Turn Enable lock screen off. Lock the phone and try another supported message. Unlock the phone and retry. Restore the setting afterward. | The locked phone requires an unlock. Replies work again after unlocking. |

Android or the messaging app can require the phone to be unlocked for a specific reply. If B differs by app, record which app and which step failed, plus the exact prompt. No message text is needed.

To roll back, disconnect and force-stop BT1.2, then reconnect BT1.1.
