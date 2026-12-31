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
    private boolean reopen, restored;
    @Override public void onCreate(Bundle args) {
        super.onCreate(args);
        restored = "restored".equals(args.getString("reopen"));
        reopen = restored || "yes".equals(args.getString("reopen"));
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

    // Supply a one-use result for each system dialog on the disposable emulator.
    // The actual document, ContentResolver, WebView File and JS bridge are real.
    private ActivityMonitor picker(String action, android.net.Uri uri) throws Exception {
        android.content.IntentFilter filter = new android.content.IntentFilter(action);
        filter.addCategory(Intent.CATEGORY_OPENABLE);
        filter.addDataType("*/*");
        return addMonitor(filter, new ActivityResult(Activity.RESULT_OK, new Intent().setData(uri)), true);
    }

    private void tapImport() throws Exception {
        check("document.querySelector('[data-move=load]')");
        evaluate("document.querySelector('[data-move=load]').scrollIntoView({block:'center',behavior:'instant'})");
        waitForIdleSync();
        SystemClock.sleep(350);
        org.json.JSONArray pos = new org.json.JSONArray(evaluate(
            "(()=>{const r=document.querySelector('[data-move=load]').getBoundingClientRect();" +
            "return [(r.left+r.width/2)/innerWidth,(r.top+r.height/2)/innerHeight]})()"));
        int[] origin = new int[2];
        runOnMainSync(() -> web.getLocationOnScreen(origin));
        float x = origin[0] + (float)pos.getDouble(0) * web.getWidth();
        float y = origin[1] + (float)pos.getDouble(1) * web.getHeight();
        long start = SystemClock.uptimeMillis();
        for (int type : new int[]{android.view.MotionEvent.ACTION_DOWN, android.view.MotionEvent.ACTION_UP}) {
            android.view.MotionEvent tap = android.view.MotionEvent.obtain(
                start, SystemClock.uptimeMillis(), type, x, y, 0);
            tap.setSource(android.view.InputDevice.SOURCE_TOUCHSCREEN);
            try { sendPointerSync(tap); } finally { tap.recycle(); }
            SystemClock.sleep(70);
        }
    }

    private void migrate() throws Exception {
        android.content.ContentResolver resolver = getTargetContext().getContentResolver();
        android.content.ContentValues doc = new android.content.ContentValues();
        doc.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, "FloraFold-CI.florafold");
        doc.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, "application/octet-stream");
        android.net.Uri uri = resolver.insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, doc);
        if (uri == null) throw new Exception("No destination for test library");
        try {
            click("[data-transfer]");
            click("[data-move=send]");
            check("document.querySelector('#lockFile')?.checked");
            evaluate("window.testPass=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');" +
                "document.querySelector('#newPassword').value=document.querySelector('#repeatPassword').value=window.testPass;true");
            click("[data-move=create]");
            check("document.querySelector('[data-move=save]') && document.querySelector('.transfer-file b').textContent.endsWith('.florafold')");
            ActivityMonitor output = picker(Intent.ACTION_CREATE_DOCUMENT, uri);
            try {
                click("[data-move=save]");
                check("document.querySelector('[data-move=save]')?.textContent.includes('再次保存')");
                if (output.getHits() != 1) throw new Exception("Missing create-document request");
            } finally { removeMonitor(output); }
            // Wait for the app's background writer before opening the file.
            long size = 0;
            for (int i = 0; i < 50; i++) {
                SystemClock.sleep(200);
                try (android.os.ParcelFileDescriptor fd = resolver.openFileDescriptor(uri, "r")) {
                    long length = fd.getStatSize();
                    if (size > 48 && size == length) break;
                    size = length;
                }
            }
            try (java.io.DataInputStream in = new java.io.DataInputStream(resolver.openInputStream(uri))) {
                byte[] header = new byte["FloraFoldLibrary/1\n".length()];
                in.readFully(header);
                if (!"FloraFoldLibrary/1\n".equals(new String(header, "US-ASCII")) || in.read() != 1)
                    throw new Exception("Expected an encrypted FloraFold file");
            }
            click("dialog [data-close]");
            click("nav a[href=\"#works\"]");
            // Only this single, synthetic work created in the fresh emulator is removed.
            check("document.querySelectorAll('#matches [data-more]').length===1 && " +
                "document.querySelector('#matches [data-more]').getAttribute('aria-label').includes('荷风')");
            click("#matches [data-more]");
            click("[data-op=delete]");
            click("[data-op=remove]");
            check("document.querySelector('#matches .empty') && !document.querySelector('dialog[open]')");
            click("[data-transfer]");
            ActivityMonitor input = picker(Intent.ACTION_OPEN_DOCUMENT, uri);
            try {
                tapImport();
                check("document.querySelector('#unlock')");
                if (input.getHits() != 1) throw new Exception("Missing open-document request");
            } finally { removeMonitor(input); }
            evaluate("document.querySelector('#unlock').value=window.testPass;delete window.testPass;true");
            click("[data-move=open]");
            check("document.querySelector('.restore-result')?.textContent.includes('新增 1 件作品')");
            evaluate("const use=document.querySelector('#useLayout');if(use&&!use.checked)use.click()");
            click("[data-move=restore]");
            check("document.querySelector('.move-success h3')?.textContent.includes('1 件')");
            click("[data-move=room]");
            check("document.querySelector('#roomStage[data-interior=cedar][data-season=autumn][data-light=dusk]')");
            click("[data-place=\"0\"]");
            check("document.querySelector('#roomEdit[data-start^=work-]') && document.querySelector('#roomName').textContent.includes('荷风')");
            click("#roomAlbum");
            check("document.querySelector('.memory-info .moodMark')?.textContent.includes('平静') && " +
                  "document.querySelector('.history-list img')?.naturalWidth > 0");
        } finally {
            resolver.delete(uri, null, null);
        }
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
                photograph(restored ? "restored" : "reopened");
                click("#roomAlbum");
                check("document.querySelector('.memory-info .moodMark')?.textContent.includes('平静')");
                check("document.querySelector('.history-list img')?.naturalWidth > 0");
                photograph(restored ? "restored-album" : "album");
                if (!restored) migrate();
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
