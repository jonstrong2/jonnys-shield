package com.myshield.home;

import android.animation.ObjectAnimator;
import android.animation.PropertyValuesHolder;
import android.content.Context;
import android.graphics.*;
import android.graphics.drawable.*;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import java.io.File;
import java.util.List;

/** The moving background: one picture, or a slideshow with transitions and effects. */
class Slideshow extends FrameLayout {
    private final Library library;
    private final ImageView[] layer = new ImageView[2];
    private final ObjectAnimator[] motion = new ObjectAnimator[2];
    private final View shade;
    private int front;
    private String showing = "", applied = "";
    private boolean running;
    private final boolean saver;
    private final SceneView scene;

    private final Runnable next = new Runnable() {
        public void run() {
            List<File> all = pictures();
            if (all.size() > 1) {
                int i = 0;
                for (int j = 0; j < all.size(); j++) if (all.get(j).getName().equals(showing)) i = j + 1;
                display(all.get(i % all.size()), true);
            }
            schedule();
        }
    };

    private List<File> pictures() { return saver ? library.saverPhotos() : library.photos(); }

    private int setting(int i) { return saver ? library.saver(i) : library.show(i); }

    Slideshow(Context c, Library l, boolean saver) {
        super(c);
        this.saver = saver;
        library = l;
        for (int i = 0; i < 2; i++) {
            layer[i] = new ImageView(c);
            layer[i].setScaleType(ImageView.ScaleType.CENTER_CROP);
            addView(layer[i], new LayoutParams(-1, -1));
        }
        scene = new SceneView(c);
        addView(scene, new LayoutParams(-1, -1));
        shade = new View(c);
        addView(shade, new LayoutParams(-1, -1));
    }

    /** Call after anything changes; colors are used when there are no pictures. */
    void refresh(int[] colors) {
        setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR, colors));
        int picked = library.scene(saver, 0);
        if (picked > 0 && picked < Art.NAMES.length) {
            removeCallbacks(next);
            for (ImageView v : layer) v.setImageDrawable(null);
            showing = applied = "";
            scene.setVisibility(VISIBLE);
            scene.set(picked, library.scene(saver, 1), library.scene(saver, 2), library.scene(saver, 3));
            scene.run(running);
            scene.bringToFront();
            shade.bringToFront();
            shade.setBackgroundColor(new int[]{0, 0x44000000, 0x99000000}[Math.min(2, setting(5))]);
            return;
        }
        scene.run(false);
        scene.setVisibility(GONE);
        List<File> all = pictures();
        shade.setBackgroundColor(all.isEmpty() ? 0 : new int[]{0x22000000, 0x66000000, 0xAA000000}[Math.min(2, setting(5))]);
        if (all.isEmpty()) {
            for (ImageView v : layer) v.setImageDrawable(null);
            showing = applied = "";
        } else {
            File pick = null;
            boolean slides = setting(0) == 1;
            String want = slides && !showing.isEmpty() ? showing : library.current();
            for (File f : all) if (f.getName().equals(want)) pick = f;
            if (pick == null) pick = all.get(all.size() - 1);
            String look = pick.getName() + "/" + setting(3) + "/" + setting(4);
            if (!look.equals(applied)) display(pick, !applied.isEmpty());
        }
        schedule();
    }

    void start() {
        running = true;
        if (scene.getVisibility() == VISIBLE) scene.run(true);
        for (ObjectAnimator a : motion) if (a != null) a.resume();
        schedule();
    }

    void stop() {
        running = false;
        scene.run(false);
        for (ObjectAnimator a : motion) if (a != null) a.pause();
        removeCallbacks(next);
    }

    private void schedule() {
        removeCallbacks(next);
        if (running && scene.getVisibility() != VISIBLE && setting(0) == 1) postDelayed(next, Math.max(5, setting(1)) * 1000L);
    }

    private void display(File f, boolean animate) {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeFile(f.getPath(), o);
        o.inJustDecodeBounds = false;
        o.inSampleSize = Math.max(1, o.outWidth / 1920);
        Bitmap bm = BitmapFactory.decodeFile(f.getPath(), o);
        if (bm == null) return;
        showing = f.getName();
        applied = showing + "/" + setting(3) + "/" + setting(4);

        int old = front;
        front = 1 - front;
        ImageView in = layer[front], out = layer[old];
        in.animate().cancel();
        out.animate().cancel();
        if (motion[front] != null) motion[front].cancel();
        in.setImageBitmap(bm);
        in.setColorFilter(filter(setting(4)));
        in.setTranslationX(0);
        in.setTranslationY(0);
        in.setScaleX(1);
        in.setScaleY(1);
        in.bringToFront();
        shade.bringToFront();

        int transition = animate ? setting(2) : 0;  // 0 cut, 1 fade, 2 slide, 3 zoom in
        in.setAlpha(transition == 1 || transition == 3 ? 0f : 1f);
        if (transition == 1) in.animate().alpha(1).setDuration(1500).start();
        if (transition == 2) {
            in.setTranslationX(getWidth());
            in.animate().translationX(0).setDuration(900).start();
        }
        if (transition == 3) {
            in.setScaleX(1.3f);
            in.setScaleY(1.3f);
            in.animate().alpha(1).scaleX(1).scaleY(1).setDuration(1200).start();
        }
        motion[front] = null;
        int move = setting(3);  // 0 still, 1 slow zoom, 2 drift
        if (move == 1) {
            motion[front] = ObjectAnimator.ofPropertyValuesHolder(in,
                    PropertyValuesHolder.ofFloat(View.SCALE_X, 1f, 1.15f),
                    PropertyValuesHolder.ofFloat(View.SCALE_Y, 1f, 1.15f));
        } else if (move == 2) {
            in.setScaleX(1.12f);
            in.setScaleY(1.12f);
            float x = getResources().getDisplayMetrics().widthPixels * 0.05f;
            motion[front] = ObjectAnimator.ofPropertyValuesHolder(in,
                    PropertyValuesHolder.ofFloat(View.TRANSLATION_X, -x, x));
        }
        if (motion[front] != null) {
            motion[front].setDuration(25000);
            motion[front].setStartDelay(transition == 0 ? 0 : 1500);
            motion[front].setRepeatCount(ObjectAnimator.INFINITE);
            motion[front].setRepeatMode(ObjectAnimator.REVERSE);
            motion[front].start();
            if (!running) motion[front].pause();
        }
    }

    private static ColorFilter filter(int which) {  // 0 original, 1 black and white, 2 warm, 3 cool
        if (which == 0) return null;
        ColorMatrix m = new ColorMatrix();
        if (which == 1) m.setSaturation(0);
        else if (which == 2) m.setScale(1.1f, 1f, 0.8f, 1);
        else m.setScale(0.82f, 0.95f, 1.15f, 1);
        return new ColorMatrixColorFilter(m);
    }
}
