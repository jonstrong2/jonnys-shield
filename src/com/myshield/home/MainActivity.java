package com.myshield.home;

import android.Manifest;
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
import java.io.File;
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
    }

    @Override public void onBackPressed() { /* this is home: nowhere to go back to */ }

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
        final List<String> order = order();
        Collections.sort(apps, new Comparator<App>() {
            public int compare(App x, App y) {
                int i = order.indexOf(x.pkg), j = order.indexOf(y.pkg);
                if (i < 0) i = Integer.MAX_VALUE;
                if (j < 0) j = Integer.MAX_VALUE;
                return i != j ? (i < j ? -1 : 1) : x.label.compareToIgnoreCase(y.label);
            }
        });
    }

    private List<String> order() {
        String s = prefs.getString("order", "");
        return s.isEmpty() ? new ArrayList<String>() : new ArrayList<String>(Arrays.asList(s.split(",")));
    }

    private Set<String> hidden() {
        return new HashSet<String>(prefs.getStringSet("hidden", new HashSet<String>()));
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

    private Drawable background() {
        if (prefs.getBoolean("wallpaper", false)) {
            File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
            for (String n : new String[]{"wallpaper.jpg", "wallpaper.png", "wallpaper.jpeg"}) {
                File f = new File(dir, n);
                BitmapFactory.Options o = new BitmapFactory.Options();
                o.inJustDecodeBounds = true;
                BitmapFactory.decodeFile(f.getPath(), o);
                if (o.outWidth <= 0) continue;
                o.inJustDecodeBounds = false;
                o.inSampleSize = Math.max(1, o.outWidth / 1920);
                Bitmap bm = BitmapFactory.decodeFile(f.getPath(), o);
                if (bm != null) return new BitmapDrawable(getResources(), bm);
            }
        }
        return new GradientDrawable(GradientDrawable.Orientation.TL_BR, BG[prefs.getInt("bg", 0)]);
    }

    private void draw() {
        if (prefs.getBoolean("awake", false)) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        final String keep = focusPkg;

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackground(background());
        root.setPadding(dp(48), dp(27), dp(48), 0);
        root.setClipToPadding(false);
        root.setClipChildren(false);

        LinearLayout top = new LinearLayout(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setClipChildren(false);
        TextView title = text(prefs.getString("title", "Jonny's Shield"), 30, Color.WHITE);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        top.addView(title, new LinearLayout.LayoutParams(0, -2, 1));
        if (prefs.getBoolean("clock", true)) {
            TextClock c = new TextClock(this);
            c.setTextSize(24);
            c.setTextColor(Color.WHITE);
            c.setPadding(0, 0, dp(24), 0);
            top.addView(c);
        }
        top.addView(button("Settings", new View.OnClickListener() {
            public void onClick(View v) { open(new Intent(Settings.ACTION_SETTINGS)); }
        }));
        top.addView(button("Customize", new View.OnClickListener() {
            public void onClick(View v) { customize(); }
        }));
        root.addView(top);

        LinearLayout grid = new LinearLayout(this);
        grid.setOrientation(LinearLayout.VERTICAL);
        grid.setPadding(dp(14), dp(18), dp(14), dp(40));
        grid.setClipChildren(false);
        grid.setClipToPadding(false);
        int cols = prefs.getInt("cols", 5);
        int width = (getResources().getDisplayMetrics().widthPixels - dp(96 + 28)) / cols - dp(16);
        Set<String> hide = hidden();
        LinearLayout row = null;
        View focus = null, first = null;
        int n = 0;
        for (App a : apps) {
            if (hide.contains(a.pkg)) continue;
            if (n % cols == 0) {
                row = new LinearLayout(this);
                row.setClipChildren(false);
                grid.addView(row);
            }
            View tile = tile(a, width);
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(width, -2);
            p.setMargins(dp(8), dp(10), dp(8), dp(10));
            row.addView(tile, p);
            if (first == null) first = tile;
            if (a.pkg.equals(keep)) focus = tile;
            n++;
        }
        ScrollView scroll = new ScrollView(this);
        scroll.setClipToPadding(false);
        scroll.addView(grid);
        root.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(root);
        if (focus == null) focus = first;
        if (focus != null) focus.requestFocus();
    }

    private View button(String label, View.OnClickListener l) {
        TextView t = text(label, 18, Color.WHITE);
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
        String[] items = {"Move to front", "Move left", "Move right", "Hide", "App info / uninstall"};
        new AlertDialog.Builder(this).setTitle(a.label).setItems(items, new DialogInterface.OnClickListener() {
            public void onClick(DialogInterface d, int which) {
                if (which == 4) {
                    open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + a.pkg)));
                    return;
                }
                if (which == 3) {
                    Set<String> h = hidden();
                    h.add(a.pkg);
                    prefs.edit().putStringSet("hidden", h).apply();
                } else {
                    move(a, which);
                }
                focusPkg = a.pkg;
                loadApps();
                draw();
            }
        }).show();
    }

    private void move(App a, int which) {
        Set<String> hide = hidden();
        List<String> shown = new ArrayList<String>(), rest = new ArrayList<String>();
        for (App x : apps) (hide.contains(x.pkg) ? rest : shown).add(x.pkg);
        int i = shown.indexOf(a.pkg);
        int to = which == 0 ? 0 : which == 1 ? Math.max(0, i - 1) : Math.min(shown.size() - 1, i + 1);
        shown.remove(i);
        shown.add(to, a.pkg);
        shown.addAll(rest);
        prefs.edit().putString("order", TextUtils.join(",", shown)).apply();
    }

    private static String onOff(boolean b) { return b ? "On" : "Off"; }

    private void customize() {
        final boolean names = prefs.getBoolean("names", true), clock = prefs.getBoolean("clock", true),
                wall = prefs.getBoolean("wallpaper", false), awake = prefs.getBoolean("awake", false),
                take = prefs.getBoolean("takeover", true);
        String[] items = {
            "Title: " + prefs.getString("title", "Jonny's Shield"),
            "Background: " + BG_NAMES[prefs.getInt("bg", 0)],
            "Highlight color: " + AC_NAMES[prefs.getInt("accent", 0)],
            "Apps per row: " + prefs.getInt("cols", 5),
            "Tile corners: " + SHAPES[prefs.getInt("shape", 1)],
            "App names: " + onOff(names),
            "Clock: " + onOff(clock),
            "My wallpaper (Download/wallpaper.jpg): " + onOff(wall),
            "Keep screen awake here: " + onOff(awake),
            "Show hidden apps again",
            "Replace the stock home screen: " + onOff(take),
            "Turn on the 'always on' service"};
        new AlertDialog.Builder(this).setTitle("Customize").setItems(items, new DialogInterface.OnClickListener() {
            public void onClick(DialogInterface d, int which) {
                SharedPreferences.Editor e = prefs.edit();
                switch (which) {
                    case 0: editTitle(); return;
                    case 1: choose("Background", BG_NAMES, "bg", 0); return;
                    case 2: choose("Highlight color", AC_NAMES, "accent", 0); return;
                    case 3: e.putInt("cols", prefs.getInt("cols", 5) >= 7 ? 3 : prefs.getInt("cols", 5) + 1); break;
                    case 4: choose("Tile corners", SHAPES, "shape", 1); return;
                    case 5: e.putBoolean("names", !names); break;
                    case 6: e.putBoolean("clock", !clock); break;
                    case 7:
                        e.putBoolean("wallpaper", !wall);
                        if (!wall && checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE)
                                != PackageManager.PERMISSION_GRANTED) {
                            requestPermissions(new String[]{Manifest.permission.READ_EXTERNAL_STORAGE}, 1);
                        }
                        break;
                    case 8: e.putBoolean("awake", !awake); break;
                    case 9: e.remove("hidden"); break;
                    case 10: e.putBoolean("takeover", !take); break;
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

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) { draw(); }
}
