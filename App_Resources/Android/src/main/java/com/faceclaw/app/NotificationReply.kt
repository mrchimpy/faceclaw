package com.faceclaw.app

import android.app.KeyguardManager
import android.app.Notification
import android.app.PendingIntent
import android.app.RemoteInput
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.Process
import android.os.SystemClock
import android.service.notification.StatusBarNotification
import org.json.JSONObject
import java.util.UUID

/** One local review at a time. Never expose a PendingIntent, result key or arbitrary send API to JS. */
internal object NotificationReply {
    private const val MAX_LENGTH = 2000
    private val handler = Handler(Looper.getMainLooper())
    // Abandoned capture cleanup only. Allow startup (45 s), recording (90 s),
    // final decoding (12 s) and scheduling margin. Reviews have no deadline.
    private const val CAPTURE_MS = 165_000L
    private const val STALE = "Notification changed"
    private const val LOCKED = "Unlock phone first"
    private const val ALREADY = "Already attempted"
    private const val FAILED = "Reply failed"

    private data class Target(
        val key: String, val postTime: Long, val pkg: String, val title: String,
        val shortcut: String?, val index: Int, val label: String, val resultKey: String,
        val intent: PendingIntent, val authenticationRequired: Boolean
    )
    private data class Review(val ticket: String, val target: Target, val captureDeadline: Long?, val text: String?)
    private var review: Review? = null
    // Keep an attempt until the post changes or disappears. Never automatically retry.
    private val attempted = mutableMapOf<String, Long>()

    /** A free-form field alone could also be a search, note or other non-message action. */
    fun input(sbn: StatusBarNotification, action: Notification.Action): RemoteInput? {
        // Below S there is no public PendingIntent.isImmutable check.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || sbn.user != Process.myUserHandle()) return null
        val field = action.remoteInputs?.singleOrNull() ?: return null
        if (!field.allowFreeFormInput || field.resultKey.isBlank()) return null
        val n = sbn.notification
        if (n.flags and Notification.FLAG_GROUP_SUMMARY != 0) return null
        val intent = action.actionIntent ?: return null
        if (intent.isImmutable || intent.creatorPackage != sbn.packageName || intent.creatorUid != sbn.uid) return null
        when (action.semanticAction) {
            Notification.Action.SEMANTIC_ACTION_REPLY -> Unit
            Notification.Action.SEMANTIC_ACTION_NONE ->
                if (n.category != Notification.CATEGORY_MESSAGE && !action.title.toString().trim().equals("Reply", true)) return null
            else -> return null
        }
        return field
    }

    private fun target(sbn: StatusBarNotification, index: Int): Pair<Target, RemoteInput>? {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return null
        val n = sbn.notification
        val action = n.actions?.getOrNull(index) ?: return null
        val field = input(sbn, action) ?: return null
        val title = n.extras?.getCharSequence(Notification.EXTRA_TITLE_BIG)?.toString()?.ifEmpty { null }
            ?: n.extras?.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
        if (title.isBlank()) return null
        return Target(sbn.key, sbn.postTime, sbn.packageName, title, n.shortcutId, index,
            action.title.toString(), field.resultKey, action.actionIntent, action.isAuthenticationRequired) to field
    }

    private fun locked(service: FaceclawMediaNotificationListenerService, target: Target, wornAndUnlocked: Boolean): Boolean {
        val guard = service.getSystemService(KeyguardManager::class.java) ?: return true
        // Only relax our own lock check. An action requiring authentication still needs the phone.
        return (guard.isDeviceLocked || guard.isKeyguardLocked) && (!wornAndUnlocked || target.authenticationRequired)
    }

    // The watchdog covers microphone startup and finalization only. Staging
    // rotates the ticket, so an old watchdog can never clear a visible draft.
    private fun remember(target: Target, text: String? = null): String {
        val ticket = UUID.randomUUID().toString()
        val captureDeadline = if (text == null) SystemClock.elapsedRealtime() + CAPTURE_MS else null
        review = Review(ticket, target, captureDeadline, text)
        if (captureDeadline != null) handler.postDelayed({ cancel(ticket) }, CAPTURE_MS)
        return JSONObject().put("ticket", ticket).put("text", text ?: "").toString()
    }

    @Synchronized
    fun prepare(service: FaceclawMediaNotificationListenerService?, key: String, postTime: String,
                pkg: String, title: String, index: Int, wornAndUnlocked: Boolean): String {
        review = null
        return try {
            if (service == null) return STALE
            val sbn = service.replySource(key) ?: return STALE
            val original = target(sbn, index)?.first ?: return STALE
            if (locked(service, original, wornAndUnlocked)) return LOCKED
            if (original.postTime.toString() != postTime || original.pkg != pkg || original.title != title) return STALE
            if (attempted[key] == original.postTime) return ALREADY
            remember(original)
        } catch (_: Exception) {
            FAILED
        }
    }

    /** A capture ticket cannot send. Exchange it once for a frozen review. */
    @Synchronized
    fun stage(service: FaceclawMediaNotificationListenerService?, ticket: String, finalText: String, wornAndUnlocked: Boolean): String {
        val capture = review?.takeIf { it.ticket == ticket && it.text == null } ?: return STALE
        review = null
        return try {
            val deadline = capture.captureDeadline ?: return STALE
            if (service == null || SystemClock.elapsedRealtime() >= deadline) return STALE
            if (locked(service, capture.target, wornAndUnlocked)) return LOCKED
            val sbn = service.replySource(capture.target.key) ?: return STALE
            if (target(sbn, capture.target.index)?.first != capture.target) return STALE
            val draft = finalText.trim().replace(Regex("""\s+"""), " ")
            if (draft.isBlank()) return "No speech detected"
            if (draft.length > MAX_LENGTH) return "Reply too long"
            remember(capture.target, draft)
        } catch (_: Exception) {
            FAILED
        }
    }

    @Synchronized
    fun submit(service: FaceclawMediaNotificationListenerService?, ticket: String, wornAndUnlocked: Boolean): String {
        val current = review?.takeIf { it.ticket == ticket } ?: return STALE
        review = null
        val draft = current.text ?: return "Review required"
        val original = current.target
        return try {
            if (service == null) return STALE
            val sbn = service.replySource(original.key) ?: return STALE
            val (live, field) = target(sbn, original.index) ?: return STALE
            if (live != original) return STALE
            if (locked(service, live, wornAndUnlocked)) return LOCKED
            if (attempted[live.key] == live.postTime) return ALREADY
            val fill = Intent()
            RemoteInput.addResultsToIntent(arrayOf(field), fill, Bundle().apply { putCharSequence(field.resultKey, draft) })
            attempted[live.key] = live.postTime
            live.intent.send(service, 0, fill)
            "Reply submitted"
        } catch (_: PendingIntent.CanceledException) {
            "Action canceled"
        } catch (_: Exception) {
            FAILED
        }
    }

    @Synchronized
    fun cancel(ticket: String) {
        if (review?.ticket == ticket) review = null
    }

    @Synchronized
    fun changed(key: String, removed: Boolean) {
        if (review?.target?.key == key) review = null
        if (removed) attempted.remove(key)
    }

    @Synchronized
    fun disconnected() {
        review = null
        attempted.clear()
    }
}
