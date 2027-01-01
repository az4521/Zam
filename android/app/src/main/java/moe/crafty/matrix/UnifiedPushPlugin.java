package moe.crafty.matrix;

import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.unifiedpush.android.connector.UnifiedPush;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/**
 * Web-layer bridge for UnifiedPush (see src/lib/unifiedPush.ts). Lists the
 * installed distributors, registers an account with the chosen one and reports
 * its endpoint back; UnifiedPushService does the actual receiving.
 *
 * Endpoint changes are delivered as events ("endpoint", "unregistered",
 * "registrationFailed") retained until a listener consumes them, and the
 * latest endpoint is also persisted, so getStatus() is the source of truth on
 * startup.
 *
 * Registered in MainActivity.onCreate.
 */
@CapacitorPlugin(name = "UnifiedPush")
public class UnifiedPushPlugin extends Plugin {

    private static volatile UnifiedPushPlugin instance;

    @Override
    public void load() {
        instance = this;
    }

    @Override
    protected void handleOnDestroy() {
        if (instance == this) instance = null;
    }

    /** Called by UnifiedPushService; a no-op while the app UI is not running. */
    static void emit(String event, JSObject data) {
        UnifiedPushPlugin p = instance;
        if (p != null) p.notifyListeners(event, data, true);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        Context ctx = getContext();
        JSArray distributors = new JSArray();
        for (String pkg : externalDistributors(ctx)) {
            JSObject d = new JSObject();
            d.put("packageName", pkg);
            d.put("label", appLabel(ctx, pkg));
            distributors.put(d);
        }
        String userId = call.getString("userId");
        JSObject ret = new JSObject();
        ret.put("distributors", distributors);
        ret.put("savedDistributor", UnifiedPush.getSavedDistributor(ctx));
        ret.put("ackDistributor", UnifiedPush.getAckDistributor(ctx));
        ret.put("endpoint", userId == null ? null : UnifiedPushService.endpointOf(ctx, userId));
        ret.put("gateway", userId == null ? null : UnifiedPushService.gatewayOf(ctx, userId));
        JSArray accounts = new JSArray();
        for (String id : UnifiedPushService.registered(ctx)) {
            JSObject a = UnifiedPushService.address(ctx, id);
            if (a != null) accounts.put(a);
        }
        ret.put("accounts", accounts);
        ret.put("fcmAvailable", fcmAvailable(ctx));
        ret.put("fcmDistributor", hasPlayServices(ctx) ? ctx.getPackageName() : null);
        call.resolve(ret);
    }

    /**
     * Register `userId`, which is open, and `accounts`, all that are signed
     * in, with `distributor` (a package name), or with the previously saved
     * one, or with the only one installed. Resolves once the requests are sent;
     * each endpoint arrives later as an "endpoint" event. `vapids` has the
     * server key to register an account for, by account; null is none, and one
     * that is not in it keeps what it has.
     */
    @PluginMethod
    public void register(PluginCall call) {
        Context ctx = getContext();
        String userId = call.getString("userId");
        if (userId == null || userId.isEmpty()) {
            call.reject("No account to register");
            return;
        }
        Set<String> signedIn = new HashSet<>();
        signedIn.add(userId);
        JSArray accounts = call.getArray("accounts", new JSArray());
        for (int i = 0; i < accounts.length(); i++) {
            String account = accounts.optString(i, "");
            if (!account.isEmpty()) signedIn.add(account);
        }
        List<String> available = externalDistributors(ctx);
        String distributor = call.getString("distributor");
        if (distributor == null) distributor = UnifiedPush.getSavedDistributor(ctx);
        if (distributor == null && available.size() == 1) distributor = available.get(0);
        // This app is its own distributor for Web Push through FCM.
        boolean ownFcm = ctx.getPackageName().equals(distributor) && hasPlayServices(ctx);
        if (distributor == null || !(ownFcm || available.contains(distributor))) {
            call.reject("No UnifiedPush distributor available", "NO_DISTRIBUTOR");
            return;
        }
        String previous = UnifiedPush.getSavedDistributor(ctx);
        if (previous != null && !previous.equals(distributor)) {
            // The old distributor's endpoints are about to be replaced; don't
            // let the web layer register a pusher for one in the meantime.
            UnifiedPushService.unregisterAll(ctx);
        }
        JSObject vapids = call.getObject("vapids", new JSObject());
        Map<String, String> keys = new HashMap<>();
        for (String account : signedIn) {
            String has = UnifiedPushService.vapidOf(ctx, account);
            String wants = !vapids.has(account) ? has
                : vapids.isNull(account) ? null : vapids.optString(account, null);
            keys.put(account, wants);
            // For another sender's key it is another registration: the push
            // server may hold on to the key a token came with.
            if (UnifiedPushService.registered(ctx).contains(account)
                    && !Objects.equals(has, wants)) {
                UnifiedPushService.unregister(ctx, account);
            }
        }
        try {
            // First: the connector forgets the distributor when the last
            // registration goes.
            UnifiedPushService.setAccounts(ctx, signedIn);
            UnifiedPush.saveDistributor(ctx, distributor);
            for (String account : signedIn) {
                UnifiedPushService.setVapid(ctx, account, keys.get(account));
                UnifiedPush.register(ctx, account, null, keys.get(account));
            }
        } catch (Exception e) {
            call.reject("UnifiedPush registration failed: " + e.getMessage());
            return;
        }
        JSObject ret = new JSObject();
        ret.put("distributor", distributor);
        call.resolve(ret);
    }

