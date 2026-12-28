package com.myshield.home;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.view.accessibility.AccessibilityEvent;

/** Jumps back to this menu when the stock home screen comes to the front. */
public class HomeWatcher extends AccessibilityService {
    static HomeWatcher running;

    @Override protected void onServiceConnected() {
        running = this;
        Remote.start(this);
    }

    @Override public boolean onUnbind(Intent i) {
        running = null;
        return false;
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) {
        if (getSharedPreferences("look", MODE_PRIVATE).getBoolean("takeover", true)) {
            startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        }
    }
    @Override public void onInterrupt() {}
}
