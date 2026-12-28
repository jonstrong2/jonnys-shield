package com.myshield.home;

import java.net.URI;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Works out what a link sent from the phone is. Plain Java so it can be tested off the TV. */
class Link {
    static final String WEB = "web", VIDEO = "video", PLAYLIST = "playlist", CHANNEL = "channel";

    final String type, url, id;

    private Link(String type, String url, String id) {
        this.type = type;
        this.url = url;
        this.id = id;
    }

    /** Returns null if it isn't a usable https address. */
    static Link parse(String text) {
        if (text == null) return null;
        // phones often share "Some title https://..." so pick the address out
        Matcher found = Pattern.compile("https?://\\S+").matcher(text);
        String s = found.find() ? found.group() : "https://" + text.trim();
        if (s.startsWith("http://")) s = "https://" + s.substring(7);
        URI u;
        try {
            u = new URI(s);
        } catch (Exception e) {
            return null;
        }
        String host = u.getHost();
        if (host == null || host.indexOf('.') < 0) return null;
        host = host.toLowerCase().replaceFirst("^(www|m)\\.", "");
        String path = u.getPath() == null ? "" : u.getPath();
        String query = u.getRawQuery() == null ? "" : u.getRawQuery();
        boolean yt = host.equals("youtube.com") || host.equals("music.youtube.com") || host.equals("youtu.be");
        if (!yt) return new Link(WEB, s, "");

        String list = param(query, "list"), video = param(query, "v");
        if (host.equals("youtu.be")) video = clean(path.replaceFirst("^/", ""));
        Matcher m = Pattern.compile("^/(shorts|live|embed)/([A-Za-z0-9_-]+)").matcher(path);
        if (m.find()) video = m.group(2);
        // "RD..." lists are YouTube's endless mixes, which the built-in player can't load
        if (list != null && !list.startsWith("RD")) return new Link(PLAYLIST, s, list);
        if (video != null && video.length() > 0) return new Link(VIDEO, s, video);
        if (path.matches("^/(@|channel/|c/|user/).+")) return new Link(CHANNEL, s, "");
        return new Link(WEB, s, "");
    }

    private static String param(String query, String name) {
        for (String p : query.split("&")) {
            if (p.startsWith(name + "=")) return clean(p.substring(name.length() + 1));
        }
        return null;
    }

    private static String clean(String id) {
        return id.matches("[A-Za-z0-9_-]+") ? id : null;
    }
}
