package com.mahdidev.lifeos;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "AdhanNative")
public class AdhanPlugin extends Plugin {
    private static final String PREFS = "adhan_native";
    private static final String KEY = "ids";
    // نحفظ مواعيد المنبّهات لإعادة جدولتها بعد تشغيل الهاتف أو تحديث التطبيق
    private static final String KEY_ALARMS = "alarms";

    static PendingIntent alarmIntent(Context ctx, int id, String title) {
        Intent i = new Intent(ctx, AdhanReceiver.class);
        i.setAction("com.mahdidev.lifeos.ADHAN");
        i.putExtra("title", title);
        return PendingIntent.getBroadcast(ctx, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent showIntent(Context ctx) {
        return PendingIntent.getActivity(
            ctx, 0, new Intent(ctx, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static JSONArray readArray(Context ctx, String key) {
        try {
            return new JSONArray(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(key, "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    // يُستدعى بعد تشغيل الهاتف: يعيد تسجيل كل منبّه لم ينته وقته
    static void rescheduleAll(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        JSONArray stored = readArray(ctx, KEY_ALARMS);
        JSONArray keep = new JSONArray();
        long now = System.currentTimeMillis();
        PendingIntent show = showIntent(ctx);
        for (int i = 0; i < stored.length(); i++) {
            try {
                JSONObject o = stored.getJSONObject(i);
                long at = o.getLong("at");
                if (at <= now) continue;
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), alarmIntent(ctx, o.getInt("id"), o.optString("title", "")));
                keep.put(o);
            } catch (Exception ignored) {
                // تجاهل المنبّه التالف
            }
        }
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_ALARMS, keep.toString()).apply();
    }

    @PluginMethod
    public void schedule(PluginCall call) {
        JSArray alarms = call.getArray("alarms");
        if (alarms == null) {
            call.reject("alarms missing");
            return;
        }
        boolean replace = call.getBoolean("replace", true);
        Context ctx = getContext();
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        try {
            JSONArray ids = new JSONArray();
            JSONArray old = readArray(ctx, KEY);
            for (int i = 0; i < old.length(); i++) {
                if (replace) {
                    am.cancel(alarmIntent(ctx, old.getInt(i), ""));
                } else {
                    ids.put(old.getInt(i));
                }
            }
            JSONArray store = replace ? new JSONArray() : readArray(ctx, KEY_ALARMS);
            PendingIntent show = showIntent(ctx);
            for (int i = 0; i < alarms.length(); i++) {
                JSONObject a = alarms.getJSONObject(i);
                int id = a.getInt("id");
                long at = a.getLong("at");
                String title = a.optString("title", "");
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), alarmIntent(ctx, id, title));
                ids.put(id);
                JSONObject s = new JSONObject();
                s.put("id", id);
                s.put("at", at);
                s.put("title", title);
                store.put(s);
            }
            SharedPreferences.Editor ed = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
            ed.putString(KEY, ids.toString());
            ed.putString(KEY_ALARMS, store.toString());
            ed.apply();
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), AdhanService.class));
        call.resolve();
    }
}
