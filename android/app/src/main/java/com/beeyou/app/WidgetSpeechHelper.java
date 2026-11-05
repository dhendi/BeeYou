package com.beeyou.app;

import android.content.Context;
import android.speech.tts.TextToSpeech;
import android.util.Log;
import java.util.Locale;

/**
 * WidgetSpeechHelper
 * Provides native text-to-speech directly for Android Home Screen Widget broadcast actions.
 * Allows instant audible feedback for non-speaking autistic children without having to launch
 * the heavy web view activity.
 */
public class WidgetSpeechHelper {
    private static final String TAG = "WidgetSpeechHelper";
    private static TextToSpeech tts;
    private static boolean isInitialized = false;

    public static synchronized void speak(final Context context, final String text) {
        if (text == null || text.trim().isEmpty()) return;
        final Context appContext = context.getApplicationContext();

        if (tts == null) {
            tts = new TextToSpeech(appContext, new TextToSpeech.OnInitListener() {
                @Override
                public void onInit(int status) {
                    if (status == TextToSpeech.SUCCESS) {
                        try {
                            tts.setLanguage(Locale.getDefault());
                        } catch (Exception e) {
                            tts.setLanguage(Locale.US);
                        }
                        tts.setPitch(1.05f); // Gentle, calm pitch
                        tts.setSpeechRate(0.95f);
                        isInitialized = true;
                        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "beeyou_widget_" + System.currentTimeMillis());
                    } else {
                        Log.e(TAG, "Native TTS failed to initialize for widget: " + status);
                    }
                }
            });
        } else if (isInitialized) {
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "beeyou_widget_" + System.currentTimeMillis());
        }
    }
}
