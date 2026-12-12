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

    static PendingIntent alarmIntent(Context ctx, int id, String title) {
        Intent i = new Intent(ctx, AdhanReceiver.class);
        i.setAction("com.mahdidev.lifeos.ADHAN");
        i.putExtra("title", title);
        return PendingIntent.getBroadcast(ctx, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private JSONArray storedIds(Context ctx) {
        try {
            return new JSONArray(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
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
            JSONArray old = storedIds(ctx);
            for (int i = 0; i < old.length(); i++) {
                if (replace) {
                    am.cancel(alarmIntent(ctx, old.getInt(i), ""));
                } else {
                    ids.put(old.getInt(i));
                }
            }
            PendingIntent show = PendingIntent.getActivity(
                ctx, 0, new Intent(ctx, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            for (int i = 0; i < alarms.length(); i++) {
                JSONObject a = alarms.getJSONObject(i);
                int id = a.getInt("id");
                long at = a.getLong("at");
                String title = a.optString("title", "");
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), alarmIntent(ctx, id, title));
                ids.put(id);
            }
            ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, ids.toString()).apply();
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
