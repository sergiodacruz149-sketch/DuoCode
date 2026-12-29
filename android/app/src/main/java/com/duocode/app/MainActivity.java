package com.duocode.app;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;
import java.util.Locale;
public class MainActivity extends BridgeActivity {
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private String pendingText = null;
    private String pendingLang = "pt-PT";
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        tts = new TextToSpeech(this, status -> {
            ttsReady = (status == TextToSpeech.SUCCESS);
            if (ttsReady) {
                configurarIdioma("pt-PT");
                if (pendingText != null) {
                    String txt = pendingText;
                    String lang = pendingLang;
                    pendingText = null;
                    falarAgora(txt, lang);
                }
            }
        });
        agendarRegistroBridge();
    }
    @Override
    public void onStart() {
        super.onStart();
        agendarRegistroBridge();
    }
    private void agendarRegistroBridge() {
        registrarBridgeTts();
        mainHandler.postDelayed(this::registrarBridgeTts, 500);
        mainHandler.postDelayed(this::registrarBridgeTts, 1500);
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
    private void configurarIdioma(String idioma) {
        if (tts == null) return;
        Locale alvo = (idioma != null && !idioma.trim().isEmpty())
            ? Locale.forLanguageTag(idioma.trim())
            : new Locale("pt", "PT");
        int res = tts.setLanguage(alvo);
        if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
            res = tts.setLanguage(new Locale("pt", "BR"));
        }
        if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
            tts.setLanguage(Locale.forLanguageTag("pt"));
        }
    }
    private void falarAgora(String texto, String idioma) {
        if (tts == null || texto == null || texto.trim().isEmpty()) return;
        runOnUiThread(() -> {
            try {
                configurarIdioma(idioma);
                tts.speak(texto, TextToSpeech.QUEUE_FLUSH, null, "duocode_tts");
            } catch (Exception ignored) {}
        });
    }
    @Override
    public void onDestroy() {
        mainHandler.removeCallbacksAndMessages(null);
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
            if (texto == null || texto.trim().isEmpty()) return;
            if (!ttsReady || tts == null) {
                pendingText = texto;
                pendingLang = (idioma != null && !idioma.trim().isEmpty()) ? idioma : "pt-PT";
                return;
            }
            falarAgora(texto, idioma);
        }
        @JavascriptInterface
        public void stop() {
            pendingText = null;
            if (tts == null) return;
            runOnUiThread(() -> {
                try {
                    tts.stop();
                } catch (Exception ignored) {}
            });
        }
    }
}