package com.malath.helmetzone;

import android.app.Activity;
import android.content.Intent;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import java.io.OutputStream;
import java.util.Locale;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private android.webkit.ValueCallback<Uri[]> chooseCallback;
    private static final int PICK_MEDIA=173;
    private static final String HOME = "https://qr-malath.vercel.app/";
    private static final String HOST = "qr-malath.vercel.app";
    private static final int SAVE_FILE = 100;
    private FrameLayout root;
    private WebView web;
    private ProgressBar progress;
    private View errorPanel, videoView;
    private WebChromeClient.CustomViewCallback videoCallback;
    private boolean mainFailed = false;
    private byte[] pendingFile;

    private String text(String en, String ar) {
        return Locale.getDefault().getLanguage().equals("ar") ? ar : en;
    }
    private int dp(float value) { return Math.round(value * getResources().getDisplayMetrics().density); }
    private boolean own(String url) {
        if (url == null) return false;
        Uri uri = Uri.parse(url);
        return "https".equals(uri.getScheme()) && HOST.equalsIgnoreCase(uri.getHost());
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(6,21,46));
        getWindow().setNavigationBarColor(Color.rgb(6,21,46));
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(6,21,46));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener((v,insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(bars.left,bars.top,bars.right,bars.bottom);
                return WindowInsets.CONSUMED;
            });
        } else root.setFitsSystemWindows(true);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(6,21,46));
        root.addView(web,new FrameLayout.LayoutParams(-1,-1));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setSupportMultipleWindows(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setTextZoom(100);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,true);
        WebView.setWebContentsDebuggingEnabled(false);
        web.addJavascriptInterface(new ExportBridge(),"MalathAndroid");
        progress = new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        progress.setProgressTintList(android.content.res.ColorStateList.valueOf(Color.rgb(33,89,239)));
        root.addView(progress,new FrameLayout.LayoutParams(-1,dp(3),Gravity.TOP));
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return req.isForMainFrame() && navigate(req.getUrl().toString());
            }
            @Override public void onPageStarted(WebView v,String url,android.graphics.Bitmap favicon) {
                mainFailed = false;
                hideError();
                progress.setVisibility(View.VISIBLE);
            }
            @Override public void onPageFinished(WebView v,String url) {
                progress.setVisibility(View.GONE);
                CookieManager.getInstance().flush();
                if (own(url) && !mainFailed) injectDownloads();
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest req,WebResourceError error) {
                if (req.isForMainFrame()) { mainFailed = true; showError(); }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, android.webkit.ValueCallback<Uri[]> cb, FileChooserParams params) {
                if(!own(v.getUrl())||!v.getUrl().contains("#admin"))return false;
                if(chooseCallback!=null)chooseCallback.onReceiveValue(null);
                chooseCallback=cb;
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                pick.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/pdf","image/png","image/jpeg","image/webp","video/mp4","video/webm","audio/*"});
                try{startActivityForResult(pick,PICK_MEDIA);}
                catch(Exception e){chooseCallback=null;cb.onReceiveValue(null);}
                return true;
            }
            @Override public void onProgressChanged(WebView v,int value) { progress.setProgress(value); }
            @Override public boolean onCreateWindow(WebView v,boolean dialog,boolean gesture,Message result) {
                if (!gesture) return false;
                final WebView popup = new WebView(MainActivity.this);
                popup.setWebViewClient(new WebViewClient() {
                    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                        String url=req.getUrl().toString();
                        if (own(url) && !url.contains("op=file") && !url.endsWith(".pdf")) web.loadUrl(url); else external(url);
                        popup.destroy();
                        return true;
                    }
                });
                ((WebView.WebViewTransport)result.obj).setWebView(popup);
                result.sendToTarget();
                return true;
            }
            @Override public void onShowCustomView(View view,CustomViewCallback callback) {
                if (videoView != null) { callback.onCustomViewHidden(); return; }
                videoView = view; videoCallback = callback;
                view.setBackgroundColor(Color.BLACK);
                root.addView(view,new FrameLayout.LayoutParams(-1,-1));
                web.setVisibility(View.GONE);
            }
            @Override public void onHideCustomView() { closeVideo(); }
        });
        web.setDownloadListener((url,agent,disposition,mime,length) -> {
            if (own(web.getUrl()) && url.startsWith("blob:")) {
                String js="(function(){(window.__malathBlobs&&window.__malathBlobs["+JSONObject.quote(url)+"]?Promise.resolve(window.__malathBlobs["+JSONObject.quote(url)+"]):fetch("+JSONObject.quote(url)+").then(function(r){return r.blob()})).then(function(b){var f=new FileReader();f.onloadend=function(){MalathAndroid.save(f.result,window.__malathDownloadName||'Malath-export.pdf')};f.readAsDataURL(b)}).catch(function(){MalathAndroid.failed()})})()";
                web.evaluateJavascript(js,null);
            } else external(url);
        });
        String start=getIntent().getDataString();
        if (state==null || web.restoreState(state)==null) web.loadUrl(own(start)?start:HOME);
    }
    private void injectDownloads() {
        web.evaluateJavascript("(function(){if(window.__malathNativeReady)return;window.__malathNativeReady=true;window.__malathBlobs=Object.create(null);var create=URL.createObjectURL,revoke=URL.revokeObjectURL;URL.createObjectURL=function(b){var u=create.call(URL,b);window.__malathBlobs[u]=b;return u};URL.revokeObjectURL=function(u){delete window.__malathBlobs[u];return revoke.call(URL,u)};var original=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download)window.__malathDownloadName=this.download;return original.apply(this,arguments)};if(!navigator.clipboard){Object.defineProperty(navigator,'clipboard',{value:{writeText:function(v){MalathAndroid.copy(String(v));return Promise.resolve()}}})}})()",null);
    }
    private boolean navigate(String url) {
        if (own(url)) return false;
        external(url);
        return true;
    }
    private void external(String url) {
        if (url == null) return;
        Uri uri=Uri.parse(url);
        String scheme=uri.getScheme();
        if (!("https".equals(scheme)||"tel".equals(scheme)||"mailto".equals(scheme)||"whatsapp".equals(scheme))) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW,uri).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (Exception e) { Toast.makeText(this,text("No app is available to open this link.","لا يوجد تطبيق لفتح هذا الرابط."),Toast.LENGTH_LONG).show(); }
    }
    private void showError() {
        progress.setVisibility(View.GONE);
        if (errorPanel!=null) return;
        LinearLayout panel=new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        panel.setPadding(dp(30),dp(30),dp(30),dp(30));
        panel.setBackgroundColor(Color.rgb(6,21,46));
        TextView title=new TextView(this);title.setTextColor(Color.WHITE);title.setTextSize(28);title.setGravity(Gravity.CENTER);
        title.setText(text("Malath Connect","ملاذ كونكت"));panel.addView(title);
        TextView detail=new TextView(this);detail.setTextColor(Color.LTGRAY);detail.setTextSize(17);detail.setGravity(Gravity.CENTER);detail.setPadding(0,dp(20),0,dp(24));
        detail.setText(text("Connect to the internet to open Malath’s live platform.","اتصل بالإنترنت لفتح منصّة ملاذ."));panel.addView(detail);
        Button retry=new Button(this);retry.setText(text("Try again","حاول مجدداً"));retry.setTextColor(Color.WHITE);retry.setBackgroundTintList(android.content.res.ColorStateList.valueOf(Color.rgb(33,89,239)));
        retry.setOnClickListener(v->{hideError();web.loadUrl(HOME);});panel.addView(retry);
        errorPanel=panel;root.addView(panel,new FrameLayout.LayoutParams(-1,-1));
    }
    private void hideError() { if(errorPanel!=null){root.removeView(errorPanel);errorPanel=null;} }
    private void closeVideo() {
        if(videoView==null)return;
        root.removeView(videoView);videoView=null;web.setVisibility(View.VISIBLE);
        if(videoCallback!=null){videoCallback.onCustomViewHidden();videoCallback=null;}
    }
    public final class ExportBridge {
        @JavascriptInterface public void save(String data,String name) {
            if(data==null || data.length()>44*1024*1024 || !data.startsWith("data:") || !data.contains(";base64,")) { failed(); return; }
            final String filename=(name==null?"Malath-export.pdf":name).replaceAll("[\\\\/\\p{Cntrl}]","_");
            String lower=filename.toLowerCase(Locale.ROOT);
            if(!lower.matches(".*\\.(png|svg|pdf|zip|csv)$")){failed();return;}
            final byte[] bytes;
            try{bytes=Base64.decode(data.substring(data.indexOf(',')+1),Base64.DEFAULT);}catch(Exception e){failed();return;}
            if(bytes.length>32*1024*1024){failed();return;}
            runOnUiThread(()->{
                if(!own(web.getUrl()))return;
                if(pendingFile!=null){Toast.makeText(MainActivity.this,text("Finish the current save first.","أكمل حفظ الملف الحالي أولاً."),Toast.LENGTH_SHORT).show();return;}
                String type=lower.endsWith(".png")?"image/png":lower.endsWith(".svg")?"image/svg+xml":lower.endsWith(".zip")?"application/zip":lower.endsWith(".csv")?"text/csv":"application/pdf";
                Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE,filename);
                pendingFile=bytes;
                try{startActivityForResult(intent,SAVE_FILE);}catch(Exception e){pendingFile=null;failed();}
            });
        }
        @JavascriptInterface public void copy(String value) {
            if(value==null || value.length()>4000)return;
            runOnUiThread(()->{if(own(web.getUrl()))((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Malath",value));});
        }
        @JavascriptInterface public void failed() { runOnUiThread(()->Toast.makeText(MainActivity.this,text("Unable to save. Please try again.","تعذّر الحفظ. حاول مجدداً."),Toast.LENGTH_LONG).show()); }
    }
    @Override protected void onActivityResult(int request,int result,Intent data) {
        super.onActivityResult(request,result,data);
        if(request==PICK_MEDIA){
            if(chooseCallback!=null){
                Uri picked=result==RESULT_OK&&data!=null?data.getData():null;
                chooseCallback.onReceiveValue(picked!=null&&"content".equals(picked.getScheme())?new Uri[]{picked}:null);
                chooseCallback=null;
            }
            return;
        }
        if(request!=SAVE_FILE)return;
        final byte[] bytes=pendingFile;pendingFile=null;
        if(result!=RESULT_OK || data==null || data.getData()==null || bytes==null)return;
        final Uri uri=data.getData();
        new Thread(()->{try(OutputStream out=getContentResolver().openOutputStream(uri)){
            if(out==null)throw new java.io.IOException();out.write(bytes);out.flush();
            runOnUiThread(()->Toast.makeText(this,text("File saved.","تم حفظ الملف."),Toast.LENGTH_SHORT).show());
        }catch(Exception e){new ExportBridge().failed();}}).start();
    }
    @Override public void onBackPressed() { if(videoView!=null)closeVideo();else if(web.canGoBack())web.goBack();else super.onBackPressed(); }
    @Override protected void onSaveInstanceState(Bundle out){super.onSaveInstanceState(out);web.saveState(out);}
    @Override protected void onPause(){super.onPause();web.onPause();CookieManager.getInstance().flush();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override protected void onDestroy(){if(web!=null){web.removeJavascriptInterface("MalathAndroid");web.destroy();}super.onDestroy();}
}
