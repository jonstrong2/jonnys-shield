package com.myshield.home;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;

/** Fetches newer versions from the app's GitHub repository. Use off the main thread. */
class Updater {
    static final String INSTALL_STATUS = "com.myshield.home.INSTALL_STATUS";
    private static final String REPO = "https://raw.githubusercontent.com/jonstrong2/jonnys-shield/main/";

    private static InputStream open(String file) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(REPO + file).openConnection();
        c.setConnectTimeout(10000);
        c.setReadTimeout(20000);
        c.setUseCaches(false);
        if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
        return c.getInputStream();
    }

    static int installed(Context c) {
        try {
            return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionCode;
        } catch (Exception e) {
            return 0;
        }
    }

    static int latest() throws IOException {
        BufferedReader r = new BufferedReader(new InputStreamReader(open("version.txt"), "UTF-8"));
        try {
            return Integer.parseInt(r.readLine().trim());
        } catch (RuntimeException e) {
            throw new IOException("bad version file");
        } finally {
            r.close();
        }
    }

    /** Downloads the app and hands it to Android, which asks you to confirm. */
    static void install(Context c) throws IOException {
        PackageInstaller installer = c.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params =
                new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(c.getPackageName());
        int id = installer.createSession(params);
        PackageInstaller.Session session = installer.openSession(id);
        boolean done = false;
        try {
            InputStream in = open("JonnysShield.apk");
            OutputStream out = session.openWrite("app", 0, -1);
            try {
                byte[] buf = new byte[65536];
                for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
                session.fsync(out);
            } finally {
                out.close();
                in.close();
            }
            Intent back = new Intent(c, MainActivity.class).setAction(INSTALL_STATUS);
            session.commit(PendingIntent.getActivity(c, 0, back, PendingIntent.FLAG_UPDATE_CURRENT).getIntentSender());
            done = true;
        } finally {
            if (!done) session.abandon();
            session.close();
        }
    }
}
