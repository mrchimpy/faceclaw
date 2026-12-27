package org.faceclaw.asrprobe;

import android.app.Activity;
import android.app.Instrumentation;
import android.os.Bundle;
import android.util.Log;
import java.io.*;
import java.lang.reflect.Proxy;
import java.util.Locale;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

/** Exercise the APK's real Android speech controller on a synthetic fixture with no microphone. */
public final class AsrProbe extends Instrumentation {
    private static final String TAG = "ReplyAsr";
    public void onCreate(Bundle args) { super.onCreate(args); start(); }

    private File copy(String name) throws Exception {
        File file = new File(getTargetContext().getFilesDir(), name);
        file.getParentFile().mkdirs();
        try (InputStream in = getContext().getAssets().open(name);
             OutputStream out = new FileOutputStream(file)) {
            byte[] buffer = new byte[65536];
            int n;
            while ((n = in.read(buffer)) != -1) out.write(buffer, 0, n);
        }
        return file;
    }

    private void noHeadset() throws Exception {
        ClassLoader loader = getTargetContext().getClassLoader();
        Class<?> api = loader.loadClass("com.faceclaw.app.BluetoothVoiceInput");
        Class<?> predicate = loader.loadClass("kotlin.jvm.functions.Function0");
        Object wanted = Proxy.newProxyInstance(loader, new Class<?>[]{predicate},
            (proxy, method, args) -> Boolean.TRUE);
        Object companion = api.getField("Companion").get(null);
        android.media.AudioManager audio = getTargetContext().getSystemService(android.media.AudioManager.class);
        int mode = audio.getMode();
        for (int i = 0; i < 2; i++) {
            Object source = companion.getClass().getMethod("open", android.content.Context.class, predicate)
                .invoke(companion, getTargetContext(), wanted);
            if (source != null || audio.getMode() != mode) throw new AssertionError("Unexpected device capture");
        }
        Log.i(TAG, "PASS two headset-free attempts leave audio mode alone and return no phone source");
    }

    private void decode(String kind, File recording) throws Exception {
        ClassLoader loader = getTargetContext().getClassLoader();
        Class<?> api = loader.loadClass("com.faceclaw.app.FaceclawVoiceController");
        Class<?> callbacks = loader.loadClass("com.faceclaw.app.FaceclawVoiceControllerListener");
        Object controller = api.getConstructor(android.content.Context.class).newInstance(getTargetContext());
        AtomicInteger finals = new AtomicInteger();
        AtomicReference<String> text = new AtomicReference<>("");
        CountDownLatch stopped = new CountDownLatch(1);
        Object listener = Proxy.newProxyInstance(loader, new Class<?>[]{callbacks}, (proxy, method, args) -> {
            switch (method.getName()) {
                case "onStatus":
                    Log.i(TAG, kind + " " + args[0]);
                    break;
                case "onTranscript":
                    if (Boolean.TRUE.equals(args[1])) {
                        text.set(String.valueOf(args[0]).toLowerCase(Locale.ROOT));
                        finals.incrementAndGet();
                    }
                    break;
                case "onStopped":
                    if (Integer.valueOf(7).equals(args[0])) stopped.countDown();
                    break;
                case "hashCode": return System.identityHashCode(proxy);
                case "equals": return proxy == args[0];
                case "toString": return "ASR test listener";
            }
            return null;
        });
        api.getMethod("setListener", callbacks).invoke(controller, listener);
        api.getMethod("setPreferBluetooth", boolean.class).invoke(controller, true);
        api.getMethod("setReplay", String.class, long.class).invoke(controller, recording.getAbsolutePath(), 0L);
        api.getMethod("setOnboardModelKind", String.class).invoke(controller, kind);
        api.getMethod("start", String.class, int.class).invoke(controller, "onboard", 7);
        // ARM64 inference through the x86_64 emulator's binary translator can
        // outlast the partial interval on every 50 ms replay block. This is a
        // recognition and ordering check, not a real-time hardware benchmark.
        if (!stopped.await(480, TimeUnit.SECONDS)) throw new AssertionError(kind + " timeout");
        if (finals.get() != 1 || !text.get().contains("morning") || !text.get().contains("tomorrow")) {
            throw new AssertionError(kind + " final count " + finals.get() + " synthetic result " + text.get());
        }
        Log.i(TAG, "PASS " + kind + " recognized synthetic speech with one final before stop");
    }

    public void onStart() {
        Bundle result = new Bundle();
        try {
            noHeadset();
            Log.i(TAG, "Copying synthetic audio and checked local models");
            File recording = copy("sample.mka");
            String root = "faceclaw-voice-asr/";
            for (String model : getContext().getAssets().list("faceclaw-voice-asr")) {
                for (String file : getContext().getAssets().list(root + model)) copy(root + model + "/" + file);
            }
            Log.i(TAG, "Local models ready");
            decode("moonshine", recording);
            decode("whisper", recording);
            result.putString("speech", "OK");
            finish(Activity.RESULT_OK, result);
        } catch (Throwable error) {
            Log.e(TAG, "FAILED", error);
            result.putString("speech", "FAILED");
            finish(Activity.RESULT_CANCELED, result);
        }
    }
}
