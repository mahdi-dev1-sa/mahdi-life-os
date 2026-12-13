package com.mahdidev.lifeos;

import android.content.Intent;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AdhanPlugin.class);
        registerPlugin(BiometricPlugin.class);
        registerPlugin(SpeechPlugin.class);
        super.onCreate(savedInstanceState);
        stopAdhanIfRequested(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        stopAdhanIfRequested(intent);
    }

    private void stopAdhanIfRequested(Intent intent) {
        if (intent != null && intent.getBooleanExtra("stop_adhan", false)) {
            stopService(new Intent(this, AdhanService.class));
            intent.removeExtra("stop_adhan");
        }
    }
}
