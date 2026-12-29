package com.duocode.app;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import java.util.Locale;
public class MainActivity extends BridgeActivity {
    private TextToSpeech tts;
    private boolean ttsReady = false;
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        tts = new TextToSpeech(this, status -> {
            ttsReady = (status == TextToSpeech.SUCCESS);
            if (ttsReady) {
                int res = tts.setLanguage(new Locale("pt", "PT"));
                if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                    tts.setLanguage(new Locale("pt", "BR"));
                }
            }
        });
        registrarBridgeTts();
    }
    @Override
    public void onStart() {
        super.onStart();
        registrarBridgeTts();
    }
    private void registrarBridgeTts() {
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                WebView webView = getBridge().getWebView();
                webView.getSettings().setJavaScriptEnabled(true);
                webView.addJavascriptInterface(new TtsBridge(), "AndroidTTS");
            }
        } catch (Exception ignored) {}
    }
    @Override
    public void onDestroy() {
        if (tts != null) {
            try {
                tts.stop();
                tts.shutdown();
            } catch (Exception ignored) {}
        }
        super.onDestroy();
    }
    public class TtsBridge {
        @JavascriptInterface
        public void speak(String texto, String idioma) {
            if (!ttsReady || tts == null || texto == null || texto.trim().isEmpty()) return;
            runOnUiThread(() -> {
                try {
                    Locale loc = (idioma != null && !idioma.trim().isEmpty())
                        ? Locale.forLanguageTag(idioma.trim())
                        : new Locale("pt", "PT");
                    int res = tts.setLanguage(loc);
                    if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                        tts.setLanguage(Locale.forLanguageTag("pt"));
                    }
                    tts.speak(texto, TextToSpeech.QUEUE_FLUSH, null, "duocode_tts");
                } catch (Exception ignored) {}
            });
        }
        @JavascriptInterface
        public void stop() {
            if (tts == null) return;
            runOnUiThread(() -> {
                try {
                    tts.stop();
                } catch (Exception ignored) {}
            });
        }
    }
}