# EvenHub background launch on Android

**Passed on hardware, December 27, 2026.** A OnePlus 15 and Even G2 completed the following My Relay test with the [0.9.1 backport](https://github.com/mrchimpy/faceclaw/commit/d87cc5a9b1e9d8a4f3c543c5e6e6bb31c6c4a0ef). The result applies to this build and device combination. The EvenHub screen-off suspension setting was not recorded.

## Reproduce the test

1. Fully exit My Relay on the glasses. Leave FaceClaw running in the background on the phone.
2. Turn off the phone screen and keep it off for the remainder of the test.
3. Launch My Relay from the glasses and ask it to remember a short phrase.
4. Wait five minutes, then ask a follow-up that depends on the phrase.
5. Switch to another glasses app for one minute. Return to My Relay and ask for the original phrase again.

Pass if both follow-ups complete in the same conversation without bringing FaceClaw to the foreground or manually reconnecting.

The launch order matters. Opening My Relay before backgrounding the phone app can miss the bug. When the Android window is already `GONE` at attachment, look for `Initialized visibility on background attach` under the `FaceclawEvenHubWebView` log tag. The page should report `document.visibilityState` as `visible`.

## Tested build

- [Phone build](https://github.com/mrchimpy/faceclaw/actions/runs/52106411912) · `com.faceclaw.app.webview091`
- APK SHA-256 `3ce4a5f83be0feac19f16236320f4c3055d21594a29f4aafab9c8e45b271e64b`
- [Android 16 side-by-side installation and startup check](https://github.com/mrchimpy/faceclaw/actions/runs/52106989537)
