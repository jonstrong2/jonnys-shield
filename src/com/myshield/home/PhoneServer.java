package com.myshield.home;

import java.io.*;
import java.net.*;
import java.security.SecureRandom;
import java.util.*;

/** Tiny web server for the phone page. Runs only while the QR code is on screen. */
class PhoneServer {
    static class Reply {
        final int code;
        final String type;
        final byte[] body;

        Reply(int code, String type, byte[] body) {
            this.code = code;
            this.type = type;
            this.body = body;
        }

        static Reply text(int code, String s) {
            try {
                return new Reply(code, "text/plain; charset=utf-8", s.getBytes("UTF-8"));
            } catch (UnsupportedEncodingException e) {
                throw new IllegalStateException(e);
            }
        }
    }

    interface Handler {
        Reply handle(boolean post, String path, Map<String, String> query, byte[] body);
    }

    private static final int MAX = 8 * 1024 * 1024;
    private final Handler handler;
    private final String key;
    private ServerSocket socket;

    PhoneServer(Handler h) {
        handler = h;
        key = String.format("%08x", new SecureRandom().nextInt());
    }

    /** Returns the address for the phone, or null if there is no network. */
    String start() {
        String ip = address();
        if (ip == null) return null;
        try {
            socket = new ServerSocket(0);
        } catch (IOException e) {
            return null;
        }
        final ServerSocket s = socket;
        new Thread() {
            public void run() {
                while (!s.isClosed()) {
                    try {
                        final Socket c = s.accept();
                        new Thread() {
                            public void run() { serve(c); }
                        }.start();
                    } catch (IOException e) {
                        return;
                    }
                }
            }
        }.start();
        return "http://" + ip + ":" + s.getLocalPort() + "/?k=" + key;
    }

    void stop() {
        try { if (socket != null) socket.close(); } catch (IOException ignored) {}
    }

    private static String address() {
        String other = null;
        try {
            Enumeration<NetworkInterface> all = NetworkInterface.getNetworkInterfaces();
            while (all.hasMoreElements()) {
                NetworkInterface n = all.nextElement();
                if (!n.isUp() || n.isLoopback()) continue;
                Enumeration<InetAddress> ips = n.getInetAddresses();
                while (ips.hasMoreElements()) {
                    InetAddress a = ips.nextElement();
                    if (!(a instanceof Inet4Address) || !a.isSiteLocalAddress()) continue;
                    if (n.getName().startsWith("wlan") || n.getName().startsWith("eth")) return a.getHostAddress();
                    other = a.getHostAddress();
                }
            }
        } catch (SocketException ignored) {}
        return other;
    }

    private static String line(InputStream in) throws IOException {
        StringBuilder b = new StringBuilder();
        int c;
        while ((c = in.read()) != -1 && c != '\n') {
            if (c != '\r') b.append((char) c);
            if (b.length() > 8192) throw new IOException("line too long");
        }
        return b.toString();
    }

    private void serve(Socket c) {
        try {
            c.setSoTimeout(15000);
            InputStream in = new BufferedInputStream(c.getInputStream());
            String[] req = line(in).split(" ");
            if (req.length < 2) return;
            int length = 0;
            String h;
            for (int i = 0; i < 100 && !(h = line(in)).isEmpty(); i++) {
                if (h.toLowerCase().startsWith("content-length:")) length = Integer.parseInt(h.substring(15).trim());
            }
            int q = req[1].indexOf('?');
            String path = q < 0 ? req[1] : req[1].substring(0, q);
            Map<String, String> query = new HashMap<String, String>();
            if (q >= 0) {
                for (String pair : req[1].substring(q + 1).split("&")) {
                    int eq = pair.indexOf('=');
                    if (eq > 0) query.put(pair.substring(0, eq), URLDecoder.decode(pair.substring(eq + 1), "UTF-8"));
                }
            }
            Reply r;
            if (!key.equals(query.get("k"))) {
                r = Reply.text(403, "Scan the QR code on your TV again.");
            } else if (length < 0 || length > MAX) {
                r = Reply.text(413, "That picture is too big.");
            } else {
                byte[] body = new byte[length];
                new DataInputStream(in).readFully(body);
                r = handler.handle(req[0].equals("POST"), path, query, body);
            }
            OutputStream o = c.getOutputStream();
            o.write(("HTTP/1.1 " + r.code + " OK\r\nContent-Type: " + r.type + "\r\nContent-Length: " + r.body.length
                    + "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n").getBytes("US-ASCII"));
            o.write(r.body);
            o.flush();
        } catch (Exception ignored) {
            // a dropped or odd request only affects itself
        } finally {
            try { c.close(); } catch (IOException ignored) {}
        }
    }
}
