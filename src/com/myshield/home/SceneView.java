package com.myshield.home;

import android.content.Context;
import android.graphics.*;
import android.os.SystemClock;
import android.view.View;
import java.util.HashMap;
import java.util.Map;

/** Plays one of the animated backgrounds at about 30 frames a second. */
class SceneView extends View implements Art.Painter {
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint filtered = new Paint(Paint.FILTER_BITMAP_FLAG);
    private final Map<Integer, Shader> glows = new HashMap<Integer, Shader>();
    private final Map<Integer, Bitmap> beams = new HashMap<Integer, Bitmap>();
    private final Path path = new Path();
    private final RectF rect = new RectF();
    private Art art;
    private Bitmap kept;
    private Canvas target;
    private String look = "";
    private float speed = 1, time = 20;
    private long last;
    private boolean running;

    SceneView(Context c) { super(c); }

    /** speed: 0 slow, 1 normal, 2 fast. tint: 0 original, 1 warm, 2 cool, 3 black and white. */
    void set(int scene, int speedChoice, int amount, int tint) {
        speed = new float[]{0.45f, 1f, 2f}[Math.max(0, Math.min(2, speedChoice))];
        String next = scene + "/" + amount + "/" + tint;
        if (next.equals(look)) return;
        look = next;
        art = new Art(scene, amount);
        kept = null;
        if (tint == 0) {
            setLayerType(LAYER_TYPE_NONE, null);
        } else {
            ColorMatrix m = new ColorMatrix();
            if (tint == 1) m.setScale(1.15f, 0.95f, 0.7f, 1);
            else if (tint == 2) m.setScale(0.7f, 0.95f, 1.2f, 1);
            else m.setSaturation(0);
            Paint p = new Paint();
            p.setColorFilter(new ColorMatrixColorFilter(m));
            setLayerType(LAYER_TYPE_HARDWARE, p);
        }
        invalidate();
    }

    void run(boolean on) {
        running = on;
        last = 0;
        if (on) invalidate();
    }

    @Override protected void onDraw(Canvas c) {
        if (art == null || getWidth() == 0) return;
        long now = SystemClock.uptimeMillis();
        if (running && last != 0) time += Math.min(100, now - last) / 1000f * speed;
        last = now;
        if (kept == null) {
            // one and a half times the stage keeps stars and windows crisp (about 6 MB); edge room lets it drift
            kept = Bitmap.createBitmap((Art.W + 100) * 3 / 2, (Art.H + 80) * 3 / 2, Bitmap.Config.ARGB_8888);
            target = new Canvas(kept);
            target.scale(1.5f, 1.5f);
            target.translate(50, 40);
            art.still(this);
        }
        c.save();
        c.scale(getWidth() / (float) Art.W, getHeight() / (float) Art.H);
        float dx = art.driftX(time), dy = art.driftY(time);
        rect.set(-50 + dx, -40 + dy, Art.W + 50 + dx, Art.H + 40 + dy);
        c.drawBitmap(kept, null, rect, filtered);
        target = c;
        art.moving(this, time);
        c.restore();
        if (running) postInvalidateDelayed(33);
    }

    public void fade(float top, float bottom, int topColor, int bottomColor) {
        paint.setShader(new LinearGradient(0, top, 0, bottom, topColor, bottomColor, Shader.TileMode.CLAMP));
        paint.setColor(Color.BLACK);
        paint.setStyle(Paint.Style.FILL);
        target.drawRect(-50, top, Art.W + 50, bottom, paint);
        paint.setShader(null);
    }

    public void glow(float x, float y, float rx, float ry, int color) {
        Shader s = glows.get(color);
        if (s == null) {
            if (glows.size() > 600) glows.clear();
            s = new RadialGradient(0, 0, 1, color, color & 0xFFFFFF, Shader.TileMode.CLAMP);
            glows.put(color, s);
        }
        paint.setShader(s);
        paint.setColor(Color.BLACK);
        paint.setStyle(Paint.Style.FILL);
        target.save();
        target.translate(x, y);
        target.scale(rx, ry);
        target.drawCircle(0, 0, 1, paint);
        target.restore();
        paint.setShader(null);
    }

    // a soft upright streak: one small picture per color, stretched to fit, which is cheap to draw
    public void beam(float x, float top, float bottom, float width, int color) {
        if (bottom - top < 1) return;
        Bitmap streak = beams.get(color & 0xFFFFFF);
        if (streak == null) {
            int[] px = new int[16 * 64];
            for (int i = 0; i < px.length; i++) {
                px[i] = (Math.round(255 * Art.streak((i % 16 + 0.5f) / 16, (i / 16 + 0.5f) / 64)) << 24) | (color & 0xFFFFFF);
            }
            streak = Bitmap.createBitmap(px, 16, 64, Bitmap.Config.ARGB_8888);
            beams.put(color & 0xFFFFFF, streak);
        }
        filtered.setAlpha(color >>> 24);
        rect.set(x - width / 2, top, x + width / 2, bottom);
        target.drawBitmap(streak, null, rect, filtered);
        filtered.setAlpha(255);
    }

    public void circle(float x, float y, float r, int color) {
        paint.setStyle(Paint.Style.FILL);
        paint.setColor(color);
        target.drawCircle(x, y, r, paint);
    }

    public void line(float x1, float y1, float x2, float y2, float width, int color) {
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeCap(Paint.Cap.ROUND);
        paint.setStrokeWidth(width);
        paint.setColor(color);
        target.drawLine(x1, y1, x2, y2, paint);
    }

    public void shape(int color, float... points) {
        path.rewind();
        path.moveTo(points[0], points[1]);
        for (int i = 2; i < points.length; i += 2) path.lineTo(points[i], points[i + 1]);
        path.close();
        paint.setStyle(Paint.Style.FILL);
        paint.setColor(color);
        target.drawPath(path, paint);
    }

    public void letter(char c, float x, float y, float size, int color) {
        paint.setStyle(Paint.Style.FILL);
        paint.setTypeface(Typeface.MONOSPACE);
        paint.setTextSize(size);
        paint.setTextAlign(Paint.Align.CENTER);
        paint.setColor(color);
        target.drawText(String.valueOf(c), x, y, paint);
    }
}
