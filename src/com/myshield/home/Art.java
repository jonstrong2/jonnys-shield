package com.myshield.home;

import java.util.Random;

/**
 * The animated backgrounds, drawn on a 960 x 540 stage. Plain Java so they can be rendered and
 * checked off the TV. still() is drawn once and kept; moving() is drawn over it every frame.
 */
class Art {
    static final String[] NAMES = {"Off", "Prism", "Nebula", "Aurora", "Synthwave", "Aquarium", "Fireflies", "Digital rain"};
    static final int W = 960, H = 540;

    interface Painter {
        void fade(float top, float bottom, int topColor, int bottomColor);  // full width band
        void glow(float x, float y, float rx, float ry, int color);         // soft edged oval
        void beam(float x, float top, float bottom, float width, int color); // upright streak, soft ends
        void circle(float x, float y, float r, int color);
        void line(float x1, float y1, float x2, float y2, float width, int color);
        void shape(int color, float... points);
        void letter(char c, float x, float y, float size, int color);
    }

    private final int scene, amount;
    private final float[][] bit = new float[420][5];

    Art(int scene, int amount) {
        this.scene = scene;
        this.amount = amount;  // 0 calm, 1 normal, 2 lots
        Random r = new Random(7);
        for (float[] b : bit) for (int i = 0; i < b.length; i++) b[i] = r.nextFloat();
    }

    private int count(int normal) { return Math.min(bit.length, amount == 0 ? normal / 2 : amount == 2 ? normal * 2 : normal); }

    private static int a(int rgb, float alpha) {
        return (Math.max(0, Math.min(255, (int) (alpha * 255))) << 24) | (rgb & 0xFFFFFF);
    }

    private static float wrap(float v, float size) { return ((v % size) + size) % size; }

    private static float sin(double v) { return (float) Math.sin(v); }

    private static float cos(double v) { return (float) Math.cos(v); }

    /** Strength of a streak at (across, down), both 0..1: soft sides, brightest near the bottom. */
    static float streak(float across, float down) {
        float side = (float) Math.sin(across * Math.PI);
        float run = down < 0.75f ? down / 0.75f : (1 - down) / 0.25f;
        return side * side * Math.max(0, run);
    }

    /** How far the kept picture is shifted at time t, so it can drift. */
    float driftX(float t) { return scene == 2 ? sin(t * 0.03) * 40 : 0; }

    float driftY(float t) { return scene == 2 ? cos(t * 0.021) * 24 : 0; }

    /** A repeatable random for the kept pictures. */
    private static float[] ridge(Random r, float base, float rough, int steps) {
        float[] pts = new float[(steps + 1) * 2 + 4];
        for (int i = 0; i <= steps; i++) {
            pts[i * 2] = -60 + i * 1080f / steps;
            pts[i * 2 + 1] = base - r.nextFloat() * rough;
        }
        int n = (steps + 1) * 2;
        pts[n] = 1020; pts[n + 1] = H + 50; pts[n + 2] = -60; pts[n + 3] = H + 50;
        return pts;
    }

    private static float[] oval(float cx, float cy, float rx, float ry, int sides) {
        float[] v = new float[sides * 2];
        for (int k = 0; k < sides; k++) {
            v[k * 2] = cx + cos(k * 2 * Math.PI / sides) * rx;
            v[k * 2 + 1] = cy + sin(k * 2 * Math.PI / sides) * ry;
        }
        return v;
    }

    private static int mix(int from, int to, float k) {
        k = Math.max(0, Math.min(1, k));
        int out = 0;
        for (int shift = 0; shift < 24; shift += 8) {
            int x = (from >> shift) & 255, y = (to >> shift) & 255;
            out |= (int) (x + (y - x) * k) << shift;
        }
        return 0xFF000000 | out;
    }

    private static void sky(Painter p, float[] at, int[] colors) {
        for (int i = 0; i + 1 < at.length; i++) p.fade(at[i], at[i + 1], colors[i], colors[i + 1]);
    }

    private static void starField(Painter p, Random r, int n, float depth, float strongest) {
        for (int i = 0; i < n; i++) {
            float x = r.nextFloat() * 1040 - 40, y = r.nextFloat() * depth - 30;
            float big = r.nextFloat();
            p.circle(x, y, 0.35f + big * big * big * 1.1f, a(big > 0.8f ? 0xCFE0FF : 0xFFFFFF, 0.15f + r.nextFloat() * strongest));
        }
    }

    private static void flare(Painter p, float x, float y, float size, int color, float alpha) {
        p.glow(x, y, size, size, a(color, alpha * 0.55f));
        p.glow(x, y, size * 2.6f, size * 0.16f, a(color, alpha));
        p.glow(x, y, size * 0.16f, size * 2.6f, a(color, alpha));
        p.circle(x, y, Math.max(0.8f, size * 0.14f), a(0xFFFFFF, alpha));
    }

    private void shootingStar(Painter p, float t, float every, float high) {
        float s = wrap(t, every);
        if (s >= 1.1f) return;
        int n = (int) Math.floor(t / every);
        float x = 80 + wrap(n * 331, 620) + s * 380, y = high + wrap(n * 47, 70) + s * 150, fade = 1 - s / 1.1f;
        for (int k = 0; k < 6; k++) {
            float q = k * 22;
            p.line(x - q, y - q * 0.395f, x - q - 24, y - (q + 24) * 0.395f, 2.6f - k * 0.35f, a(0xFFFFFF, fade * (1 - k / 6f)));
        }
        p.glow(x, y, 11, 11, a(0xFFFFFF, fade));
    }

    void still(Painter p) {
        if (scene == 1) prismRoom(p);
        if (scene == 2) nebula(p);
        if (scene == 3) northSky(p);
        if (scene == 4) sunset(p);
        if (scene == 5) reef(p);
        if (scene == 6) meadow(p);
        if (scene == 7) {
            sky(p, new float[]{0, 300, H}, new int[]{0xFF000301, 0xFF01140A, 0xFF000502});
            p.glow(480, 300, 520, 260, 0x1822FF66);
        }
    }

