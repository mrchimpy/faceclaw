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
    static final String TEXT = "Here in five minutes, see you soon!";
    static final int ID = 42;

    public static final class Fixture extends BroadcastReceiver {
        public void onReceive(Context c, Intent event) {
            String mode = event.getAction();
            if ("read".equals(mode)) {
                Log.i(TAG, "MARK_READ_ONLY");
                return;
            }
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
            if ("first".equals(mode) || "untagged".equals(mode)) {
                PendingIntent read = PendingIntent.getBroadcast(c, ID + 1, new Intent(c, Fixture.class).setAction("read"),
                        PendingIntent.FLAG_IMMUTABLE);
                Notification.Action.Builder mark = new Notification.Action.Builder(null,
                        "first".equals(mode) ? "Read this" : "Mark as read", read);
                if ("first".equals(mode)) mark.setSemanticAction(Notification.Action.SEMANTIC_ACTION_MARK_AS_READ);
                notification.addAction(mark.build());
            }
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
    private Method prepare, stage, submit;
    private boolean wornAndUnlocked;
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
                check(row.getJSONArray("actions").getJSONObject(0).optBoolean("voiceReply") == eligible, mode);
                SystemClock.sleep(250);
                return row;
            }
        }
        throw new AssertionError("timeout " + mode);
    }

    private String open(JSONObject row) throws Exception {
        return (String) prepare.invoke(null, row.getString("key"), row.getString("postTime"), PKG, row.getString("title"), 0, wornAndUnlocked);
    }
    private String stage(String ticket, String text) throws Exception {
        return (String) stage.invoke(null, ticket, text, wornAndUnlocked);
    }
    private String submit(String ticket) throws Exception {
        return (String) submit.invoke(null, ticket, wornAndUnlocked);
    }
    private String capture(JSONObject row) throws Exception {
        JSONObject start = new JSONObject(open(row));
        check(start.getString("text").isEmpty(), "starts empty");
        return start.getString("ticket");
    }
    private String ticket(JSONObject row) throws Exception {
        String id = capture(row);
        JSONObject review = new JSONObject(stage(id, "  Here in five\nminutes, see you soon!  "));
        String ticket = review.getString("ticket");
        check(!id.equals(ticket) && TEXT.equals(review.getString("text")), "frozen normalized preview");
        check("Notification changed".equals(submit(id)), "spent capture cannot submit");
        check("Notification changed".equals(stage(ticket, "different")), "cannot overwrite review");
        return ticket;
    }
    private void check(boolean value, String label) {
        if (!value) throw new AssertionError(label);
        Log.i(TAG, "PASS " + label);
    }
    public void onStart() {
        Bundle result = new Bundle();
        try {
            listener = getTargetContext().getClassLoader().loadClass("com.faceclaw.app.FaceclawMediaNotificationListenerService");
            prepare = listener.getMethod("prepareVoiceReply", String.class, String.class, String.class, String.class, int.class, boolean.class);
            stage = listener.getMethod("stageVoiceReply", String.class, String.class, boolean.class);
            submit = listener.getMethod("submitVoiceReply", String.class, boolean.class);
            Log.i(TAG, "READY");
            fixture("plain", false);
            fixture("choices", false);
            post("immutable");
            SystemClock.sleep(750);
            check("choices".equals(current().getString("title")), "immutable did not replace prior post");
            fixture("search", false);
            JSONObject fallback = fixture("untagged", true);
            check(fallback.getJSONArray("actions").getJSONObject(1).optBoolean("markAsRead"), "title-based Mark as read");
            JSONObject first = fixture("first", true);
            JSONObject mark = first.getJSONArray("actions").getJSONObject(1);
            check(mark.optBoolean("markAsRead") && !mark.optBoolean("voiceReply"), "semantic Mark as read");
            Method invoke = listener.getMethod("invokeNotificationAction", String.class, int.class);
            check(Boolean.TRUE.equals(invoke.invoke(null, first.getString("key"), mark.getInt("index"))), "source read action");
            check("Review required".equals(submit(capture(first))), "no send from capture");
            check("No speech detected".equals(stage(capture(first), "   \n ")), "blank");
            check("Reply too long".equals(stage(capture(first), "x".repeat(2001))), "oversized");
            String aborted = capture(first);
            listener.getMethod("cancelVoiceReply", String.class).invoke(null, aborted);
            check("Notification changed".equals(stage(aborted, TEXT)), "late final after cancel");
            String canceled = ticket(first);
            listener.getMethod("cancelVoiceReply", String.class).invoke(null, canceled);
            check("Notification changed".equals(submit(canceled)), "cancel");
            String stale = ticket(first);
            JSONObject next = fixture("updated", true);
            check("Notification changed".equals(submit(stale)), "same-key update");
            check("Notification changed".equals(open(first)), "stale preview");
            String inFlight = capture(next);
            JSONObject changed = fixture("changed", true);
            check("Notification changed".equals(stage(inFlight, TEXT)), "update during recording");
            String removed = ticket(changed);
            fixture("remove", false);
            check("Notification changed".equals(submit(removed)), "removed");
            wornAndUnlocked = true;
            JSONObject live = fixture("live", true);
            // Simulate a slow model startup, a full 90 s take and final decoding.
            // A staged review must also survive the old capture's cleanup task.
            String longCapture = capture(live);
            SystemClock.sleep(45_000 + 90_000 + 12_000);
            JSONObject review = new JSONObject(stage(longCapture, TEXT));
            check(TEXT.equals(review.getString("text")), "final after 147 s including 90 s recording");
            String valid = review.getString("ticket");
            SystemClock.sleep(65_000);
            check("Reply submitted".equals(submit(valid)), "submission after 65 s review");
            check("Notification changed".equals(submit(valid)), "replay");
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
