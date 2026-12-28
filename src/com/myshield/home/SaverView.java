package com.myshield.home;

import android.content.Context;
import android.graphics.Color;
import android.view.Gravity;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.TextClock;

/** What the screensaver shows. Also used for the preview. */
class SaverView extends FrameLayout {
    private final Slideshow slides;
    private final TextClock clock;
    private final ImageView code;  // scan to use your phone as the remote; null if off
    private int corner;

    private final Runnable wander = new Runnable() {
        public void run() {
            // keep things moving so nothing can burn into the screen
            corner = (corner + 1) % 4;
            clock.setLayoutParams(place(corner));
            if (code != null) code.setLayoutParams(codePlace());
            postDelayed(this, 30000);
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
        addView(clock, place(corner));
        String url = library.saverCode() ? Remote.start(c) : null;
        if (url == null) {
            code = null;
        } else {
            code = new ImageView(c);
            code.setImageBitmap(MainActivity.qr(url + "&find=1"));  // scanning rings a lost remote
            code.setAlpha(0.85f);
            addView(code, codePlace());
        }
    }

    /** Opposite the clock. About a tenth of the screen's height: an emergency spare, scanned from close up. */
    private FrameLayout.LayoutParams codePlace() {
        FrameLayout.LayoutParams p = place((corner + 2) % 4);
        p.width = p.height = Math.round(54 * getResources().getDisplayMetrics().density);
        return p;
    }

    private FrameLayout.LayoutParams place(int corner) {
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
        postDelayed(wander, 30000);
    }

    @Override protected void onDetachedFromWindow() {
        slides.stop();
        removeCallbacks(wander);
        super.onDetachedFromWindow();
    }
}
