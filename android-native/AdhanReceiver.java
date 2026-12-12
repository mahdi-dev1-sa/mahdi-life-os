package com.mahdidev.lifeos;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import androidx.core.content.ContextCompat;

public class AdhanReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        Intent service = new Intent(context, AdhanService.class);
        service.putExtra("title", intent.getStringExtra("title"));
        ContextCompat.startForegroundService(context, service);
    }
}