    private void prismRoom(Painter p) {
        sky(p, new float[]{-40, 300, H + 40}, new int[]{0xFF020206, 0xFF0B0A18, 0xFF040308});
        p.glow(390, 290, 420, 300, 0x3A3A4BC8);
        p.glow(760, 270, 380, 240, 0x187A2FA0);
        Random r = new Random(3);
        starField(p, r, 260, 620, 0.35f);
        p.glow(390, 455, 250, 26, 0x38708CFF);  // the light it throws on the floor
        p.glow(760, 470, 260, 22, 0x22B060FF);
    }

    private void nebula(Painter p) {
        p.fade(-40, H + 40, 0xFF03020A, 0xFF07041A);
        Random r = new Random(11);
        int[][] clouds = {{0x7B2FF7, 230, 170}, {0x1FB6D9, 700, 370}, {0xE0407B, 560, 160}, {0x2D4BD8, 220, 420}, {0xF08A3C, 800, 100}};
        for (int[] c : clouds) {
            for (int i = 0; i < 40; i++) {
                float x = c[1] + (float) r.nextGaussian() * 100, y = c[2] + (float) r.nextGaussian() * 58;
                float size = 22 + r.nextFloat() * 90;
                p.glow(x, y, size * 1.5f, size, a(c[0], 0.04f + r.nextFloat() * 0.09f));
            }
        }
        // bright filaments wound through the gas
        int[][] threads = {{0xFF9AD5, 420, 190, 40}, {0x8FF3FF, 620, 340, -25}, {0xC9A2FF, 190, 250, -55}};
        for (int[] c : threads) {
            float x = c[1], y = c[2];
            double way = c[3] * Math.PI / 180;
            for (int i = 0; i < 130; i++) {
                way += r.nextGaussian() * 0.12;
                x += (float) Math.cos(way) * 3.6f;
                y += (float) Math.sin(way) * 3.6f;
                float wide = 8 + 30 * sin(i * Math.PI / 130);
                p.glow(x + (float) r.nextGaussian() * 9, y + (float) r.nextGaussian() * 9, wide * 1.3f, wide * 0.8f, a(c[0], 0.012f + 0.016f * r.nextFloat()));
                if (i % 9 == 0) p.circle(x + (float) r.nextGaussian() * 9, y + (float) r.nextGaussian() * 9, 1, a(0xFFFFFF, 0.8f));
            }
        }
        for (int i = 0; i < 80; i++) {  // dark dust lanes give the clouds depth
            float x = 90 + i * 11 + (float) r.nextGaussian() * 26, y = 440 - i * 4.6f + (float) r.nextGaussian() * 30;
            p.glow(x, y, 50, 24, 0x3002010A);
        }
        for (int i = 0; i < 420; i++) {  // a river of far stars
            float x = r.nextFloat() * 1040 - 40;
            p.circle(x, 430 - x * 0.38f + (float) r.nextGaussian() * 55, 0.35f + r.nextFloat() * 0.45f, a(0xDDE6FF, 0.15f + r.nextFloat() * 0.45f));
        }
        starField(p, r, 420, 620, 0.6f);
        // a ringed planet in the corner
        ring(p, false);
        p.glow(858, 436, 70, 70, 0x559A7BFF);
        p.circle(858, 436, 36, 0xFF2A1B52);
        p.glow(846, 424, 34, 34, 0x99B9A0FF);
        ring(p, true);
    }

    private void ring(Painter p, boolean front) {
        double tilt = -0.34;
        for (int k = front ? 0 : 24; k < (front ? 24 : 48); k++) {
            double one = k * Math.PI / 24, two = (k + 1) * Math.PI / 24;
            float x1 = cos(one) * 66, y1 = sin(one) * 15, x2 = cos(two) * 66, y2 = sin(two) * 15;
            p.line(858 + x1 * cos(tilt) - y1 * sin(tilt), 436 + x1 * sin(tilt) + y1 * cos(tilt),
                    858 + x2 * cos(tilt) - y2 * sin(tilt), 436 + x2 * sin(tilt) + y2 * cos(tilt), 3.2f, a(0xE7DAFF, front ? 0.6f : 0.25f));
        }
    }

    private void northSky(Painter p) {
        sky(p, new float[]{0, 210, 410, H}, new int[]{0xFF01040F, 0xFF052036, 0xFF0C3A48, 0xFF03101A});
        Random r = new Random(5);
        starField(p, r, 420, 400, 0.65f);
        p.glow(150, 92, 110, 110, 0x40CFE6FF);
        p.circle(150, 92, 22, 0xFFF2F8FF);
        p.circle(160, 85, 20, 0xFF041425);  // crescent
    }

