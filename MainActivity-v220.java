package com.annoor.service;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.pm.PackageManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/** Hosts the AN-NOOR offline web app (assets/index.html) full screen. */
public class MainActivity extends Activity {
    private static final String HOST = "hale-thought-sk4jk.firebaseapp.com";
    private static final String START_URL = "https://" + HOST + "/assets/index.html";
    private static final int REQ_FILE = 4711;
    private WebChromeClient.FileChooserParams pendingChooser;

    private WebView web;
    private ValueCallback<Uri[]> filePathCallback;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF0A0A0A);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0A0A0A);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(web, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        /* v151: watch the shop's website orders while the app is closed. */
        askNotificationsOnce();
        /* v174: photo access, asked once, so the + can read the pictures he picks. */
        askMediaOnce();
        OrderWatchService.start(this);

        root.setOnApplyWindowInsetsListener((v, insets) -> {
            int l, t, r, b;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.ime()
                                | WindowInsets.Type.displayCutout());
                l = i.left; t = i.top; r = i.right; b = i.bottom;
            } else {
                l = insets.getSystemWindowInsetLeft();
                t = insets.getSystemWindowInsetTop();
                r = insets.getSystemWindowInsetRight();
                b = insets.getSystemWindowInsetBottom();
            }
            v.setPadding(l, t, r, b);
            return insets;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        /* v169: the page's + button opens the phone's photo picker, and Android hands
           back content:// addresses. With content access off the WebView cannot read
           them, so every picked photo came back unreadable and was dropped - the
           strip stayed empty and nothing ever reached the database. This is the one
           setting that made the picker work in a browser and fail inside the app. */
        s.setAllowContentAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        /* v157: the page ships inside the APK, so never let the WebView serve an
           older cached copy of it - that is why a new build could look unchanged. */
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        try { web.clearCache(true); } catch (Exception ignored) { }
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);
        s.setSupportMultipleWindows(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        // Google refuses sign-in from a plain WebView; present a normal mobile Chrome user agent.
        String ua = s.getUserAgentString().replace("; wv", "").replace("Version/4.0 ", "");
        s.setUserAgentString(ua);
        android.webkit.CookieManager cm = android.webkit.CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(web, true);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.addJavascriptInterface(new Bridge(), "AndroidBridge");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (HOST.equals(u.getHost())) return false;
                launchExternal(u);
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request,
                                        android.webkit.WebResourceError error) {
                if (request.isForMainFrame() && isExternal(request.getUrl())) {
                    launchExternal(request.getUrl());
                }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                // window.print() does nothing inside a WebView; route it to Android printing.
                view.evaluateJavascript(
                        "window.print=function(){AndroidBridge.print();};", null);
            }

            /* v194: the page keeps the whole catalogue and its pictures in memory, and when
               Android kills the WebView's renderer for memory the default is to kill the app
               with it - that is the "Noor Software keeps stopping" he saw with the shop site
               open. Say we handled it and rebuild the screen instead of dying. Nothing is
               lost: the catalogue, the pictures and the log all live in storage. */
            @Override
            public boolean onRenderProcessGone(WebView view,
                                               android.webkit.RenderProcessGoneDetail detail) {
                try { recreate(); } catch (Throwable ignored) { }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture,
                                          android.os.Message resultMsg) {
                final WebView pop = new WebView(MainActivity.this);
                WebSettings ps = pop.getSettings();
                ps.setJavaScriptEnabled(true);
                ps.setDomStorageEnabled(true);
                ps.setSupportMultipleWindows(true);
                ps.setJavaScriptCanOpenWindowsAutomatically(true);
                ps.setUserAgentString(web.getSettings().getUserAgentString());
                android.webkit.CookieManager.getInstance().setAcceptThirdPartyCookies(pop, true);
                final android.app.Dialog d = new android.app.Dialog(MainActivity.this,
                        android.R.style.Theme_DeviceDefault_NoActionBar);
                d.setContentView(pop);
                pop.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                        if (isExternal(request.getUrl())) {
                            launchExternal(request.getUrl());
                            d.dismiss();
                            return true;
                        }
                        return false;
                    }

                    @Override
                    public void onReceivedError(WebView view, WebResourceRequest request,
                                                android.webkit.WebResourceError error) {
                        if (request.isForMainFrame() && isExternal(request.getUrl())) {
                            launchExternal(request.getUrl());
                            d.dismiss();
                        }
                    }

                    /* v194: a renderer death must never take the app down with it. */
                    @Override
                    public boolean onRenderProcessGone(WebView view,
                                                       android.webkit.RenderProcessGoneDetail detail) {
                        try { d.dismiss(); } catch (Throwable ignored) { }
                        return true;
                    }
                });
                pop.setWebChromeClient(new WebChromeClient() {
                    @Override
                    public void onCloseWindow(WebView w) {
                        d.dismiss();
                        w.destroy();
                    }
                });

                d.show();
                WebView.WebViewTransport t = (WebView.WebViewTransport) resultMsg.obj;
                t.setWebView(pop);
                resultMsg.sendToTarget();
                return true;
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb,
                                             FileChooserParams params) {
                /* v195: never cancel a picker that is already open. Cancelling it handed the
                   page an empty result while the chooser still stood in front of him, which
                   is why a tap on "add photo" sometimes did nothing at all. A second request
                   arriving while one is open is answered empty instead. */
                if (filePathCallback != null) {
                    try { cb.onReceiveValue(null); } catch (Throwable ignored) { }
                    return true;
                }
                filePathCallback = cb;
                pendingChooser = params;
                return openChooser();
            }
        });

        web.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
            String name = URLUtil.guessFileName(url, contentDisposition, mimeType);
            if (url.startsWith("blob:")) {
                final String n = name.replace("\\", "_").replace("'", "_");
                final String m = mimeType == null ? "application/octet-stream" : mimeType;
                web.evaluateJavascript(
                        "fetch('" + url + "').then(function(r){return r.blob();}).then(function(b){"
                                + "var fr=new FileReader();fr.onloadend=function(){"
                                + "AndroidBridge.save('" + n + "','" + m + "',String(fr.result).split(',')[1]||'');};"
                                + "fr.readAsDataURL(b);});", null);
            } else if (url.startsWith("data:")) {
                int comma = url.indexOf(',');
                if (comma > 0) {
                    String head = url.substring(0, comma);
                    String data = url.substring(comma + 1);
                    byte[] bytes = head.contains(";base64")
                            ? Base64.decode(data, Base64.DEFAULT)
                            : Uri.decode(data).getBytes();
                    saveBytes(name, mimeType, bytes);
                }
            }
        });

        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(START_URL);
    }

    private static boolean isExternal(Uri u) {
        String sc = u.getScheme() == null ? "" : u.getScheme().toLowerCase();
        if (!sc.equals("http") && !sc.equals("https")) return !sc.equals("about") && !sc.equals("data") && !sc.equals("blob") && !sc.equals("javascript") && !sc.isEmpty();
        String h = u.getHost() == null ? "" : u.getHost().toLowerCase();
        String p = u.getPath() == null ? "" : u.getPath();
        return h.equals("wa.me") || h.endsWith("whatsapp.com") || h.equals("maps.app.goo.gl")
                || h.equals("maps.google.com") || ((h.startsWith("www.google.") || h.startsWith("google.")) && p.startsWith("/maps"));
    }

    private void launchExternal(Uri u) {
        try {
            Intent i;
            if ("intent".equalsIgnoreCase(u.getScheme())) {
                i = Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME);
                i.addCategory(Intent.CATEGORY_BROWSABLE);
                i.setComponent(null);
                i.setSelector(null);
            } else {
                i = new Intent(Intent.ACTION_VIEW, u);
            }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception e) {
            if ("whatsapp".equalsIgnoreCase(u.getScheme())) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW,
                            Uri.parse("https://api.whatsapp.com/send?" + u.getEncodedQuery()))
                            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                    return;
                } catch (Exception ignored) {
                }
            }
            Toast.makeText(this, "No app found to open this link", Toast.LENGTH_SHORT).show();
        }
    }

    private void saveBytes(String name, String mime, byte[] bytes) {
        try {
            String where;
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.Downloads.DISPLAY_NAME, name);
                cv.put(MediaStore.Downloads.MIME_TYPE, mime == null ? "application/octet-stream" : mime);
                cv.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                if (uri == null) throw new Exception("no uri");
                try (OutputStream os = getContentResolver().openOutputStream(uri)) {
                    os.write(bytes);
                }
                where = "Downloads";
            } else {
                File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                File f = new File(dir, name);
                try (FileOutputStream os = new FileOutputStream(f)) {
                    os.write(bytes);
                }
                where = f.getAbsolutePath();
            }
            final String msg = "Saved " + name + " to " + where;
            runOnUiThread(() -> Toast.makeText(this, msg, Toast.LENGTH_LONG).show());
        } catch (Exception e) {
            runOnUiThread(() -> Toast.makeText(this, "Could not save file", Toast.LENGTH_LONG).show());
        }
    }

    /** 9876543210 / +91 98765 43210 / 09876543210 -> 919876543210@s.whatsapp.net */
    private String waJid(String raw) {
        try {
            String d = String.valueOf(raw == null ? "" : raw).replaceAll("[^0-9]", "");
            while (d.startsWith("0")) d = d.substring(1);
            if (d.length() == 10) d = "91" + d;
            if (d.length() < 10 || d.length() > 15) return "";
            return d + "@s.whatsapp.net";
        } catch (Exception e) {
            return "";
        }
    }

    /* v174: the photo + hands the page the pictures he picks. Android 13+ needs
       READ_MEDIA_IMAGES for the app to read them; older versions use
       READ_EXTERNAL_STORAGE. Asked once, the same way notifications are. */
    private void askMediaOnce() {
        try {
            if (Build.VERSION.SDK_INT < 23) return;
            String perm = (Build.VERSION.SDK_INT >= 33)
                    ? Manifest.permission.READ_MEDIA_IMAGES
                    : Manifest.permission.READ_EXTERNAL_STORAGE;
            if (checkSelfPermission(perm) == PackageManager.PERMISSION_GRANTED) return;
            requestPermissions(new String[]{perm}, 4713);
        } catch (Exception ignored) {
        }
    }

    /* v176: the page asks for several photos, but the WebView's own chooser intent
       (ACTION_GET_CONTENT) lands in whichever gallery app the phone prefers, and his
       returns a single picture. Android's own photo picker (13+) and the documents
       picker both honour "several" properly, so those are used when the page asks for
       several, and the WebView intent is kept for a single photo. */
    private boolean openChooser() {
        if (pendingChooser == null || filePathCallback == null) return false;
        boolean multi = false;
        try {
            multi = pendingChooser.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE;
        } catch (Exception ignored) {
        }
        try {
            Intent fi;
            if (multi && Build.VERSION.SDK_INT >= 33) {
                fi = new Intent(MediaStore.ACTION_PICK_IMAGES);
                fi.setType("image/*");
                fi.putExtra(MediaStore.EXTRA_PICK_IMAGES_MAX, 5);
                fi.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
            } else if (multi) {
                fi = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                fi.addCategory(Intent.CATEGORY_OPENABLE);
                fi.setType("image/*");
                fi.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
            } else {
                fi = pendingChooser.createIntent();
            }
            startActivityForResult(fi, REQ_FILE);
            return true;
        } catch (Exception e) {
            try {
                startActivityForResult(pendingChooser.createIntent(), REQ_FILE);
                return true;
            } catch (Exception e2) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = null;
                pendingChooser = null;
                return false;
            }
        }
    }

    private void askNotificationsOnce() {
        try {
            if (Build.VERSION.SDK_INT < 33) return;
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                    == PackageManager.PERMISSION_GRANTED) return;
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 4712);
        } catch (Exception ignored) {
        }
    }

    /* v152: the shop's own Gmail address and app password, typed once in the app
       and kept only on this phone. Never sent anywhere except Gmail at send time. */
    private static final String MAIL_PREFS = "shop_mail";
    private static final String K_FROM = "from";
    private static final String K_PASS = "pass";

    private class Bridge {
        @JavascriptInterface
        public void saveMail(String from, String appPassword) {
            try {
                SharedPreferences p = getSharedPreferences(MAIL_PREFS, MODE_PRIVATE);
                p.edit()
                        .putString(K_FROM, from == null ? "" : from.trim())
                        .putString(K_PASS, appPassword == null ? "" : appPassword.replace(" ", "").trim())
                        .apply();
            } catch (Exception ignored) {
            }
        }

        /** What is saved, without ever handing the password back to the page. */
        @JavascriptInterface
        public String mailStatus() {
            try {
                SharedPreferences p = getSharedPreferences(MAIL_PREFS, MODE_PRIVATE);
                org.json.JSONObject j = new org.json.JSONObject();
                j.put("from", p.getString(K_FROM, ""));
                j.put("hasPassword", !p.getString(K_PASS, "").isEmpty());
                return j.toString();
            } catch (Exception e) {
                return "{\"from\":\"\",\"hasPassword\":false}";
            }
        }

        @JavascriptInterface
        public void clearMail() {
            try {
                getSharedPreferences(MAIL_PREFS, MODE_PRIVATE).edit().clear().apply();
            } catch (Exception ignored) {
            }
        }

        /** Sends one email in the background and reports back to the page. */
        @JavascriptInterface
        public void sendMail(final String to, final String subject, final String body) {
            try {
                final SharedPreferences p = getSharedPreferences(MAIL_PREFS, MODE_PRIVATE);
                final String from = p.getString(K_FROM, "");
                final String pass = p.getString(K_PASS, "");
                Thread t = new Thread(new Runnable() {
                    @Override
                    public void run() {
                        final SmtpMail.Result r = SmtpMail.send(from, pass, to, subject, body);
                        final String payload;
                        try {
                            org.json.JSONObject j = new org.json.JSONObject();
                            j.put("ok", r.ok);
                            j.put("error", r.error);
                            j.put("authFailed", r.authFailed);
                            payload = j.toString();
                        } catch (Exception e) {
                            return;
                        }
                        runOnUiThread(new Runnable() {
                            @Override
                            public void run() {
                                try {
                                    web.evaluateJavascript(
                                            "window.__noorMailResult&&window.__noorMailResult(" + payload + ")", null);
                                } catch (Exception ignored) {
                                }
                            }
                        });
                    }
                });
                t.setDaemon(true);
                t.start();
            } catch (Exception ignored) {
            }
        }

        /**
         * v151: the page hands over the signed-in shop's own session so the phone can
         * keep watching for website orders after the app is closed. Only the shop
         * owner's own shop key and token are stored, in this app's private storage.
         */
        @JavascriptInterface
        public void orderWatch(String shop, String refresh, String apiKey) {
            try {
                if (shop == null || shop.trim().isEmpty()) return;
                if (refresh == null || refresh.trim().isEmpty()) return;
                SharedPreferences p = getSharedPreferences(OrderWatchService.PREFS, MODE_PRIVATE);
                p.edit()
                        .putString(OrderWatchService.K_SHOP, shop.trim())
                        .putString(OrderWatchService.K_REFRESH, refresh.trim())
                        .putString(OrderWatchService.K_APIKEY,
                                apiKey == null ? "" : apiKey.trim())
                        .apply();
                askNotificationsOnce();
                OrderWatchService.start(MainActivity.this);
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void save(String name, String mime, String base64) {
            /* v194: decoding a picture can fail or run out of memory. That must show as a
               failed save, never as a dead app. */
            byte[] bytes = null;
            try {
                bytes = Base64.decode(base64 == null ? "" : base64, Base64.DEFAULT);
            } catch (Throwable t) {
                bytes = null;
            }
            if (bytes == null) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this,
                        "Could not save that file", Toast.LENGTH_LONG).show());
                return;
            }
            saveBytes(name, mime, bytes);
        }

        /**
         * v144: hand a generated bill PDF to WhatsApp as a real file.
         * The page already builds the PDF and calls this; without it the page could
         * only open wa.me with text, which is why bills arrived as text only.
         */
        @JavascriptInterface
        public void shareFile(String name, String mime, String base64, String caption, String phone) {
            try {
                byte[] bytes = Base64.decode(base64 == null ? "" : base64, Base64.DEFAULT);
                String safe = (name == null || name.trim().isEmpty()) ? "bill.pdf" : name.trim();
                safe = safe.replaceAll("[^A-Za-z0-9._-]", "_");
                if (safe.length() == 0) safe = "bill.pdf";
                File dir = new File(getCacheDir(), "shared");
                if (!dir.exists() && !dir.mkdirs()) throw new Exception("no cache dir");
                File out = new File(dir, safe);
                try (FileOutputStream os = new FileOutputStream(out)) {
                    os.write(bytes);
                }
                String type = (mime == null || mime.trim().isEmpty()) ? "application/pdf" : mime.trim();
                Uri uri = FileProvider.getUriForFile(MainActivity.this,
                        getPackageName() + ".fileprovider", out);

                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType(type);
                send.putExtra(Intent.EXTRA_STREAM, uri);
                if (caption != null && !caption.isEmpty()) send.putExtra(Intent.EXTRA_TEXT, caption);
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

                /* v152: open THAT customer's chat with the bill already attached, so the
                   shop keeper only taps send. WhatsApp's jid field is undocumented but
                   has been stable for years; if it is ignored we still land on the share
                   flow, which never hangs. */
                String jid = waJid(phone);
                if (jid.isEmpty()) {
                    runOnUiThread(() -> Toast.makeText(MainActivity.this,
                            "No customer number on this bill - add the customer's number first.",
                            Toast.LENGTH_LONG).show());
                    return;
                }
                Intent direct = null;
                for (String pkg : new String[]{"com.whatsapp", "com.whatsapp.w4b"}) {
                    Intent wa = new Intent(send);
                    wa.setPackage(pkg);
                    wa.putExtra("jid", jid);
                    if (getPackageManager().resolveActivity(wa, 0) != null) {
                        direct = wa;
                        break;
                    }
                }
                final Intent go = (direct != null) ? direct : Intent.createChooser(send, "Send bill PDF");
                go.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                runOnUiThread(() -> {
                    try {
                        startActivity(go);
                    } catch (Exception e) {
                        Toast.makeText(MainActivity.this,
                                "Could not open WhatsApp for the bill", Toast.LENGTH_LONG).show();
                    }
                });
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this,
                        "Could not share the bill PDF", Toast.LENGTH_LONG).show());
            }
        }

        @JavascriptInterface
        public void print() {
            runOnUiThread(() -> {
                PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                String job = "AN-NOOR";
                pm.print(job, web.createPrintDocumentAdapter(job), new PrintAttributes.Builder().build());
            });
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE) {
            if (filePathCallback != null) {
                /* v177: take every picture the picker returned, not just the first. A
                   multi pick arrives as a ClipData holding one uri per picture; a single
                   pick arrives as plain data. */
                Uri[] uris = null;
                if (resultCode == RESULT_OK && data != null) {
                    android.content.ClipData cd = data.getClipData();
                    if (cd != null && cd.getItemCount() > 0) {
                        uris = new Uri[cd.getItemCount()];
                        for (int i = 0; i < cd.getItemCount(); i++) {
                            uris[i] = cd.getItemAt(i).getUri();
                        }
                    } else if (data.getData() != null) {
                        uris = new Uri[]{data.getData()};
                    }
                }
                filePathCallback.onReceiveValue(uris);
                filePathCallback = null;
                pendingChooser = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }
}
