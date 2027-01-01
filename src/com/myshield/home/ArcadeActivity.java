package com.myshield.home;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.os.Bundle;
import android.util.Base64;
import android.view.*;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.*;

/**
 * Runs a bundled game that shares one controller layout. The remote, gamepads and phones all
 * arrive in the page as input(id, control, value).
 */
public class ArcadeActivity extends Activity {
    private static final int MAX_PHONES = 4;
    private static final String[] CONTROLS = {"x", "y", "a", "b", "l", "r", "start"};

    private WebView web;
    private PhoneServer server;
    private final Map<PhoneServer.Phone, String> phones = new HashMap<PhoneServer.Phone, String>();
    private final Map<String, Float> last = new HashMap<String, Float>();
    private int joined;
    private boolean kid;  // the kids' games: they talk, and Back must be held to leave
    private Voice voice;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        setContentView(web);
        String game = getIntent().getStringExtra("game");
        if (game == null) game = "drift";
        kid = game.equals("elsie") || game.equals("eleanor") || game.equals("blocks") || game.equals("pepper") || game.equals("demons") || game.equals("freezing");
        if (kid) {
            voice = new Voice(this);
            voice.quit = new Runnable() {
                public void run() {
                    runOnUiThread(new Runnable() {
                        public void run() { finish(); }
                    });
                }
            };
            web.addJavascriptInterface(voice, "TV");
        }