    private void sunset(Painter p) {
        sky(p, new float[]{-40, 120, 220, 290, 332}, new int[]{0xFF07021A, 0xFF2A0A55, 0xFF781A78, 0xFFE0407F, 0xFFFF8A5C});
        p.fade(332, H, 0xFF1B0433, 0xFF05010E);
        p.fade(H, H + 40, 0xFF05010E, 0xFF05010E);
        Random r = new Random(9);
        starField(p, r, 230, 190, 0.6f);
        p.glow(480, 262, 330, 210, 0x80FF5AA8);
        p.glow(480, 262, 190, 150, 0x70FFB45A);
        // thin bright clouds
        for (int i = 0; i < 16; i++) {
            float x = r.nextFloat() * 960, y = 130 + r.nextFloat() * 130;
            p.glow(x, y, 90 + r.nextFloat() * 120, 2.5f + r.nextFloat() * 3, a(i % 2 == 0 ? 0xFF7AC8 : 0x8A6BFF, 0.45f));
        }
        // far city
        for (float x = 250; x < 710; ) {
            float wide = 12 + r.nextFloat() * 26, mid = Math.abs(x + wide / 2 - 480) / 230f;
            float tall = 14 + r.nextFloat() * 36 + mid * 46 - (mid < 0.45f ? 16 : 0);
            p.shape(0xFF3A1062, x, 333, x, 333 - tall, x + wide, 333 - tall, x + wide, 333);
            p.line(x, 333 - tall, x + wide, 333 - tall, 1, 0x66FF7AE0);
            for (float wy = 337 - tall; wy < 328; wy += 7)
                for (float wx = x + 3; wx < x + wide - 3; wx += 6)
                    if (r.nextFloat() < 0.22f) p.shape(r.nextBoolean() ? 0xCCFFD36B : 0xBB6BF2FF, wx, wy, wx + 2.4f, wy, wx + 2.4f, wy + 2.8f, wx, wy + 2.8f);
            x += wide + 2;
        }
        // neon-edged mountains either side
        float[][] ranges = {{-40, 270, 40, 214, 96, 252, 160, 196, 250, 290, 300, 268, 360, 333},
                {600, 333, 668, 262, 716, 286, 800, 190, 858, 250, 912, 214, 1000, 262}};
        for (float[] m : ranges) {
            float[] solid = new float[m.length + 4];
            System.arraycopy(m, 0, solid, 0, m.length);
            solid[m.length] = m[m.length - 2]; solid[m.length + 1] = 334;
            solid[m.length + 2] = m[0]; solid[m.length + 3] = 334;
            p.shape(0xFF16042E, solid);
            for (int i = 2; i < m.length - 2; i += 2)  // wireframe ribs
                p.line(m[i], m[i + 1], m[i] + (480 - m[i]) * 0.12f, 333, 1, 0x559A3CFF);
            for (int i = 0; i + 3 < m.length; i += 2) {
                p.line(m[i], m[i + 1], m[i + 2], m[i + 3], 5, 0x33FF4FD8);
                p.line(m[i], m[i + 1], m[i + 2], m[i + 3], 1.5f, 0xFFFF6FE0);
            }
        }
        p.glow(480, 334, 520, 34, 0x88FF4FB8);  // haze on the horizon
    }

    private void reef(Painter p) {
        sky(p, new float[]{-40, 170, 380, H + 40}, new int[]{0xFF27B8CC, 0xFF0A6E98, 0xFF063A63, 0xFF02142B});
        p.glow(430, -20, 520, 210, 0x66C8FFF2);
        Random r = new Random(13);
        // hazy rocks far off, then nearer ones
        p.shape(0x66064462, ridge(r, 450, 120, 12));
        p.shape(0xAA05314C, ridge(r, 490, 80, 16));
        p.shape(0xFF1B3A46, ridge(r, 518, 30, 20));
        p.shape(0xFF2C4A4C, ridge(r, 536, 16, 24));
        for (int i = 0; i < 160; i++) p.circle(r.nextFloat() * 960, 512 + r.nextFloat() * 30, 0.8f + r.nextFloat() * 2, a(0xD8C79A, 0.18f + r.nextFloat() * 0.3f));
        int[] coral = {0xFFFF6F91, 0xFFFF9F43, 0xFFB57BFF, 0xFF36C9B4};
        float[] at = {70, 190, 355, 610, 770, 905};
        for (int i = 0; i < at.length; i++) coral(p, r, at[i], 520 + r.nextFloat() * 12, -90, 26 + r.nextFloat() * 16, 4, coral[i % coral.length]);
        for (int i = 0; i < 9; i++) {  // round sponges and a starfish
            float x = 30 + r.nextFloat() * 900, y = 522 + r.nextFloat() * 14, w = 10 + r.nextFloat() * 16;
            int c = coral[r.nextInt(coral.length)] & 0xFFFFFF;
            p.shape(0xFF000000 | c, oval(x, y, w, w * 0.6f, 14));
            p.glow(x - w * 0.3f, y - w * 0.25f, w * 0.5f, w * 0.3f, 0x77FFFFFF);
        }
        float[] star = new float[20];
        for (int k = 0; k < 10; k++) {
            float rad = k % 2 == 0 ? 17 : 7;
            star[k * 2] = 500 + cos(k * Math.PI / 5) * rad;
            star[k * 2 + 1] = 522 + sin(k * Math.PI / 5) * rad * 0.7f;
        }
        p.shape(0xFFFF8A5C, star);
    }

    private void coral(Painter p, Random r, float x, float y, float angle, float length, int depth, int color) {
        float nx = x + cos(Math.toRadians(angle)) * length, ny = y + sin(Math.toRadians(angle)) * length;
        p.line(x, y, nx, ny, depth * 2.1f, color);
        if (depth == 1) {
            p.circle(nx, ny, 2.6f, mix(color, 0xFFFFFF, 0.5f));
            return;
        }
        coral(p, r, nx, ny, angle - 22 - r.nextFloat() * 16, length * 0.76f, depth - 1, color);
        coral(p, r, nx, ny, angle + 22 + r.nextFloat() * 16, length * 0.76f, depth - 1, color);
    }

