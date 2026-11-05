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
 * VisualRoutineWidgetProvider
 * 4x2 Android Home Screen Widget displaying active routine task, visual countdown,
 * and an interactive "Done ✓" checkbox to advance steps directly on the home screen.
 */
public class VisualRoutineWidgetProvider extends AppWidgetProvider {

    public static final String ACTION_ROUTINE_STEP_DONE = "com.beeyou.app.ACTION_ROUTINE_STEP_DONE";

    private static final String[] SAMPLE_STEPS = {
            "Brush Teeth",
            "Get Dressed",
            "Eat Breakfast",
            "Pack Backpack"
    };

    private static final String[] SAMPLE_HINTS = {
            "Next: Put on comfortable clothes",
            "Next: Healthy morning breakfast",
            "Next: Grab shoes and backpack",
            "All morning steps complete! Ready for adventure 🌟"
    };

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent != null && ACTION_ROUTINE_STEP_DONE.equals(intent.getAction())) {
            SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
            int currentStepIndex = prefs.getInt("beeyou_native_routine_step_index", 0);
            int nextIndex = (currentStepIndex + 1) % SAMPLE_STEPS.length;
            prefs.edit().putInt("beeyou_native_routine_step_index", nextIndex).apply();

            // Provide encouraging voice confirmation
            WidgetSpeechHelper.speak(context, "Great job! " + SAMPLE_STEPS[nextIndex] + " is next.");

            // Refresh all instances of this widget
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            ComponentName thisWidget = new ComponentName(context, VisualRoutineWidgetProvider.class);
            int[] allIds = manager.getAppWidgetIds(thisWidget);
            for (int id : allIds) {
                updateAppWidget(context, manager, id);
            }
        }
    }

    static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_visual_routine_layout);

        SharedPreferences prefs = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        int stepIndex = prefs.getInt("beeyou_native_routine_step_index", 0);
        if (stepIndex < 0 || stepIndex >= SAMPLE_STEPS.length) {
            stepIndex = 0;
        }

        String taskTitle = prefs.getString("beeyou_native_routine_task", SAMPLE_STEPS[stepIndex]);
        String taskStepBadge = "Step " + (stepIndex + 1) + " of " + SAMPLE_STEPS.length;
        String taskHint = SAMPLE_HINTS[stepIndex];
        int minsLeft = prefs.getInt("beeyou_native_routine_mins", 3);

        views.setTextViewText(R.id.widget_routine_title, taskTitle);
        views.setTextViewText(R.id.widget_routine_step_badge, taskStepBadge);
        views.setTextViewText(R.id.widget_routine_hint, taskHint);
        views.setTextViewText(R.id.widget_routine_timer, "⏱ " + minsLeft + " min");

        // 1. "Done ✓" Checkbox Button
        Intent doneIntent = new Intent(context, VisualRoutineWidgetProvider.class);
        doneIntent.setAction(ACTION_ROUTINE_STEP_DONE);
        PendingIntent donePI = PendingIntent.getBroadcast(
                context, 301, doneIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_routine_done, donePI);

        // 2. "Schedule ↗" launches full routine in Lumina
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setAction(LuminaAppWidgetProvider.ACTION_WIDGET_DEEP_LINK);
        openIntent.putExtra(LuminaAppWidgetProvider.EXTRA_WIDGET_TARGET, "my-routine");
        PendingIntent openPI = PendingIntent.getActivity(
                context, 302, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_routine_open, openPI);
        views.setOnClickPendingIntent(R.id.widget_root, openPI);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}
