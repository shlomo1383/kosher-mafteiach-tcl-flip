package com.dovi.mafteiach;

import android.app.Activity;
import android.graphics.*;
import android.graphics.pdf.PdfRenderer;
import android.net.Uri;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.view.KeyEvent;
import android.widget.ImageView;
import android.widget.Toast;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;

public class PdfActivity extends Activity {
    ImageView view;
    PdfRenderer pdf;
    int page = 0, x = 0, y = 0;
    float zoom = 1f;
    Bitmap bmp;

    static String driveId(Uri u) {
        java.util.List<String> p = u.getPathSegments();
        int i = p.indexOf("d");
        if (i >= 0 && i + 1 < p.size()) return p.get(i + 1);
        return u.isHierarchical() ? u.getQueryParameter("id") : null;
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        view = new ImageView(this);
        view.setScaleType(ImageView.ScaleType.MATRIX);
        view.setBackgroundColor(Color.WHITE);
        setContentView(view); MainActivity.hideBar(this);
        Toast.makeText(this, "Downloading...", Toast.LENGTH_SHORT).show();
        final Uri u = Uri.parse(getIntent().getStringExtra("url"));
        new Thread() {
            public void run() {
                try {
                    String id = u.getHost().endsWith("google.com") ? driveId(u) : null;
                    String link = id == null ? u.toString()
                        : "https://drive.usercontent.google.com/download?export=download&confirm=t&id=" + Uri.encode(id);
                    HttpURLConnection c = (HttpURLConnection) new URL(link).openConnection();
                    c.setConnectTimeout(20000);
                    c.setReadTimeout(30000);
                    final File f = new File(getCacheDir(), "view.pdf");
                    try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(f)) {
                        byte[] b = new byte[16384];
                        for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
                    }
                    runOnUiThread(new Runnable() { public void run() { open(f); } });
                } catch (Exception e) {
                    fail(e.getMessage());
                }
            }
        }.start();
    }

    void fail(final String why) {
        runOnUiThread(new Runnable() {
            public void run() {
                Toast.makeText(PdfActivity.this, "Could not open file: " + why, Toast.LENGTH_LONG).show();
                finish();
            }
        });
    }

    void open(File f) {
        if (isFinishing() || isDestroyed()) return;
        try {
            pdf = new PdfRenderer(ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY));
            render(false);
        } catch (Exception e) {
            fail("not a PDF, or it is not shared publicly");
        }
    }

    void render(boolean atBottom) {
        PdfRenderer.Page p = pdf.openPage(page);
        int w = (int) (getResources().getDisplayMetrics().widthPixels * zoom);
        int h = w * p.getHeight() / p.getWidth();
        bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        bmp.eraseColor(Color.WHITE);
        p.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
        p.close();
        view.setImageBitmap(bmp);
        x = Math.max(0, w - view.getWidth());
        y = atBottom ? Math.max(0, h - view.getHeight()) : 0;
        move();
        setTitle((page + 1) + "/" + pdf.getPageCount());
    }

    void move() {
        x = Math.max(0, Math.min(x, bmp.getWidth() - view.getWidth()));
        y = Math.max(0, Math.min(y, bmp.getHeight() - view.getHeight()));
        Matrix m = new Matrix();
        m.setTranslate(-x, -y);
        view.setImageMatrix(m);
    }

    void turn(int by) {
        int n = page + by;
        if (n < 0 || n >= pdf.getPageCount()) return;
        page = n;
        render(by < 0);
        Toast.makeText(this, (page + 1) + " / " + pdf.getPageCount(), Toast.LENGTH_SHORT).show();
    }

    @Override
    public boolean onKeyDown(int k, KeyEvent e) {
        if (pdf == null) return super.onKeyDown(k, e);
        int step = view.getHeight() / 3;
        switch (k) {
            case KeyEvent.KEYCODE_DPAD_DOWN:
                if (y >= bmp.getHeight() - view.getHeight()) turn(1); else { y += step; move(); }
                return true;
            case KeyEvent.KEYCODE_DPAD_UP:
                if (y <= 0) turn(-1); else { y -= step; move(); }
                return true;
            case KeyEvent.KEYCODE_DPAD_LEFT:
                if (zoom <= 1f) turn(1); else { x -= step; move(); }
                return true;
            case KeyEvent.KEYCODE_DPAD_RIGHT:
                if (zoom <= 1f) turn(-1); else { x += step; move(); }
                return true;
            case KeyEvent.KEYCODE_STAR:
                if (zoom < 3f) { zoom += 0.25f; render(false); }
                return true;
            case KeyEvent.KEYCODE_POUND:
                if (zoom > 1f) { zoom -= 0.25f; render(false); }
                return true;
        }
        return super.onKeyDown(k, e);
    }
}