    private void meadow(Painter p) {
        sky(p, new float[]{0, 240, 420, H}, new int[]{0xFF030824, 0xFF12204A, 0xFF2A3D5C, 0xFF0C1F1A});
        Random r = new Random(17);
        starField(p, r, 300, 340, 0.6f);
        p.glow(760, 108, 190, 190, 0x3CCFE0FF);
        p.glow(760, 108, 80, 80, 0x80E8EEFF);
        p.circle(760, 108, 42, 0xFFF4F1DC);
        p.circle(745, 96, 9, 0x22806A50); p.circle(774, 118, 12, 0x22806A50); p.circle(763, 90, 5, 0x22806A50);
        p.shape(0xFF152B45, ridge(r, 398, 70, 9));
        p.glow(300, 400, 520, 36, 0x388FB4D0);  // mist
        p.shape(0xFF0E2231, ridge(r, 430, 46, 12));
        for (float x = -10; x < 980; x += 15 + r.nextFloat() * 24) {  // pine forest
            boolean side = x < 300 || x > 640;
            float tall = (side ? 55 : 20) + r.nextFloat() * (side ? 70 : 26), base = 446 + r.nextFloat() * 12;
            for (int k = 0; k < 3; k++) {
                float y = base - tall * k * 0.25f, w = tall * (0.27f - k * 0.055f);
                p.shape(0xFF081712, x - w, y, x, y - tall * 0.5f, x + w, y);
            }
        }
        p.shape(0xFF0A1C15, ridge(r, 462, 16, 14));
        float[] pond = oval(505, 500, 250, 30, 40);
        p.shape(0xFF17314A, pond);
        p.glow(690, 496, 70, 12, 0x66E8EEFF);
        for (int i = 0; i < 14; i++) p.line(668 + r.nextFloat() * 40 - 10, 478 + i * 3.2f, 700 + r.nextFloat() * 30, 478 + i * 3.2f, 1.2f, a(0xF4F1DC, 0.4f - i * 0.022f));
    }

    void moving(Painter p, float t) {
        if (scene == 1) prism(p, t);
        if (scene == 2) stars(p, t);
        if (scene == 3) aurora(p, t);
        if (scene == 4) synthwave(p, t);
        if (scene == 5) aquarium(p, t);
        if (scene == 6) fireflies(p, t);
        if (scene == 7) rain(p, t);
    }

    private void prism(Painter p, float t) {
        for (int i = 0; i < count(90); i++) {
            float[] b = bit[i];
            p.circle(wrap(b[0] * W + t * (b[2] - 0.5f) * 8, W), wrap(b[1] * H - t * b[3] * 6, H), 0.5f + b[4],
                    a(0xFFFFFF, 0.12f + 0.3f * (0.5f + 0.5f * sin(t * b[2] * 2 + b[3] * 9))));
        }
        // a slowly turning crystal; light enters one face and leaves as a fanning spectrum
        float cx = 390, cy = 285, size = 140;
        double turn = sin(t * 0.11) * 0.22;
        float[] v = new float[6];
        for (int i = 0; i < 3; i++) {
            double angle = turn - Math.PI / 2 + i * 2 * Math.PI / 3;
            v[i * 2] = cx + size * cos(angle);
            v[i * 2 + 1] = cy + size * sin(angle);
        }
        float inX = (v[0] + v[4]) / 2, inY = (v[1] + v[5]) / 2;
        float outX = (v[0] + v[2]) / 2, outY = (v[1] + v[3]) / 2;
        float fromY = inY + 70 + sin(t * 0.17) * 45;
        float pulse = 0.85f + 0.15f * sin(t * 1.3);
        p.line(-20, fromY, inX, inY, 24, a(0xAFC4FF, 0.06f * pulse));
        p.line(-20, fromY, inX, inY, 11, a(0xFFFFFF, 0.14f * pulse));
        p.line(-20, fromY, inX, inY, 3, a(0xFFFFFF, 0.95f * pulse));
        for (int i = 0; i < 26; i++) {  // dust sparkling in the white beam
            float[] b = bit[i + 200];
            float q = wrap(b[0] + t * 0.03f * (1 + b[1]), 1);
            p.circle(-20 + (inX + 20) * q, fromY + (inY - fromY) * q + (b[2] - 0.5f) * 14, 0.7f + b[3], a(0xFFFFFF, 0.3f + 0.6f * Math.max(0, sin(t * 2 + b[4] * 20))));
        }
        int[] spectrum = {0xFF2A4D, 0xFF8A1F, 0xFFE234, 0x3FE06A, 0x2FB8FF, 0x4B55FF, 0xA63CFF};
        float aim = sin(t * 0.13) * 40;
        for (int i = 0; i < spectrum.length; i++) {
            float top = 140 + aim + i * 45, low = top + 45, y = outY - 7 + i * 2.2f;
            p.shape(a(spectrum[i], 0.09f), outX, y - 1, W + 20, top - 16, W + 20, low + 16, outX, y + 3);
            p.shape(a(spectrum[i], 0.28f * pulse), outX, y, W + 20, top - 3, W + 20, low + 3, outX, y + 2.2f);
            p.shape(a(spectrum[i], 0.55f * pulse), outX, y, W + 20, top + 7, W + 20, low - 7, outX, y + 2.2f);
            float q = wrap(t * 0.16f + i * 0.143f, 1);  // a shimmer running outwards
            p.glow(outX + (W - outX) * q, y + ((top + low) / 2 - y) * q, 40 * q + 4, 12 * q + 2, a(0xFFFFFF, 0.22f * (1 - q)));
        }
        p.shape(a(0xBFD4FF, 0.14f), inX, inY, outX, outY - 7, outX, outY + 9);
        p.shape(a(0x8FA8FF, 0.09f), v);
        p.shape(a(0xDCE6FF, 0.07f), v[0], v[1], cx, cy, v[4], v[5]);  // the lit face
        p.line(cx, cy, v[0], v[1], 1.2f, a(0xC8D6FF, 0.25f));
        p.line(cx, cy, v[2], v[3], 1.2f, a(0xC8D6FF, 0.18f));
        p.line(cx, cy, v[4], v[5], 1.2f, a(0xC8D6FF, 0.18f));
        for (int i = 0; i < 3; i++) {
            float x1 = v[i * 2], y1 = v[i * 2 + 1], x2 = v[(i + 1) % 3 * 2], y2 = v[(i + 1) % 3 * 2 + 1];
            p.line(x1, y1, x2, y2, 16, a(0x7A8CFF, 0.10f));
            p.line(x1, y1, x2, y2, 7, a(0x9FB6FF, 0.2f));
            p.line(x1, y1, x2, y2, 2.2f, a(0xF2F6FF, 0.95f));
        }
        flare(p, v[0], v[1], 17 * pulse, 0xDDE8FF, 0.8f);
        flare(p, outX, outY, 10 * pulse, 0xFFFFFF, 0.6f);
    }

