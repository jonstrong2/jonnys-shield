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

    /** How far the kept picture is shifted at time t, so it can drift. */
    float driftX(float t) { return scene == 2 ? sin(t * 0.03) * 40 : 0; }

    float driftY(float t) { return scene == 2 ? cos(t * 0.021) * 24 : 0; }

    void still(Painter p) {
        if (scene == 1) p.fade(0, H, 0xFF030308, 0xFF090912);
        if (scene == 2) nebula(p);
        if (scene == 3) p.fade(0, H, 0xFF020816, 0xFF0A1F2E);
        if (scene == 4) {
            p.fade(0, 330, 0xFF12042A, 0xFF7A1F6B);
            p.fade(330, H, 0xFF14021F, 0xFF05010C);
            p.glow(480, 300, 300, 230, 0x66FF4FA0);
        }
        if (scene == 5) p.fade(0, H, 0xFF0B6C92, 0xFF021B33);
        if (scene == 6) {
            p.fade(0, H, 0xFF050B1F, 0xFF10231B);
            p.glow(770, 90, 90, 90, 0x55DDE8FF);
            p.circle(770, 90, 34, 0xFFEFF3FF);
        }
        if (scene == 7) p.fade(0, H, 0xFF010602, 0xFF020C05);
    }

    private void nebula(Painter p) {
        p.fade(-40, H + 40, 0xFF04030D, 0xFF080518);
        Random r = new Random(11);
        int[][] clouds = {{0x7B2FF7, 240, 180}, {0x1FB6D9, 700, 360}, {0xE0407B, 560, 150}, {0x2D4BD8, 210, 420}, {0xF08A3C, 790, 110}};
        for (int[] c : clouds) {
            for (int i = 0; i < 46; i++) {
                float x = c[1] + (float) r.nextGaussian() * 95, y = c[2] + (float) r.nextGaussian() * 55;
                float size = 22 + r.nextFloat() * 90;
                p.glow(x, y, size * 1.4f, size, a(c[0], 0.05f + r.nextFloat() * 0.09f));
            }
        }
        for (int i = 0; i < 60; i++) {  // dark dust lanes give the clouds depth
            float x = 120 + i * 13 + (float) r.nextGaussian() * 30, y = 420 - i * 5 + (float) r.nextGaussian() * 30;
            p.glow(x, y, 55, 30, 0x2A02010A);
        }
        for (int i = 0; i < 500; i++) p.circle(r.nextFloat() * 1040 - 40, r.nextFloat() * 620 - 40, 0.4f + r.nextFloat() * 0.8f, a(0xFFFFFF, 0.2f + r.nextFloat() * 0.6f));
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
                    a(0xFFFFFF, 0.12f + 0.25f * (0.5f + 0.5f * sin(t * b[2] * 2 + b[3] * 9))));
        }
        // a slowly turning crystal; light enters one face and leaves as a fanning spectrum
        float cx = 390, cy = 285, size = 135;
        double turn = sin(t * 0.11) * 0.22;
        float[] v = new float[6];
        for (int i = 0; i < 3; i++) {
            double angle = turn - Math.PI / 2 + i * 2 * Math.PI / 3;
            v[i * 2] = cx + size * cos(angle);
            v[i * 2 + 1] = cy + size * sin(angle);
        }
        float inX = (v[0] + v[4]) / 2, inY = (v[1] + v[5]) / 2;       // middle of the left face
        float outX = (v[0] + v[2]) / 2, outY = (v[1] + v[3]) / 2;     // middle of the right face
        float fromY = inY + 70 + sin(t * 0.17) * 45;
        float pulse = 0.85f + 0.15f * sin(t * 1.3);
        p.line(-20, fromY, inX, inY, 12, a(0xFFFFFF, 0.10f * pulse));
        p.line(-20, fromY, inX, inY, 3, a(0xFFFFFF, 0.95f * pulse));
        int[] spectrum = {0xFF2A4D, 0xFF8A1F, 0xFFE234, 0x3FE06A, 0x2FB8FF, 0x4B55FF, 0xA63CFF};
        float aim = sin(t * 0.13) * 40;
        for (int i = 0; i < spectrum.length; i++) {
            float top = 150 + aim + i * 42, low = top + 42;
            p.shape(a(spectrum[i], 0.14f), outX, outY, W + 20, top - 6, W + 20, low + 6);
            p.shape(a(spectrum[i], 0.62f * pulse), outX, outY - 7 + i * 2, W + 20, top + 6, W + 20, low - 4, outX, outY - 5 + i * 2);
        }
        p.shape(a(0xBFD4FF, 0.10f), inX, inY, outX, outY - 7, outX, outY + 9);
        p.shape(a(0x8FA8FF, 0.07f), v);
        for (int i = 0; i < 3; i++) {
            float x1 = v[i * 2], y1 = v[i * 2 + 1], x2 = v[(i + 1) % 3 * 2], y2 = v[(i + 1) % 3 * 2 + 1];
            p.line(x1, y1, x2, y2, 9, a(0x9FB6FF, 0.16f));
            p.line(x1, y1, x2, y2, 2.2f, a(0xE8EEFF, 0.9f));
        }
        p.glow(v[0], v[1], 26 * pulse, 26 * pulse, 0x88FFFFFF);
    }

    private void stars(Painter p, float t) {
        for (int i = 0; i < count(170); i++) {  // flying through: stars rush out from the middle
            float[] b = bit[i];
            float z = 1 - wrap(t * (0.04f + b[3] * 0.05f) + b[2], 1);
            float x = 480 + (b[0] - 0.5f) * 260 / (z + 0.08f), y = 270 + (b[1] - 0.5f) * 180 / (z + 0.08f);
            if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
            float bright = Math.min(1, (1 - z) * 1.6f);
            int tint = b[4] < 0.2f ? 0xA8C8FF : b[4] > 0.85f ? 0xFFD9B0 : 0xFFFFFF;
            p.circle(x, y, 0.4f + (1 - z) * 2.2f, a(tint, bright));
            if (i % 23 == 0) p.glow(x, y, 14 * (1 - z) + 3, 14 * (1 - z) + 3, a(tint, bright * 0.5f));
        }
        float s = wrap(t, 11);
        if (s < 0.9f) {  // shooting star
            float x = 120 + wrap((float) Math.floor(t / 11) * 331, 600) + s * 420, y = 60 + s * 170;
            p.line(x - 90, y - 36, x, y, 2, a(0xFFFFFF, 0.7f * (1 - s)));
            p.glow(x, y, 9, 9, a(0xFFFFFF, 1 - s));
        }
    }

    private void aurora(Painter p, float t) {
        for (int i = 0; i < count(130); i++) {
            float[] b = bit[i];
            p.circle(b[0] * W, b[1] * 420, 0.5f + b[2], a(0xFFFFFF, 0.25f + 0.5f * (0.5f + 0.5f * sin(t * (0.5 + b[3]) + b[4] * 20))));
        }
        int[] colors = {0x34F5A5, 0x23C9E8, 0x8E5CF7};
        for (int band = 0; band < 3; band++) {
            for (int x = -20; x <= W + 20; x += 24) {
                float y = 150 + band * 62 + sin(x * 0.006 + t * 0.22 + band * 2) * 60 + sin(x * 0.017 - t * 0.31) * 22;
                float tall = 80 + 55 * sin(x * 0.011 + t * 0.4 + band);
                p.glow(x, y - tall / 2, 30, tall, a(colors[band], 0.13f + 0.08f * sin(x * 0.03 + t * 0.7)));
            }
        }
        p.shape(0xFF020A0E, 0, H, 0, 450, 140, 395, 260, 455, 420, 385, 590, 465, 740, 405, 860, 450, W, 420, W, H);
    }

    private void synthwave(Painter p, float t) {
        for (int i = 0; i < count(80); i++) {
            float[] b = bit[i];
            p.circle(b[0] * W, b[1] * 210, 0.6f + b[2], a(0xFFFFFF, 0.3f + 0.5f * (0.5f + 0.5f * sin(t + b[3] * 20))));
        }
        for (int y = 160; y < 330; y += 4) {  // striped sun
            float dy = y - 270, half = (float) Math.sqrt(Math.max(0, 112 * 112 - dy * dy));
            if (y > 252 && wrap(y - t * 9, 22) < (y - 250) / 9f) continue;
            float mix = (y - 160) / 170f;
            p.shape(0xFF000000 | 0xFF << 16 | (int) (222 - 160 * mix) << 8 | (int) (70 + 90 * mix),
                    480 - half, y, 480 + half, y, 480 + half, y + 4.5f, 480 - half, y + 4.5f);
        }
        p.shape(0xFF1B0733, 0, 332, 0, 300, 90, 250, 190, 318, 260, 290, 340, 332);
        p.shape(0xFF1B0733, 620, 332, 700, 280, 770, 310, 870, 245, W, 305, W, 332);
        p.line(0, 332, W, 332, 3, 0xFFFF4FD8);
        for (int i = -14; i <= 14; i++) p.line(480 + i * 14, 332, 480 + i * 150, H, 1.6f, 0xAA22E0FF);
        for (int i = 0; i < 12; i++) {
            float d = wrap(i + t * 1.2f, 12) / 12f, y = 332 + d * d * 210;
            p.line(0, y, W, y, 0.8f + d * 2, a(0x22E0FF, 0.25f + d * 0.7f));
        }
    }

    private void aquarium(Painter p, float t) {
        for (int i = 0; i < 6; i++) {  // shafts of light
            float x = 80 + i * 170 + sin(t * 0.2 + i) * 40;
            p.shape(0x10BFF3FF, x, 0, x + 55, 0, x - 60, H, x - 190, H);
        }
        p.shape(0xFF0E2A33, 0, H, 0, 500, 200, 478, 430, 508, 640, 470, 820, 500, W, 485, W, H);
        for (int i = 0; i < 26; i++) {  // weed
            float[] b = bit[i + 300];
            float x = b[0] * W, y = 515, lean = sin(t * 0.8 + b[1] * 9) * 12;
            for (int k = 1; k <= 3 + (int) (b[2] * 4); k++) {
                float nx = x + lean * k / 3f, ny = y - 24;
                p.line(x, y, nx, ny, 7 - k * 0.7f, b[3] < 0.5f ? 0xFF1F7A55 : 0xFF2E9B4F);
                x = nx;
                y = ny;
            }
        }
        int[] skin = {0xFF8A3D, 0xFFD23F, 0xFF5D8F, 0x4FE0D0, 0x9C7BFF, 0xFF6B5A};
        for (int i = 0; i < Math.max(4, count(11)); i++) {
            float[] b = bit[i + 100];
            float dir = b[0] < 0.5f ? -1 : 1, size = 14 + b[1] * 30;
            float x = wrap(b[2] * 1200 + dir * t * (22 + b[3] * 40), 1160) - 100;
            float y = 60 + b[4] * 390 + sin(t * 0.9 + i) * 14;
            int color = 0xFF000000 | skin[i % skin.length];
            float wag = sin(t * 7 + i) * size * 0.18f;
            p.shape(color, x - dir * size * 0.8f, y, x - dir * size * 1.6f, y - size * 0.6f + wag, x - dir * size * 1.6f, y + size * 0.6f + wag);
            float[] body = new float[32];
            for (int k = 0; k < 16; k++) {
                body[k * 2] = x + cos(k * Math.PI / 8) * size;
                body[k * 2 + 1] = y + sin(k * Math.PI / 8) * size * 0.58f;
            }
            p.shape(color, body);
            p.circle(x + dir * size * 0.55f, y - size * 0.12f, size * 0.16f, 0xFFFFFFFF);
            p.circle(x + dir * size * 0.6f, y - size * 0.12f, size * 0.09f, 0xFF10131F);
        }
        for (int i = 0; i < count(45); i++) {
            float[] b = bit[i + 200];
            float y = H - wrap(t * (20 + b[1] * 35) + b[2] * H, H + 20), x = b[0] * W + sin(t * 2 + i) * 6;
            float r = 1.5f + b[3] * 4;
            p.circle(x, y, r, 0x33DDF8FF);
            p.circle(x - r * 0.3f, y - r * 0.3f, r * 0.3f, 0xAAFFFFFF);
        }
    }

    private void fireflies(Painter p, float t) {
        p.shape(0xFF07140F, 0, H, 0, 430, 180, 380, 380, 440, 560, 400, 760, 450, W, 395, W, H);
        for (int i = 0; i < 90; i++) {
            float[] b = bit[i + 300];
            float x = b[0] * W, sway = sin(t * 0.7 + x * 0.02) * 9;
            p.line(x, H, x + sway, H - 30 - b[1] * 75, 3, 0xFF0C2416);
        }
        for (int i = 0; i < count(60); i++) {
            float[] b = bit[i];
            float x = b[0] * W + sin(t * (0.2 + b[2] * 0.4) + b[3] * 9) * 70;
            float y = 170 + b[1] * 340 + cos(t * (0.25 + b[4] * 0.3) + b[2] * 9) * 45;
            float on = Math.max(0, sin(t * (0.6 + b[3]) + b[4] * 30));
            p.glow(x, y, 16, 16, a(0xE9FF6A, on * 0.6f));
            p.circle(x, y, 1.8f, a(0xFBFFC8, 0.25f + on * 0.75f));
        }
    }

    private void rain(Painter p, float t) {
        int columns = count(40);
        for (int i = 0; i < columns; i++) {
            float[] b = bit[i];
            float x = (i + 0.5f) * W / columns, speed = 60 + b[1] * 150, size = 15;
            float head = wrap(t * speed + b[2] * 900, H + 320);
            for (int k = 0; k < 16; k++) {
                float y = (float) Math.floor((head - k * size) / size) * size;
                if (y < 0 || y > H + size) continue;
                char c = (char) ('!' + Math.abs((int) (i * 31 + y * 7 + (int) (t * 3 + k) / 4)) % 90);
                p.letter(c, x, y, size, k == 0 ? 0xFFE8FFE8 : a(0x3CFF6E, 1 - k / 16f));
            }
        }
    }
}
