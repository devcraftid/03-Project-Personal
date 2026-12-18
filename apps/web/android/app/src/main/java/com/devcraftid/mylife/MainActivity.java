package com.devcraftid.mylife;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private int latestTopDp = 0;

    private void pushSafeTopToWebView() {
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        WebView webView = this.bridge.getWebView();
        final String js = "document.documentElement.style.setProperty('--safe-top', '" + latestTopDp + "px');";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(
            this,
            SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT),
            SystemBarStyle.auto(Color.TRANSPARENT, Color.TRANSPARENT)
        );
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        final View rootView = findViewById(android.R.id.content);
        rootView.setBackgroundColor(Color.TRANSPARENT);

        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().addJavascriptInterface(new Object() {
                @JavascriptInterface
                public void setSystemBars(final boolean isDark, final String bgHex) {
                    runOnUiThread(() -> {
                        try {
                            if (bgHex != null && !bgHex.isEmpty()) {
                                rootView.setBackgroundColor(Color.parseColor(bgHex));
                            }
                        } catch (IllegalArgumentException ignored) {
                            // keep existing background on malformed color
                        }
                        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(
                            getWindow(),
                            getWindow().getDecorView()
                        );
                        if (controller != null) {
                            controller.setAppearanceLightStatusBars(!isDark);
                            controller.setAppearanceLightNavigationBars(!isDark);
                        }
                        pushSafeTopToWebView();
                    });
                }

                @JavascriptInterface
                public int getSafeTopDp() {
                    return latestTopDp;
                }
            }, "AndroidSystemUI");
        }

        ViewCompat.setOnApplyWindowInsetsListener(rootView, (view, windowInsets) -> {
            Insets topCutout = windowInsets.getInsets(
                WindowInsetsCompat.Type.statusBars() | WindowInsetsCompat.Type.displayCutout()
            );
            Insets bottomBars = windowInsets.getInsets(
                WindowInsetsCompat.Type.navigationBars() | WindowInsetsCompat.Type.ime()
            );
            float density = getResources().getDisplayMetrics().density;
            latestTopDp = Math.max(0, Math.round(topCutout.top / (density > 0 ? density : 1f)));

            // Keep top=0 so WebView draws seamlessly behind transparent status bar (no black strip)
            view.setPadding(bottomBars.left, 0, bottomBars.right, bottomBars.bottom);
            pushSafeTopToWebView();
            return WindowInsetsCompat.CONSUMED;
        });
    }

    @Override
    public void onResume() {
        super.onResume();
        pushSafeTopToWebView();
    }
}