    private void stars(Painter p, float t) {
        for (int i = 0; i < count(170); i++) {  // flying through: stars rush out from the middle
            float[] b = bit[i];
            float z = 1 - wrap(t * (0.04f + b[3] * 0.05f) + b[2], 1);
            float x = 480 + (b[0] - 0.5f) * 260 / (z + 0.08f), y = 270 + (b[1] - 0.5f) * 180 / (z + 0.08f);
            if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
            float bright = Math.min(1, (1 - z) * 1.6f);
            int tint = b[4] < 0.2f ? 0xA8C8FF : b[4] > 0.85f ? 0xFFD9B0 : 0xFFFFFF;
            if (z < 0.45f) p.line(x - (x - 480) * 0.045f * (0.45f - z), y - (y - 270) * 0.045f * (0.45f - z), x, y, (1 - z) * 2.6f, a(tint, bright * 0.45f));
            p.circle(x, y, 0.4f + (1 - z) * 1.9f, a(tint, bright));
            if (i % 23 == 0) p.glow(x, y, 14 * (1 - z) + 3, 14 * (1 - z) + 3, a(tint, bright * 0.5f));
        }
        float[][] beacons = {{205, 120}, {668, 214}, {432, 455}, {884, 66}};
        for (int i = 0; i < beacons.length; i++) {
            float shine = 0.5f + 0.5f * sin(t * (0.7 + i * 0.23) + i * 2);
            flare(p, beacons[i][0], beacons[i][1], 8 + 6 * shine, i % 2 == 0 ? 0xBFD6FF : 0xFFD6EC, 0.35f + 0.6f * shine);
        }
        shootingStar(p, t + 3, 9, 50);
    }

    private void aurora(Painter p, float t) {
        for (int i = 0; i < count(50); i++) {
            float[] b = bit[i];
            p.circle(b[0] * W, b[1] * 300, 0.5f + b[2], a(0xFFFFFF, 0.2f + 0.7f * Math.max(0, sin(t * (0.5 + b[3]) + b[4] * 20))));
        }
        // curtains: many upright rays along a swaying hem, brightest at the bottom
        int[] colors = {0x8E5CF7, 0x22C7F0, 0x3DFFA0};
        for (int band = 0; band < 3; band++) {
            float base = 190 + band * 52, step = 15;
            for (float x = -20 + band * 4; x <= W + 20; x += step) {
                float hem = base + sin(x * 0.0065 + t * 0.2 + band * 2.1) * 46 + sin(x * 0.019 - t * 0.33 + band) * 17;
                float ray = 0.55f + 0.45f * sin(x * 0.047 + t * 0.9 + band * 1.7) * sin(x * 0.013 - t * 0.37);
                float tall = 80 + 90 * ray + 30 * sin(x * 0.008 + t * 0.25);
                float strength = 0.11f + 0.21f * ray;
                p.beam(x, hem - tall, hem + 12, step * 3.4f, a(colors[band], strength));
                if (band == 2) p.beam(x, hem - 18, hem + 10, step * 3.4f, a(0xD8FFE8, strength * 0.45f));
            }
        }
        shootingStar(p, t, 13, 30);
        // mountains with snow, the lake and what it reflects
        float[] far = {-20, 420, 70, 352, 130, 388, 228, 312, 318, 392, 402, 368, 470, 418};
        float[] near = {520, 418, 612, 352, 668, 384, 762, 298, 850, 378, 905, 346, 980, 420};
        for (float[] m : new float[][]{far, near}) {
            float[] solid = new float[m.length + 4];
            System.arraycopy(m, 0, solid, 0, m.length);
            solid[m.length] = m[m.length - 2]; solid[m.length + 1] = 430;
            solid[m.length + 2] = m[0]; solid[m.length + 3] = 430;
            p.shape(0xFF082033, solid);
            for (int i = 2; i < m.length - 2; i += 2) {
                if (m[i + 1] > m[i - 1] || m[i + 1] > m[i + 3]) continue;  // peaks only
                float x = m[i], y = m[i + 1];
                float lx = x + (m[i - 2] - x) * 0.34f, ly = y + (m[i - 1] - y) * 0.34f;
                float rx = x + (m[i + 2] - x) * 0.34f, ry = y + (m[i + 3] - y) * 0.34f;
                p.shape(0xFFA9C6D8, x, y, rx, ry, x + (rx - x) * 0.45f, ry - 7, x, ry + 3, x + (lx - x) * 0.5f, ly - 6, lx, ly);
            }
        }
        p.fade(428, H, 0xFF0A3540, 0xFF020B14);
        for (int i = 0; i < 46; i++) {  // glints on the water
            float[] b = bit[i + 140];
            float y = 436 + b[1] * 96, wide = 8 + b[2] * 46, x = wrap(b[0] * W + sin(t * 0.5 + i) * 18, W);
            p.line(x - wide / 2, y, x + wide / 2, y, 1.4f, a(colors[i % 3], 0.18f + 0.3f * Math.max(0, sin(t * 0.9 + b[3] * 20))));
        }
        p.line(-20, 429, W + 20, 429, 1.5f, 0x553DFFC0);
        for (int i = 0; i < 30; i++) {  // pines on the near shore
            float[] b = bit[i + 300];
            float x = i < 15 ? i * 17 - 10 + b[0] * 8 : 700 + (i - 15) * 18 + b[0] * 8;
            float tall = 34 + b[1] * 58, base = 540;
            for (int k = 0; k < 3; k++) {
                float y = base - tall * k * 0.27f, w = tall * (0.24f - k * 0.05f);
                p.shape(0xFF01070B, x - w, y, x, y - tall * 0.52f, x + w, y);
            }
        }
    }

