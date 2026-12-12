package com.mahdidev.lifeos;

import android.content.pm.PackageManager;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// دخول بالبصمة عبر نافذة النظام (تحتاج صلاحية USE_BIOMETRIC في المانيفست)
@CapacitorPlugin(name = "BiometricNative")
public class BiometricPlugin extends Plugin {

    @PluginMethod
    public void isAvailable(PluginCall call) {
        boolean ok = false;
        String reason = "";
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                BiometricManager bm = getContext().getSystemService(BiometricManager.class);
                int r = bm == null ? -1 : bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK);
                ok = r == BiometricManager.BIOMETRIC_SUCCESS;
            } else if (Build.VERSION.SDK_INT >= 29) {
                BiometricManager bm = getContext().getSystemService(BiometricManager.class);
                ok = bm != null && bm.canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS;
            } else if (Build.VERSION.SDK_INT >= 28) {
                ok = getContext().getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT);
            }
            if (!ok) reason = "none";
        } catch (SecurityException e) {
            reason = "permission";
        } catch (Exception e) {
            reason = "error";
        }
        JSObject ret = new JSObject();
        ret.put("available", ok);
        ret.put("reason", reason);
        call.resolve(ret);
    }

    @PluginMethod
    public void authenticate(final PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) {
            call.reject("unsupported");
            return;
        }
        final String title = call.getString("title", "Mahdi Life OS");
        final String subtitle = call.getString("subtitle", "");
        final String cancel = call.getString("cancel", "Cancel");
        final boolean[] done = new boolean[] { false };

        getActivity().runOnUiThread(() -> {
            try {
                BiometricPrompt.Builder builder = new BiometricPrompt.Builder(getContext())
                    .setTitle(title)
                    .setNegativeButton(cancel, getContext().getMainExecutor(), (dialog, which) -> {
                        if (!done[0]) {
                            done[0] = true;
                            call.reject("cancelled");
                        }
                    });
                if (subtitle != null && !subtitle.isEmpty()) builder.setSubtitle(subtitle);

                builder.build().authenticate(
                    new CancellationSignal(),
                    getContext().getMainExecutor(),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            if (!done[0]) {
                                done[0] = true;
                                call.resolve();
                            }
                        }

                        @Override
                        public void onAuthenticationError(int errorCode, CharSequence errString) {
                            if (!done[0]) {
                                done[0] = true;
                                call.reject(String.valueOf(errString), String.valueOf(errorCode));
                            }
                        }
                    }
                );
            } catch (Exception e) {
                if (!done[0]) {
                    done[0] = true;
                    call.reject(String.valueOf(e.getMessage()));
                }
            }
        });
    }
}
