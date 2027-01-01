package com.myshield.home;

import java.io.*;
import java.net.*;
import java.nio.charset.Charset;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.*;
import java.util.concurrent.*;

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

    /** An open two-way connection to a phone, for controllers. */
    static class Phone {
        private final Socket socket;
        private final OutputStream out;
        private final ExecutorService writer = Executors.newSingleThreadExecutor();

        private Phone(Socket s) throws IOException {
            socket = s;
            out = s.getOutputStream();
        }

        /** Safe to call from any thread. */
        void send(final String text) { frame(1, text.getBytes(Charset.forName("UTF-8"))); }

        private void frame(final int opcode, final byte[] data) {
            if (data.length > 65535 || writer.isShutdown()) return;
            try {
                writer.execute(new Runnable() {
                    public void run() {
                        try {
                            int head = data.length > 125 ? 4 : 2;  // longer messages carry a two-byte length
                            byte[] f = new byte[data.length + head];
                            f[0] = (byte) (0x80 | opcode);
                            f[1] = (byte) (head == 4 ? 126 : data.length);
                            if (head == 4) {
                                f[2] = (byte) (data.length >> 8);
                                f[3] = (byte) data.length;
                            }
                            System.arraycopy(data, 0, f, head, data.length);
                            out.write(f);
                            out.flush();
                        } catch (IOException e) {
                            close();
                        }
                    }
                });
            } catch (RejectedExecutionException ignored) {
                // closing
            }
        }

        void close() {
            writer.shutdown();
            try { socket.close(); } catch (IOException ignored) {}
        }
    }

    interface Live {
        void opened(Phone p);
        void message(Phone p, String text);
        void closed(Phone p);
    }

    Live live;
    private final Set<Phone> phones = Collections.synchronizedSet(new HashSet<Phone>());

    private static final int MAX = 8 * 1024 * 1024;
    private final Handler handler;
    private final String key;
    private ServerSocket socket;

    private final int port;

    /** A one-off server with a fresh code, for a screen that is showing its own QR code. */
    PhoneServer(Handler h) {
        this(h, String.format("%08x", new SecureRandom().nextInt()), 0);
    }

    PhoneServer(Handler h, String key, int port) {
        handler = h;
        this.key = key;
        this.port = port;
    }

    boolean listen() {
        try {
            try {
                socket = new ServerSocket(port);
            } catch (IOException busy) {
                socket = new ServerSocket(0);
            }
        } catch (IOException e) {
            return false;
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
        return true;
    }

    /** The address for the phone, or null if there is no network. */
    String url() {
        String ip = address();
        return ip == null ? null : "http://" + ip + ":" + socket.getLocalPort() + "/?k=" + key;
    }

    /** Listens and returns the address, or null if there is no network. */
    String start() {
        return listen() ? url() : null;
    }

    void stop() {
        try { if (socket != null) socket.close(); } catch (IOException ignored) {}
        for (Phone p : new ArrayList<Phone>(phones)) p.close();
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

    /** The WebSocket protocol: small text messages both ways until either side leaves. */
    private void talk(Socket c, InputStream raw, String clientKey) throws Exception {
        c.setTcpNoDelay(true);
        c.setSoTimeout(10000);  // phones send several messages a second
        byte[] hash = MessageDigest.getInstance("SHA-1")
                .digest((clientKey + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").getBytes("US-ASCII"));
        OutputStream o = c.getOutputStream();
        o.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                + "Sec-WebSocket-Accept: " + base64(hash) + "\r\n\r\n").getBytes("US-ASCII"));
        o.flush();
        DataInputStream in = new DataInputStream(raw);
        Phone phone = new Phone(c);
        phones.add(phone);
        try {
            live.opened(phone);
            while (true) {
                int opcode = in.readUnsignedByte() & 0x0F;
                int second = in.readUnsignedByte();
                int length = second & 0x7F;
                if (length == 126) length = in.readUnsignedShort();
                if ((second & 0x80) == 0 || length == 127 || length > 4096) return;
                byte[] mask = new byte[4], data = new byte[length];
                in.readFully(mask);
                in.readFully(data);
                for (int i = 0; i < length; i++) data[i] ^= mask[i % 4];
                if (opcode == 8) return;
                if (opcode == 9) phone.frame(10, data);
                if (opcode == 1) live.message(phone, new String(data, "UTF-8"));
            }
        } finally {
            phones.remove(phone);
            phone.close();
            live.closed(phone);
        }
    }

    static String base64(byte[] b) {
        String abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        StringBuilder s = new StringBuilder();
        for (int i = 0; i < b.length; i += 3) {
            int n = (b[i] & 255) << 16 | (i + 1 < b.length ? (b[i + 1] & 255) << 8 : 0) | (i + 2 < b.length ? b[i + 2] & 255 : 0);
            s.append(abc.charAt(n >> 18)).append(abc.charAt(n >> 12 & 63))
             .append(i + 1 < b.length ? abc.charAt(n >> 6 & 63) : '=').append(i + 2 < b.length ? abc.charAt(n & 63) : '=');
        }
        return s.toString();
    }

    private void serve(Socket c) {
        try {
            c.setSoTimeout(15000);
            InputStream in = new BufferedInputStream(c.getInputStream());
            String[] req = line(in).split(" ");
            if (req.length < 2) return;
            int length = 0;
            String h, upgrade = null;
            for (int i = 0; i < 100 && !(h = line(in)).isEmpty(); i++) {
                if (h.toLowerCase().startsWith("content-length:")) length = Integer.parseInt(h.substring(15).trim());
                if (h.toLowerCase().startsWith("sec-websocket-key:")) upgrade = h.substring(18).trim();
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
            if (upgrade != null && live != null && key.equals(query.get("k"))) {
                talk(c, in, upgrade);
                return;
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
