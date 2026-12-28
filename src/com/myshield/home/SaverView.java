package com.myshield.home;

import android.content.Context;
import android.graphics.Color;
import android.view.Gravity;
import android.widget.FrameLayout;
import android.widget.TextClock;

/** What the screensaver shows. Also used for the preview. */
class SaverView extends FrameLayout {
    private final Slideshow slides;
    private final TextClock clock;
    private int corner;

    private final Runnable wander = new Runnable() {
        public void run() {
            // move the clock now and then so it can't burn into the screen
            corner = (corner + 1) % 4;
            clock.setLayoutParams(place());
            postDelayed(this, 60000);
        }
    };

    SaverView(Context c) {
        super(c);
        Library library = new Library(c, new Runnable() { public void run() {} });
        slides = new Slideshow(c, library, true);
        addView(slides);
        clock = new TextClock(c);
        clock.setTextSize(56);
        clock.setTextColor(Color.WHITE);
        clock.setShadowLayer(12, 0, 2, Color.BLACK);
        clock.setVisibility(library.saverClock() ? VISIBLE : GONE);
        addView(clock, place());
    }

    private FrameLayout.LayoutParams place() {
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(-2, -2,
                (corner < 2 ? Gravity.BOTTOM : Gravity.TOP) | (corner % 3 == 0 ? Gravity.LEFT : Gravity.RIGHT));
        int m = Math.round(48 * getResources().getDisplayMetrics().density);
        p.setMargins(m, m, m, m);
        return p;
    }

    @Override protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        slides.refresh(new int[]{0xFF000000, 0xFF0B1020});
        slides.start();
        postDelayed(wander, 60000);
    }

    @Override protected void onDetachedFromWindow() {
        slides.stop();
        removeCallbacks(wander);
        super.onDetachedFromWindow();
    }
}
