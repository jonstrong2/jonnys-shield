package com.myshield.home;

import android.app.Activity;
import android.app.Dialog;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.text.TextUtils;
import android.view.*;
import android.widget.*;

/** The slide-in menu used for every setting and popup. */
class Panel {
    /** A setting. step gets 0 for select, -1 for left and 1 for right. */
    interface Option {
        String value();
        void step(int direction);
    }

    final Dialog dialog;
    private final Activity activity;
    private final LinearLayout list;
    private final int accent;
    private View first;

    Panel(Activity a, String title, int accent) {
        activity = a;
        this.accent = accent;
        dialog = new Dialog(a, android.R.style.Theme_Translucent_NoTitleBar_Fullscreen);
        FrameLayout screen = new FrameLayout(a);
        LinearLayout sheet = new LinearLayout(a);
        sheet.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable back = new GradientDrawable();
        back.setColor(0xF20E1222);
        float r = dp(24);
        back.setCornerRadii(new float[]{r, r, 0, 0, 0, 0, r, r});
        sheet.setBackground(back);
        sheet.setPadding(dp(22), dp(24), dp(22), dp(16));
        TextView head = text(title, 24, Color.WHITE);
        head.setTypeface(Typeface.create("sans-serif-light", Typeface.NORMAL));
        head.setPadding(dp(14), 0, 0, dp(10));
        sheet.addView(head);
        list = new LinearLayout(a);
        list.setOrientation(LinearLayout.VERTICAL);
        ScrollView scroll = new ScrollView(a);
        scroll.setVerticalScrollBarEnabled(false);
        scroll.addView(list);
        sheet.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        screen.addView(sheet, new FrameLayout.LayoutParams(dp(400), -1, Gravity.RIGHT));
        dialog.setContentView(screen);
        Window w = dialog.getWindow();
        w.setBackgroundDrawable(new ColorDrawable(0x33000000));  // the TV stays visible so changes preview live
        w.setWindowAnimations(android.R.style.Animation_Translucent);
    }

    private int dp(int v) { return Math.round(v * activity.getResources().getDisplayMetrics().density); }

    private TextView text(String s, int sp, int color) {
        TextView t = new TextView(activity);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(color);
        return t;
    }

    Panel section(String name) {
        TextView t = text(name.toUpperCase(), 12, accent);
        t.setLetterSpacing(0.15f);
        t.setPadding(dp(14), dp(16), 0, dp(4));
        list.addView(t);
        return this;
    }

    Panel note(String s) {
        TextView t = text(s, 14, 0xFFAAB2CF);
        t.setPadding(dp(14), dp(8), dp(14), dp(8));
        list.addView(t);
        return this;
    }

    Panel view(View v, int width, int height) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(width, height);
        p.gravity = Gravity.CENTER_HORIZONTAL;
        list.addView(v, p);
        return this;
    }

    Panel action(String label, final Runnable run) {
        return add(label, new Option() {
            public String value() { return ""; }
            public void step(int direction) { if (direction == 0) run.run(); }
        }, false);
    }

    Panel option(String label, Option o) { return add(label, o, true); }

    /** A row that shows a value and can change it; arrows marks values that step left and right. */
    Panel add(String label, final Option o, final boolean arrows) {
        final LinearLayout row = new LinearLayout(activity);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(14), dp(11), dp(14), dp(11));
        row.setFocusable(true);
        row.setClickable(true);
        final TextView name = text(label, 17, Color.WHITE);
        name.setSingleLine(true);
        name.setEllipsize(TextUtils.TruncateAt.END);
        row.addView(name, new LinearLayout.LayoutParams(0, -2, 1));
        final TextView value = text("", 15, 0xFFAAB2CF);
        value.setPadding(dp(10), 0, 0, 0);
        row.addView(value);
        final Runnable paint = new Runnable() {
            public void run() {
                boolean on = row.hasFocus();
                String v = o.value();
                value.setText(on && arrows && v.length() > 0 ? "\u2039  " + v + "  \u203A" : v);
                name.setTextColor(on ? Color.BLACK : Color.WHITE);
                value.setTextColor(on ? Color.BLACK : 0xFFAAB2CF);
                GradientDrawable g = new GradientDrawable();
                g.setColor(on ? accent : Color.TRANSPARENT);
                g.setCornerRadius(dp(14));
                row.setBackground(g);
            }
        };
        row.setOnFocusChangeListener(new View.OnFocusChangeListener() {
            public void onFocusChange(View v, boolean has) { paint.run(); }
        });
        row.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                o.step(0);
                paint.run();
            }
        });
        row.setOnKeyListener(new View.OnKeyListener() {
            public boolean onKey(View v, int code, KeyEvent e) {
                if (!arrows || (code != KeyEvent.KEYCODE_DPAD_LEFT && code != KeyEvent.KEYCODE_DPAD_RIGHT)) return false;
                if (e.getAction() == KeyEvent.ACTION_DOWN) {
                    o.step(code == KeyEvent.KEYCODE_DPAD_LEFT ? -1 : 1);
                    paint.run();
                }
                return true;
            }
        });
        paint.run();
        list.addView(row, new LinearLayout.LayoutParams(-1, -2));
        if (first == null) first = row;
        return this;
    }

    Panel show() {
        dialog.show();
        if (first != null) first.requestFocus();
        return this;
    }
}
