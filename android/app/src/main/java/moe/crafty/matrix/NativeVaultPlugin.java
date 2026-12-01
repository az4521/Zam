package moe.crafty.matrix;

import android.content.Context;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Bridge for the native vault (NativeVaultStore). The web layer sends one
 * method name and its JSON args; the store does the work and returns JSON.
 */
@CapacitorPlugin(name = "NativeVault")
public class NativeVaultPlugin extends Plugin {

    // One thread, so calls run in the order the web layer sent them, and the
    // database work never blocks the Capacitor bridge thread.
    private final ExecutorService executor = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "native-vault");
        t.setDaemon(true);
        return t;
    });

    @PluginMethod
    public void call(PluginCall call) {
        final String method = call.getString("method");
        final String args = call.getString("args", "{}");
        final Context ctx = getContext();
        executor.execute(() -> {
            JSObject ret = new JSObject();
            ret.put("result", NativeVaultStore.call(ctx, method, args));
            call.resolve(ret);
        });
    }
}
