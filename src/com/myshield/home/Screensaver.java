package com.myshield.home;

import android.service.dreams.DreamService;

public class Screensaver extends DreamService {
    @Override public void onAttachedToWindow() {
        super.onAttachedToWindow();
        setFullscreen(true);
        setInteractive(false);
        setScreenBright(false);
        setContentView(new SaverView(this));
    }
}
