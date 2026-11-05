package com.beeyou.app;

import android.content.Intent;
import android.content.SharedPreferences;
import android.util.Log;
import androidx.annotation.NonNull;
import com.google.android.gms.wearable.MessageEvent;
import com.google.android.gms.wearable.WearableListenerService;
import java.nio.charset.StandardCharsets;

/**
 * WearableSyncService
 * Background service that listens for actions, step completions, and AAC vocalization requests
 * sent from paired Wear OS smartwatches (Samsung Galaxy Watch, Google Pixel Watch).
 */
public class WearableSyncService extends WearableListenerService {
    private static final String TAG = "WearableSyncService";
    public static final String ACTION_WATCH_EVENT = "com.beeyou.app.ACTION_WATCH_EVENT";

    @Override
    public void onMessageReceived(@NonNull MessageEvent messageEvent) {
        String path = messageEvent.getPath();
        byte[] data = messageEvent.getData();
        String message = data != null ? new String(data, StandardCharsets.UTF_8) : "";

        Log.d(TAG, "Wearable message received: path=" + path + ", message=" + message);

        if (WearableDataSender.ACTION_PATH.equals(path)) {
            handleWatchAction(message);
        } else if ("/beeyou/speak".equals(path)) {
            // Watch requested direct on-phone voice vocalization
            WidgetSpeechHelper.speak(getApplicationContext(), message);
        } else {
            super.onMessageReceived(messageEvent);
        }
    }

    private void handleWatchAction(String actionMessage) {
        if (actionMessage == null || actionMessage.isEmpty()) return;

        String[] parts = actionMessage.split(":", 2);
        String actionType = parts[0];
        String extra = parts.length > 1 ? parts[1] : "";

        if ("SPEAK_AAC".equals(actionType)) {
            WidgetSpeechHelper.speak(getApplicationContext(), extra);
        } else if ("COMPLETE_ROUTINE_STEP".equals(actionType)) {
            // Update local SharedPreferences
            try {
                SharedPreferences prefs = getSharedPreferences("CapacitorStorage", MODE_PRIVATE);
                int currentIndex = Integer.parseInt(prefs.getString("beeyou_native_routine_step_index", "0"));
                prefs.edit().putString("beeyou_native_routine_step_index", String.valueOf(currentIndex + 1)).apply();
            } catch (Exception ignored) {}
        } else if ("ADD_ROUTINE_GRACE".equals(actionType)) {
            Log.d(TAG, "Wear OS requested routine grace period extension");
        } else if ("RECORD_MOOD_CHECKIN".equals(actionType)) {
            Log.d(TAG, "Wear OS mood check-in received: " + extra);
        } else if ("TRIGGER_SOS".equals(actionType)) {
            WidgetSpeechHelper.speak(getApplicationContext(), "Emergency alert from child smartwatch.");
        }

        // Broadcast to MainActivity / WebView so child tablet reacts in real-time
        Intent broadcast = new Intent(ACTION_WATCH_EVENT);
        broadcast.setPackage(getPackageName());
        broadcast.putExtra("actionType", actionType);
        broadcast.putExtra("extra", extra);
        sendBroadcast(broadcast);
    }
}
