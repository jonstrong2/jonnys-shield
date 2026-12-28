package com.myshield.home;

import java.io.*;
import java.net.*;
import java.security.SecureRandom;
import java.util.Enumeration;

/** Tiny web page for the phone. Runs only while the QR code is on screen. */
class PhoneServer {
    interface Handler {
        boolean setWallpaper(byte[] jpeg);
        void clearWallpaper();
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
            if (b.length() > 4096) throw new IOException("line too long");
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
            if (!req[1].endsWith("?k=" + key)) {
                reply(c, "403 Forbidden", "Scan the QR code on your TV again.");
            } else if (req[0].equals("GET")) {
                reply(c, "200 OK", PAGE);
            } else if (req[1].startsWith("/clear")) {
                handler.clearWallpaper();
                reply(c, "200 OK", "Wallpaper removed.");
            } else if (length > 0 && length <= MAX) {
                byte[] body = new byte[length];
                new DataInputStream(in).readFully(body);
                if (handler.setWallpaper(body)) reply(c, "200 OK", "Done! Look at your TV.");
                else reply(c, "400 Bad Request", "That picture could not be used.");
            } else {
                reply(c, "400 Bad Request", "That picture is too big.");
            }
        } catch (Exception ignored) {
            // a dropped connection only affects this one request
        } finally {
            try { c.close(); } catch (IOException ignored) {}
        }
    }

    private static void reply(Socket c, String status, String body) throws IOException {
        byte[] b = body.getBytes("UTF-8");
        OutputStream o = c.getOutputStream();
        o.write(("HTTP/1.1 " + status + "\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: "
                + b.length + "\r\nConnection: close\r\n\r\n").getBytes("US-ASCII"));
        o.write(b);
        o.flush();
    }

    private static final String PAGE =
        "<!doctype html><meta name=viewport content='width=device-width,initial-scale=1'><title>Jonny's Shield</title>"
      + "<style>body{font-family:sans-serif;background:#0b1020;color:#fff;text-align:center;padding:24px}"
      + "label,button{display:block;width:100%;box-sizing:border-box;margin:16px 0;padding:18px;border:0;border-radius:14px;"
      + "font-size:18px;background:#76b900;color:#000}button{background:#2a3150;color:#fff}"
      + "img{max-width:100%;border-radius:14px}input{display:none}</style>"
      + "<h2>Jonny's Shield</h2><label>Choose a wallpaper<input type=file id=f accept='image/*'></label>"
      + "<img id=p><p id=s></p><button id=x>Remove wallpaper</button><script>"
      + "var k=location.search,s=document.getElementById('s');"
      + "function send(u,b){fetch(u+k,{method:'POST',body:b}).then(function(r){return r.text()})"
      + ".then(function(t){s.textContent=t}).catch(function(){s.textContent='Could not reach the TV. Is the QR code still showing?'})}"
      + "document.getElementById('f').onchange=function(e){var file=e.target.files[0];if(!file)return;s.textContent='Sending...';"
      + "var i=new Image();i.onload=function(){var r=Math.min(1,1920/i.width,1920/i.height),c=document.createElement('canvas');"
      + "c.width=i.width*r;c.height=i.height*r;c.getContext('2d').drawImage(i,0,0,c.width,c.height);"
      + "document.getElementById('p').src=c.toDataURL('image/jpeg',.6);"
      + "c.toBlob(function(b){send('/wallpaper',b)},'image/jpeg',.9)};"
      + "i.onerror=function(){s.textContent='Your phone could not open that picture.'};i.src=URL.createObjectURL(file)};"
      + "document.getElementById('x').onclick=function(){send('/clear')};</script>";
}
