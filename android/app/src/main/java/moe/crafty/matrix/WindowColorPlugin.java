package moe.crafty.matrix;

import android.content.res.Configuration;
import android.graphics.Color;
import android.view.View;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Colours the window behind the page like Zam's theme. It shows behind the system
 * bars on WebViews before 140, where Capacitor keeps the page clear of them.
 */
@CapacitorPlugin(name = "WindowColor")
public class WindowColorPlugin extends Plugin {

    private Integer color;

    @PluginMethod
    public void set(PluginCall call) {
        try {
            color = Color.parseColor(call.getString("color", ""));
        } catch (IllegalArgumentException e) {
            call.reject("Not a colour");
            return;
        }
        apply();
        call.resolve();
    }

    /** Capacitor's SystemBars puts the app theme's colour back on a change. */
    @Override
    protected void handleOnConfigurationChanged(Configuration newConfig) {
        super.handleOnConfigurationChanged(newConfig);
        apply();
    }

    private void apply() {
        if (color == null) return;
        View window = getActivity().getWindow().getDecorView();
        window.post(() -> window.setBackgroundColor(color));
    }
}
