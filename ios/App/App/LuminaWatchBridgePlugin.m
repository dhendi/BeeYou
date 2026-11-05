#import <Capacitor/Capacitor.h>

CAP_PLUGIN(LuminaWatchBridgePlugin, "LuminaWatchBridge",
    CAP_PLUGIN_METHOD(sendToWatch, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(checkConnectedWatches, CAPPluginReturnPromise);
)
