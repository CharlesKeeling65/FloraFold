package io.github.charleskeeling65.florafold;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.content.res.Configuration;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;
import java.io.*;
import java.util.*;
import org.json.JSONObject;

// No Internet, broad storage, camera or photo permissions. A stable secure
// WebView origin lets IndexedDB and localStorage survive application updates.
public final class Studio extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/index.html";
    private static final int IMPORT = 7, EXPORT = 8;
    private final Set<String> files = new HashSet<>();
    private final Export export = new Export();
    private WebView studio;
    private ValueCallback<Uri[]> picker;
    private FrameLayout layout;

    private static boolean local(Uri url) {
        return url != null && "https".equals(url.getScheme()) && HOST.equals(url.getAuthority());
    }
    private static boolean page(Uri url) {
        return local(url) && ("/index.html".equals(url.getPath()) || "/studio.html".equals(url.getPath()));
    }
    private static WebResourceResponse denied() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Missing",
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
    private WebResourceResponse asset(Uri url) {
        if (!local(url) || url.getPath() == null || !url.getPath().startsWith("/")) return denied();
        String name = url.getPath().substring(1);
        if (!files.contains(name)) return denied();
        String mime = name.endsWith(".js") ? "text/javascript" :
            name.endsWith(".jpg") ? "image/jpeg" : name.endsWith(".webp") ? "image/webp" : "text/html";
        try {
            return new WebResourceResponse(mime, mime.startsWith("text/") ? "utf-8" : null,
                getAssets().open(name));
        } catch (IOException e) { return denied(); }
    }

    @Override public void onCreate(Bundle state) {
        boolean dark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
            == Configuration.UI_MODE_NIGHT_YES;
        if (dark) setTheme(android.R.style.Theme_Material_NoActionBar);
        super.onCreate(state);
        try (InputStream input = getAssets().open("files.json");
             ByteArrayOutputStream buffer = new ByteArrayOutputStream()) {
            byte[] block = new byte[4096];
            int n;
            while ((n = input.read(block)) != -1) buffer.write(block, 0, n);
            Iterator<String> it = new JSONObject(buffer.toString("UTF-8")).getJSONObject("files").keys();
            while (it.hasNext()) files.add(it.next());
        } catch (Exception e) {
            alert("缺少工作室资源，请重新安装完整包。");
            finish();
            return;
        }
        layout = new FrameLayout(this);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            layout.setOnApplyWindowInsetsListener((view, w) -> {
                android.graphics.Insets insets = w.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(insets.left, insets.top, insets.right, insets.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(layout);
        tone(dark);
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        startStudio(HOME);
    }

    private void tone(boolean dark) {
        if (isFinishing() || isDestroyed()) return;
        int color = dark ? 0xff151619 : 0xffffffff;
        layout.setBackgroundColor(color);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController bars = getWindow().getInsetsController();
            int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if (bars != null) bars.setSystemBarsAppearance(dark ? 0 : mask, mask);
        } else {
            getWindow().setStatusBarColor(color);
            getWindow().setNavigationBarColor(color);
            getWindow().getDecorView().setSystemUiVisibility(dark ? 0 :
                View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
    }

    private void startStudio(String address) {
        WebView web = new WebView(this);
        studio = web;
        layout.addView(web, new FrameLayout.LayoutParams(-1, -1));
        WebSettings prefs = web.getSettings();
        prefs.setAllowFileAccess(false);
        prefs.setAllowContentAccess(false);
        prefs.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        prefs.setJavaScriptEnabled(true);
        prefs.setDomStorageEnabled(true);
        prefs.setSupportMultipleWindows(false);
        prefs.setJavaScriptCanOpenWindowsAutomatically(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !request.isForMainFrame() || !page(request.getUrl());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return "GET".equals(request.getMethod()) ? asset(request.getUrl()) : denied();
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                layout.removeView(view);
                view.destroy();
                if (view == studio && !isFinishing()) {
                    export.abort();
                    alert("工作室已重新打开，可从作品库或草稿继续。");
                    startStudio(HOME + "#works");
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> listener,
                                                     FileChooserParams params) {
                if (!page(Uri.parse(v.getUrl())) || picker != null) return false;
                picker = listener;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("*/*");
                try { startActivityForResult(pick, IMPORT); }
                catch (Exception e) { picker = null; listener.onReceiveValue(null); }
                return true;
            }
        });
        web.addJavascriptInterface(export, "FloraAndroid");
        web.loadUrl(address);
    }

    private void back() {
        // Delegate to the editor's save-before-leaving confirmation.
        studio.evaluateJavascript("(function(){const d=document.querySelector('dialog[open]');" +
            "if(d){const b=d.querySelector('[data-close],[data-act=close]');if(b)b.click();else if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();return true}" +
            "const h=document.querySelector('header [data-act=home]');if(h){h.click();return true}" +
            "if(location.hash && location.hash!=='#home'){location.hash='home';return true}return false})()",
            result -> { if ("false".equals(result)) moveTaskToBack(true); });
    }
    @Override public void onBackPressed() { back(); }
    private void alert(String text) {
        runOnUiThread(() -> Toast.makeText(Studio.this, text, Toast.LENGTH_LONG).show());
    }
    private static boolean content(Uri uri) { return uri != null && "content".equals(uri.getScheme()); }

    @Override protected void onActivityResult(int code, int result, Intent response) {
        super.onActivityResult(code, result, response);
        Uri uri = result == RESULT_OK && response != null ? response.getData() : null;
        if (code == IMPORT && picker != null) {
            ValueCallback<Uri[]> callback = picker;
            picker = null;
            callback.onReceiveValue(content(uri) ? new Uri[]{uri} : null);
        }
        if (code == EXPORT) export.save(uri);
    }
    @Override public void onPause() { if (studio != null) studio.onPause(); super.onPause(); }
    @Override public void onResume() { super.onResume(); if (studio != null) studio.onResume(); }
    @Override public void onDestroy() {
        if (picker != null) picker.onReceiveValue(null);
        if (studio != null) {
            layout.removeView(studio);
            studio.removeJavascriptInterface("FloraAndroid");
            studio.destroy();
        }
        export.close();
        super.onDestroy();
    }

    // Accept a bounded stream from the bundled main page. Only the OS picker
    // supplies a destination. The app has no general write permission.
    public final class Export {
        private File working, ready;
        private FileOutputStream stream;
        private String title, type;
        private int expected, count;
        private boolean closed;
        private String mimeFor(String ext) {
            switch (ext) {
                case "flower.json": return "application/json";
                case "florafold": return "application/octet-stream";
                case "html": return "text/html";
                case "png": return "image/png";
                case "mp4": return "video/mp4";
                case "webm": return "video/webm";
                default: return null;
            }
        }
        // WebView may batch localStorage writes. Commit the small room
        // layout before confirming a placement, even on an immediate stop.
        // No arbitrary preference names, paths, thumbnails or work data.
        @JavascriptInterface public String readRoom() {
            return getSharedPreferences("studio", MODE_PRIVATE).getString("room1", null);
        }
        @JavascriptInterface public boolean writeRoom(String value) {
            if (value == null || value.length() > 256) return false;
            try {
                JSONObject room = new JSONObject(value);
                if (room.length() != 2 || room.getJSONArray("slots").length() != 3 ||
                        !room.getString("light").matches("day|dusk|night")) return false;
                for (int i = 0; i < 3; i++) {
                    if (!room.getJSONArray("slots").isNull(i) &&
                            !room.getJSONArray("slots").getString(i).matches("[a-z0-9-]{1,32}"))
                        return false;
                }
                return getSharedPreferences("studio", MODE_PRIVATE).edit()
                    .putString("room1", value).commit();
            } catch (Exception invalid) { return false; }
        }
        @JavascriptInterface public void appearance(boolean dark) {
            runOnUiThread(() -> tone(dark));
        }
        @JavascriptInterface public synchronized boolean send(String request) {
            if (closed || ready != null || request == null || request.length() > 206000) return false;
            try {
                JSONObject msg = new JSONObject(request);
                switch (msg.getString("op")) {
                    case "begin":
                        if (working != null) return false;
                        title = msg.getString("title");
                        String ext = msg.getString("format");
                        type = mimeFor(ext);
                        expected = msg.getInt("bytes");
                        if (type == null || !title.matches("[a-zA-Z0-9_\u3400-\u9fff-]{1,48}") ||
                            expected <= 0 || expected > (ext.equals("florafold") ? 134217728 :
                            type.startsWith("video") ? 67108864 :
                            type.equals("application/json") ? 200000 : 16777216)) return false;
                        count = 0;
                        title += "." + ext;
                        working = File.createTempFile("export-", ".tmp", getCacheDir());
                        stream = new FileOutputStream(working);
                        return true;
                    case "part":
                        if (stream == null || count != msg.getInt("start")) throw new IOException();
                        String s = msg.getString("data");
                        if (s.length() > 196608) throw new IOException();
                        byte[] bytes = android.util.Base64.decode(s, android.util.Base64.NO_WRAP);
                        if (bytes.length == 0 || count + bytes.length > expected) throw new IOException();
                        stream.write(bytes);
                        count += bytes.length;
                        return true;
                    case "finish":
                        if (stream == null || count != expected) throw new IOException();
                        stream.close();
                        stream = null;
                        if (type.equals("application/octet-stream")) {
                            try (java.io.DataInputStream in = new java.io.DataInputStream(new FileInputStream(working))) {
                                byte[] prefix = "FloraFoldLibrary/1\n".getBytes(java.nio.charset.StandardCharsets.US_ASCII);
                                byte[] actual = new byte[prefix.length];
                                in.readFully(actual);
                                if (!java.util.Arrays.equals(actual, prefix) || in.readUnsignedByte() > 1 ||
                                        working.length() < 48) throw new IOException();
                            }
                        }
                        ready = working;
                        working = null;
                        runOnUiThread(this::choose);
                        return true;
                    case "cancel": abort(); return true;
                    default: return false;
                }
            } catch (Exception e) { abort(); return false; }
        }
        private synchronized void choose() {
            if (closed || ready == null) return;
            Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
            save.setType(type).putExtra(Intent.EXTRA_TITLE, title);
            try { startActivityForResult(save, EXPORT); }
            catch (Exception e) { save(null); alert("请使用系统文件管理器导出。"); }
        }
        synchronized void abort() {
            if (stream != null) try { stream.close(); } catch (IOException ignored) {}
            stream = null;
            if (working != null) working.delete();
            working = null;
        }
        synchronized void save(Uri uri) {
            final File source = ready;
            ready = null;
            if (source == null) return;
            if (!content(uri)) { source.delete(); return; }
            new Thread(() -> {
                try (InputStream in = new FileInputStream(source);
                     OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                    if (out == null) throw new IOException();
                    byte[] block = new byte[32768];
                    int n;
                    while ((n = in.read(block)) != -1) out.write(block, 0, n);
                    out.flush();
                } catch (Exception e) {
                    alert("文件未能完整写入，请重新导出。");
                    return;
                } finally { source.delete(); }
                alert("已保存到所选位置。");
            }, "flower-export").start();
        }
        synchronized void close() {
            closed = true;
            abort();
            if (ready != null) ready.delete();
            ready = null;
        }
    }
}