    /** Drop `userId`'s registration with the distributor and forget its
     *  endpoint; without one, those of every account. */
    @PluginMethod
    public void unregister(PluginCall call) {
        Context ctx = getContext();
        String userId = call.getString("userId");
        if (userId != null) UnifiedPushService.unregister(ctx, userId);
        else UnifiedPushService.unregisterAll(ctx);
        call.resolve();
    }

    /**
     * Send this device a push through the relay at `url` and see how it comes:
     * resolves {result}, one of "ok", "slow" (it came, but would not wake a
     * sleeping phone), "lost" and "unsent" (the relay could not be asked).
     * `body` is a push gateway request whose payload has `nonce` as
     * WebPushTest.KEY.
     */
    @PluginMethod
    public void testPush(PluginCall call) {
        Context ctx = getContext();
        String userId = call.getString("userId");
        String url = call.getString("url");
        String nonce = call.getString("nonce");
        JSObject body = call.getObject("body");
        if (userId == null || url == null || nonce == null || body == null) {
            call.reject("userId, url, nonce and body are required");
            return;
        }
        new Thread(() -> {
            String result = WebPushTest.run(ctx, userId, url, nonce, body.toString());
            PushLog.log(ctx, "relay test push: " + result);
            JSObject ret = new JSObject();
            ret.put("result", result);
            call.resolve(ret);
        }, "zam-push-test").start();
    }

    /** Installed distributors, excluding this app itself. */
    private static List<String> externalDistributors(Context ctx) {
        List<String> out = new ArrayList<>();
        for (String pkg : UnifiedPush.getDistributors(ctx)) {
            if (!pkg.equals(ctx.getPackageName())) out.add(pkg);
        }
        return out;
    }

    private static String appLabel(Context ctx, String pkg) {
        try {
            PackageManager pm = ctx.getPackageManager();
            ApplicationInfo info = pm.getApplicationInfo(pkg, 0);
            return pm.getApplicationLabel(info).toString();
        } catch (Exception e) {
            return pkg;
        }
    }

    /**
     * Whether FCM can work in this build on this device: the build carries a
     * Firebase config (the google-services plugin generates the google_app_id
     * resource only when google-services.json was present) and Google Play
     * services is installed. Without either, PushNotifications.register()
     * would throw or never deliver a token.
     */
    static boolean fcmAvailable(Context ctx) {
        int id = ctx.getResources().getIdentifier("google_app_id", "string", ctx.getPackageName());
        return id != 0 && hasPlayServices(ctx);
    }

    private static boolean hasPlayServices(Context ctx) {
        try {
            ctx.getPackageManager().getPackageInfo("com.google.android.gms", 0);
            return true;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }
}
