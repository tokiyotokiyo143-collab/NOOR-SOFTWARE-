package com.annoor.service;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.SystemClock;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.HashSet;
import java.util.Set;

/**
 * Watches the shop's website orders while the app is closed and shows a
 * notification the moment a new order arrives.
 *
 * It never asks the shop to sign in again: the page hands over a refresh token
 * once, when the owner signs in, and this service turns it into a fresh access
 * token by itself for as long as the token stays valid.
 *
 * Everything here is defensive: if anything fails the service stops quietly and
 * the app carries on working. It never throws into the app.
 */
public class OrderWatchService extends Service {

    public static final String PREFS = "order_watch";
    public static final String K_SHOP = "shop";
    public static final String K_REFRESH = "refresh";
    public static final String K_APIKEY = "apikey";
    public static final String K_SEEN = "seen";
    public static final String K_LAST = "last";

    private static final String CHANNEL_WATCH = "order_watch";
    private static final String CHANNEL_NEW = "order_new";
    private static final int ID_WATCH = 7311;
    private static final int ID_NEW = 7312;

    private volatile boolean running = false;
    private Thread worker = null;

    public static void start(Context c) {
        try {
            Intent i = new Intent(c, OrderWatchService.class);
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i);
            else c.startService(i);
        } catch (Exception ignored) {
        }
    }

    public static void stop(Context c) {
        try {
            c.stopService(new Intent(c, OrderWatchService.class));
        } catch (Exception ignored) {
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try {
            makeChannels();
            if (Build.VERSION.SDK_INT >= 34) {
                startForeground(ID_WATCH, watchNotification(),
                        ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            } else {
                startForeground(ID_WATCH, watchNotification());
            }
            SharedPreferences p = getSharedPreferences(PREFS, MODE_PRIVATE);
            String shop = p.getString(K_SHOP, "");
            String refresh = p.getString(K_REFRESH, "");
            if (shop == null || shop.isEmpty() || refresh == null || refresh.isEmpty()) {
                stopSelf();
                return START_NOT_STICKY;
            }
            if (!running) {
                running = true;
                worker = new Thread(new Runnable() {
                    @Override
                    public void run() {
                        loop();
                    }
                }, "order-watch");
                worker.setDaemon(true);
                worker.start();
            }
            return START_STICKY;
        } catch (Exception e) {
            stopSelf();
            return START_NOT_STICKY;
        }
    }

    private void loop() {
        int fails = 0;
        boolean told = false;
        while (running) {
            try {
                pollOnce();
                fails = 0;
                if (told) {
                    told = false;
                    try { updateWatch("Watching for website orders"); } catch (Exception ignored) { }
                }
            } catch (Exception e) {
                fails++;
                /* never give up: a phone with no signal for a while must still be
                   watching when the signal comes back. After a few misses, say so
                   on the permanent notification instead of pretending all is well. */
                if (fails >= 6 && !told) {
                    told = true;
                    try { updateWatch("Could not check orders - open the app once"); } catch (Exception ignored) { }
                }
            }
            SystemClock.sleep(fails >= 6 ? 300000L : (fails > 0 ? 60000L : 25000L));
        }
    }

    private void updateWatch(String text) {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm == null) return;
            Notification.Builder b = Build.VERSION.SDK_INT >= 26
                    ? new Notification.Builder(this, CHANNEL_WATCH)
                    : new Notification.Builder(this);
            b.setContentTitle(text)
                    .setSmallIcon(android.R.drawable.ic_menu_agenda)
                    .setOngoing(true)
                    .setContentIntent(openApp());
            nm.notify(ID_WATCH, b.build());
        } catch (Exception ignored) {
        }
    }

    private void pollOnce() throws Exception {
        SharedPreferences p = getSharedPreferences(PREFS, MODE_PRIVATE);
        String shop = p.getString(K_SHOP, "");
        String refresh = p.getString(K_REFRESH, "");
        String key = p.getString(K_APIKEY, "");
        if (shop.isEmpty() || refresh.isEmpty() || key.isEmpty()) return;

        String token = exchange(refresh, key);
        if (token == null || token.isEmpty()) return;

        JSONArray rows = newestOrders(shop, token);
        if (rows == null) return;

        Set<String> seen = new HashSet<String>(p.getStringSet(K_SEEN, new HashSet<String>()));
        boolean primed = p.getBoolean("primed", false);
        String newestName = "", newestId = "", newestTotal = "";
        int newestCount = 0;
        int fresh = 0;

        for (int i = 0; i < rows.length(); i++) {
            JSONObject row = rows.optJSONObject(i);
            if (row == null) continue;
            JSONObject doc = row.optJSONObject("document");
            if (doc == null) continue;
            String name = doc.optString("name", "");
            String id = name.contains("/") ? name.substring(name.lastIndexOf('/') + 1) : name;
            JSONObject f = doc.optJSONObject("fields");
            String status = fieldString(f, "status");
            if ("cancelled".equals(status)) continue;
            if (i == 0) {
                newestId = id;
                newestName = fieldString(f, "customerName");
                newestTotal = fieldString(f, "total");
                JSONObject items = f == null ? null : f.optJSONObject("items");
                JSONObject arr = items == null ? null : items.optJSONObject("arrayValue");
                JSONArray vals = arr == null ? null : arr.optJSONArray("values");
                newestCount = vals == null ? 0 : vals.length();
            }
            if (!seen.contains(id)) {
                seen.add(id);
                if (primed) fresh++;
            }
        }

        SharedPreferences.Editor e = p.edit();
        e.putStringSet(K_SEEN, seen);
        e.putBoolean("primed", true);
        e.apply();

        if (fresh > 0 && newestId != null && !newestId.isEmpty()) {
            String last = p.getString(K_LAST, "");
            if (!newestId.equals(last)) {
                e.putString(K_LAST, newestId).apply();
                notifyNew(newestName, newestCount, newestTotal, newestId);
            }
        }
    }

    private String fieldString(JSONObject fields, String name) {
        try {
            JSONObject f = fields == null ? null : fields.optJSONObject(name);
            if (f == null) return "";
            String s = f.optString("stringValue", null);
            if (s != null) return s;
            if (f.has("integerValue")) return f.optString("integerValue");
            if (f.has("doubleValue")) return String.valueOf(f.optDouble("doubleValue"));
            return "";
        } catch (Exception e) {
            return "";
        }
    }

    private String exchange(String refresh, String key) {
        HttpURLConnection c = null;
        try {
            URL u = new URL("https://securetoken.googleapis.com/v1/token?key=" + URLEncoder.encode(key, "UTF-8"));
            c = (HttpURLConnection) u.openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(20000);
            c.setRequestMethod("POST");
            c.setDoOutput(true);
            c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
            String body = "grant_type=refresh_token&refresh_token=" + URLEncoder.encode(refresh, "UTF-8");
            OutputStream os = c.getOutputStream();
            os.write(body.getBytes("UTF-8"));
            os.close();
            if (c.getResponseCode() != 200) return null;
            String text = read(c.getInputStream());
            JSONObject j = new JSONObject(text);
            return j.optString("id_token", null);
        } catch (Exception e) {
            return null;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private JSONArray newestOrders(String shop, String token) {
        HttpURLConnection c = null;
        try {
            String url = "https://firestore.googleapis.com/v1/projects/annoor-mobile-service-point"
                    + "/databases/(default)/documents/publicShops/"
                    + URLEncoder.encode(shop, "UTF-8") + ":runQuery";
            URL u = new URL(url);
            c = (HttpURLConnection) u.openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(20000);
            c.setRequestMethod("POST");
            c.setDoOutput(true);
            c.setRequestProperty("Content-Type", "application/json");
            c.setRequestProperty("Authorization", "Bearer " + token);
            String body = "{\"structuredQuery\":{\"from\":[{\"collectionId\":\"orders\"}],\"limit\":8}}";
            OutputStream os = c.getOutputStream();
            os.write(body.getBytes("UTF-8"));
            os.close();
            if (c.getResponseCode() != 200) return null;
            return new JSONArray(read(c.getInputStream()));
        } catch (Exception e) {
            return null;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private String read(InputStream in) throws Exception {
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int n;
        while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
        in.close();
        return bo.toString("UTF-8");
    }

    private void makeChannels() {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm == null) return;
        NotificationChannel watch = new NotificationChannel(CHANNEL_WATCH, "Order watch",
                NotificationManager.IMPORTANCE_MIN);
        watch.setShowBadge(false);
        nm.createNotificationChannel(watch);
        NotificationChannel fresh = new NotificationChannel(CHANNEL_NEW, "New website orders",
                NotificationManager.IMPORTANCE_HIGH);
        fresh.enableVibration(true);
        nm.createNotificationChannel(fresh);
    }

    private PendingIntent openApp() {
        Intent i = new Intent(this, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                : PendingIntent.FLAG_UPDATE_CURRENT;
        return PendingIntent.getActivity(this, 0, i, flags);
    }

    private Notification watchNotification() {
        if (Build.VERSION.SDK_INT >= 26) {
            return new Notification.Builder(this, CHANNEL_WATCH)
                    .setContentTitle("Watching for website orders")
                    .setSmallIcon(android.R.drawable.ic_menu_agenda)
                    .setOngoing(true)
                    .setContentIntent(openApp())
                    .build();
        }
        return new Notification.Builder(this)
                .setContentTitle("Watching for website orders")
                .setSmallIcon(android.R.drawable.ic_menu_agenda)
                .setOngoing(true)
                .setContentIntent(openApp())
                .build();
    }

    private void notifyNew(String name, int count, String total, String id) {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm == null) return;
            String who = (name == null || name.trim().isEmpty()) ? "A customer" : name.trim();
            String title = "New website order from " + who;
            String body = (count > 0 ? count + (count == 1 ? " item" : " items") : "Order")
                    + (total != null && !total.isEmpty() ? " \u00B7 \u20B9" + total : "");
            Notification.Builder b = Build.VERSION.SDK_INT >= 26
                    ? new Notification.Builder(this, CHANNEL_NEW)
                    : new Notification.Builder(this);
            b.setContentTitle(title)
                    .setContentText(body)
                    .setSmallIcon(android.R.drawable.stat_notify_chat)
                    .setAutoCancel(true)
                    .setContentIntent(openApp());
            if (Build.VERSION.SDK_INT >= 21) b.setPriority(Notification.PRIORITY_HIGH);
            nm.notify(ID_NEW, b.build());
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onDestroy() {
        running = false;
        super.onDestroy();
    }
}
