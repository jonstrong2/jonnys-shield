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

    Runnable quit;  // what "Quit game" in a pause menu does

    Voice(Context c) { this(c, 1.35f, 0.95f); }

    Voice(Context c, final float pitch, final float rate) {
        tts = new TextToSpeech(c.getApplicationContext(), new TextToSpeech.OnInitListener() {
            public void onInit(int status) {
                if (status != TextToSpeech.SUCCESS) return;
                tts.setLanguage(Locale.US);
                tts.setPitch(pitch);
                tts.setSpeechRate(rate);
                ready = true;
                if (waiting != null) say(waiting);
            }
        });
    }

    @JavascriptInterface public void say(String text) {
        if (ready) tts.speak(text, TextToSpeech.QUEUE_FLUSH, null);
        else waiting = text;
    }

    @JavascriptInterface public void quit() {
        if (quit != null) quit.run();
    }

    void stop() {
        tts.stop();
        tts.shutdown();
    }
}
