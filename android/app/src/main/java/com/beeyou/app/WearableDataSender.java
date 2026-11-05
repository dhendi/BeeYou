package com.beeyou.app;

import android.content.Context;
import android.util.Log;
import com.google.android.gms.tasks.Task;
import com.google.android.gms.tasks.Tasks;
import com.google.android.gms.wearable.DataClient;
import com.google.android.gms.wearable.Node;
import com.google.android.gms.wearable.PutDataMapRequest;
import com.google.android.gms.wearable.PutDataRequest;
import com.google.android.gms.wearable.Wearable;
import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * WearableDataSender
 * Transmits real-time Smartwatch sync packets from the Android phone to paired Wear OS smartwatches
 * (Samsung Galaxy Watch, Google Pixel Watch, etc.) using Google Play Services Wearable Data Layer API.
 */
public class WearableDataSender {
    private static final String TAG = "WearableDataSender";
    public static final String SYNC_PATH = "/beeyou/watch_sync";
    public static final String ACTION_PATH = "/beeyou/action";

    public static void sendSyncPayloadToWearables(Context context, String jsonPayload) {
        if (context == null || jsonPayload == null) return;

        new Thread(() -> {
            try {
                DataClient dataClient = Wearable.getDataClient(context);
                PutDataMapRequest dataMapRequest = PutDataMapRequest.create(SYNC_PATH);
                dataMapRequest.getDataMap().putString("payload_json", jsonPayload);
                dataMapRequest.getDataMap().putLong("timestamp", System.currentTimeMillis());

                PutDataRequest request = dataMapRequest.asPutDataRequest();
                request.setUrgent();

                Task<?> putTask = dataClient.putDataItem(request);
                Tasks.await(putTask);
                Log.d(TAG, "Successfully synced payload to Wear OS Data Layer.");

                // Also send direct message to all connected Wear OS nodes for immediate wakeup
                List<Node> nodes = Tasks.await(Wearable.getNodeClient(context).getConnectedNodes());
                for (Node node : nodes) {
                    byte[] payloadBytes = jsonPayload.getBytes(StandardCharsets.UTF_8);
                    Wearable.getMessageClient(context).sendMessage(node.getId(), SYNC_PATH, payloadBytes);
                    Log.d(TAG, "Sent direct message wake-up to node: " + node.getDisplayName());
                }
            } catch (Exception e) {
                Log.w(TAG, "Error pushing data to Wear OS devices: " + e.getMessage());
            }
        }).start();
    }

    public static void sendActionToWearables(Context context, String actionType, String extraData) {
        if (context == null) return;

        new Thread(() -> {
            try {
                List<Node> nodes = Tasks.await(Wearable.getNodeClient(context).getConnectedNodes());
                String message = actionType + (extraData != null ? ":" + extraData : "");
                byte[] messageBytes = message.getBytes(StandardCharsets.UTF_8);

                for (Node node : nodes) {
                    Wearable.getMessageClient(context).sendMessage(node.getId(), ACTION_PATH, messageBytes);
                }
            } catch (Exception e) {
                Log.w(TAG, "Error sending action to Wear OS: " + e.getMessage());
            }
        }).start();
    }
}
