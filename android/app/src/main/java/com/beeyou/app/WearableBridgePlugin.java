package com.beeyou.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.tasks.Tasks;
import com.google.android.gms.wearable.Node;
import com.google.android.gms.wearable.Wearable;
import java.util.List;

@CapacitorPlugin(name = "LuminaWearableBridge")
public class WearableBridgePlugin extends Plugin {

    private BroadcastReceiver watchEventReceiver;

    @Override
    public void load() {
        super.load();

        watchEventReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (WearableSyncService.ACTION_WATCH_EVENT.equals(intent.getAction())) {
                    String actionType = intent.getStringExtra("actionType");
                    String extra = intent.getStringExtra("extra");

                    JSObject ret = new JSObject();
                    ret.put("type", actionType);
                    ret.put("payload", extra);
                    ret.put("timestamp", System.currentTimeMillis());

                    notifyListeners("watchActionReceived", ret);
                }
            }
        };

        IntentFilter filter = new IntentFilter(WearableSyncService.ACTION_WATCH_EVENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getContext().registerReceiver(watchEventReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            getContext().registerReceiver(watchEventReceiver, filter);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (watchEventReceiver != null) {
            try {
                getContext().unregisterReceiver(watchEventReceiver);
            } catch (Exception ignored) {}
            watchEventReceiver = null;
        }
        super.handleOnDestroy();
    }

    @PluginMethod
    public void sendToWatch(PluginCall call) {
        String jsonPayload = call.getString("payload");
        if (jsonPayload == null || jsonPayload.isEmpty()) {
            call.reject("Payload is required");
            return;
        }

        WearableDataSender.sendSyncPayloadToWearables(getContext(), jsonPayload);
        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void checkConnectedWatches(PluginCall call) {
        new Thread(() -> {
            try {
                List<Node> nodes = Tasks.await(Wearable.getNodeClient(getContext()).getConnectedNodes());
                JSObject ret = new JSObject();
                ret.put("connectedCount", nodes.size());

                JSArray nodeArray = new JSArray();
                for (Node node : nodes) {
                    JSObject n = new JSObject();
                    n.put("id", node.getId());
                    n.put("name", node.getDisplayName());
                    n.put("isNearby", node.isNearby());
                    nodeArray.put(n);
                }
                ret.put("nodes", nodeArray);
                call.resolve(ret);
            } catch (Exception e) {
                JSObject ret = new JSObject();
                ret.put("connectedCount", 0);
                ret.put("error", e.getMessage());
                call.resolve(ret);
            }
        }).start();
    }
}
