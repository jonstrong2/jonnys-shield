package com.myshield.home;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.*;
import android.content.pm.*;
import android.graphics.*;
import android.graphics.drawable.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.text.TextUtils;
import android.view.*;
import android.widget.*;
import com.google.zxing.*;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import java.io.*;
import java.util.*;

public class MainActivity extends Activity {
    private static final String[] BG_NAMES = {"Midnight", "Pure black", "Ocean", "Forest", "Plum", "Sunset", "Slate"};
    private static final int[][] BG = {
        {0xFF0B1020, 0xFF1C2541}, {0xFF000000, 0xFF000000}, {0xFF031B34, 0xFF0A5C7A},
        {0xFF07140D, 0xFF1E4D32}, {0xFF160A22, 0xFF4A1D5C}, {0xFF2B1028, 0xFFB4532A},
        {0xFF1A1D23, 0xFF3A404C}};
    private static final String[] AC_NAMES = {"Nvidia green", "Sky blue", "White", "Gold", "Red", "Pink", "Purple"};
    private static final int[] AC = {0xFF76B900, 0xFF38BDF8, 0xFFFFFFFF, 0xFFFFC53D, 0xFFFF5252, 0xFFFF6FB5, 0xFFA78BFA};
    private static final String[] SHAPES = {"Square", "Rounded", "Very round"};
    private static final int[] RADII = {0, 12, 34};

    private SharedPreferences prefs;
    private final List<App> apps = new ArrayList<App>();
    private String focusPkg;
    private boolean showAll, picking;
    private PhoneServer server;
    private AlertDialog phoneDialog;

    private static class App {
        String pkg, label;
        Intent launch;
        Drawable banner, icon;
    }