    private void synthwave(Painter p, float t) {
        for (int i = 0; i < count(40); i++) {
            float[] b = bit[i];
            p.circle(b[0] * W, b[1] * 170, 0.5f + b[2], a(0xFFFFFF, 0.1f + 0.85f * Math.max(0, sin(t * (0.8 + b[4]) + b[3] * 20))));
        }
        // the sun, in slices, with gaps that slide downward
        float cy = 250, radius = 104;
        for (float y = cy - radius; y < 332; y += 3) {
            float dy = y + 1.5f - cy, half = (float) Math.sqrt(Math.max(0, radius * radius - dy * dy));
            float low = y - cy + 20;
            if (low > 0 && wrap(y - t * 10, 17) < low / 12f) continue;
            float k = (y - cy + radius) / (radius * 1.75f);
            int color = k < 0.5f ? mix(0xFFF27A, 0xFF9A3C, k * 2) : mix(0xFF9A3C, 0xFF2E97, k * 2 - 1);
            p.shape(color, 480 - half, y, 480 + half, y, 480 + half, y + 3.4f, 480 - half, y + 3.4f);
        }
        // ground: the sun's reflection, then the glowing grid
        for (int i = 0; i < 16; i++) {
            float y = 338 + i * i * 0.75f + i * 4, wide = 96 - i * 3 + sin(t * 2 + i * 1.7) * 14;
            p.line(480 - wide, y, 480 + wide, y, 2 + i * 0.22f, a(i < 8 ? 0xFF8A5C : 0xFF3FA4, 0.4f - i * 0.018f));
        }
        for (int i = -13; i <= 13; i++) {
            float x = 480 + i * 17, far = 480 + i * 165;
            p.line(x, 333, far, H, 4.5f, 0x26B13CFF);
            p.line(x, 333, far, H, 1.2f, 0xCC3CE8FF);
        }
        for (int i = 0; i < 11; i++) {
            float d = wrap(i + t * 1.6f, 11) / 11f, y = 333 + d * d * 210;
            p.line(0, y, W, y, 3 + d * 5, a(0xB13CFF, d * 0.25f));
            p.line(0, y, W, y, 0.7f + d * 1.8f, a(0x3CE8FF, 0.2f + d * 0.75f));
        }
        p.line(0, 333, W, 333, 7, 0x55FF4FD8);
        p.line(0, 333, W, 333, 2, 0xFFFFC0F0);
        palm(p, 84, 470, 200, 1, t);
        palm(p, 176, 410, 122, 1, t + 2);
        palm(p, 880, 478, 214, -1, t + 4);
        palm(p, 790, 404, 112, -1, t + 1);
        car(p, 480 + sin(t * 0.45) * 26, 500 + sin(t * 9) * 0.6f, t);
        shootingStar(p, t + 5, 12, 20);
    }

    private void palm(Painter p, float x, float y, float tall, int lean, float t) {
        float px = x, py = y;
        for (int i = 1; i <= 8; i++) {
            float k = i / 8f, nx = x + lean * k * k * tall * 0.22f, ny = y - tall * k;
            p.line(px, py, nx, ny, tall * (0.062f - k * 0.028f), 0xFF0B0118);
            px = nx;
            py = ny;
        }
        float sway = sin(t * 0.7) * 4;
        float[] angles = {-172, -140, -105, -72, -38, -8, 24};
        for (int i = 0; i < angles.length; i++) {
            double way = Math.toRadians(angles[i] + sway);
            float len = tall * 0.36f, mx = px + cos(way) * len * 0.55f, my = py + sin(way) * len * 0.55f - 8;
            float ex = px + cos(way) * len, ey = py + sin(way) * len + len * 0.34f;
            p.shape(0xFF0B0118, px, py - 6, mx, my - tall * 0.06f, ex, ey, mx + (px - mx) * 0.2f, my + tall * 0.085f);
            p.line(px, py - 6, mx, my - tall * 0.06f, 1.2f, 0x99FF4FD8);
        }
    }

    /** A wedge of a sports car seen from behind, driving into the sunset. */
    private void car(Painter p, float x, float y, float t) {
        p.glow(x, y + 27, 112, 13, 0xBB000000);
        p.shape(0xFF0A0014, x - 78, y + 8, x - 58, y + 8, x - 60, y + 30, x - 76, y + 30);   // wheels
        p.shape(0xFF0A0014, x + 58, y + 8, x + 78, y + 8, x + 76, y + 30, x + 60, y + 30);
        p.shape(0xFF2B0B4E, x - 74, y - 2, x - 46, y - 32, x + 46, y - 32, x + 74, y - 2);   // cabin
        p.shape(0xFF120326, x - 60, y - 5, x - 40, y - 27, x + 40, y - 27, x + 60, y - 5);   // rear window
        p.shape(0x55FF7AC8, x - 38, y - 26, x - 8, y - 26, x - 36, y - 7, x - 54, y - 7);
        p.shape(0xFF3D1070, x - 86, y - 3, x + 86, y - 3, x + 80, y + 18, x - 80, y + 18);   // tail
        p.line(x - 86, y - 3, x + 86, y - 3, 2.2f, 0xFFFF8FE0);
        p.line(x - 46, y - 32, x + 46, y - 32, 1.6f, 0xFF7AF0FF);
        float beat = 0.85f + 0.15f * sin(t * 3);
        for (int side = -1; side <= 1; side += 2) {
            p.glow(x + side * 52, y + 6, 40, 18, a(0xFF2A55, 0.7f * beat));
            for (int k = 0; k < 3; k++) p.line(x + side * 30, y + 2 + k * 5, x + side * 72, y + 2 + k * 5, 2.6f, 0xFFFF4468);
        }
        p.shape(0xFFE8F4FF, x - 17, y + 4, x + 17, y + 4, x + 17, y + 13, x - 17, y + 13);
        p.line(x - 78, y + 19, x + 78, y + 19, 2, 0xFF3CE8FF);
    }

