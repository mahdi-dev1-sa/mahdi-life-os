package com.mahdidev.lifeos;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

// يعيد جدولة منبّهات الأذان بعد تشغيل الهاتف أو تحديث التطبيق
public class AdhanBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        try {
            AdhanPlugin.rescheduleAll(context);
        } catch (Exception ignored) {
            // لا شيء، ستُعاد الجدولة عند فتح التطبيق
        }
    }
}
