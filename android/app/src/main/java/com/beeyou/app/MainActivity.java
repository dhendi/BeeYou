package com.beeyou.app;

import android.content.Intent;
import android.media.AudioManager;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WearableBridgePlugin.class);
        super.onCreate(savedInstanceState);
        // Ensure AAC speech routes through STREAM_MUSIC and volume keys adjust media volume
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        handleWidgetIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleWidgetIntent(intent);
    }

    private void handleWidgetIntent(Intent intent) {
        if (intent == null) return;
        String target = intent.getStringExtra(LuminaAppWidgetProvider.EXTRA_WIDGET_TARGET);
        String say = intent.getStringExtra(LuminaAppWidgetProvider.EXTRA_WIDGET_SAY);
        if (target != null && getBridge() != null && getBridge().getWebView() != null) {
            final String safeTarget = target.replace("'", "\\'");
            final String safeSay = say != null ? say.replace("'", "\\'") : "";
            getBridge().getWebView().post(new Runnable() {
                @Override
                public void run() {
                    String js = "window.dispatchEvent(new CustomEvent('beeyou_widget_deeplink', { detail: { target: '" + safeTarget + "', say: '" + safeSay + "' } }));";
                    getBridge().getWebView().evaluateJavascript(js, null);
                }
            });
        }
    }
}
