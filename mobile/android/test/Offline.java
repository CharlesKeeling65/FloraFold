package io.github.charleskeeling65.florafold.test;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;

// Installed on an ephemeral emulator only. Does not add debug access, test
// keys, or code to the APK we ship.
public final class Offline extends Instrumentation {
    private WebView web;
    private boolean reopen;
    @Override public void onCreate(Bundle args) {
        super.onCreate(args);
        reopen = "yes".equals(args.getString("reopen"));
        start();
    }

    private static WebView find(View view) {
        if (view instanceof WebView) return (WebView)view;
        if (view instanceof ViewGroup) {
            ViewGroup group = (ViewGroup)view;
            for (int i = 0; i < group.getChildCount(); i++) {
                WebView w = find(group.getChildAt(i));
                if (w != null) return w;
            }
        }
        return null;
    }

    private String evaluate(String expr) throws Exception {
        ArrayBlockingQueue<String> box = new ArrayBlockingQueue<>(1);
        runOnMainSync(() -> web.evaluateJavascript(expr, value -> box.offer(String.valueOf(value))));
        return box.poll(10, TimeUnit.SECONDS);
    }

    private void check(String expr) throws Exception {
        Bundle progress = new Bundle();
        progress.putString("condition", expr);
        sendStatus(1, progress);
        long until = SystemClock.elapsedRealtime() + 70000;
        do {
            if ("true".equals(evaluate("!!(" + expr + ")"))) return;
            SystemClock.sleep(260);
        } while (SystemClock.elapsedRealtime() < until);
        throw new Exception("Timed out: " + expr + ", at " +
            evaluate("location.href + ' ' + document.body.innerText.slice(0,400)"));
    }

    private void click(String selector) throws Exception {
        check("Array.from(document.querySelectorAll('" + selector + "')).some(b => " +
            "{ if(b.disabled || !b.getClientRects().length) return false; b.click(); return true })");
    }

    @Override public void onStart() {
        Bundle result = new Bundle();
        try {
            String id = getTargetContext().getPackageName();
            Activity a = startActivitySync(new Intent(Intent.ACTION_MAIN)
                .setClassName(id, id + ".Studio").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            runOnMainSync(() -> web = find(a.getWindow().getDecorView()));
            check("window.FloraAndroid && window.FloraFoldExport && window.indexedDB");
            click("nav a[href=\"#room\"]");
            check("document.querySelector('#roomSelection .chosen')");
            if (!reopen) {
                click("[data-room-light=dusk]");
                click("[data-place=\"1\"]");
                click("#roomEdit[data-start=lotus]");
                check("document.querySelector('#lighting[data-state=ready]') && " +
                      "!document.querySelector('#boot,#stage[aria-busy=true]')");
                click("[data-act=store]");
                check("document.querySelector('#storePreview img')");
                click("[data-act=write]");
                click("[data-act=exhibit]");
                click("[data-spot=\"0\"]");
            }
            check("document.querySelector('[data-room-light=dusk][aria-pressed=true]')");
            click("[data-place=\"0\"]");
            check("document.querySelector('#roomEdit[data-start^=work-]')");
            result.putString("status", "FLORAFOLD_OFFLINE_OK");
            finish(0, result);
        } catch(Exception error) {
            result.putString("error", error.toString());
            finish(1, result);
        }
    }
}