    private void aquarium(Painter p, float t) {
        for (int i = 0; i < 7; i++) {  // shafts of light
            float x = 60 + i * 148 + sin(t * 0.22 + i * 1.3) * 46, wide = 34 + 18 * sin(t * 0.31 + i * 2);
            p.shape(0x0CBFF3FF, x, -10, x + wide + 30, -10, x - 90, H, x - 250, H);
            p.shape(0x0EBFF3FF, x + 14, -10, x + wide, -10, x - 130, H, x - 200, H);
        }
        for (int i = 0; i < 16; i++) {  // ripples of light near the surface
            float[] b = bit[i + 260];
            p.glow(wrap(b[0] * W + t * 9 * (b[2] - 0.5f), W), 8 + b[1] * 40, 46 + 22 * sin(t + i), 4, a(0xE8FFF8, 0.22f + 0.14f * sin(t * 1.4 + i)));
        }
        for (int i = 0; i < 30; i++) {  // weed
            float[] b = bit[i + 300];
            float x = (i + b[0]) * W / 30, y = 532;
            int color = b[3] < 0.5f ? 0xFF1F8A62 : 0xFF35B86A, blades = 4 + (int) (b[2] * 5);
            if (i % 3 != 0) continue;
            for (int k = 1; k <= blades; k++) {
                float nx = x + sin(t * 0.9 + b[1] * 9 + k * 0.55f) * k * 1.6f, ny = y - 22;
                p.line(x, y, nx, ny, 8 - k * 0.65f, color);
                float side = k % 2 == 0 ? 1 : -1;
                p.shape(color, nx, ny, nx + side * 16, ny - 5, nx + side * 4, ny + 7);
                x = nx;
                y = ny;
            }
        }
        for (int i = 0; i < 2; i++) jelly(p, 235 + i * 480 + sin(t * 0.13 + i * 3) * 120, 140 + i * 70 + sin(t * 0.4 + i) * 45, 30 - i * 6, t + i * 2);
        int[] skin = {0xFF8A3D, 0xFFD23F, 0xFF5D8F, 0x4FE0D0, 0x9C7BFF, 0xFF6B5A};
        for (int i = 0; i < 18; i++) {  // a far-off shoal
            float[] b = bit[i + 340];
            float x = wrap(t * 26 + b[0] * 150, 1300) - 170, y = 150 + b[1] * 90 + sin(t * 1.2 + i) * 8;
            p.shape(0x8844A9C4, x + 9, y, x, y - 4, x - 7, y, x - 13, y - 4, x - 13, y + 4, x - 7, y, x, y + 4);
        }
        for (int i = 0; i < Math.max(4, count(10)); i++) {
            float[] b = bit[i + 100];
            float dir = b[0] < 0.5f ? -1 : 1, size = 16 + b[1] * 28;
            float x = wrap(b[2] * 1200 + dir * t * (22 + b[3] * 40), 1160) - 100;
            float y = 90 + b[4] * 350 + sin(t * 0.9 + i) * 14;
            fish(p, x, y, size, dir, skin[i % skin.length], i % 3, t + i);
        }
        for (int i = 0; i < count(45); i++) {
            float[] b = bit[i + 200];
            float y = H - wrap(t * (20 + b[1] * 35) + b[2] * H, H + 20), x = (i < 30 ? 150 + (i % 2) * 640 + b[0] * 30 : b[0] * W) + sin(t * 2 + i) * 6;
            float r = 1.5f + b[3] * 4;
            p.circle(x, y, r, 0x2EDDF8FF);
            p.line(x - r * 0.55f, y - r * 0.15f, x - r * 0.15f, y - r * 0.55f, Math.max(0.8f, r * 0.24f), 0xCCFFFFFF);
        }
    }

    private void fish(Painter p, float x, float y, float size, float dir, int rgb, int kind, float t) {
        int color = 0xFF000000 | rgb, dark = mix(rgb, 0x0A2A4A, 0.35f), pale = mix(rgb, 0xFFFFFF, 0.5f);
        float wag = sin(t * 7) * size * 0.2f, f = dir * size;
        p.shape(dark, x - f * 0.75f, y, x - f * 1.65f, y - size * 0.66f + wag, x - f * 1.38f, y + wag * 0.5f, x - f * 1.65f, y + size * 0.66f + wag);
        p.shape(dark, x - f * 0.35f, y - size * 0.45f, x - f * 0.3f, y - size * 0.95f, x + f * 0.35f, y - size * 0.5f);
        float[] body = new float[40];
        for (int k = 0; k < 20; k++) {
            float c = cos(k * Math.PI / 10), s = sin(k * Math.PI / 10);
            body[k * 2] = x + dir * c * size * (c > 0 ? 1.05f : 0.95f);
            body[k * 2 + 1] = y + s * size * (kind == 1 ? 0.72f : 0.58f) * (c < -0.5f ? 0.8f : 1);
        }
        p.shape(color, body);
        p.shape(a(pale & 0xFFFFFF, 0.75f), x - f * 0.6f, y + size * 0.22f, x, y + size * 0.48f, x + f * 0.65f, y + size * 0.24f, x, y + size * 0.14f);
        if (kind != 2) for (int k = 0; k < 2; k++) {
            float sx = x - f * 0.05f - f * 0.38f * k, h = size * (0.5f - 0.1f * k);
            p.line(sx, y - h, sx - f * 0.08f, y + h * 0.8f, size * 0.13f, kind == 0 ? 0xCCFFFFFF : dark);
        }
        p.shape(dark, x + f * 0.1f, y + size * 0.05f, x - f * 0.38f, y + size * 0.3f + wag * 0.4f, x - f * 0.05f, y + size * 0.36f);
        p.circle(x + f * 0.55f, y - size * 0.12f, size * 0.19f, 0xFFFFFFFF);
        p.circle(x + f * 0.6f, y - size * 0.12f, size * 0.11f, 0xFF10131F);
        p.circle(x + f * 0.63f, y - size * 0.17f, size * 0.04f, 0xFFFFFFFF);
    }

