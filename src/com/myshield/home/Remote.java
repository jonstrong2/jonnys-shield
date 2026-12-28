package com.myshield.home;

import android.accessibilityservice.AccessibilityService;
import android.app.Instrumentation;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.media.AudioManager;
import android.net.Uri;
import android.view.KeyEvent;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.security.SecureRandom;
import java.util.*;

/** The phone remote: one server that stays up as long as the app or its service is alive. */
class Remote implements PhoneServer.Handler {
    private static final int PORT = 8765;  // fixed, so a bookmark on the phone keeps working
    private static PhoneServer server;

    static Runnable onChange;      // set by the home screen while it exists
    static boolean wantSaver;      // the phone asked for the screensaver

    private final Context context;
    private final Library library;

    private Remote(Context c) {
        context = c.getApplicationContext();
        library = new Library(context, new Runnable() {
            public void run() {
                Runnable r = onChange;
                if (r != null) r.run();
            }
        });
    }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("look", Context.MODE_PRIVATE); }

    /** Starts the remote if it's switched on. Returns the address for the phone, or null. */
    static synchronized String start(Context c) {
        SharedPreferences p = prefs(c);
        if (!p.getBoolean("remote", true)) {
            stop();
            return null;
        }
        if (server == null) {
            String key = p.getString("remote_key", "");
            if (key.isEmpty()) {
                SecureRandom r = new SecureRandom();
                key = String.format("%08x%08x", r.nextInt(), r.nextInt());
                p.edit().putString("remote_key", key).apply();
            }
            PhoneServer s = new PhoneServer(new Remote(c), key, PORT);
            if (!s.listen()) return null;
            server = s;
        }
        return server.url();
    }

    static synchronized void stop() {
        if (server != null) server.stop();
        server = null;
    }

    /** Forgets every phone that had the old address. */
    static synchronized void newCode(Context c) {
        stop();
        prefs(c).edit().remove("remote_key").apply();
    }

    static Intent linkIntent(Context c, JSONObject l) {
        String type = l.optString("type");
        Intent i;
        if (type.equals(Link.CHANNEL)) {
            i = new Intent(Intent.ACTION_VIEW, Uri.parse(l.optString("url"))).setPackage("com.google.android.youtube.tv");
        } else {
            i = new Intent(c, WebActivity.class);
            if (type.equals(Link.WEB)) i.putExtra("mode", "web").putExtra("url", l.optString("url"));
            else i.putExtra("mode", "player").putExtra("id", l.optString("id")).putExtra("list", type.equals(Link.PLAYLIST));
        }
        return i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }

    public PhoneServer.Reply handle(boolean post, String path, Map<String, String> q, byte[] body) {
        try {
            if (!post && path.equals("/apps")) return PhoneServer.Reply.text(200, apps().toString());
            if (post && path.equals("/key")) return PhoneServer.Reply.text(200, key(q.get("do")));
            if (post && path.equals("/launch")) return PhoneServer.Reply.text(200, show(launcher(q.get("id"))));
            if (post && path.equals("/findremote")) {
                String pkg = finder();
                // 409 tells the phone page to ask which app it is
                if (pkg == null) return PhoneServer.Reply.text(409, "Which app rings your remote? Pick it once.");
                Intent i = launcher(pkg);
                // start it from scratch: an app that is still open would only come forward, without ringing
                if (i != null) i.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TASK);
                String result = show(i);
                return PhoneServer.Reply.text(200, result.startsWith("Opening") ? "Ringing your remote. Listen for it." : result);
            }
            if (post && path.equals("/finder")) {
                prefs(context).edit().putString("finder", q.get("id")).apply();
                return PhoneServer.Reply.text(200, "Saved.");
            }
            if (post && path.equals("/openlink")) {
                JSONArray links = library.links();
                for (int n = 0; n < links.length(); n++) {
                    JSONObject l = links.getJSONObject(n);
                    if (l.optString("key").equals(q.get("id"))) return PhoneServer.Reply.text(200, show(linkIntent(context, l)));
                }
                return PhoneServer.Reply.text(404, "That link is gone.");
            }
        } catch (JSONException e) {
            return PhoneServer.Reply.text(500, "Something went wrong on the TV.");
        } catch (RuntimeException e) {
            return PhoneServer.Reply.text(500, "The TV couldn't do that.");
        }
        return library.handle(post, path, q, body);
    }

    private Intent launcher(String pkg) {
        PackageManager pm = context.getPackageManager();
        Intent i = pm.getLeanbackLaunchIntentForPackage(pkg);
        return i != null ? i : pm.getLaunchIntentForPackage(pkg);
    }

    /** The app you picked, or else the only one that sounds like a remote finder. */
    private String finder() throws JSONException {
        String saved = prefs(context).getString("finder", "");
        if (!saved.isEmpty() && launcher(saved) != null) return saved;
        JSONArray all = apps();
        String found = null;
        int matches = 0;
        for (int i = 0; i < all.length(); i++) {
            JSONObject a = all.getJSONObject(i);
            String name = (a.getString("name") + " " + a.getString("id")).toLowerCase(Locale.US);
            if (name.contains("remote") && name.matches(".*(find|locat|\\bring).*")) {
                found = a.getString("id");
                matches++;
            }
        }
        return matches == 1 ? found : null;
    }

    private JSONArray apps() throws JSONException {
        PackageManager pm = context.getPackageManager();
        Map<String, String> found = new HashMap<String, String>();
        for (String cat : new String[]{Intent.CATEGORY_LEANBACK_LAUNCHER, Intent.CATEGORY_LAUNCHER}) {
            for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(cat), 0)) {
                String pkg = r.activityInfo.packageName;
                if (!found.containsKey(pkg) && !pkg.equals(context.getPackageName())) found.put(pkg, r.loadLabel(pm).toString());
            }
        }
        List<Map.Entry<String, String>> sorted = new ArrayList<Map.Entry<String, String>>(found.entrySet());
        final List<String> favs = Arrays.asList(prefs(context).getString("favs", "").split(","));
        Collections.sort(sorted, new Comparator<Map.Entry<String, String>>() {
            public int compare(Map.Entry<String, String> a, Map.Entry<String, String> b) {
                boolean x = favs.contains(a.getKey()), y = favs.contains(b.getKey());
                return x != y ? (x ? -1 : 1) : a.getValue().compareToIgnoreCase(b.getValue());
            }
        });
        JSONArray out = new JSONArray();
        for (Map.Entry<String, String> e : sorted) out.put(new JSONObject().put("id", e.getKey()).put("name", e.getValue()));
        return out;
    }

    /** Opens something on the TV. Android only lets a background app do this through its service. */
    private String show(Intent i) {
        if (i == null) return "That app isn't there any more.";
        Context from = HomeWatcher.running != null ? HomeWatcher.running : context;
        try {
            from.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException e) {
            return "The TV couldn't open that.";
        }
        return HomeWatcher.running != null ? "Opening on your TV."
                : "Sent. If nothing opens, turn on the always-on service in Customize.";
    }

    private String key(String what) {
        AudioManager audio = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
        if ("volup".equals(what) || "voldown".equals(what) || "mute".equals(what)) {
            int how = what.equals("volup") ? AudioManager.ADJUST_RAISE : what.equals("voldown")
                    ? AudioManager.ADJUST_LOWER : AudioManager.ADJUST_TOGGLE_MUTE;
            audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, how, AudioManager.FLAG_SHOW_UI);
            return "";
        }
        int media = "playpause".equals(what) ? KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE
                : "next".equals(what) ? KeyEvent.KEYCODE_MEDIA_NEXT
                : "prev".equals(what) ? KeyEvent.KEYCODE_MEDIA_PREVIOUS : 0;
        if (media != 0) {
            // our own player listens for keys; other apps listen for media buttons
            if (!press(media)) {
                audio.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, media));
                audio.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, media));
            }
            return "";
        }
        if ("home".equals(what)) return show(new Intent(context, MainActivity.class));
        if ("saver".equals(what)) {
            wantSaver = true;
            return show(new Intent(context, MainActivity.class));
        }
        int code = "up".equals(what) ? KeyEvent.KEYCODE_DPAD_UP
                : "down".equals(what) ? KeyEvent.KEYCODE_DPAD_DOWN
                : "left".equals(what) ? KeyEvent.KEYCODE_DPAD_LEFT
                : "right".equals(what) ? KeyEvent.KEYCODE_DPAD_RIGHT
                : "ok".equals(what) ? KeyEvent.KEYCODE_DPAD_CENTER
                : "back".equals(what) ? KeyEvent.KEYCODE_BACK : 0;
        if (code == 0 || press(code)) return "";
        if (code == KeyEvent.KEYCODE_BACK && HomeWatcher.running != null) {
            HomeWatcher.running.performGlobalAction(AccessibilityService.GLOBAL_ACTION_BACK);
            return "";
        }
        return "Arrows only work on Jonny's Shield screens. Press Home first.";
    }

    /** True if the press reached one of our own screens; Android refuses it for anyone else's. */
    private static boolean press(int code) {
        try {
            new Instrumentation().sendKeyDownUpSync(code);
            return true;
        } catch (RuntimeException e) {
            return false;
        }
    }
}