    private final BroadcastReceiver packages = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) { loadApps(); draw(); }
    };

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("look", MODE_PRIVATE);
        IntentFilter f = new IntentFilter(Intent.ACTION_PACKAGE_ADDED);
        f.addAction(Intent.ACTION_PACKAGE_REMOVED);
        f.addAction(Intent.ACTION_PACKAGE_CHANGED);
        f.addDataScheme("package");
        registerReceiver(packages, f);
    }

    @Override protected void onDestroy() {
        unregisterReceiver(packages);
        super.onDestroy();
    }

    @Override protected void onResume() {
        super.onResume();
        loadApps();
        draw();
        if (!prefs.contains("favs") && !picking) pickFavorites();
    }

    @Override protected void onStop() {
        closePhone();
        showAll = false;
        super.onStop();
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        showAll = false;
        draw();
    }

    @Override public void onBackPressed() {
        if (showAll) {
            showAll = false;
            focusPkg = "#all";
            draw();
        }
    }

    private void loadApps() {
        apps.clear();
        PackageManager pm = getPackageManager();
        Set<String> seen = new HashSet<String>();
        seen.add(getPackageName());
        for (String cat : new String[]{Intent.CATEGORY_LEANBACK_LAUNCHER, Intent.CATEGORY_LAUNCHER}) {
            Intent q = new Intent(Intent.ACTION_MAIN).addCategory(cat);
            for (ResolveInfo r : pm.queryIntentActivities(q, 0)) {
                ActivityInfo ai = r.activityInfo;
                if (!seen.add(ai.packageName)) continue;
                App a = new App();
                a.pkg = ai.packageName;
                a.label = r.loadLabel(pm).toString();
                a.launch = new Intent(Intent.ACTION_MAIN).addCategory(cat)
                        .setClassName(ai.packageName, ai.name).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                a.banner = ai.loadBanner(pm);
                a.icon = r.loadIcon(pm);
                apps.add(a);
            }
        }
        Collections.sort(apps, new Comparator<App>() {
            public int compare(App x, App y) { return x.label.compareToIgnoreCase(y.label); }
        });
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
    private int accent() { return AC[prefs.getInt("accent", 0)]; }

    private Drawable box(int fill, int stroke) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(fill);
        g.setCornerRadius(dp(RADII[prefs.getInt("shape", 1)]));
        if (stroke != 0) g.setStroke(dp(3), stroke);
        return g;
    }

    private TextView text(String s, int sp, int color) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(color);
        return t;
    }

    private void focusable(final View v) {
        v.setFocusable(true);
        v.setClickable(true);
        v.setBackground(box(0x22FFFFFF, 0));
        v.setOnFocusChangeListener(new View.OnFocusChangeListener() {
            public void onFocusChange(View x, boolean has) {
                x.setBackground(box(has ? 0x44FFFFFF : 0x22FFFFFF, has ? accent() : 0));
                x.animate().scaleX(has ? 1.08f : 1f).scaleY(has ? 1.08f : 1f).setDuration(120).start();
                if (has && x.getTag() != null) focusPkg = (String) x.getTag();
            }
        });
    }

    private File wallpaperFile() { return new File(getFilesDir(), "wallpaper.jpg"); }

    private Drawable background() {
        Bitmap bm = BitmapFactory.decodeFile(wallpaperFile().getPath());
        if (bm == null) return new GradientDrawable(GradientDrawable.Orientation.TL_BR, BG[prefs.getInt("bg", 0)]);
        final Drawable photo = new BitmapDrawable(getResources(), bm) {
            @Override public void draw(Canvas c) {  // fill the screen without stretching
                Bitmap b = getBitmap();
                Rect to = getBounds();
                float scale = Math.max(to.width() / (float) b.getWidth(), to.height() / (float) b.getHeight());
                int w = Math.round(to.width() / scale), h = Math.round(to.height() / scale);
                int x = (b.getWidth() - w) / 2, y = (b.getHeight() - h) / 2;
                c.drawBitmap(b, new Rect(x, y, x + w, y + h), to, getPaint());
            }
        };
        return new LayerDrawable(new Drawable[]{photo, new ColorDrawable(0x55000000)});
    }

    private List<String> favorites() {
        String s = prefs.getString("favs", "");
        return s.isEmpty() ? new ArrayList<String>() : new ArrayList<String>(Arrays.asList(s.split(",")));
    }

    private void saveFavorites(List<String> f) {
        prefs.edit().putString("favs", TextUtils.join(",", f)).apply();
    }

    private App app(String pkg) {
        for (App a : apps) if (a.pkg.equals(pkg)) return a;
        return null;
    }

    private int tileWidth() {
        return (getResources().getDisplayMetrics().widthPixels - dp(96 + 28)) / prefs.getInt("cols", 5) - dp(16);
    }

    private LinearLayout.LayoutParams tileParams(int width) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(width, -2);
        p.setMargins(dp(8), dp(10), dp(8), dp(10));
        return p;
    }

    private LinearLayout column() {
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setClipChildren(false);
        l.setClipToPadding(false);
        return l;
    }

    private View actionTile(String id, String label, int width, View.OnClickListener l) {
        TextView t = text(label, 16, Color.WHITE);
        t.setGravity(Gravity.CENTER);
        t.setTag(id);
        t.setMinHeight((width - dp(8)) * 9 / 16 + dp(8));
        focusable(t);
        t.setOnClickListener(l);
        return t;
    }

    private View heading(String s) {
        TextView t = text(s, 18, 0xDDFFFFFF);
        t.setPadding(dp(8), dp(14), 0, 0);
        return t;
    }

    /** A sideways-scrolling row of tiles. */
    private LinearLayout addRow(LinearLayout page, String name) {
        page.addView(heading(name));
        LinearLayout row = new LinearLayout(this);
        row.setClipChildren(false);
        row.setClipToPadding(false);
        row.setPadding(dp(14), 0, dp(14), 0);
        HorizontalScrollView h = new HorizontalScrollView(this);
        h.setHorizontalScrollBarEnabled(false);
        h.setClipChildren(false);
        h.setClipToPadding(false);
        h.addView(row);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
        p.setMargins(-dp(14), 0, -dp(14), 0);
        page.addView(h, p);
        return row;
    }

    private void draw() {
        if (prefs.getBoolean("awake", false)) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        final String keep = focusPkg;

        LinearLayout root = column();
        root.setBackground(background());
        root.setPadding(dp(48), dp(27), dp(48), 0);

        LinearLayout top = new LinearLayout(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        TextView title = text(showAll ? "All apps" : prefs.getString("title", "Jonny's Shield"), 28, Color.WHITE);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        top.addView(title, new LinearLayout.LayoutParams(0, -2, 1));
        if (prefs.getBoolean("clock", true)) {
            TextClock c = new TextClock(this);
            c.setTextSize(24);
            c.setTextColor(Color.WHITE);
            top.addView(c);
        }
        root.addView(top);

        LinearLayout page = column();
        page.setPadding(dp(14), dp(6), dp(14), dp(40));
        int width = tileWidth();
        if (showAll) {
            drawAll(page, width);
        } else {
            drawHome(page, width);
        }
        ScrollView scroll = new ScrollView(this);
        scroll.setClipToPadding(false);
        scroll.addView(page);
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(-1, 0, 1);
        sp.setMargins(-dp(14), 0, -dp(14), 0);
        root.addView(scroll, sp);
        setContentView(root);
        View focus = keep == null ? null : page.findViewWithTag(keep);
        if (focus == null) focus = page.findViewWithTag("#first");
        if (focus == null) focus = firstFocusable(page);
        if (focus != null) focus.requestFocus();
    }

    private View firstFocusable(View v) {
        if (v.isFocusable() && v.isClickable()) return v;
        if (v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) v;
            for (int i = 0; i < g.getChildCount(); i++) {
                View f = firstFocusable(g.getChildAt(i));
                if (f != null) return f;
            }
        }
        return null;
    }

    private void drawHome(LinearLayout page, int width) {
        LinearLayout favs = addRow(page, "Favorites");
        for (String pkg : favorites()) {
            App a = app(pkg);
            if (a != null) favs.addView(tile(a, width), tileParams(width));
        }
        if (favs.getChildCount() == 0) {
            favs.addView(actionTile("#add", "+ Add apps", width, new View.OnClickListener() {
                public void onClick(View v) { pickFavorites(); }
            }), tileParams(width));
        }

        LinearLayout mine = addRow(page, "Jonny's");
        mine.addView(actionTile("#phone", "Wallpaper\nfrom phone", width, new View.OnClickListener() {
            public void onClick(View v) { openPhone(); }
        }), tileParams(width));

        LinearLayout bottom = new LinearLayout(this);
        bottom.setPadding(0, dp(26), 0, 0);
        bottom.setClipChildren(false);
        bottom.addView(button("All apps", "#all", new View.OnClickListener() {
            public void onClick(View v) { showAll = true; focusPkg = null; draw(); }
        }));
        bottom.addView(button("Settings", "#settings", new View.OnClickListener() {
            public void onClick(View v) { open(new Intent(Settings.ACTION_SETTINGS)); }
        }));
        bottom.addView(button("Customize", "#custom", new View.OnClickListener() {
            public void onClick(View v) { customize(); }
        }));
        page.addView(bottom);
    }

    private void drawAll(LinearLayout page, int width) {
        int cols = prefs.getInt("cols", 5), n = 0;
        LinearLayout row = null;
        for (App a : apps) {
            if (n++ % cols == 0) {
                row = new LinearLayout(this);
                row.setClipChildren(false);
                page.addView(row);
            }
            row.addView(tile(a, width), tileParams(width));
        }
    }

    private View button(String label, String id, View.OnClickListener l) {
        TextView t = text(label, 18, Color.WHITE);
        t.setTag(id);
        t.setPadding(dp(20), dp(10), dp(20), dp(10));
        focusable(t);
        t.setOnClickListener(l);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, -2);
        p.setMargins(dp(8), 0, dp(8), 0);
        t.setLayoutParams(p);
        return t;
    }

    private View tile(final App a, int width) {
        LinearLayout t = new LinearLayout(this);
        t.setOrientation(LinearLayout.VERTICAL);
        t.setGravity(Gravity.CENTER);
        t.setPadding(dp(4), dp(4), dp(4), dp(4));
        t.setTag(a.pkg);
        ImageView img = new ImageView(this);
        img.setImageDrawable(a.banner != null ? a.banner : a.icon);
        img.setScaleType(ImageView.ScaleType.FIT_CENTER);
        if (a.banner == null) img.setPadding(0, dp(12), 0, dp(12));
        t.addView(img, new LinearLayout.LayoutParams(-1, (width - dp(8)) * 9 / 16));
        if (prefs.getBoolean("names", true)) {
            TextView name = text(a.label, 14, Color.WHITE);
            name.setGravity(Gravity.CENTER);
            name.setSingleLine(true);
            name.setEllipsize(TextUtils.TruncateAt.END);
            t.addView(name, new LinearLayout.LayoutParams(-1, -2));
        }
        t.setContentDescription(a.label);
        focusable(t);
        t.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) { open(a.launch); }
        });
        t.setOnLongClickListener(new View.OnLongClickListener() {
            public boolean onLongClick(View v) { appMenu(a); return true; }
        });
        return t;
    }

    private void open(Intent i) {
        try { startActivity(i); }
        catch (Exception e) { Toast.makeText(this, "Couldn't open that", Toast.LENGTH_SHORT).show(); }
    }

    private void appMenu(final App a) {
        final List<String> f = favorites();
        final boolean fav = f.contains(a.pkg);
        final List<String> items = new ArrayList<String>();
        items.add(fav ? "Remove from favorites" : "Add to favorites");
        if (fav && !showAll) {
            items.add("Move left");
            items.add("Move right");
        }
        items.add("App info / uninstall");
        new AlertDialog.Builder(this).setTitle(a.label)
            .setItems(items.toArray(new String[0]), new DialogInterface.OnClickListener() {
                public void onClick(DialogInterface d, int which) {
                    String what = items.get(which);
                    if (what.startsWith("App info")) {
                        open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + a.pkg)));
                        return;
                    }
                    int i = f.indexOf(a.pkg);
                    if (what.startsWith("Add")) f.add(a.pkg);
                    else if (what.startsWith("Remove")) f.remove(i);
                    else Collections.swap(f, i, neighbor(f, i, what.equals("Move left") ? -1 : 1));
                    saveFavorites(f);
                    focusPkg = a.pkg;
                    draw();
                }
            }).show();
    }

    /** Next installed favorite in that direction, or i itself at the end of the row. */
    private int neighbor(List<String> f, int i, int step) {
        for (int j = i + step; j >= 0 && j < f.size(); j += step) {
            if (app(f.get(j)) != null) return j;
        }
        return i;
    }

    private void pickFavorites() {
        picking = true;
        final List<String> f = favorites();
        final String[] names = new String[apps.size()], pkgs = new String[apps.size()];
        final boolean[] on = new boolean[apps.size()];
        for (int i = 0; i < names.length; i++) {
            names[i] = apps.get(i).label;
            pkgs[i] = apps.get(i).pkg;
            on[i] = f.contains(pkgs[i]);
        }
        new AlertDialog.Builder(this).setTitle("Which apps do you use?")
            .setMultiChoiceItems(names, on, new DialogInterface.OnMultiChoiceClickListener() {
                public void onClick(DialogInterface d, int which, boolean checked) { on[which] = checked; }
            })
            .setPositiveButton("Done", new DialogInterface.OnClickListener() {
                public void onClick(DialogInterface d, int which) {
                    for (int i = 0; i < pkgs.length; i++) {
                        if (on[i] && !f.contains(pkgs[i])) f.add(pkgs[i]);
                        if (!on[i]) f.remove(pkgs[i]);
                    }
                    saveFavorites(f);
                }
            })
            .setOnDismissListener(new DialogInterface.OnDismissListener() {
                public void onDismiss(DialogInterface d) {
                    picking = false;
                    if (!prefs.contains("favs")) saveFavorites(f);
                    focusPkg = null;
                    draw();
                }
            }).show();
    }

    private void openPhone() {
        closePhone();
        server = new PhoneServer(new PhoneServer.Handler() {
            public boolean setWallpaper(byte[] data) { return storeWallpaper(data); }
            public void clearWallpaper() {
                wallpaperFile().delete();
                redraw();
            }
        });
        String url = server.start();
        if (url == null) {
            Toast.makeText(this, "Connect the Shield to your network first", Toast.LENGTH_LONG).show();
            return;
        }
        LinearLayout box = column();
        box.setGravity(Gravity.CENTER_HORIZONTAL);
        box.setPadding(dp(24), dp(12), dp(24), 0);
        ImageView code = new ImageView(this);
        code.setImageBitmap(qr(url));
        box.addView(code, new LinearLayout.LayoutParams(dp(220), dp(220)));
        TextView help = text("Scan with your phone camera (same Wi-Fi).\nOr type: " + url, 15, Color.WHITE);
        help.setGravity(Gravity.CENTER);
        help.setPadding(0, dp(12), 0, 0);
        box.addView(help);
        ScrollView sv = new ScrollView(this);
        sv.addView(box);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        phoneDialog = new AlertDialog.Builder(this).setTitle("Wallpaper from phone").setView(sv)
            .setPositiveButton("Done", null)
            .setOnDismissListener(new DialogInterface.OnDismissListener() {
                public void onDismiss(DialogInterface d) {
                    server.stop();
                    draw();
                }
            }).show();
    }

    private void closePhone() {
        if (phoneDialog != null) phoneDialog.dismiss();
        if (server != null) server.stop();
        phoneDialog = null;
    }

    private Bitmap qr(String s) {
        try {
            Map<EncodeHintType, Object> hints = new HashMap<EncodeHintType, Object>();
            hints.put(EncodeHintType.MARGIN, 2);
            BitMatrix m = new QRCodeWriter().encode(s, BarcodeFormat.QR_CODE, 480, 480, hints);
            int[] px = new int[480 * 480];
            for (int i = 0; i < px.length; i++) px[i] = m.get(i % 480, i / 480) ? Color.BLACK : Color.WHITE;
            return Bitmap.createBitmap(px, 480, 480, Bitmap.Config.ARGB_8888);
        } catch (WriterException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Called from the phone server's thread. */
    private synchronized boolean storeWallpaper(byte[] data) {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(data, 0, data.length, o);
        if (o.outWidth <= 0 || o.outWidth > 4096 || o.outHeight > 4096) return false;
        File tmp = new File(getFilesDir(), "wallpaper.tmp");
        try {
            FileOutputStream out = new FileOutputStream(tmp);
            try { out.write(data); } finally { out.close(); }
        } catch (IOException e) {
            return false;
        }
        if (!tmp.renameTo(wallpaperFile())) return false;
        redraw();
        return true;
    }

    private void redraw() {
        runOnUiThread(new Runnable() {
            public void run() { draw(); }
        });
    }

    private static String onOff(boolean b) { return b ? "On" : "Off"; }

    private void customize() {
        final boolean names = prefs.getBoolean("names", true), clock = prefs.getBoolean("clock", true),
                awake = prefs.getBoolean("awake", false), take = prefs.getBoolean("takeover", true);
        String[] items = {
            "Choose my apps",
            "Title: " + prefs.getString("title", "Jonny's Shield"),
            "Background color: " + BG_NAMES[prefs.getInt("bg", 0)],
            "Highlight color: " + AC_NAMES[prefs.getInt("accent", 0)],
            "Tiles per row: " + prefs.getInt("cols", 5),
            "Tile corners: " + SHAPES[prefs.getInt("shape", 1)],
            "App names: " + onOff(names),
            "Clock: " + onOff(clock),
            "Keep screen awake here: " + onOff(awake),
            "Replace the stock home screen: " + onOff(take),
            "Turn on the 'always on' service"};
        new AlertDialog.Builder(this).setTitle("Customize").setItems(items, new DialogInterface.OnClickListener() {
            public void onClick(DialogInterface d, int which) {
                SharedPreferences.Editor e = prefs.edit();
                switch (which) {
                    case 0: pickFavorites(); return;
                    case 1: editTitle(); return;
                    case 2: choose("Background color", BG_NAMES, "bg", 0); return;
                    case 3: choose("Highlight color", AC_NAMES, "accent", 0); return;
                    case 4: e.putInt("cols", prefs.getInt("cols", 5) >= 7 ? 3 : prefs.getInt("cols", 5) + 1); break;
                    case 5: choose("Tile corners", SHAPES, "shape", 1); return;
                    case 6: e.putBoolean("names", !names); break;
                    case 7: e.putBoolean("clock", !clock); break;
                    case 8: e.putBoolean("awake", !awake); break;
                    case 9: e.putBoolean("takeover", !take); break;
                    default: open(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)); return;
                }
                e.apply();
                draw();
                customize();
            }
        }).show();
    }

    private void choose(String title, String[] names, final String key, int def) {
        new AlertDialog.Builder(this).setTitle(title)
            .setSingleChoiceItems(names, prefs.getInt(key, def), new DialogInterface.OnClickListener() {
                public void onClick(DialogInterface d, int which) {
                    prefs.edit().putInt(key, which).apply();
                    d.dismiss();
                    draw();
                    customize();
                }
            }).show();
    }

    private void editTitle() {
        final EditText in = new EditText(this);
        in.setSingleLine(true);
        in.setText(prefs.getString("title", "Jonny's Shield"));
        new AlertDialog.Builder(this).setTitle("Title").setView(in)
            .setPositiveButton("Save", new DialogInterface.OnClickListener() {
                public void onClick(DialogInterface d, int which) {
                    prefs.edit().putString("title", in.getText().toString()).apply();
                    draw();
                }
            }).setNegativeButton("Cancel", null).show();
    }
}
