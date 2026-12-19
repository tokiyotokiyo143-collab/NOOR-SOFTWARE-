package com.annoor.service;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

/** Restarts the website-order watch after the phone is switched on again. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        try {
            if (context == null) return;
            SharedPreferences p = context.getSharedPreferences(OrderWatchService.PREFS, Context.MODE_PRIVATE);
            String shop = p.getString(OrderWatchService.K_SHOP, "");
            String refresh = p.getString(OrderWatchService.K_REFRESH, "");
            if (shop == null || shop.isEmpty() || refresh == null || refresh.isEmpty()) return;
            OrderWatchService.start(context);
        } catch (Exception ignored) {
        }
    }
}
