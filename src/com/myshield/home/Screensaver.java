package com.myshield.home;

import android.graphics.Color;
import android.service.dreams.DreamService;
import android.view.Gravity;
import android.widget.FrameLayout;
import android.widget.TextClock;

/** Your photos and a clock, using the same slideshow settings as the home screen. */
public class Screensaver extends DreamService {
    private Slideshow slides;
    private TextClock clock;
    private int corner;

    private final Runnable wander = new Runnable() {
        public void run() {
            // move the clock now and then so it can't burn into the screen
            corner = (corner + 1) % 4;
            clock.setLayoutParams(place());
            clock.postDelayed(this, 60000);
        }
    };

    private FrameLayout.LayoutParams place() {
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(-2, -2,
                (corner < 2 ? Gravity.BOTTOM : Gravity.TOP) | (corner % 3 == 0 ? Gravity.LEFT : Gravity.RIGHT));
        int m = Math.round(48 * getResources().getDisplayMetrics().density);
        p.setMargins(m, m, m, m);
        return p;
    }

    @Override public void onAttachedToWindow() {
        super.onAttachedToWindow();
        setFullscreen(true);
        setInteractive(false);
        setScreenBright(false);
        slides = new Slideshow(this, new Library(this, new Runnable() { public void run() {} }));
        FrameLayout frame = new FrameLayout(this);
        frame.addView(slides);
        clock = new TextClock(this);
        clock.setTextSize(56);
        clock.setTextColor(Color.WHITE);
        clock.setShadowLayer(12, 0, 2, Color.BLACK);
        frame.addView(clock, place());
        setContentView(frame);
    }

    @Override public void onDreamingStarted() {
        slides.refresh(new int[]{0xFF000000, 0xFF0B1020});
        slides.start();
        clock.postDelayed(wander, 60000);
    }

    @Override public void onDreamingStopped() {
        slides.stop();
        clock.removeCallbacks(wander);
    }
}
