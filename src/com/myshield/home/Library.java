package com.myshield.home;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.io.*;
import java.util.*;

/** The wallpapers and links you send from your phone. */
class Library implements PhoneServer.Handler {
    static final String[] SHOW = {"mode", "seconds", "transition", "motion", "filter", "dim"};
    static final int[] SHOW_DEFAULT = {0, 30, 1, 0, 0, 1};
    private static final int MAX_PHOTOS = 40;

    private final Context context;
    private final SharedPreferences prefs;
    private final Runnable changed;

    Library(Context c, Runnable changed) {
        context = c;
        prefs = c.getSharedPreferences("look", Context.MODE_PRIVATE);
        this.changed = changed;
        // keep the wallpaper set with the previous version
        File old = new File(c.getFilesDir(), "wallpaper.jpg");
        if (old.exists()) old.renameTo(new File(dir(), "1.jpg"));
    }

    private File dir() {
        File d = new File(context.getFilesDir(), "walls");
        d.mkdirs();
        return d;
    }

    /** Oldest first. */
    List<File> photos() {
        List<File> out = new ArrayList<File>();
        File[] all = dir().listFiles();
        if (all != null) for (File f : all) if (f.getName().endsWith(".jpg")) out.add(f);
        Collections.sort(out);
        return out;
    }

    int show(int i) { return prefs.getInt("show_" + SHOW[i], SHOW_DEFAULT[i]); }

    // the screensaver has its own settings, and can leave some photos out
    static final int[] SAVER_DEFAULT = {1, 30, 1, 1, 0, 1};

    int saver(int i) { return i == 0 ? 1 : prefs.getInt("saver_" + SHOW[i], SAVER_DEFAULT[i]); }

    boolean saverClock() { return prefs.getInt("saver_clock", 0) == 0; }

    boolean saverCode() { return prefs.getInt("saver_qr", 0) == 0; }

    private Set<String> skipped() {
        return new HashSet<String>(prefs.getStringSet("saver_skip", new HashSet<String>()));
    }

    List<File> saverPhotos() {
        List<File> out = photos();
        Set<String> skip = skipped();
        for (Iterator<File> i = out.iterator(); i.hasNext(); ) if (skip.contains(i.next().getName())) i.remove();
        return out;
    }

    // animated backgrounds, chosen separately for home ("show_") and screensaver ("saver_")
    static final String[] SCENE = {"scene", "speed", "amount", "tint"};
    static final int[] SCENE_DEFAULT = {0, 1, 1, 0};

    int scene(boolean saver, int i) { return prefs.getInt((saver ? "saver_" : "show_") + SCENE[i], SCENE_DEFAULT[i]); }

    String current() { return prefs.getString("photo", ""); }

