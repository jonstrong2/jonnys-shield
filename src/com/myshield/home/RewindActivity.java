package com.myshield.home;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.os.Bundle;
import android.util.Base64;
import android.view.KeyEvent;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.*;

/** "Be Kind, Rewind": the page on the TV runs the game; this passes messages to and from the phones. */
public class RewindActivity extends Activity {
    // a web address, not a file one: YouTube's player will not run from a file
    private static final String HOME = "https://appassets.androidplatform.net/";

    private WebView web;
    private PhoneServer server;
    private Voice voice;
    private final Map<String, PhoneServer.Phone> phones = Collections.synchronizedMap(new HashMap<String, PhoneServer.Phone>());
    private final Map<PhoneServer.Phone, String> ids = Collections.synchronizedMap(new HashMap<PhoneServer.Phone, String>());
    private int joined;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        setContentView(web);
        voice = new Voice(this, 1.1f, 1.08f);
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface public void send(String id, String text) {
                PhoneServer.Phone p = phones.get(id);
                if (p != null) p.send(text);
            }
            @JavascriptInterface public void say(String text) { voice.say(text); }
            @JavascriptInterface public void quit() {
                runOnUiThread(new Runnable() {
                    public void run() { finish(); }
                });
            }
        }, "TVB");

        server = new PhoneServer(new PhoneServer.Handler() {
            public PhoneServer.Reply handle(boolean post, String path, Map<String, String> q, byte[] body) {
                if (post || !path.equals("/")) return PhoneServer.Reply.text(404, "Not found");
                try {
                    return new PhoneServer.Reply(200, "text/html; charset=utf-8", asset("games/rewind/phone.html"));
                } catch (IOException e) {
                    return PhoneServer.Reply.text(500, "Something went wrong on the TV.");
                }
            }
        });
        server.live = new PhoneServer.Live() {
            public void opened(PhoneServer.Phone p) {
                String id = "c" + (++joined);
                ids.put(p, id);
                phones.put(id, p);
            }
            public void message(PhoneServer.Phone p, String text) {
                String id = ids.get(p);
                if (text.equals("hb")) p.send("hb");  // so the phone can tell the line is still good
                else if (id != null && text.length() < 100) js("ph('" + id + "'," + JSONObject.quote(text) + ")");
            }
            public void closed(PhoneServer.Phone p) {
                String id = ids.remove(p);
                if (id == null) return;
                phones.remove(id);
                js("phGone('" + id + "')");
            }
        };
        final String url = server.start();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (!u.startsWith(HOME)) return null;
                String path = u.substring(HOME.length());
                try {
                    String type = path.endsWith(".js") ? "text/javascript" : path.endsWith(".ttf") ? "font/ttf" : "text/html";
                    return new WebResourceResponse(type, "utf-8", getAssets().open(path));
                } catch (IOException e) {
                    return new WebResourceResponse("text/plain", "utf-8", null);
                }
            }
            @Override public void onPageFinished(WebView v, String page) {
                if (url == null || !page.startsWith(HOME)) return;
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                MainActivity.qr(url).compress(Bitmap.CompressFormat.PNG, 100, out);
                js("invite('data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP) + "','" + url + "')");
            }
        });
        web.loadUrl(HOME + "games/rewind/tv.html");
        web.requestFocus();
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

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        String k;
        switch (e.getKeyCode()) {
            case KeyEvent.KEYCODE_BACK: k = "back"; break;
            case KeyEvent.KEYCODE_DPAD_CENTER: case KeyEvent.KEYCODE_ENTER: case KeyEvent.KEYCODE_BUTTON_A: k = "a"; break;
            case KeyEvent.KEYCODE_DPAD_UP: k = "up"; break;
            // unused, but left to the page they would scroll it
            case KeyEvent.KEYCODE_DPAD_DOWN: case KeyEvent.KEYCODE_DPAD_LEFT: case KeyEvent.KEYCODE_DPAD_RIGHT: k = "none"; break;
            case KeyEvent.KEYCODE_BUTTON_START: case KeyEvent.KEYCODE_MENU:
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: k = "start"; break;
            default: return super.dispatchKeyEvent(e);
        }
        if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) js("key('" + k + "')");
        return true;
    }

    @Override protected void onPause() {
        js("freeze()");
        web.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override protected void onStop() {
        super.onStop();
        finish();
    }

    @Override protected void onDestroy() {
        server.stop();
        voice.stop();
        web.destroy();
        super.onDestroy();
    }
}
