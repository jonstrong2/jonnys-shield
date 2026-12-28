package com.myshield.home;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.KeyEvent;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.Toast;
import java.util.Locale;

/** Full screen page: your web apps, the built-in games and the YouTube player. */
public class WebActivity extends Activity {
    static final String GAMES = "file:///android_asset/games/";
    private WebView web;
    private String mode;  // "web", "game" or "player"
    private boolean kid;  // the little ones' game: Back must be held, so a stray press doesn't leave
    private TextToSpeech voice;
    private volatile boolean voiceReady;
    private volatile String waiting;

    /** What the counting game calls to talk. */
    public class Voice {
        @JavascriptInterface public void say(String text) {
            if (voiceReady) voice.speak(text, TextToSpeech.QUEUE_FLUSH, null);
            else waiting = text;
        }
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        mode = getIntent().getStringExtra("mode");
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccess(false);  // bundled assets still load
        web.setWebChromeClient(new WebChromeClient());
        String url = getIntent().getStringExtra("url");
        kid = "game".equals(mode) && (GAMES + "buddies.html").equals(url);
        if (kid) {  // only our own bundled page gets the voice
            voice = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
                public void onInit(int status) {
                    if (status != TextToSpeech.SUCCESS) return;
                    voice.setLanguage(Locale.US);
                    voice.setSpeechRate(0.9f);
                    voiceReady = true;
                    if (waiting != null) voice.speak(waiting, TextToSpeech.QUEUE_FLUSH, null);
                }
            });
            web.addJavascriptInterface(new Voice(), "TV");
        }
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return !url.startsWith("https://");  // stay on ordinary web pages
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) Toast.makeText(WebActivity.this, "Couldn't load the page", Toast.LENGTH_LONG).show();
            }
        });
        setContentView(web);
        if ("player".equals(mode)) {
            // YouTube wants an app's player to identify itself with an https referrer
            web.loadDataWithBaseURL("https://" + getPackageName() + "/", player(), "text/html", "utf-8", null);
        } else {
            web.loadUrl(getIntent().getStringExtra("url"));
        }
        web.requestFocus();
    }

    private String player() {
        String id = getIntent().getStringExtra("id");
        if (id == null || !id.matches("[A-Za-z0-9_-]+")) id = "";
        boolean list = getIntent().getBooleanExtra("list", false);
        return "<!doctype html><meta name=viewport content='width=device-width,initial-scale=1'>"
             + "<style>html,body,#p{margin:0;width:100%;height:100%;background:#000;overflow:hidden}</style><div id=p></div>"
             + "<script src='https://www.youtube.com/iframe_api'></script><script>var p,ok=false;"
             + "function onYouTubeIframeAPIReady(){p=new YT.Player('p',{width:'100%',height:'100%',"
             + (list ? "" : "videoId:'" + id + "',")
             + "playerVars:{autoplay:1,rel:0,origin:'https://" + getPackageName() + "'"
             + (list ? ",listType:'playlist',list:'" + id + "'" : "")
             + "},events:{onReady:function(){ok=true;p.playVideo()},onError:function(){document.title='error';"
             + "document.body.innerHTML='<p style=\"color:#fff;font:24px sans-serif;text-align:center;margin-top:40vh\">"
             + "This one can\\'t play here. Press Back, hold select on its tile and choose Open in YouTube.</p>'}}})}"
             + "function key(k){if(!ok)return;if(k=='ok'){p.getPlayerState()==1?p.pauseVideo():p.playVideo()}"
             + "if(k=='left')p.seekTo(p.getCurrentTime()-10,true);if(k=='right')p.seekTo(p.getCurrentTime()+10,true);"
             + "if(k=='next')p.nextVideo();if(k=='prev')p.previousVideo()}</script>";
    }

    private static String name(int code) {
        switch (code) {
            case KeyEvent.KEYCODE_DPAD_UP: return "up";
            case KeyEvent.KEYCODE_DPAD_DOWN: return "down";
            case KeyEvent.KEYCODE_DPAD_LEFT: case KeyEvent.KEYCODE_MEDIA_REWIND: return "left";
            case KeyEvent.KEYCODE_DPAD_RIGHT: case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD: return "right";
            case KeyEvent.KEYCODE_DPAD_CENTER: case KeyEvent.KEYCODE_ENTER: case KeyEvent.KEYCODE_BUTTON_A:
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: return "ok";
            case KeyEvent.KEYCODE_MEDIA_NEXT: return "next";
            case KeyEvent.KEYCODE_MEDIA_PREVIOUS: return "prev";
            default: return null;
        }
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int code = e.getKeyCode();
        if (code == KeyEvent.KEYCODE_BACK) {
            if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() > 0) finish();  // hold to leave
            if (e.getAction() == KeyEvent.ACTION_UP && !kid) {
                if ("web".equals(mode) && web.canGoBack()) web.goBack(); else finish();
            }
            return true;
        }
        String k = name(code);
        if (k != null && !"web".equals(mode)) {
            // up and down in the player also change track, since the Shield remote has no next button
            if ("player".equals(mode) && k.equals("up")) k = "next";
            if ("player".equals(mode) && k.equals("down")) k = "prev";
            if (e.getAction() == KeyEvent.ACTION_DOWN && (e.getRepeatCount() == 0 || "game".equals(mode))) {
                web.evaluateJavascript("window.key&&key('" + k + "'," + e.getRepeatCount() + ")", null);
            }
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    @Override protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override protected void onStop() {
        super.onStop();
        finish();  // pressing Home closes the page so nothing keeps playing
    }

    @Override protected void onDestroy() {
        if (voice != null) voice.shutdown();
        web.destroy();
        super.onDestroy();
    }
}