    synchronized JSONArray links() {
        try {
            return new JSONArray(prefs.getString("links", "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    private void save(List<JSONObject> list) {
        prefs.edit().putString("links", new JSONArray(list).toString()).apply();
    }

    private List<JSONObject> linkList() {
        JSONArray a = links();
        List<JSONObject> out = new ArrayList<JSONObject>();
        for (int i = 0; i < a.length(); i++) out.add(a.optJSONObject(i));
        return out;
    }

    synchronized String addLink(String name, String address) {
        Link l = Link.parse(address);
        if (l == null) return "That doesn't look like a web link.";
        name = name == null ? "" : name.trim();
        if (name.isEmpty()) return "Give it a name first.";
        List<JSONObject> list = linkList();
        try {
            list.add(new JSONObject().put("key", "link" + System.currentTimeMillis()).put("name", name)
                    .put("url", l.url).put("type", l.type).put("id", l.id));
        } catch (JSONException e) {
            return "Couldn't save that.";
        }
        save(list);
        changed.run();
        return "Added " + name + " to your TV.";
    }

    /** step 0 removes the link; -1 or 1 moves it past its neighbor of the same kind. */
    synchronized void editLink(String key, int step) {
        List<JSONObject> list = linkList();
        for (int i = 0; i < list.size(); i++) {
            JSONObject o = list.get(i);
            if (!o.optString("key").equals(key)) continue;
            if (step == 0) {
                list.remove(i);
            } else {
                boolean web = o.optString("type").equals(Link.WEB);
                for (int j = i + step; j >= 0 && j < list.size(); j += step) {
                    if (list.get(j).optString("type").equals(Link.WEB) == web) {
                        Collections.swap(list, i, j);
                        break;
                    }
                }
            }
            break;
        }
        save(list);
        changed.run();
    }

    private synchronized boolean addPhoto(byte[] data) {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(data, 0, data.length, o);
        if (o.outWidth <= 0 || o.outWidth > 4096 || o.outHeight > 4096) return false;
        String name = System.currentTimeMillis() + ".jpg";
        File tmp = new File(dir(), "upload.tmp");
        try {
            FileOutputStream out = new FileOutputStream(tmp);
            try { out.write(data); } finally { out.close(); }
        } catch (IOException e) {
            return false;
        }
        if (!tmp.renameTo(new File(dir(), name))) return false;
        prefs.edit().putString("photo", name).putInt("show_scene", 0).apply();  // show the new photo
        return true;
    }

    private File photo(String name) {
        for (File f : photos()) if (f.getName().equals(name)) return f;
        return null;
    }

    private byte[] asset(String name) throws IOException {
        InputStream in = context.getAssets().open(name);
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            return out.toByteArray();
        } finally {
            in.close();
        }
    }

    private String state() throws JSONException {
        JSONObject s = new JSONObject();
        JSONArray photos = new JSONArray();
        for (File f : photos()) photos.put(f.getName());
        s.put("photos", photos).put("current", current()).put("links", links());
        for (int i = 0; i < SHOW.length; i++) s.put(SHOW[i], show(i));
        JSONObject saver = new JSONObject();
        for (int i = 1; i < SHOW.length; i++) saver.put(SHOW[i], saver(i));
        saver.put("clock", saverClock() ? 0 : 1).put("qr", saverCode() ? 0 : 1);
        for (int i = 0; i < SCENE.length; i++) {
            s.put(SCENE[i], scene(false, i));
            saver.put(SCENE[i], scene(true, i));
        }
        s.put("saver", saver).put("skip", new JSONArray(skipped()));
        JSONObject look = new JSONObject();
        for (String n : NUMBERS) look.put(n, prefs.getInt(n, n.equals("cols") ? 5 : n.equals("shape") ? 1 : n.equals("saver_after") ? 5 : 0));
        for (String n : SWITCHES) look.put(n, prefs.getBoolean(n, !n.equals("awake")) ? 1 : 0);
        look.put("title", prefs.getString("title", "Jonny's Shield")).put("shelf", prefs.getString("shelf", "Playground"));
        s.put("look", look);
        return s.toString();
    }

    private static final String[] NUMBERS = {"bg", "accent", "shape", "cols", "saver_after"};
    private static final int[][] LIMITS = {{0, 6}, {0, 6}, {0, 2}, {3, 7}, {0, 60}};
    private static final String[] SWITCHES = {"names", "clock", "takeover", "awake"};

    private void set(Map<String, String> q) {
        SharedPreferences.Editor e = prefs.edit();
        for (int i = 0; i < NUMBERS.length; i++) {
            String v = q.get(NUMBERS[i]);
            if (v != null) e.putInt(NUMBERS[i], Math.max(LIMITS[i][0], Math.min(LIMITS[i][1], Integer.parseInt(v))));
        }
        for (String n : SWITCHES) if (q.containsKey(n)) e.putBoolean(n, q.get(n).equals("1"));
        for (String n : new String[]{"title", "shelf"}) {
            String v = q.get(n);
            if (v != null && !v.trim().isEmpty()) e.putString(n, v.trim().substring(0, Math.min(40, v.trim().length())));
        }
        e.apply();
    }

    /** Called from the phone server's threads. */
    public PhoneServer.Reply handle(boolean post, String path, Map<String, String> q, byte[] body) {
        try {
            if (!post) {
                if (path.equals("/")) return new PhoneServer.Reply(200, "text/html; charset=utf-8", asset("phone.html"));
                if (path.equals("/state")) return PhoneServer.Reply.text(200, state());
                if (path.equals("/thumb")) return thumb(q.get("id"));
                return PhoneServer.Reply.text(404, "Not found");
            }
            if (path.equals("/upload")) {
                if (photos().size() >= MAX_PHOTOS) return PhoneServer.Reply.text(400, "Delete a photo first (limit " + MAX_PHOTOS + ").");
                if (!addPhoto(body)) return PhoneServer.Reply.text(400, "That picture could not be used.");
            } else if (path.equals("/delete")) {
                File f = photo(q.get("id"));
                if (f != null) f.delete();
            } else if (path.equals("/use")) {
                if (photo(q.get("id")) != null) prefs.edit().putString("photo", q.get("id")).putInt("show_mode", 0).putInt("show_scene", 0).apply();
            } else if (path.equals("/show")) {
                SharedPreferences.Editor e = prefs.edit();
                String prefix = q.containsKey("saver") ? "saver_" : "show_";
                List<String> names = new ArrayList<String>(Arrays.asList(SHOW));
                names.add("clock");
                names.add("qr");
                names.addAll(Arrays.asList(SCENE));
                for (String name : names) {
                    if (q.containsKey(name)) e.putInt(prefix + name, Math.max(0, Math.min(3600, Integer.parseInt(q.get(name)))));
                }
                e.apply();
            } else if (path.equals("/set")) {
                set(q);
            } else if (path.equals("/saverpick")) {
                Set<String> skip = skipped();
                if (!skip.remove(q.get("id")) && photo(q.get("id")) != null) skip.add(q.get("id"));
                prefs.edit().putStringSet("saver_skip", skip).apply();
            } else if (path.equals("/addlink")) {
                return PhoneServer.Reply.text(200, addLink(q.get("name"), q.get("url")));
            } else if (path.equals("/removelink")) {
                editLink(q.get("id"), 0);
            } else {
                return PhoneServer.Reply.text(404, "Not found");
            }
            changed.run();
            return PhoneServer.Reply.text(200, "Updated on your TV.");
        } catch (Exception e) {
            return PhoneServer.Reply.text(500, "Something went wrong on the TV.");
        }
    }

    private PhoneServer.Reply thumb(String id) {
        File f = photo(id);
        if (f == null) return PhoneServer.Reply.text(404, "Not found");
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inSampleSize = 8;
        Bitmap b = BitmapFactory.decodeFile(f.getPath(), o);
        if (b == null) return PhoneServer.Reply.text(404, "Not found");
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.JPEG, 70, out);
        return new PhoneServer.Reply(200, "image/jpeg", out.toByteArray());
    }
}