        server = new PhoneServer(new PhoneServer.Handler() {
            public PhoneServer.Reply handle(boolean post, String path, Map<String, String> q, byte[] body) {
                if (post || !path.equals("/")) return PhoneServer.Reply.text(404, "Not found");
                try {
                    return new PhoneServer.Reply(200, "text/html; charset=utf-8", asset("pad.html"));
                } catch (IOException e) {
                    return PhoneServer.Reply.text(500, "Something went wrong on the TV.");
                }
            }
        });
        server.live = new PhoneServer.Live() {
            public void opened(PhoneServer.Phone p) { join(p); }
            public void message(PhoneServer.Phone p, String text) { phoneInput(p, text); }
            public void closed(PhoneServer.Phone p) { leave(p); }
        };
        final String url = server.start();
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String page) {
                if (url == null) return;
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                MainActivity.qr(url).compress(Bitmap.CompressFormat.PNG, 100, out);
                js("invite('data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP) + "','" + url + "')");
            }
        });
        web.loadUrl(WebActivity.GAMES + game + ".html");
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

    /** Sends a control to the game, only when it changes. */
    private synchronized void send(String id, String control, float value) {
        Float before = last.put(id + control, value);
        if (before != null ? before == value : value == 0) return;
        js("input('" + id + "','" + control + "'," + value + ")");
    }

    private synchronized void join(PhoneServer.Phone p) {
        if (phones.size() >= MAX_PHONES) {
            p.send("full");
            return;
        }
        phones.put(p, "ph" + (++joined));
        p.send("you " + joined);
    }

    private synchronized void leave(PhoneServer.Phone p) {
        String id = phones.remove(p);
        if (id == null) return;
        for (String c : CONTROLS) last.remove(id + c);
        js("leave('" + id + "')");
    }

    /** "s x y a b l r start": everything the phone is holding right now. */
    private synchronized void phoneInput(PhoneServer.Phone p, String text) {
        String id = phones.get(p);
        String[] w = text.split(" ");
        if (id == null || w.length != 8 || !w[0].equals("s")) return;
        try {
            for (int i = 0; i < CONTROLS.length; i++) {
                float v = Float.parseFloat(w[i + 1]);
                if (!Float.isNaN(v)) send(id, CONTROLS[i], Math.max(-1, Math.min(1, v)));
            }
        } catch (NumberFormatException ignored) {
            // skip a garbled message
        }
    }

    private static boolean isPad(InputEvent e) {
        return (e.getSource() & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD
                || (e.getSource() & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK;
    }

    private static String idOf(InputEvent e) {
        InputDevice d = e.getDevice();
        boolean gamepad = d != null && (d.getSources() & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD;
        return gamepad ? "g" + e.getDeviceId() : "remote";
    }

    // dispatch, not onGenericMotionEvent: the WebView swallows stick movements before the activity sees them
    @Override public boolean dispatchGenericMotionEvent(MotionEvent e) {
        if (!isPad(e) || e.getAction() != MotionEvent.ACTION_MOVE) return super.dispatchGenericMotionEvent(e);
        String id = idOf(e);
        send(id, "x", stick(e.getAxisValue(MotionEvent.AXIS_X), e.getAxisValue(MotionEvent.AXIS_HAT_X)));
        send(id, "y", stick(e.getAxisValue(MotionEvent.AXIS_Y), e.getAxisValue(MotionEvent.AXIS_HAT_Y)));
        // the right trigger works as an accelerator too
        float trigger = Math.max(e.getAxisValue(MotionEvent.AXIS_RTRIGGER), e.getAxisValue(MotionEvent.AXIS_GAS));
        send(id, "gas", trigger > 0.3f ? 1 : 0);
        send(id, "cx", stick(e.getAxisValue(MotionEvent.AXIS_Z), 0));  // right stick turns the view
        send(id, "cy", stick(e.getAxisValue(MotionEvent.AXIS_RZ), 0));  // and its up and down, for aiming
        return true;
    }

    private static float stick(float analog, float hat) {
        float v = Math.abs(hat) > 0.5f ? hat : Math.abs(analog) > 0.15f ? analog : 0;
        return Math.round(v * 20) / 20f;
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int code = e.getKeyCode();
        boolean down = e.getAction() == KeyEvent.ACTION_DOWN;
        if (code == KeyEvent.KEYCODE_BACK) {
            if (kid && down && e.getRepeatCount() > 0) finish();  // held: a grown-up wants out
            if (!down) {
                web.evaluateJavascript("back()", new ValueCallback<String>() {
                    public void onReceiveValue(String v) {
                        if (!"\"stay\"".equals(v)) finish();
                    }
                });
            }
            return true;
        }
        String id = idOf(e), control = null;
        float value = 1;
        switch (code) {
            case KeyEvent.KEYCODE_DPAD_LEFT: control = "x"; value = -1; break;
            case KeyEvent.KEYCODE_DPAD_RIGHT: control = "x"; break;
            case KeyEvent.KEYCODE_DPAD_UP: control = "y"; value = -1; break;
            case KeyEvent.KEYCODE_DPAD_DOWN: control = "y"; break;
            case KeyEvent.KEYCODE_DPAD_CENTER: case KeyEvent.KEYCODE_ENTER: case KeyEvent.KEYCODE_BUTTON_A: control = "a"; break;
            case KeyEvent.KEYCODE_BUTTON_X: control = "demons".equals(getIntent().getStringExtra("game")) ? "swing" : "b"; break;
            case KeyEvent.KEYCODE_BUTTON_B:
            case KeyEvent.KEYCODE_MEDIA_REWIND: case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD: control = "b"; break;
            case KeyEvent.KEYCODE_BUTTON_Y: control = "hop"; break;
            case KeyEvent.KEYCODE_BUTTON_L1: control = "l"; break;
            case KeyEvent.KEYCODE_BUTTON_R1: control = "r"; break;
            case KeyEvent.KEYCODE_BUTTON_START: case KeyEvent.KEYCODE_MENU:
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: control = "start"; break;
            default: return super.dispatchKeyEvent(e);
        }
        if (e.getRepeatCount() == 0) send(id, control, down ? value : 0);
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
        js("thaw()");
    }

    @Override protected void onStop() {
        super.onStop();
        finish();  // Home closes the game so nothing keeps playing
    }

    @Override protected void onDestroy() {
        server.stop();
        if (voice != null) voice.stop();
        web.destroy();
        super.onDestroy();
    }
}
