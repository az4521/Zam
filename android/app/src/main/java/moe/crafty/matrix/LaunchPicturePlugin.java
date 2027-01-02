package moe.crafty.matrix;

import android.webkit.WebView;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** The page's side of LaunchPicture (src/lib/launchPicture.ts). */
@CapacitorPlugin(name = "LaunchPicture")
public class LaunchPicturePlugin extends Plugin {

    /** Whether leaving the app now may save a picture of the screen. */
    @PluginMethod
    public void setAllowed(PluginCall call) {
        picture().setAllowed(Boolean.TRUE.equals(call.getBoolean("allowed", false)));
        call.resolve();
    }

    /** The page shows its first screen: take the picture down once it is drawn. */
    @PluginMethod
    public void pageReady(PluginCall call) {
        WebView web = getBridge().getWebView();
        web.post(() -> web.postVisualStateCallback(0, new WebView.VisualStateCallback() {
            @Override
            public void onComplete(long requestId) {
                picture().hide("page");
            }
        }));
        call.resolve();
    }

    /** Delete the saved picture, and save none until setAllowed says so again. */
    @PluginMethod
    public void clear(PluginCall call) {
        picture().clear();
        call.resolve();
    }

    private LaunchPicture picture() {
        return ((MainActivity) getActivity()).launchPicture();
    }
}
