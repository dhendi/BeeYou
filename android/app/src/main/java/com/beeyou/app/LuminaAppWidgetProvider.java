package com.beeyou.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/**
 * LuminaAppWidgetProvider
 * Powers 1-Tap Home Screen Widgets outside the app for AAC, Routine Pacer, and Safety SOS.
 */
public class LuminaAppWidgetProvider extends AppWidgetProvider {

    public static final String ACTION_WIDGET_DEEP_LINK = "com.beeyou.app.ACTION_WIDGET_DEEP_LINK";
    public static final String EXTRA_WIDGET_TARGET = "widget_target";
    public static final String EXTRA_WIDGET_SAY = "widget_say";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.lumina_appwidget_layout);

        // 1. Root tap opens Lumina
        Intent rootIntent = new Intent(context, MainActivity.class);
        PendingIntent rootPendingIntent = PendingIntent.getActivity(
                context,
                0,
                rootIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, rootPendingIntent);

        // 2. AAC: Help
        Intent aacHelpIntent = new Intent(context, MainActivity.class);
        aacHelpIntent.setAction(ACTION_WIDGET_DEEP_LINK);
        aacHelpIntent.putExtra(EXTRA_WIDGET_TARGET, "aac");
        aacHelpIntent.putExtra(EXTRA_WIDGET_SAY, "I need help");
        PendingIntent aacHelpPI = PendingIntent.getActivity(
                context,
                101,
                aacHelpIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_aac_help, aacHelpPI);

        // 3. AAC: Water
        Intent aacWaterIntent = new Intent(context, MainActivity.class);
        aacWaterIntent.setAction(ACTION_WIDGET_DEEP_LINK);
        aacWaterIntent.putExtra(EXTRA_WIDGET_TARGET, "aac");
        aacWaterIntent.putExtra(EXTRA_WIDGET_SAY, "I want water");
        PendingIntent aacWaterPI = PendingIntent.getActivity(
                context,
                102,
                aacWaterIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_aac_water, aacWaterPI);

        // 4. AAC: Break
        Intent aacBreakIntent = new Intent(context, MainActivity.class);
        aacBreakIntent.setAction(ACTION_WIDGET_DEEP_LINK);
        aacBreakIntent.putExtra(EXTRA_WIDGET_TARGET, "aac");
        aacBreakIntent.putExtra(EXTRA_WIDGET_SAY, "I need a break");
        PendingIntent aacBreakPI = PendingIntent.getActivity(
                context,
                103,
                aacBreakIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_aac_break, aacBreakPI);

        // 5. AAC: More Words
        Intent aacMoreIntent = new Intent(context, MainActivity.class);
        aacMoreIntent.setAction(ACTION_WIDGET_DEEP_LINK);
        aacMoreIntent.putExtra(EXTRA_WIDGET_TARGET, "aac");
        PendingIntent aacMorePI = PendingIntent.getActivity(
                context,
                104,
                aacMoreIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_aac_more, aacMorePI);

        // 6. Routine Action: Full Schedule
        Intent routineIntent = new Intent(context, MainActivity.class);
        routineIntent.setAction(ACTION_WIDGET_DEEP_LINK);
        routineIntent.putExtra(EXTRA_WIDGET_TARGET, "my-routine");
        PendingIntent routinePI = PendingIntent.getActivity(
                context,
                105,
                routineIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.btn_routine_action, routinePI);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}
