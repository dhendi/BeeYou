package com.beeyou.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

/**
 * QuickAacWidgetProvider
 * 4x1 and 2x2 Android Home Screen Widget for instant AAC voice communication.
 * Tapping buttons speaks directly through native Android TextToSpeech without launching the app,
 * while "More Words" launches the full AAC grid.
 */
public class QuickAacWidgetProvider extends AppWidgetProvider {

    public static final String ACTION_SPEAK_AAC = "com.beeyou.app.ACTION_SPEAK_AAC";
    public static final String EXTRA_SPEECH_TEXT = "speech_text";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent != null && ACTION_SPEAK_AAC.equals(intent.getAction())) {
            String textToSpeak = intent.getStringExtra(EXTRA_SPEECH_TEXT);
            if (textToSpeak != null && !textToSpeak.trim().isEmpty()) {
                WidgetSpeechHelper.speak(context, textToSpeak);
            }
        }
    }

    static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_quick_aac_layout);

        SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        String labelYes = prefs.getString("beeyou_native_aac_1_label", "Yes ✓");
        String sayYes = prefs.getString("beeyou_native_aac_1_say", "Yes");
        String labelNo = prefs.getString("beeyou_native_aac_2_label", "No ✗");
        String sayNo = prefs.getString("beeyou_native_aac_2_say", "No");
        String labelHelp = prefs.getString("beeyou_native_aac_3_label", "Help !");
        String sayHelp = prefs.getString("beeyou_native_aac_3_say", "I need help");
        String labelWater = prefs.getString("beeyou_native_aac_4_label", "Water 💧");
        String sayWater = prefs.getString("beeyou_native_aac_4_say", "I want water");

        views.setTextViewText(R.id.btn_aac_yes, labelYes);
        views.setTextViewText(R.id.btn_aac_no, labelNo);
        views.setTextViewText(R.id.btn_aac_help, labelHelp);
        views.setTextViewText(R.id.btn_aac_water, labelWater);

        // 1. "Yes" Speech Action
        Intent yesIntent = new Intent(context, QuickAacWidgetProvider.class);
        yesIntent.setAction(ACTION_SPEAK_AAC);
        yesIntent.putExtra(EXTRA_SPEECH_TEXT, sayYes);
        PendingIntent yesPI = PendingIntent.getBroadcast(
                context, 201, yesIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_aac_yes, yesPI);

        // 2. "No" Speech Action
        Intent noIntent = new Intent(context, QuickAacWidgetProvider.class);
        noIntent.setAction(ACTION_SPEAK_AAC);
        noIntent.putExtra(EXTRA_SPEECH_TEXT, sayNo);
        PendingIntent noPI = PendingIntent.getBroadcast(
                context, 202, noIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_aac_no, noPI);

        // 3. "Help" Speech Action
        Intent helpIntent = new Intent(context, QuickAacWidgetProvider.class);
        helpIntent.setAction(ACTION_SPEAK_AAC);
        helpIntent.putExtra(EXTRA_SPEECH_TEXT, sayHelp);
        PendingIntent helpPI = PendingIntent.getBroadcast(
                context, 203, helpIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_aac_help, helpPI);

        // 4. "Water" Speech Action
        Intent waterIntent = new Intent(context, QuickAacWidgetProvider.class);
        waterIntent.setAction(ACTION_SPEAK_AAC);
        waterIntent.putExtra(EXTRA_SPEECH_TEXT, sayWater);
        PendingIntent waterPI = PendingIntent.getBroadcast(
                context, 204, waterIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_aac_water, waterPI);

        // 5. "More Words" launches AAC view in main app
        Intent moreIntent = new Intent(context, MainActivity.class);
        moreIntent.setAction(LuminaAppWidgetProvider.ACTION_WIDGET_DEEP_LINK);
        moreIntent.putExtra(LuminaAppWidgetProvider.EXTRA_WIDGET_TARGET, "aac");
        PendingIntent morePI = PendingIntent.getActivity(
                context, 205, moreIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_aac_more, morePI);

        // 6. Root background tap opens app
        views.setOnClickPendingIntent(R.id.widget_root, morePI);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}
