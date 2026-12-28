package com.myshield.home;

import android.app.Activity;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Map;

/** Two phones join as controllers and the TV shows how quickly they respond. */
public class LagActivity extends Activity {
    private WebView web;
    private PhoneServer server;
    private final PhoneServer.Phone[] players = new PhoneServer.Phone[2];

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0B1020);
        web.getSettings().setJavaScriptEnabled(true);
        setContentView(web);
    }

    @Override protected void onStart() {
        super.onStart();
        server = new PhoneServer(new PhoneServer.Handler() {
            public PhoneServer.Reply handle(boolean post, String path, Map<String, String> q, byte[] body) {
                if (post || !path.equals("/")) return PhoneServer.Reply.text(404, "Not found");
                try {
                    return new PhoneServer.Reply(200, "text/html; charset=utf-8", asset("controller.html"));
                } catch (IOException e) {
                    return PhoneServer.Reply.text(500, "Something went wrong on the TV.");
                }
            }
        });
        server.live = new PhoneServer.Live() {
            public void opened(PhoneServer.Phone p) { join(p); }
            public void message(PhoneServer.Phone p, String text) { input(p, text); }
            public void closed(PhoneServer.Phone p) { leave(p); }
        };
        final String url = server.start();
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String page) {
                if (url == null) js("noNetwork()");
                else js("invite('" + picture(url) + "','" + url + "')");
            }
        });
        web.loadUrl(WebActivity.GAMES + "lag.html");
    }

    @Override protected void onStop() {
        server.stop();
        super.onStop();
        finish();
    }

    @Override protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    private String picture(String url) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        MainActivity.qr(url).compress(Bitmap.CompressFormat.PNG, 100, out);
        return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
    }

    private byte[] asset(String name) throws IOException {
        InputStream in = getAssets().open(name);
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            return out.toByteArray();
        } finally {
            in.close();
        }
    }

    private void js(final String code) {
        runOnUiThread(new Runnable() {
            public void run() {
                if (!isDestroyed()) web.evaluateJavascript(code, null);
            }
        });
    }

    private synchronized int number(PhoneServer.Phone p) {
        return p == players[0] ? 0 : p == players[1] ? 1 : -1;
    }

    private synchronized void join(PhoneServer.Phone p) {
        for (int i = 0; i < players.length; i++) {
            if (players[i] == null) {
                players[i] = p;
                p.send("you " + (i + 1));
                js("join(" + i + ",true)");
                return;
            }
        }
        p.send("full");
    }

    private synchronized void leave(PhoneServer.Phone p) {
        int i = number(p);
        if (i < 0) return;
        players[i] = null;
        js("join(" + i + ",false)");
    }

    /** "m x y" move, "b" button, "p id" ping, "r ms" the delay the phone measured. */
    private void input(final PhoneServer.Phone p, String text) {
        final int i = number(p);
        if (i < 0) return;
        String[] w = text.split(" ");
        try {
            if (w[0].equals("m")) {
                js("move(" + i + "," + unit(w[1]) + "," + unit(w[2]) + ")");
            } else if (w[0].equals("b")) {
                js("press(" + i + ")");
            } else if (w[0].equals("r")) {
                js("delay(" + i + "," + Math.max(0, Math.min(9999, Integer.parseInt(w[1]))) + ")");
            } else if (w[0].equals("p")) {
                // answer only after the TV's page has had a turn, so the number includes the TV's work
                final int id = Integer.parseInt(w[1]);
                runOnUiThread(new Runnable() {
                    public void run() {
                        if (isDestroyed()) return;
                        web.evaluateJavascript("0", new ValueCallback<String>() {
                            public void onReceiveValue(String v) { p.send("o " + id); }
                        });
                    }
                });
            }
        } catch (RuntimeException ignored) {
            // skip a garbled message
        }
    }

    private static float unit(String s) {
        float v = Float.parseFloat(s);
        return Float.isNaN(v) ? 0 : Math.max(-1, Math.min(1, v));
    }
}
