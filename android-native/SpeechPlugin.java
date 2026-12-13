package com.mahdidev.lifeos;

import android.app.Activity;
import android.content.Intent;
import android.speech.RecognizerIntent;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;

// إملاء صوتي: يفتح نافذة التعرّف على الكلام التابعة للنظام (تعمل بخدمات Google في الهاتف)
@CapacitorPlugin(name = "SpeechNative")
public class SpeechPlugin extends Plugin {

    @PluginMethod
    public void listen(PluginCall call) {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, call.getString("lang", "ar-SA"));
        intent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
        String prompt = call.getString("prompt", "");
        if (prompt != null && !prompt.isEmpty()) {
            intent.putExtra(RecognizerIntent.EXTRA_PROMPT, prompt);
        }
        try {
            startActivityForResult(call, intent, "listenResult");
        } catch (Exception e) {
            call.reject("unavailable");
        }
    }

    @ActivityCallback
    private void listenResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
            ArrayList<String> list = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            JSObject ret = new JSObject();
            ret.put("text", (list != null && !list.isEmpty()) ? list.get(0) : "");
            call.resolve(ret);
        } else {
            call.reject("cancelled");
        }
    }
}
