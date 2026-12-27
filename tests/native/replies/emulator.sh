#!/usr/bin/env bash
# Run only in the disposable CI emulator. No real accounts, networks or messaging providers.
set -euo pipefail
pkg=com.faceclaw.app.reply091p22
probe=org.faceclaw.replyprobe
src=$PWD/tests/native/replies
tools=$ANDROID_HOME/build-tools/36.0.0
jar=$ANDROID_HOME/platforms/android-36/android.jar
cd "$RUNNER_TEMP"
adb shell wm dismiss-keyguard
adb install --no-incremental FaceClaw-0.9.1-Reply-P2.1.apk
adb install --no-incremental FaceClaw-0.9.1-Reply-P2.2.apk
adb shell am start -W -n "$pkg/com.tns.NativeScriptActivity"
sleep 12
adb shell pidof "$pkg"
adb shell uiautomator dump /sdcard/launch.xml
adb exec-out cat /sdcard/launch.xml > launch.xml
grep -Fq "package=\"$pkg\"" launch.xml
grep -qi "Perching on the faces of giants" launch.xml
echo 'Original trial launches beside Reply P2.1'

# Instrumentation must have the target signature. Re-sign a temporary copy only.
adb uninstall "$pkg"
mkdir classes dex
javac --release 11 -cp "$jar" -d classes "$src/Probe.java"
"$tools/d8" --min-api 31 --lib "$jar" --output dex classes/org/faceclaw/replyprobe/*.class
"$tools/aapt2" link -I "$jar" --manifest "$src/AndroidManifest.xml" -o helper.apk
zip -jq helper.apk dex/classes.dex
"$tools/zipalign" 4 helper.apk aligned.apk
export PASS="$(openssl rand -hex 24)"
trap 'rm -f fixture.jks' EXIT
keytool -genkeypair -keystore fixture.jks -alias fixture -keyalg RSA -keysize 2048 -storepass:env PASS -keypass:env PASS -validity 2 -dname 'CN=Disposable local fixture'
for apk in FaceClaw-0.9.1-Reply-P2.2.apk aligned.apk; do
    "$tools/apksigner" sign --ks fixture.jks --ks-pass env:PASS --out "probe-$apk" "$apk"
    adb install --no-incremental -g "probe-$apk"
done
adb shell pm grant "$probe" android.permission.POST_NOTIFICATIONS
adb logcat -c
trap 'rm -f fixture.jks; adb logcat -d -s ReplyProbe:I FaceclawNotify:I AndroidRuntime:E' EXIT
adb shell am instrument -w "$probe/.Probe" > instrumentation.log &
runner=$!
for i in {1..60}; do
    adb logcat -d -s ReplyProbe:I | grep -q READY && break
    sleep 1
done
adb shell cmd notification allow_listener "$pkg/com.faceclaw.app.FaceclawMediaNotificationListenerService"
wait "$runner"
cat instrumentation.log
grep -q 'probe=OK' instrumentation.log
adb logcat -d -s ReplyProbe:I > probe.log
grep -q OS_REJECTED_IMMUTABLE probe.log
test "$(grep -c RECEIVED_EXACT probe.log)" = 1
test "$(grep -c MARK_READ_ONLY probe.log)" = 1
! grep -q RECEIVED_INVALID probe.log || exit 1
echo 'Fixture received the reviewed text exactly once'
