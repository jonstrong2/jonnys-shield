package com.myshield.home;

import android.content.Context;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import java.util.Locale;

/** A bright, cheery voice for the little ones' games. The page calls TV.say(...). */
public class Voice {
    private TextToSpeech tts;
    private volatile boolean ready;
    private volatile String waiting;

    Voice(Context c) {
        tts = new TextToSpeech(c.getApplicationContext(), new TextToSpeech.OnInitListener() {
            public void onInit(int status) {
                if (status != TextToSpeech.SUCCESS) return;
                tts.setLanguage(Locale.US);
                tts.setPitch(1.35f);
                tts.setSpeechRate(0.95f);
                ready = true;
                if (waiting != null) say(waiting);
            }
        });
    }

    @JavascriptInterface public void say(String text) {
        if (ready) tts.speak(text, TextToSpeech.QUEUE_FLUSH, null);
        else waiting = text;
    }

    void stop() {
        tts.stop();
        tts.shutdown();
    }
}
