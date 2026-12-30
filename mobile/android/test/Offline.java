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

    // Some freshly booted virtual Pixels report a stalled system launcher.
    // Wait only on that specific emulator dialog. Never hide an app ANR.
    private void foreground() throws Exception {
        long end = SystemClock.elapsedRealtime() + 18000;
        while (SystemClock.elapsedRealtime() < end) {
            android.view.accessibility.AccessibilityNodeInfo root =
                getUiAutomation().getRootInActiveWindow();
            if (root != null) {
                String active = String.valueOf(root.getPackageName());
                if (getTargetContext().getPackageName().equals(active)) return;
                if ("android".equals(active) &&
                        !root.findAccessibilityNodeInfosByText("Pixel Launcher").isEmpty()) {
                    for (android.view.accessibility.AccessibilityNodeInfo wait :
                            root.findAccessibilityNodeInfosByText("Wait")) {
                        if (wait.isClickable() && "Wait".contentEquals(wait.getText()))
                            wait.performAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_CLICK);
                    }
                }
            }
            SystemClock.sleep(400);
        }
        throw new Exception("The app does not own the foreground window.");
    }

    private void photograph(String scene) throws Exception {
        check("Array.from(document.querySelectorAll('#pieces img,#modal img')).every(i => i.naturalWidth > 0)");
        evaluate("window.shotReady=false;requestAnimationFrame(()=>requestAnimationFrame(()=>window.shotReady=true))");
        check("window.shotReady");
        SystemClock.sleep(1200);
        foreground();
        SystemClock.sleep(490);
        android.graphics.Bitmap image = getUiAutomation().takeScreenshot();
        if (image == null) throw new Exception("No display for " + scene);
        java.io.File location = new java.io.File(getTargetContext().getExternalFilesDir(null),
                "android-" + scene + ".png");
        try (java.io.OutputStream out = new java.io.FileOutputStream(location)) {
            image.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, out);
        } finally { image.recycle(); }
    }

    @Override public void onStart() {
        Bundle result = new Bundle();
        try {
            String id = getTargetContext().getPackageName();
            Activity a = startActivitySync(new Intent(Intent.ACTION_MAIN)
                .setClassName(id, id + ".Studio").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            runOnMainSync(() -> web = find(a.getWindow().getDecorView()));
            check("window.FloraAndroid && window.FloraFoldExport && window.indexedDB");
            foreground();
            click("nav a[href=\"#room\"]");
            check("document.querySelector('#roomSelection .chosen')");
            if (!reopen) {
                click("#windowToggle");
                click("button[data-season=autumn]");
                click("button[data-interior=cedar]");
                click("#windowDone");
                click("[data-room-light=dusk]");
                click("[data-place=\"1\"]");
                photograph("window");
                click("#roomEdit[data-start=lotus]");
                check("document.querySelector('#lighting[data-state=ready]') && " +
                      "!document.querySelector('#boot,#stage[aria-busy=true]')");
                photograph("editor");
                click("[data-act=store]");
                check("document.querySelector('#storePreview img')");
                click("#storeMemory summary");
                click("[data-feeling=平静]");
                click("[data-act=write]");
                click("[data-act=exhibit]");
                click("[data-spot=\"0\"]");
                check("JSON.parse(FloraAndroid.readRoom()).slots[0] === document.querySelector('#roomEdit').dataset.start.slice(5)");
            }
            check("document.querySelector('[data-room-light=dusk][aria-pressed=true]')");
            click("[data-place=\"0\"]");
            check("document.querySelector('#roomEdit[data-start^=work-]')");
            if (reopen) {
                check("document.querySelector('#roomStage[data-interior=cedar][data-season=autumn]')");
                photograph("reopened");
                click("#roomAlbum");
                check("document.querySelector('.memory-info .moodMark')?.textContent.includes('平静')");
                check("document.querySelector('.history-list img')?.naturalWidth > 0");
                photograph("album");
                click(".album-title [data-start^=work-]");
                check("document.querySelector('#lighting[data-state=ready]') && !document.querySelector('#boot')");
                click("[data-act=export]");
                check("document.querySelector('#modal img')?.naturalWidth > 500");
                photograph("photo");
            }
            result.putString("status", "FLORAFOLD_OFFLINE_OK");
            finish(0, result);
        } catch(Exception error) {
            result.putString("error", error.toString());
            finish(1, result);
        }
    }
}
