package com.beeyou.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/**
 * SensorySosWidgetProvider
 * 2x2 Android Home Screen Widget for immediate 1-tap sensory regulation.
 * Instantly launches the child into the soothing Pavel Fluid Sandbox / Breathing Pacer
 * while silencing overwhelming noise.
 */
public class SensorySosWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_sensory_sos_layout);

        Intent sosIntent = new Intent(context, MainActivity.class);
        sosIntent.setAction(LuminaAppWidgetProvider.ACTION_WIDGET_DEEP_LINK);
        sosIntent.putExtra(LuminaAppWidgetProvider.EXTRA_WIDGET_TARGET, "sensory-sos");
        PendingIntent sosPI = PendingIntent.getActivity(
                context, 401, sosIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        views.setOnClickPendingIntent(R.id.btn_sensory_sos, sosPI);
        views.setOnClickPendingIntent(R.id.widget_root, sosPI);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}
