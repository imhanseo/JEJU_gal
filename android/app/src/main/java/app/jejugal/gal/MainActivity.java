package app.jejugal.gal;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * 배포된 갈 GAL 홈페이지를 앱 화면으로 보여 준다.
 * 화면, 서버, 데이터베이스는 모두 배포된 주소의 것을 그대로 쓴다. 앱 안에는 키나 비밀번호가 없다.
 */
public class MainActivity extends Activity {
    static final String HOME = "https://jejugal.vercel.app/";
    static final String HOST = "jejugal.vercel.app";

    private WebView web;
    private View offline;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#1E1C1A"));

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);      // 1년 뒤 미리보기, 상담 챗봇이 쓴다
        s.setDomStorageEnabled(true);      // 방문 예약과 로그인 상태를 기기에 보관한다
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        CookieManager.getInstance().setAcceptCookie(true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                // 갈 GAL 주소는 앱 안에서, 다른 주소는 휴대폰의 브라우저로 연다
                if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) offline.setVisibility(View.VISIBLE);
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                CookieManager.getInstance().flush();
            }
        });

        offline = buildOffline();
        root.addView(web);
        root.addView(offline);
        setContentView(root);

        if (saved != null) web.restoreState(saved);
        else web.loadUrl(HOME);
    }

    private View buildOffline() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(Color.parseColor("#1E1C1A"));
        box.setPadding(64, 64, 64, 64);
        TextView t = new TextView(this);
        t.setText(R.string.offline);
        t.setTextColor(Color.parseColor("#DDD3C0"));
        t.setTextSize(18);
        t.setGravity(Gravity.CENTER);
        Button b = new Button(this);
        b.setText(R.string.retry);
        b.setOnClickListener(v -> { box.setVisibility(View.GONE); web.reload(); });
        box.addView(t);
        box.addView(b);
        box.setVisibility(View.GONE);
        return box;
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        // 홈페이지 안에서 뒤로 가기가 되면 뒤로, 첫 화면이면 앱을 닫는다
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }
}
