package com.annoor.service;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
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

import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/** Hosts the AN-NOOR offline web app (assets/index.html) full screen. */
public class MainActivity extends Activity {
    private static final String HOST = "hale-thought-sk4jk.firebaseapp.com";
    /* v129: the page is served from the APK by WebViewAssetLoader under HOST. The URL carries the
       build number so a new APK can never be handed a cached copy of the previous page, and the
       host string is untouched on purpose: that origin holds the shop data in local storage. */
    private static final String START_PATH = "/assets/index.html";
    private static final int REQ_FILE = 4711;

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
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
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
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = cb;
                try {
                    startActivityForResult(params.createIntent(), REQ_FILE);
                } catch (ActivityNotFoundException e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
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

        int buildNo = 0;
        try { buildNo = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception ignored) {}
        final String startUrl = "https://" + HOST + START_PATH + "?v=" + buildNo;
        boolean restored = false;
        if (savedInstanceState != null) {
            web.restoreState(savedInstanceState);
            String cur = web.getUrl();
            restored = cur != null && cur.equals(startUrl);
        }
        if (!restored) web.loadUrl(startUrl);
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

    private class Bridge {
        @JavascriptInterface
        public void save(String name, String mime, String base64) {
            saveBytes(name, mime, Base64.decode(base64, Base64.DEFAULT));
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
                filePathCallback.onReceiveValue(
                        WebChromeClient.FileChooserParams.parseResult(resultCode, data));
                filePathCallback = null;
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
