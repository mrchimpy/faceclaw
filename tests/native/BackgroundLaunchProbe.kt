package com.faceclaw.webviewprobe

import android.app.Activity
import android.app.Instrumentation
import android.content.Context
import android.content.Intent
import android.content.MutableContextWrapper
import android.os.Bundle
import android.util.Log
import android.view.View
import android.webkit.WebView
import com.faceclaw.app.FaceclawEvenHubProfile
import com.faceclaw.app.FaceclawEvenHubWebView
import com.faceclaw.app.FaceclawEvenHubWebViewHost
import java.util.concurrent.CompletableFuture
import java.util.concurrent.FutureTask
import java.util.concurrent.TimeUnit

class ProbeActivity : Activity()

// Control for the pre-fix behavior, with only the visibility change override.
private class Original(context: Context) : WebView(context) {
    override fun onWindowVisibilityChanged(visibility: Int) {
        super.onWindowVisibilityChanged(View.VISIBLE)
    }
}

/** Runs inside a disposable probe APK. The echo server is on the adb host. */
class BackgroundLaunchProbe : Instrumentation() {
    private lateinit var activity: Activity

    override fun onCreate(arguments: Bundle?) {
        super.onCreate(arguments)
        start()
    }

    private fun <T> main(body: () -> T): T {
        val task = FutureTask<T> { body() }
        runOnMainSync(task)
        return task.get()
    }

    private fun page(name: String, control: Boolean = false): WebView = main {
        val ctx = MutableContextWrapper(activity)
        val web = if (control) Original(ctx) else FaceclawEvenHubWebView(ctx)
        FaceclawEvenHubProfile.apply(web, "probe.$name")
        web.settings.javaScriptEnabled = true
        FaceclawEvenHubWebViewHost.getInstance().attach(activity, web,
            "location.origin==='http://127.0.0.1:18777'")
        check(web.isAttachedToWindow)
        Log.i("LaunchProbe", "$name attached windowVisibility=${web.windowVisibility}")
        web.loadDataWithBaseURL("http://127.0.0.1:18777/", """
            <script>
            window.freezes = 0
            document.addEventListener('freeze', () => window.freezes++)
            window.answer = 'waiting'
            window.ws = new WebSocket('ws://127.0.0.1:18777/')
            ws.onmessage = e => window.answer = e.data
            ws.onopen = () => ws.send('first')
            </script>
        """.trimIndent(), "text/html", "UTF-8", null)
        web
    }

    private fun js(web: WebView, code: String): String {
        val result = CompletableFuture<String>()
        main { web.evaluateJavascript(code) { result.complete(it) } }
        return result.get(5, TimeUnit.SECONDS)
    }

    private fun state(web: WebView) = js(web,
        "[document.visibilityState,window.freezes,window.answer].join('|')")

    private fun awaitReply(web: WebView, name: String, message: String) {
        var last = ""
        repeat(40) {
            last = state(web)
            if (last == "\"visible|0|$message\"") {
                Log.i("LaunchProbe", "$name $last")
                return
            }
            Thread.sleep(250)
        }
        error("$name expected visible, no freezes, echo of $message, got $last")
    }

    override fun onStart() {
        try {
            activity = startActivitySync(Intent(targetContext, ProbeActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            val warm = page("warm")
            awaitReply(warm, "warm", "first")
            main { check(activity.moveTaskToBack(true)) }
            for (i in 1..40) {
                if (main { warm.windowVisibility == View.GONE }) break
                Thread.sleep(250)
            }
            check(main { warm.windowVisibility == View.GONE }) { "Activity still visible" }
            val cold = page("cold")
            val original = page("control", control = true)
            awaitReply(cold, "cold", "first")
            Thread.sleep(1500)
            Log.i("LaunchProbe", "control initial ${state(original)}")
            // Leave the real host ticker alone for longer than the observed freeze.
            Thread.sleep(75000)
            for ((name, web) in listOf("cold" to cold, "warm" to warm)) {
                check(main { web.isAttachedToWindow && web.windowVisibility == View.GONE })
                js(web, "ws.send('after-idle')")
                awaitReply(web, name, "after-idle")
            }
            Log.i("LaunchProbe", "control after idle " +
                runCatching { state(original) }.getOrElse { it.javaClass.simpleName })
            finish(Activity.RESULT_OK, Bundle().apply { putString("probe", "PASS") })
        } catch (e: Throwable) {
            Log.e("LaunchProbe", "Failed", e)
            finish(Activity.RESULT_CANCELED, Bundle().apply { putString("probe", "FAIL $e") })
        }
    }
}
