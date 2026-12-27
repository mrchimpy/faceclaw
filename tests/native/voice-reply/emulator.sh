#!/usr/bin/env bash
# Re-sign a local copy with a throwaway instrumentation key. Never export it or the models.
set -euo pipefail
src="$PWD/tests/native/voice-reply"
tools="$ANDROID_HOME/build-tools/36.0.0"
jar="$ANDROID_HOME/platforms/android-36/android.jar"
cd "$RUNNER_TEMP"
mkdir classes dex
javac --release 11 -cp "$jar" -d classes "$src/AsrProbe.java"
"$tools/d8" --min-api 31 --lib "$jar" --output dex classes/org/faceclaw/asrprobe/*.class
"$tools/aapt2" link -I "$jar" --manifest "$src/AndroidManifest.xml" -o helper.apk
zip -jq helper.apk dex/classes.dex
zip -0qr helper.apk assets
"$tools/zipalign" 4 helper.apk aligned.apk
export PASS="$(openssl rand -hex 24)"
trap 'rm -f speech.jks' EXIT
keytool -genkeypair -keystore speech.jks -alias test -keyalg RSA -keysize 2048 -storepass:env PASS -keypass:env PASS -validity 2 -dname 'CN=Disposable speech fixture'
for apk in FaceClaw-0.9.1-Reply-P2.1.apk aligned.apk; do
    "$tools/apksigner" sign --ks speech.jks --ks-pass env:PASS --out "speech-$apk" "$apk"
    # Fully install the large model fixture before the test reads its assets.
    adb install --no-incremental -g "speech-$apk"
done
adb shell wm dismiss-keyguard
adb shell df -h /data
adb logcat -c
report_speech_results() {
    local result=$?
    rm -f speech.jks
    adb logcat -d -s ReplyAsr:I FaceclawVoice:I AndroidRuntime:E || true
    if (( result != 0 )); then
        adb logcat -d -b crash | tail -120 || true
        adb logcat -d -s ActivityManager:I libc:E lmkd:I | tail -80 || true
        adb shell dumpsys activity exit-info com.faceclaw.app.reply091p21 | head -80 || true
    fi
}
trap report_speech_results EXIT
adb shell am instrument -w org.faceclaw.asrprobe/.AsrProbe | tee asr.log
grep -q 'speech=OK' asr.log
