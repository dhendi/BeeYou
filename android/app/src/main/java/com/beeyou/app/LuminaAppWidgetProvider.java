package com.beeyou.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import java.util.Calendar;

/**
 * LuminaAppWidgetProvider
 * 4x2 Android Home Screen Widget with Time-of-Day Adaptive "Smart Stack".
 * Automatically adapts between Morning (7-9 AM), School/Focus (9 AM-3 PM),
 * and Bedtime Calm (7-9 PM) stacks, with instant voice speech and routine pacing.
 */
public class LuminaAppWidgetProvider extends AppWidgetProvider {

    public static final String ACTION_WIDGET_DEEP_LINK = "com.beeyou.app.ACTION_WIDGET_DEEP_LINK";
    public static final String ACTION_SPEAK_AAC = "com.beeyou.app.ACTION_SPEAK_AAC";
    public static final String EXTRA_WIDGET_TARGET = "widget_target";
    public static final String EXTRA_WIDGET_SAY = "widget_say";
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
            String text = intent.getStringExtra(EXTRA_SPEECH_TEXT);
            if (text != null && !text.trim().isEmpty()) {
                WidgetSpeechHelper.speak(context, text);
            }
        }
    }

    static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.lumina_appwidget_layout);

        SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        boolean smartStackEnabled = prefs.getBoolean("beeyou_native_smart_stack", true);

        // Calculate time of day (Minutes from midnight)
        Calendar now = Calendar.getInstance();
        int hour = now.get(Calendar.HOUR_OF_DAY);
        int minute = now.get(Calendar.MINUTE);
        int totalMinutes = hour * 60 + minute;

        String statusBadge;
        String aacLabel1, aacSay1;
        String aacLabel2, aacSay2;
        String aacLabel3, aacSay3;
        String aacLabel4;
        String routineTitle;
        String routineStep;

        if (smartStackEnabled && totalMinutes >= 420 && totalMinutes < 540) {
            // 1. Morning Stack: 7:00 AM to 9:00 AM
            statusBadge = "Morning Stack (7-9 AM)";
            aacLabel1 = "Water 💧";
            aacSay1 = "I want water";
            aacLabel2 = "Toast 🍞";
            aacSay2 = "I want breakfast";
            aacLabel3 = "Break ⏸";
            aacSay3 = "I need a break";
            aacLabel4 = "Help !";
            routineTitle = prefs.getString("beeyou_native_routine_task", "Brush Teeth");
            routineStep = "Morning Routine • 3 min";
        } else if (smartStackEnabled && totalMinutes >= 540 && totalMinutes < 900) {
            // 2. School & Focus Stack: 9:00 AM to 3:00 PM
            statusBadge = "Focus Stack (9 AM-3 PM)";
            aacLabel1 = "Break ⏸";
            aacSay1 = "I need a break";
            aacLabel2 = "Quiet 🤫";
            aacSay2 = "It is too loud";
            aacLabel3 = "Help !";
            aacSay3 = "I need help with work";
            aacLabel4 = "Stop ✋";
            routineTitle = "Sensory Focus Break";
            routineStep = "Breathing Pacer • 4-4-4";
        } else if (smartStackEnabled && totalMinutes >= 1140 && totalMinutes < 1260) {
            // 3. Evening & Bedtime Stack: 7:00 PM to 9:00 PM
            statusBadge = "Bedtime Stack (7-9 PM)";
            aacLabel1 = "Pajamas 👕";
            aacSay1 = "Time for pajamas";
            aacLabel2 = "Tired 😴";
            aacSay2 = "I feel tired";
            aacLabel3 = "Comfort 🧸";
            aacSay3 = "I need a hug";
            aacLabel4 = "Quiet 🌙";
            routineTitle = "Bedtime Checklist";
            routineStep = "Step 1 of 3 • Wind Down";
        } else {
            // 4. General Hours Stack
            statusBadge = "Smart 1-Tap Hub";
            aacLabel1 = "Help !";
            aacSay1 = "I need help";
            aacLabel2 = "Water 💧";
            aacSay2 = "I want water";
            aacLabel3 = "Break ⏸";
            aacSay3 = "I need a break";
            aacLabel4 = "More ↗";
            routineTitle = prefs.getString("beeyou_native_routine_task", "Brush Teeth");
            routineStep = "Step 1 of 4 • 3 min";
        }

        views.setTextViewText(R.id.widget_status_badge, statusBadge);
        views.setTextViewText(R.id.btn_aac_help, aacLabel1);
        views.setTextViewText(R.id.btn_aac_water, aacLabel2);
        views.setTextViewText(R.id.btn_aac_break, aacLabel3);
        views.setTextViewText(R.id.btn_aac_more, aacLabel4);
        views.setTextViewText(R.id.widget_routine_title, routineTitle);
        views.setTextViewText(R.id.widget_routine_step, routineStep);

        // 1. Root tap opens Lumina
        Intent rootIntent = new Intent(context, MainActivity.class);
        PendingIntent rootPendingIntent = PendingIntent.getActivity(
                context, 0, rootIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, rootPendingIntent);

        // 2. AAC Button 1 (Instant Speech)
        Intent aac1Intent = new Intent(context, LuminaAppWidgetProvider.class);
        aac1Intent.setAction(ACTION_SPEAK_AAC);
        aac1Intent.putExtra(EXTRA_SPEECH_TEXT, aacSay1);
        PendingIntent aac1PI = PendingIntent.getBroadcast(
                context, 101, aac1Intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_aac_help, aac1PI);

        // 3. AAC Button 2 (Instant Speech)
        Intent aac2Intent = new Intent(context, LuminaAppWidgetProvider.class);
        aac2Intent.setAction(ACTION_SPEAK_AAC);
        aac2Intent.putExtra(EXTRA_SPEECH_TEXT, aacSay2);
        PendingIntent aac2PI = PendingIntent.getBroadcast(
                context, 102, aac2Intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_aac_water, aac2PI);

        // 4. AAC Button 3 (Instant Speech)
        Intent aac3Intent = new Intent(context, LuminaAppWidgetProvider.class);
        aac3Intent.setAction(ACTION_SPEAK_AAC);
        aac3Intent.putExtra(EXTRA_SPEECH_TEXT, aacSay3);
        PendingIntent aac3PI = PendingIntent.getBroadcast(
                context, 103, aac3Intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_aac_break, aac3PI);

        // 5. AAC Button 4 (More Words opens app AAC)
        Intent moreIntent = new Intent(context, MainActivity.class);
        moreIntent.setAction(ACTION_WIDGET_DEEP_LINK);
        moreIntent.putExtra(EXTRA_WIDGET_TARGET, "aac");
        PendingIntent morePI = PendingIntent.getActivity(
                context, 104, moreIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_aac_more, morePI);

        // 6. Routine Action Button opens Schedule
        Intent routineIntent = new Intent(context, MainActivity.class);
        routineIntent.setAction(ACTION_WIDGET_DEEP_LINK);
        routineIntent.putExtra(EXTRA_WIDGET_TARGET, "my-routine");
        PendingIntent routinePI = PendingIntent.getActivity(
                context, 105, routineIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_routine_action, routinePI);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}
