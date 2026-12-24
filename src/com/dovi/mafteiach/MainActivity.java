package com.dovi.mafteiach;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import android.view.KeyEvent;
import android.webkit.*;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.Scanner;

public class MainActivity extends Activity {
    static final String HOME = "https://www.mafteiach.app/";
    static final String[] BLOCKED = {"youtube.com", "youtu.be", "youtube-nocookie.com", "ytimg.com",
        "chabad.org", "ashreinu.app", "jem.tv", "jemedia.org", "sie.org"};
    WebView web;
    boolean menuOpen = false;

    static void hideBar(final android.app.Activity a) {
        android.view.Window w = a.getWindow();
        w.addFlags(android.view.WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS); w.getDecorView().setSystemUiVisibility(w.getDecorView().getSystemUiVisibility() | android.view.View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION); w.setNavigationBarColor(0); if (android.os.Build.VERSION.SDK_INT >= 29) w.setNavigationBarContrastEnforced(false);
        android.util.DisplayMetrics m = new android.util.DisplayMetrics();
        a.getWindowManager().getDefaultDisplay().getRealMetrics(m);
        w.setGravity(android.view.Gravity.TOP);
        w.setLayout(android.view.ViewGroup.LayoutParams.MATCH_PARENT, m.heightPixels + 30);
        final android.view.View root = a.findViewById(android.R.id.content);
        root.post(new Runnable() {
            public void run() {
                int id = a.getResources().getIdentifier("status_bar_height", "dimen", "android");
                int bar = id > 0 ? a.getResources().getDimensionPixelSize(id) : 0;
                int[] at = new int[2];
                root.getLocationOnScreen(at);
                root.setPadding(0, Math.max(0, bar - at[1]), 0, 30);
            }
        });
    }

    android.view.View splash;

    void showSplash() {
        int img = getResources().getIdentifier("splash", "drawable", getPackageName());
        int bg = getResources().getIdentifier("splash_background", "color", getPackageName());
        if (img == 0 || bg == 0) return;
        android.widget.FrameLayout f = new android.widget.FrameLayout(this);
        f.setBackgroundColor(getColor(bg));
        android.widget.ImageView i = new android.widget.ImageView(this);
        i.setImageResource(img);
        int size = (int) (240 * getResources().getDisplayMetrics().density);
        f.addView(i, new android.widget.FrameLayout.LayoutParams(size, size, android.view.Gravity.CENTER));
        splash = f;
        addContentView(f, new android.view.ViewGroup.LayoutParams(-1, -1));
        f.postDelayed(new Runnable() { public void run() { hideSplash(); } }, 10000);
    }

    void hideSplash() {
        if (splash == null) return;
        ((android.view.ViewGroup) splash.getParent()).removeView(splash);
        splash = null;
        web.requestFocus();
    }

    static boolean hostIs(String host, String domain) {
        return host != null && (host.equals(domain) || host.endsWith("." + domain));
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web); hideBar(this); showSplash();
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl(); if ("kfpdf".equals(u.getScheme())) { startActivity(new Intent(MainActivity.this, PdfActivity.class).putExtra("url", "https://drive.google.com/file/d/" + u.getLastPathSegment() + "/view")); return true; }
                String host = u.getHost();
                String path = u.getPath() == null ? "" : u.getPath().toLowerCase();
                boolean drive = hostIs(host, "drive.google.com") || hostIs(host, "docs.google.com");
                boolean pdf = path.endsWith(".pdf") && !blocked(host);
                if ((drive && PdfActivity.driveId(u) != null) || pdf) {
                    startActivity(new Intent(MainActivity.this, PdfActivity.class).putExtra("url", u.toString()));
                    return true;
                }
                if (hostIs(host, "mafteiach.app")) return false;
                return r.isForMainFrame() || blocked(host);
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                if (blocked(r.getUrl().getHost()))
                    return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
                return null;
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                String css = asset("androidCustomCSS.css") + "\n:focus{outline:3px solid #ffb300 !important}";
                js("(function(){var s=document.getElementById('mfcss');if(!s){s=document.createElement('style');"
                    + "s.id='mfcss';document.head.appendChild(s);}s.textContent=" + JSONObject.quote(css) + ";})()");
                js(asset("androidCustomJS.js")); hideSplash();
            }
        });
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
        SharedPreferences p = getPreferences(MODE_PRIVATE);
        if (!p.getBoolean("helped", false)) {
            new AlertDialog.Builder(this).setTitle("Keys")
                .setMessage("Right soft key: menu\nLeft soft key: search\n* zoom in\n# zoom out\nBack: close menu / go back\n\nIn a PDF: arrows scroll and turn pages.")
                .setPositiveButton("OK", null).show();
            p.edit().putBoolean("helped", true).apply();
        }
    }

    static boolean blocked(String host) {
        for (String d : BLOCKED) if (hostIs(host, d)) return true;
        return false;
    }

    String asset(String name) {
        try (InputStream in = getAssets().open(name); Scanner sc = new Scanner(in, "UTF-8")) {
            return sc.useDelimiter("\\A").hasNext() ? sc.next() : "";
        } catch (Exception e) {
            return "";
        }
    }

    void js(String code) {
        web.evaluateJavascript(code, null);
    }

    void toggleMenu() {
        js("(function(){var e=document.querySelector('.navbar-toggler,.hamburger,[class*=menu-toggle],[class*=hamburger],[aria-label*=menu i],button[class*=menu]');if(e)e.click();})()");
        menuOpen = !menuOpen;
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        boolean down = e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0;
        if (e.getAction() == KeyEvent.ACTION_DOWN) Log.d("MFKEY", "key " + k);
        switch (k) {
            case KeyEvent.KEYCODE_SOFT_RIGHT:
                if (down) toggleMenu();
                return true;
            case KeyEvent.KEYCODE_SOFT_LEFT:
            case KeyEvent.KEYCODE_MENU:
                if (down) {
                    web.requestFocus();
                    js("(function(){var e=document.querySelector('input[type=search],input[placeholder*=earch i],input[type=text]');if(e){e.focus();e.scrollIntoView();}})()");
                }
                return true;
            case KeyEvent.KEYCODE_STAR:
                if (down) web.zoomIn();
                return true;
            case KeyEvent.KEYCODE_POUND:
                if (down) web.zoomOut();
                return true;
        }
        return super.dispatchKeyEvent(e);
    }

    @Override
    public void onBackPressed() { web.evaluateJavascript("!!(window.__kfBack && window.__kfBack())", new ValueCallback<String>() { public void onReceiveValue(String v) { if (!"true".equals(v)) normalBack(); } }); } void normalBack() {
        if (menuOpen) toggleMenu();
        else if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }
}