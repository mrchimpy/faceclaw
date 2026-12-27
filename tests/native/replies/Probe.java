package org.faceclaw.replyprobe;

import android.app.*;
import android.content.*;
import android.os.*;
import android.util.Log;
import java.lang.reflect.Method;
import org.json.*;

/** Emulator only. The fixture owns the notification and handles a local broadcast, never a message. */
public final class Probe extends Instrumentation {
    static final String TAG = "ReplyProbe";
    static final String PKG = "org.faceclaw.replyprobe";
    static final String FIELD = "fixture.unusual.result.key";
    static final String TEXT = "FaceClaw test reply.";
    static final int ID = 42;

    public static final class Fixture extends BroadcastReceiver {
        public void onReceive(Context c, Intent event) {
            String mode = event.getAction();
            if ("result".equals(mode)) {
                Bundle results = RemoteInput.getResultsFromIntent(event);
                boolean exact = results != null && TEXT.contentEquals(results.getCharSequence(FIELD, ""));
                Log.i(TAG, exact ? "RECEIVED_EXACT" : "RECEIVED_INVALID");
                return;
            }
            NotificationManager manager = c.getSystemService(NotificationManager.class);
            if ("remove".equals(mode)) {
                manager.cancel(ID);
                return;
            }
            manager.createNotificationChannel(new NotificationChannel("test", "Local", NotificationManager.IMPORTANCE_DEFAULT));
            Intent reply = new Intent(c, Fixture.class).setAction("result");
            int flags = "immutable".equals(mode) ? PendingIntent.FLAG_IMMUTABLE : PendingIntent.FLAG_MUTABLE;
            PendingIntent token = PendingIntent.getBroadcast(c, ID, reply, flags);
            RemoteInput.Builder input = new RemoteInput.Builder(FIELD);
            if ("choices".equals(mode)) input.setAllowFreeFormInput(false).setChoices(new String[] { "yes", "no" });
            Notification.Action.Builder action = new Notification.Action.Builder(null, "Answer", token);
            if (!"untagged".equals(mode) && !"search".equals(mode)) {
                action.setSemanticAction(Notification.Action.SEMANTIC_ACTION_REPLY);
            }
            if (!"plain".equals(mode)) action.addRemoteInput(input.build());
            Notification.Builder notification = new Notification.Builder(c, "test")
                    .setSmallIcon(android.R.drawable.ic_dialog_email).setContentTitle(mode)
                    .setContentText("Synthetic input").setCategory("search".equals(mode) ? Notification.CATEGORY_STATUS : Notification.CATEGORY_MESSAGE)
                    .addAction(action.build());
            try {
                manager.notify(ID, notification.build());
            } catch (IllegalArgumentException rejected) {
                // Android 16 rejects the malformed post before any listener can see it.
                if (!"immutable".equals(mode) || !String.valueOf(rejected.getMessage()).contains("must be mutable")) throw rejected;
                Log.i(TAG, "OS_REJECTED_IMMUTABLE");
                return;
            }
            Log.i(TAG, "posted " + mode);
        }
    }

    private Class<?> listener;
    private Method prepare, submit;
    public void onCreate(Bundle args) { super.onCreate(args); start(); }

    private void post(String mode) {
        getTargetContext().sendBroadcast(new Intent(mode).setClassName(PKG, Fixture.class.getName())
                .addFlags(Intent.FLAG_INCLUDE_STOPPED_PACKAGES | Intent.FLAG_RECEIVER_FOREGROUND));
    }

    private JSONObject current() throws Exception {
        String raw = (String) listener.getMethod("getActiveNotificationsJson", int.class).invoke(null, 200);
        JSONArray rows = new JSONArray(raw);
        for (int i = 0; i < rows.length(); i++) {
            JSONObject row = rows.getJSONObject(i);
            if (PKG.equals(row.getString("packageName"))) return row;
        }
        return null;
    }

    private JSONObject fixture(String mode, boolean eligible) throws Exception {
        post(mode);
        for (int i = 0; i < 120; i++) {
            SystemClock.sleep(250);
            JSONObject row = current();
            if ("remove".equals(mode) && row == null) return null;
            if (row != null && mode.equals(row.optString("title"))) {
                check(row.getJSONArray("actions").getJSONObject(0).optBoolean("testReply") == eligible, mode);
                SystemClock.sleep(250);
                return row;
            }
        }
        throw new AssertionError("timeout " + mode);
    }

    private String open(JSONObject row) throws Exception {
        return (String) prepare.invoke(null, row.getString("key"), row.getString("postTime"), PKG, row.getString("title"), 0);
    }
    private String ticket(JSONObject row) throws Exception {
        JSONObject review = new JSONObject(open(row));
        check(TEXT.equals(review.getString("text")), "preview");
        return review.getString("ticket");
    }
    private void check(boolean value, String label) {
        if (!value) throw new AssertionError(label);
        Log.i(TAG, "PASS " + label);
    }
    public void onStart() {
        Bundle result = new Bundle();
        try {
            listener = getTargetContext().getClassLoader().loadClass("com.faceclaw.app.FaceclawMediaNotificationListenerService");
            prepare = listener.getMethod("prepareTestReply", String.class, String.class, String.class, String.class, int.class);
            submit = listener.getMethod("submitTestReply", String.class);
            Log.i(TAG, "READY");
            fixture("plain", false);
            fixture("choices", false);
            post("immutable");
            SystemClock.sleep(750);
            check("choices".equals(current().getString("title")), "immutable did not replace prior post");
            fixture("search", false);
            fixture("untagged", true);
            JSONObject first = fixture("first", true);
            String canceled = ticket(first);
            listener.getMethod("cancelTestReply", String.class).invoke(null, canceled);
            check("Notification changed".equals(submit.invoke(null, canceled)), "cancel");
            String stale = ticket(first);
            JSONObject next = fixture("updated", true);
            check("Notification changed".equals(submit.invoke(null, stale)), "same-key update");
            check("Notification changed".equals(open(first)), "stale preview");
            String removed = ticket(next);
            fixture("remove", false);
            check("Notification changed".equals(submit.invoke(null, removed)), "removed");
            JSONObject live = fixture("live", true);
            String valid = ticket(live);
            check("Reply submitted".equals(submit.invoke(null, valid)), "submission");
            check("Notification changed".equals(submit.invoke(null, valid)), "replay");
            check("Already attempted".equals(open(live)), "duplicate");
            SystemClock.sleep(1500);
            result.putString("probe", "OK");
            finish(Activity.RESULT_OK, result);
        } catch (Throwable t) {
            Log.e(TAG, "FAILED", t);
            result.putString("probe", "FAILED");
            finish(Activity.RESULT_CANCELED, result);
        }
    }
}
