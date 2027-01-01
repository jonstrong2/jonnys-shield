package com.myshield.home;

import android.app.Activity;
import android.app.Dialog;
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
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;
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
    private static final int HOME = 0, ALL = 1, GAMES = 2;
    // id, tile label, which filters it belongs to (k kids, m multiplayer, s single player)
    private static final String[][] GAMES_ALL = {
        {"eleanor", "\uD83C\uDF80\nEleanor\u2019s Crib Life Adventure", "ks"},
        {"demons", "\uD83C\uDFA4\nKids Pop Demon Slayers", "kms"},
        {"freezing", "\u2744\uFE0F\nFreezing", "kms"},
        {"elsie", "\uD83C\uDF08\nElsie\u2019s Number Blocks", "ks"},
        {"pepper", "\uD83D\uDC37\nPepper Pig", "ks"},
        {"reggie", "\uD83E\uDD9D\nReggie Raccoon 64", "s"},
        {"blocks", "\uD83E\uDDE9\nElsie\u2019s Block Adventure", "ks"},
        {"drift", "\uD83C\uDFCE\nNeon Drift", "ms"},
        {"rewind", "\uD83D\uDCFC\nBe Kind, Rewind", "ms"}};
    private static final String[][] FILTERS = {{"", "All"}, {"k", "Kids"}, {"m", "Multiplayer"},
        {"s", "Single player"}, {"r", "Recently played"}};
    private String filter = "";
    private int screen = HOME;
    private boolean picking;
    private Library library;
    private Slideshow slides;
    private FrameLayout content;
    private final Set<String> fetching = new HashSet<String>();
    private Dialog phoneDialog;
    private String updateState = "Check";
    private boolean updating;
    private Dialog saverDialog;
    private boolean resumed, saverDone;
    private final Handler idle = new Handler();

    private final Runnable startSaver = new Runnable() {
        public void run() {
            // wait while a menu is open
            if (hasWindowFocus()) showSaver();
            else idle.postDelayed(this, 60000);
        }
    };

    // after an hour, stop holding the screen on so the Shield can rest
    private final Runnable letRest = new Runnable() {
        public void run() {
            saverDone = true;
            keepScreen();
            if (saverDialog != null) saverDialog.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }
    };

    // a minute-long spare remote: scan it to ring a lost remote, right after start-up or waking
    private ImageView code;
    private int tries;
    private final Runnable hideCode = new Runnable() {
        public void run() { code.setVisibility(View.GONE); }
    };
    private final Runnable findAddress = new Runnable() {
        public void run() {
            String url = prefs.getBoolean("home_qr", true) && prefs.getBoolean("remote", true)
                    ? Remote.start(MainActivity.this) : null;
            if (url == null) {  // the network can take a moment after start-up
                if (++tries < 12) idle.postDelayed(this, 5000);
                return;
            }
            code.setImageBitmap(qr(url + "&find=1"));
            code.setVisibility(View.VISIBLE);
            idle.removeCallbacks(hideCode);
            idle.postDelayed(hideCode, 60000);
        }
    };
    private final BroadcastReceiver woke = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) { showCode(); }
    };
    private void showCode() {
        tries = 0;
        idle.removeCallbacks(findAddress);
        idle.post(findAddress);
    }

    private int saverAfter() { return prefs.getInt("saver_after", 5); }

    private void keepScreen() {
        boolean on = prefs.getBoolean("awake", false) || (saverAfter() > 0 && !saverDone)
                || (phoneDialog != null && phoneDialog.isShowing());
        if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private void resetIdle() {
        idle.removeCallbacks(startSaver);
        idle.removeCallbacks(letRest);
        saverDone = false;
        keepScreen();
        if (resumed && saverAfter() > 0) idle.postDelayed(startSaver, saverAfter() * 60000L);
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        resetIdle();
        return super.dispatchKeyEvent(e);
    }

    @Override protected void onPause() {
        resumed = false;
        idle.removeCallbacks(startSaver);
        super.onPause();
    }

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
        library = new Library(this, new Runnable() {
            public void run() { redraw(); }
        });
        slides = new Slideshow(this, library, false);
        content = new FrameLayout(this);
        FrameLayout frame = new FrameLayout(this);
        frame.addView(slides);
        frame.addView(content);
        code = new ImageView(this);
        code.setAlpha(0.9f);
        code.setVisibility(View.GONE);
        FrameLayout.LayoutParams corner = new FrameLayout.LayoutParams(dp(54), dp(54), Gravity.BOTTOM | Gravity.RIGHT);
        corner.setMargins(0, 0, dp(48), dp(24));
        frame.addView(code, corner);
        setContentView(frame);
        IntentFilter f = new IntentFilter(Intent.ACTION_PACKAGE_ADDED);
        f.addAction(Intent.ACTION_PACKAGE_REMOVED);
        f.addAction(Intent.ACTION_PACKAGE_CHANGED);
        f.addDataScheme("package");
        registerReceiver(packages, f);
        registerReceiver(woke, new IntentFilter(Intent.ACTION_SCREEN_ON));
        showCode();
        Remote.onChange = new Runnable() {
            public void run() { redraw(); }
        };
    }

    @Override protected void onDestroy() {
        unregisterReceiver(packages);
        unregisterReceiver(woke);
        idle.removeCallbacks(findAddress);
        idle.removeCallbacks(hideCode);
        Remote.onChange = null;
        super.onDestroy();
    }

    @Override protected void onResume() {
        super.onResume();
        resumed = true;
        loadApps();
        draw();
        slides.start();
        resetIdle();
        Remote.start(this);
        if (Remote.wantSaver) {
            Remote.wantSaver = false;
            idle.postDelayed(new Runnable() {
                public void run() { if (resumed) showSaver(); }
            }, 600);
        }
        if (!prefs.contains("favs") && !picking) pickFavorites();
    }

    @Override protected void onStop() {
        closePhone();
        slides.stop();
        idle.removeCallbacks(letRest);
        if (saverDialog != null) saverDialog.dismiss();
        super.onStop();
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (Updater.INSTALL_STATUS.equals(i.getAction())) {
            installStatus(i);
            return;
        }
        screen = HOME;
        draw();
    }

    @Override public void onBackPressed() {
        if (screen != HOME) {
            focusPkg = screen == ALL ? "#all" : "#games";
            screen = HOME;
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
        keepScreen();
        final String keep = focusPkg;

        LinearLayout root = column();
        root.setPadding(dp(48), dp(27), dp(48), 0);

        LinearLayout top = new LinearLayout(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        TextView title = text(screen == ALL ? "All apps" : screen == GAMES ? "Games"
                : prefs.getString("title", "Jonny's Shield"), 28, Color.WHITE);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setSingleLine(true);
        title.setEllipsize(TextUtils.TruncateAt.END);
        top.addView(title, new LinearLayout.LayoutParams(0, -2, 1));
        if (prefs.getBoolean("clock", true)) {
            TextClock c = new TextClock(this);
            c.setTextSize(24);
            c.setTextColor(Color.WHITE);
            c.setPadding(0, 0, dp(10), 0);
            top.addView(c);
        }
        if (screen == HOME) {
            top.addView(pill("All apps", "#all", new View.OnClickListener() {
                public void onClick(View v) { screen = ALL; focusPkg = null; draw(); }
            }));
            top.addView(pill("\u2699  Shield settings", "#settings", new View.OnClickListener() {
                public void onClick(View v) { open(new Intent(Settings.ACTION_SETTINGS)); }
            }));
            top.addView(pill("\u2726  Customize", "#custom", new View.OnClickListener() {
                public void onClick(View v) { customize(); }
            }));
        }
        top.setClipChildren(false);
        root.addView(top);
        if (screen == GAMES) root.addView(filterBar());

        LinearLayout page = column();
        page.setPadding(dp(14), dp(6), dp(14), dp(40));
        int width = tileWidth();
        if (screen == ALL) drawAll(page, width);
        else if (screen == GAMES) drawGames(page, width);
        else drawHome(page, width);
        ScrollView scroll = new ScrollView(this);
        scroll.setClipToPadding(false);
        scroll.addView(page);
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(-1, 0, 1);
        sp.setMargins(-dp(14), 0, -dp(14), 0);
        root.addView(scroll, sp);
        if (screen == HOME) {
            TextView hint = text("Hold OK on a tile to move or remove it", 13, 0x99FFFFFF);
            hint.setPadding(0, dp(4), 0, dp(12));
            root.addView(hint);
        }
        content.removeAllViews();
        content.addView(root);
        slides.refresh(BG[prefs.getInt("bg", 0)]);
        View focus = keep == null ? null : root.findViewWithTag(keep);
        if (focus == null) focus = page.findViewWithTag("#first");
        if (focus == null) focus = firstFocusable(page);  // apps, not the top bar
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

        LinearLayout mine = addRow(page, shelfName());
        mine.addView(actionTile("#games", "\uD83C\uDFAE\nGames", width, new View.OnClickListener() {
            public void onClick(View v) { screen = GAMES; focusPkg = null; draw(); }
        }), tileParams(width));
        LinearLayout media = null;
        JSONArray links = library.links();
        for (int i = 0; i < links.length(); i++) {
            JSONObject l = links.optJSONObject(i);
            if (l.optString("type").equals(Link.WEB)) {
                mine.addView(linkTile(l, width), tileParams(width));
            } else {
                if (media == null) media = addRow(page, "Music & videos");
                media.addView(linkTile(l, width), tileParams(width));
            }
        }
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

    /** A rounded button for the top bar. */
    private View pill(String label, String id, View.OnClickListener l) {
        final TextView t = text(label, 15, Color.WHITE);
        t.setTag(id);
        t.setPadding(dp(18), dp(8), dp(18), dp(8));
        t.setFocusable(true);
        t.setClickable(true);
        final Runnable paint = new Runnable() {
            public void run() {
                boolean on = t.hasFocus();
                GradientDrawable g = new GradientDrawable();
                g.setCornerRadius(dp(100));
                g.setColor(on ? accent() : 0x33FFFFFF);
                if (!on) g.setStroke(dp(1), 0x33FFFFFF);
                t.setBackground(g);
                t.setTextColor(on ? Color.BLACK : Color.WHITE);
                t.animate().scaleX(on ? 1.08f : 1f).scaleY(on ? 1.08f : 1f).setDuration(120).start();
            }
        };
        paint.run();
        t.setOnFocusChangeListener(new View.OnFocusChangeListener() {
            public void onFocusChange(View v, boolean has) {
                paint.run();
                if (has) focusPkg = (String) v.getTag();
            }
        });
        t.setOnClickListener(l);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, -2);
        p.setMargins(dp(6), 0, dp(6), 0);
        t.setLayoutParams(p);
        return t;
    }

    private String shelfName() { return prefs.getString("shelf", "Playground"); }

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

    private List<String> recent() {
        String s = prefs.getString("recent", "");
        return s.isEmpty() ? new ArrayList<String>() : new ArrayList<String>(Arrays.asList(s.split(",")));
    }

    private void play(String id) {
        List<String> r = recent();
        r.remove(id);
        r.add(0, id);
        while (r.size() > 5) r.remove(r.size() - 1);
        prefs.edit().putString("recent", TextUtils.join(",", r)).apply();
        focusPkg = "game" + id;
        if (id.equals("drift")) open(new Intent(this, ArcadeActivity.class));
        else if (id.equals("eleanor") || id.equals("elsie") || id.equals("blocks") || id.equals("pepper") || id.equals("demons") || id.equals("freezing")) open(new Intent(this, ArcadeActivity.class).putExtra("game", id));
        else if (id.equals("rewind")) open(new Intent(this, RewindActivity.class));
        else if (id.equals("reggie")) open(web("pad").putExtra("url", "https://jonstrong2.github.io/reggie-raccoon/"));
    }

    /** The sort bar above the games. */
    private View filterBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setClipChildren(false);
        bar.setPadding(0, dp(14), 0, dp(4));
        for (final String[] f : FILTERS) {
            final TextView t = (TextView) pill(f[1], "filter" + f[0], new View.OnClickListener() {
                public void onClick(View v) {
                    filter = f[0];
                    focusPkg = "filter" + f[0];
                    draw();
                }
            });
            if (f[0].equals(filter)) {  // stays marked when you move down to the games
                final View.OnFocusChangeListener usual = t.getOnFocusChangeListener();
                final Runnable mark = new Runnable() {
                    public void run() {
                        if (t.hasFocus()) return;
                        GradientDrawable g = new GradientDrawable();
                        g.setCornerRadius(dp(100));
                        g.setColor(0x55FFFFFF);
                        g.setStroke(dp(2), accent());
                        t.setBackground(g);
                    }
                };
                t.setOnFocusChangeListener(new View.OnFocusChangeListener() {
                    public void onFocusChange(View v, boolean has) {
                        usual.onFocusChange(v, has);
                        mark.run();
                    }
                });
                mark.run();
            }
            bar.addView(t);
        }
        return bar;
    }

    private void drawGames(LinearLayout page, int width) {
        List<String[]> show = new ArrayList<String[]>();
        if (filter.equals("r")) {
            for (String id : recent()) for (String[] g : GAMES_ALL) if (g[0].equals(id)) show.add(g);
        } else {
            for (String[] g : GAMES_ALL) if (g[2].contains(filter)) show.add(g);
        }
        LinearLayout row = null;
        int n = 0, cols = prefs.getInt("cols", 5);
        for (final String[] g : show) {
            if (n++ % cols == 0) {
                row = new LinearLayout(this);
                row.setClipChildren(false);
                page.addView(row);
            }
            row.addView(actionTile("game" + g[0], g[1], width, new View.OnClickListener() {
                public void onClick(View v) { play(g[0]); }
            }), tileParams(width));
        }
        if (show.isEmpty()) page.addView(heading("Nothing here yet. Games you play will show up."));
    }

    private Intent web(String mode) {
        return new Intent(this, WebActivity.class).putExtra("mode", mode);
    }

    private View linkTile(final JSONObject l, int width) {
        final String type = l.optString("type"), name = l.optString("name");
        String mark = type.equals(Link.WEB) ? "\uD83C\uDF10" : type.equals(Link.CHANNEL) ? "\uD83D\uDCFA"
                : type.equals(Link.PLAYLIST) ? "\u266B" : "\u25B6";
        View t = actionTile(l.optString("key"), mark + "\n" + name, width, new View.OnClickListener() {
            public void onClick(View v) { openLink(l); }
        });
        t.setOnLongClickListener(new View.OnLongClickListener() {
            public boolean onLongClick(View v) { linkMenu(l); return true; }
        });
        Bitmap picture = type.equals(Link.VIDEO) ? thumbnail(l.optString("id")) : null;
        if (picture != null) {
            int w = width - dp(8), h = w * 9 / 16;
            BitmapDrawable d = new BitmapDrawable(getResources(), picture);
            d.setBounds(0, 0, w, h);
            TextView label = (TextView) t;
            label.setText(name);
            label.setTextSize(14);
            label.setSingleLine(true);
            label.setEllipsize(TextUtils.TruncateAt.END);
            label.setPadding(dp(4), dp(4), dp(4), dp(4));
            label.setCompoundDrawables(null, d, null, null);
        }
        return t;
    }

    /** The video's picture, fetched once from YouTube and then kept. Null until it arrives. */
    private Bitmap thumbnail(final String id) {
        if (!id.matches("[A-Za-z0-9_-]+")) return null;
        final File f = new File(getCacheDir(), "yt-" + id + ".jpg");
        if (f.exists()) return BitmapFactory.decodeFile(f.getPath());
        if (fetching.add(id)) {
            new Thread() {
                public void run() {
                    try {
                        HttpURLConnection c = (HttpURLConnection)
                                new URL("https://img.youtube.com/vi/" + id + "/mqdefault.jpg").openConnection();
                        c.setConnectTimeout(8000);
                        c.setReadTimeout(8000);
                        Bitmap b = BitmapFactory.decodeStream(c.getInputStream());
                        if (b == null) return;
                        FileOutputStream out = new FileOutputStream(f);
                        try { b.compress(Bitmap.CompressFormat.JPEG, 85, out); } finally { out.close(); }
                        redraw();
                    } catch (IOException e) {
                        // the tile keeps its plain label
                    }
                }
            }.start();
        }
        return null;
    }

    private void openLink(JSONObject l) {
        if (l.optString("type").equals(Link.CHANNEL)) openInYouTube(l.optString("url"));
        else open(Remote.linkIntent(this, l));
    }

    private void openInYouTube(String url) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(new Intent(i).setPackage("com.google.android.youtube.tv"));
        } catch (ActivityNotFoundException e) {
            open(i);
        }
    }

    private void linkMenu(final JSONObject l) {
        final List<String> items = new ArrayList<String>(Arrays.asList("Move left", "Move right", "Remove"));
        if (!l.optString("type").equals(Link.WEB)) items.add("Open in YouTube");
        final Panel panel = panel(l.optString("name"));
        for (final String what : items) {
            panel.action(what, new Runnable() {
                public void run() {
                    panel.dialog.dismiss();
                    focusPkg = l.optString("key");
                    if (what.equals("Open in YouTube")) openInYouTube(l.optString("url"));
                    else library.editLink(l.optString("key"), what.equals("Move left") ? -1 : what.equals("Move right") ? 1 : 0);
                }
            });
        }
        panel.show();
    }

    private void appMenu(final App a) {
        final List<String> f = favorites();
        final boolean fav = f.contains(a.pkg);
        final List<String> items = new ArrayList<String>();
        items.add(fav ? "Remove from favorites" : "Add to favorites");
        if (fav && screen == HOME) {
            items.add("Move left");
            items.add("Move right");
        }
        items.add("App info / uninstall");
        final Panel panel = panel(a.label);
        for (final String what : items) {
            panel.action(what, new Runnable() {
                public void run() {
                    panel.dialog.dismiss();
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
            });
        }
        panel.show();
    }

    private Panel panel(String title) { return new Panel(this, title, accent()); }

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
        final Panel panel = panel("Which apps do you use?");
        panel.action("Done", new Runnable() {
            public void run() { panel.dialog.dismiss(); }
        });
        panel.section("Your apps");
        for (final App a : apps) {
            panel.add(a.label, new Panel.Option() {
                public String value() { return f.contains(a.pkg) ? "\u2713" : ""; }
                public void step(int direction) {
                    if (!f.remove(a.pkg)) f.add(a.pkg);
                    saveFavorites(f);
                }
            }, false);
        }
        panel.dialog.setOnDismissListener(new DialogInterface.OnDismissListener() {
            public void onDismiss(DialogInterface d) {
                picking = false;
                saveFavorites(f);
                focusPkg = null;
                draw();
            }
        });
        panel.show();
    }

    private void openPhone() {
        closePhone();
        if (!prefs.getBoolean("remote", true)) prefs.edit().putBoolean("remote", true).apply();
        String url = Remote.start(this);
        if (url == null) {
            Toast.makeText(this, "Connect the Shield to your network first", Toast.LENGTH_LONG).show();
            return;
        }
        ImageView code = new ImageView(this);
        code.setImageBitmap(qr(url));
        Panel panel = panel("Phone remote");
        panel.view(code, dp(240), dp(240)).note("Scan with your phone camera, on the same Wi-Fi. Then add the page to your "
                + "phone's home screen, so you don't need to scan again. Or type:\n" + url);
        phoneDialog = panel.dialog;
        panel.action("Done", new Runnable() {
            public void run() { phoneDialog.dismiss(); }
        });
        phoneDialog.setOnDismissListener(new DialogInterface.OnDismissListener() {
            public void onDismiss(DialogInterface d) { draw(); }
        });
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        panel.show();
    }

    private void closePhone() {
        if (phoneDialog != null) phoneDialog.dismiss();
        phoneDialog = null;
    }

    static Bitmap qr(String s) {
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

    private void redraw() {
        runOnUiThread(new Runnable() {
            public void run() { draw(); }
        });
    }

    private static int wrap(int v, int n) { return ((v % n) + n) % n; }

    private Panel.Option choice(final String key, final int def, final String[] names) {
        return new Panel.Option() {
            public String value() { return names[prefs.getInt(key, def)]; }
            public void step(int d) {
                prefs.edit().putInt(key, wrap(prefs.getInt(key, def) + (d == 0 ? 1 : d), names.length)).apply();
                draw();
            }
        };
    }

    private Panel.Option toggle(final String key, final boolean def) {
        return new Panel.Option() {
            public String value() { return prefs.getBoolean(key, def) ? "On" : "Off"; }
            public void step(int d) {
                prefs.edit().putBoolean(key, !prefs.getBoolean(key, def)).apply();
                draw();
            }
        };
    }

    private Panel.Option saverChoice(final int which, final int[] values, final String[] names) {
        return new Panel.Option() {
            private int index() {
                for (int i = 0; i < values.length; i++) if (values[i] == library.saver(which)) return i;
                return 0;
            }
            public String value() { return names[index()]; }
            public void step(int d) {
                prefs.edit().putInt("saver_" + Library.SHOW[which], values[wrap(index() + (d == 0 ? 1 : d), values.length)]).apply();
            }
        };
    }

    private void sceneRows(Panel panel, final String prefix) {
        String[][] names = {Art.NAMES, {"Slow", "Normal", "Fast"}, {"Calm", "Normal", "Lots"},
                {"Original", "Warm", "Cool", "B & W"}};
        String[] labels = {"Animation", "Speed", "Amount", "Animation tint"};
        for (int i = 0; i < Library.SCENE.length; i++) {
            final String key = prefix + Library.SCENE[i];
            final String[] options = names[i];
            final int def = Library.SCENE_DEFAULT[i];
            panel.option(labels[i], new Panel.Option() {
                public String value() { return options[wrap(prefs.getInt(key, def), options.length)]; }
                public void step(int d) {
                    prefs.edit().putInt(key, wrap(prefs.getInt(key, def) + (d == 0 ? 1 : d), options.length)).apply();
                    draw();
                }
            });
        }
    }

    private Intent emulator() {
        for (String pkg : new String[]{"com.retroarch", "com.retroarch.aarch64", "com.retroarch.ra32"}) {
            Intent i = getPackageManager().getLeanbackLaunchIntentForPackage(pkg);
            if (i == null) i = getPackageManager().getLaunchIntentForPackage(pkg);
            if (i != null) return i;
        }
        return null;
    }

    private void openEmulator() {
        Intent i = emulator();
        if (i != null) {
            open(i);
            return;
        }
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.retroarch")));
            toast("Choose Install, then press Home to come back");
        } catch (ActivityNotFoundException e) {
            toast("Search for RetroArch in the Play Store");
        }
    }

    private void screensaver() {
        final Panel panel = panel("Screensaver");
        int count = library.saverPhotos().size();
        panel.option("Start after", new Panel.Option() {
            private final int[] minutes = {0, 1, 2, 5, 10, 15};
            public String value() { return saverAfter() == 0 ? "Off" : saverAfter() + " min"; }
            public void step(int d) {
                int i = 0;
                while (i < minutes.length - 1 && minutes[i] != saverAfter()) i++;
                prefs.edit().putInt("saver_after", minutes[wrap(i + (d == 0 ? 1 : d), minutes.length)]).apply();
                resetIdle();
            }
        });
        panel.note("Starts by itself while Jonny's Shield is on screen.");
        panel.action("Preview", new Runnable() {
            public void run() { showSaver(); }
        });
        panel.section("What to show");
        sceneRows(panel, "saver_");
        panel.note(count == 0 ? "Turn Animation off to show photos. You have none yet."
                : "Turn Animation off to show your " + count + (count == 1 ? " photo." : " photos."));
        panel.action("Add or pick photos (phone)", new Runnable() {
            public void run() {
                panel.dialog.dismiss();
                openPhone();
            }
        });
        panel.section("Photo style");
        panel.option("Change every", saverChoice(1, new int[]{10, 30, 60, 300, 1800},
                new String[]{"10 sec", "30 sec", "1 min", "5 min", "30 min"}));
        panel.option("Transition", saverChoice(2, new int[]{1, 2, 3, 0}, new String[]{"Fade", "Slide", "Zoom", "None"}));
        panel.option("Movement", saverChoice(3, new int[]{0, 1, 2}, new String[]{"Still", "Slow zoom", "Drift"}));
        panel.option("Color", saverChoice(4, new int[]{0, 1, 2, 3}, new String[]{"Original", "B & W", "Warm", "Cool"}));
        panel.option("Darken", saverChoice(5, new int[]{0, 1, 2}, new String[]{"A little", "Medium", "A lot"}));
        panel.section("Extras");
        panel.option("Clock", new Panel.Option() {
            public String value() { return library.saverClock() ? "On" : "Off"; }
            public void step(int d) { prefs.edit().putInt("saver_clock", library.saverClock() ? 1 : 0).apply(); }
        });
        panel.option("Remote QR code", new Panel.Option() {
            public String value() { return library.saverCode() ? "On" : "Off"; }
            public void step(int d) { prefs.edit().putInt("saver_qr", library.saverCode() ? 1 : 0).apply(); }
        });
        panel.action("Also use in other apps", new Runnable() {
            public void run() {
                toast("Choose Jonny's Shield in the list");
                open(new Intent(Settings.ACTION_DREAM_SETTINGS));
            }
        });
        panel.show();
    }

    /** Full screen until any button is pressed. */
    private void showSaver() {
        if (saverDialog != null) return;
        final Dialog d = new Dialog(this, android.R.style.Theme_Black_NoTitleBar_Fullscreen);
        d.setContentView(new SaverView(this));
        d.setOnKeyListener(new DialogInterface.OnKeyListener() {
            public boolean onKey(DialogInterface x, int code, KeyEvent e) {
                if (e.getAction() == KeyEvent.ACTION_DOWN) d.dismiss();
                return true;
            }
        });
        d.setOnDismissListener(new DialogInterface.OnDismissListener() {
            public void onDismiss(DialogInterface x) {
                saverDialog = null;
                slides.start();
                if (resumed) resetIdle();
            }
        });
        saverDialog = d;
        slides.stop();
        d.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        idle.postDelayed(letRest, 60 * 60000L);
        d.show();
    }

    private Panel.Option sub(final Panel parent, final Runnable open) {
        return new Panel.Option() {
            public String value() { return "\u203A"; }
            public void step(int d) { if (d == 0) open.run(); }
        };
    }

    private void customize() {
        final Panel panel = panel("Customize");
        panel.add("Home screen", sub(panel, new Runnable() {
            public void run() { homeMenu(); }
        }), false);
        panel.add("Look", sub(panel, new Runnable() {
            public void run() { lookMenu(); }
        }), false);
        panel.add("Screensaver", sub(panel, new Runnable() {
            public void run() { screensaver(); }
        }), false);
        panel.add("Phone remote", sub(panel, new Runnable() {
            public void run() { remoteMenu(); }
        }), false);
        panel.section("Extras");
        panel.action("Pair a controller", new Runnable() {
            public void run() {
                panel.dialog.dismiss();
                pairController();
            }
        });
        panel.add("Emulator", new Panel.Option() {
            public String value() { return emulator() == null ? "Get RetroArch" : "Open"; }
            public void step(int d) {
                panel.dialog.dismiss();
                openEmulator();
            }
        }, false);
        panel.add("Advanced", sub(panel, new Runnable() {
            public void run() { advancedMenu(); }
        }), false);
        panel.add("Update", new Panel.Option() {
            public String value() { return updateState; }
            public void step(int d) {
                panel.dialog.dismiss();
                update();
            }
        }, false);
        panel.note("Version " + versionName());
        panel.show();
    }

    /** The Shield's own "add accessory" screen, or the nearest settings page that opens. */
    private void pairController() {
        for (String action : new String[]{"com.google.android.intent.action.CONNECT_INPUT",
                Settings.ACTION_BLUETOOTH_SETTINGS, Settings.ACTION_SETTINGS}) {
            try {
                startActivity(new Intent(action));
                toast("Put your controller in pairing mode");
                return;
            } catch (Exception e) {
                // try the next one
            }
        }
        toast("Open Settings, then Remotes & accessories");
    }

    private void advancedMenu() {
        final Panel panel = panel("Advanced");
        panel.option("Replace stock home", toggle("takeover", true));
        panel.note("Jumps back here when the Shield's own home screen appears.");
        panel.action("Always-on service", new Runnable() {
            public void run() { open(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)); }
        });
        panel.note("Must be on for the setting above and for the phone remote inside other apps.");
        panel.option("Stay awake on home", toggle("awake", false));
        panel.note("Keeps the screen on while this menu is showing.");
        panel.show();
    }

    private void lookMenu() {
        final Panel panel = panel("Look");
        panel.section("Background");
        sceneRows(panel, "show_");
        panel.option("Background color", choice("bg", 0, BG_NAMES));
        panel.section("Style");
        // the panel is rebuilt so it picks up the new highlight color
        panel.option("Highlight", new Panel.Option() {
            public String value() { return AC_NAMES[prefs.getInt("accent", 0)]; }
            public void step(int d) {
                prefs.edit().putInt("accent", wrap(prefs.getInt("accent", 0) + (d == 0 ? 1 : d), AC.length)).apply();
                draw();
                panel.dialog.dismiss();
                lookMenu();
            }
        });
        panel.option("Tile corners", choice("shape", 1, SHAPES));
        panel.option("Tiles per row", new Panel.Option() {
            public String value() { return "" + prefs.getInt("cols", 5); }
            public void step(int d) {
                prefs.edit().putInt("cols", 3 + wrap(prefs.getInt("cols", 5) - 3 + (d == 0 ? 1 : d), 5)).apply();
                draw();
            }
        });
        panel.option("App names", toggle("names", true));
        panel.option("Clock", toggle("clock", true));
        panel.show();
    }

    private void homeMenu() {
        final Panel panel = panel("Home screen");
        panel.action("Choose my apps", new Runnable() {
            public void run() {
                panel.dialog.dismiss();
                pickFavorites();
            }
        });
        panel.action("Title", new Runnable() {
            public void run() {
                panel.dialog.dismiss();
                editText("Title", "title", "Jonny's Shield");
            }
        });
        panel.action("Name of the games row", new Runnable() {
            public void run() {
                panel.dialog.dismiss();
                editText("Name of the games row", "shelf", "Playground");
            }
        });
        panel.show();
    }

    private void remoteMenu() {
        final Panel panel = panel("Phone remote");
        panel.action("Show QR code", new Runnable() {
            public void run() {
                panel.dialog.dismiss();
                openPhone();
            }
        });
        panel.option("Remote", new Panel.Option() {
            public String value() { return prefs.getBoolean("remote", true) ? "On" : "Off"; }
            public void step(int d) {
                prefs.edit().putBoolean("remote", !prefs.getBoolean("remote", true)).apply();
                Remote.start(MainActivity.this);
            }
        });
        panel.option("Code on home at start-up", toggle("home_qr", true));
        panel.action("Disconnect all phones", new Runnable() {
            public void run() {
                Remote.newCode(MainActivity.this);
                Remote.start(MainActivity.this);
                toast("Done. Scan the new QR code to reconnect.");
            }
        });
        panel.note("Anyone with the QR code who is on your Wi-Fi can use the remote.");
        panel.show();
    }

    private String versionName() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException e) {
            return "?";
        }
    }

    private void toast(final String s) {
        runOnUiThread(new Runnable() {
            public void run() { Toast.makeText(MainActivity.this, s, Toast.LENGTH_LONG).show(); }
        });
    }

    private void update() {
        if (updating) return;
        updating = true;
        toast("Checking for updates...");
        new Thread() {
            public void run() {
                try {
                    if (Updater.latest() <= Updater.installed(MainActivity.this)) {
                        updateState = "Up to date";
                        toast("You have the latest version");
                    } else {
                        toast("Downloading the update...");
                        Updater.install(MainActivity.this);
                    }
                } catch (Exception e) {
                    toast("Update didn't work. Check your network and try again.");
                } finally {
                    updating = false;
                }
            }
        }.start();
    }

    /** Android reports back here: first to ask for your OK, then if something failed. */
    private void installStatus(Intent i) {
        int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            open((Intent) i.getParcelableExtra(Intent.EXTRA_INTENT));
        } else if (status != PackageInstaller.STATUS_SUCCESS && status != PackageInstaller.STATUS_FAILURE_ABORTED) {
            toast("Couldn't install the update");
        }
    }

    private void editText(String heading, final String key, String def) {
        final EditText in = new EditText(this);
        in.setSingleLine(true);
        in.setTextColor(Color.WHITE);
        in.setText(prefs.getString(key, def));
        final Panel panel = panel(heading);
        panel.view(in, -1, -2).action("Save", new Runnable() {
            public void run() {
                prefs.edit().putString(key, in.getText().toString()).apply();
                panel.dialog.dismiss();
                draw();
            }
        });
        panel.show();
    }
}