    private void jelly(Painter p, float x, float y, float size, float t) {
        float beat = 0.9f + 0.1f * sin(t * 2.4);
        p.glow(x, y, size * 2.6f, size * 2.6f, 0x3AFF9AE8);
        for (int i = -3; i <= 3; i++) {
            float px = x + i * size * 0.24f, py = y;
            for (int k = 1; k <= 5; k++) {
                float nx = x + i * size * 0.26f + sin(t * 2 - k * 0.8 + i) * k * 1.7f, ny = y + k * size * 0.36f;
                p.line(px, py, nx, ny, 1.6f, a(0xFFC4F0, 0.6f - k * 0.09f));
                px = nx;
                py = ny;
            }
        }
        float[] bell = new float[26];
        for (int k = 0; k <= 12; k++) {
            bell[k * 2] = x - cos(k * Math.PI / 12) * size * beat;
            bell[k * 2 + 1] = y - sin(k * Math.PI / 12) * size * (1.9f - beat);
        }
        p.shape(0x99F59BE6, bell);
        p.glow(x - size * 0.3f, y - size * 0.55f, size * 0.42f, size * 0.26f, 0xBBFFFFFF);
    }

    private void fireflies(Painter p, float t) {
        for (int i = 0; i < count(40); i++) {
            float[] b = bit[i + 100];
            p.circle(b[0] * W, b[1] * 250, 0.5f + b[2], a(0xFFFFFF, 0.8f * Math.max(0, sin(t * (0.6 + b[3]) + b[4] * 20))));
        }
        for (int i = 0; i < 9; i++) {  // the pond moving
            float[] b = bit[i + 140];
            float x = 340 + b[0] * 330 + sin(t * 0.6 + i) * 14, y = 484 + b[1] * 32;
            p.line(x - 14, y, x + 14, y, 1.2f, a(0xAFC8E0, 0.25f + 0.2f * sin(t + i)));
        }
        for (int i = 0; i < count(46); i++) {
            float[] b = bit[i];
            double sx = 0.2 + b[2] * 0.4, sy = 0.25 + b[4] * 0.3;
            float x = b[0] * W + sin(t * sx + b[3] * 9) * 70;
            float y = 215 + b[1] * 300 + cos(t * sy + b[2] * 9) * 45;
            float on = Math.max(0, sin(t * (0.6 + b[3]) + b[4] * 30));
            if (on > 0.05f) {
                for (int k = 1; k <= 3; k++) {  // a short trail
                    float back = t - k * 0.22f;
                    p.circle(b[0] * W + sin(back * sx + b[3] * 9) * 70, 215 + b[1] * 300 + cos(back * sy + b[2] * 9) * 45, 1.6f - k * 0.3f, a(0xE9FF6A, on * (0.4f - k * 0.1f)));
                }
                p.glow(x, y, 22, 22, a(0xD8FF5A, on * 0.6f));
                if (y > 400) p.glow(x, 512 + (y - 400) * 0.15f, 12, 3, a(0xD8FF5A, on * 0.35f));
            }
            p.circle(x, y, 2, a(0xFBFFC8, 0.2f + on * 0.8f));
        }
        for (int i = 0; i < 80; i++) {  // grass in front
            float[] b = bit[i + 300];
            float x = (i + b[0]) * 12, sway = sin(t * 0.7 + x * 0.02) * 9, tall = 24 + b[1] * (x < 260 || x > 700 ? 92 : 30);
            p.shape(b[2] < 0.5f ? 0xFF04100C : 0xFF071911, x - 4, H + 4, x + sway * 0.5f - 1.5f, H - tall * 0.6f, x + sway + (b[3] - 0.5f) * 22, H - tall, x + 4, H + 4);
        }
        shootingStar(p, t + 7, 15, 30);
    }

    private void rain(Painter p, float t) {
        // two depths: small dim columns behind, big bright ones in front
        for (int layer = 0; layer < 2; layer++) {
            boolean front = layer == 1;
            int columns = count(front ? 30 : 34), length = front ? 17 : 11;
            float size = front ? 18 : 11;
            for (int i = 0; i < columns; i++) {
                float[] b = bit[i + layer * 100];
                float x = (i + 0.2f + 0.6f * b[0]) * W / columns, speed = front ? 80 + b[1] * 150 : 35 + b[1] * 60;
                float head = wrap(t * speed + b[2] * 900, H + 340);
                if (front && head < H + 30) p.glow(x, head - size * 0.6f, 16, 20, 0x5540FF80);
                for (int k = 0; k < length; k++) {
                    float y = (float) Math.floor((head - k * size) / size) * size;
                    if (y < 0 || y > H + size) continue;
                    int n = Math.abs((int) (i * 31 + layer * 17 + y * 7 + (int) (t * 3 + k) / 4));
                    char c = n % 4 == 0 ? (char) ('0' + n % 10) : (char) (0xFF66 + n % 56);  // digits and half-width katakana
                    float fade = 1 - k / (float) length;
                    int color = k == 0 ? (front ? 0xFFF0FFF2 : 0x9946FF88) : k < 3 && front ? a(0x8CFFB0, fade)
                            : a(front ? 0x2CF56A : 0x159A48, front ? fade : fade * 0.6f);
                    p.letter(c, x, y, size, color);
                }
            }
        }
    }
}
