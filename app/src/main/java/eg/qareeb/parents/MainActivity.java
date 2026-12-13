package eg.qareeb.parents;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.*;
import org.json.*;

public class MainActivity extends Activity {
    private static final String ORIGIN="https://appassets.androidplatform.net/";
    private WebView view;
    private boolean loaded;
    private SharedPreferences prefs;
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        prefs=Reminders.prefs(this);
        Reminders.schedule(this);
        ParentJob.ensureScheduled(this);
        view=new WebView(this);
        view.setBackgroundColor(Color.rgb(245,248,246));
        if(Build.VERSION.SDK_INT>=35){
            getWindow().getDecorView().setOnApplyWindowInsetsListener((v,i)->{
                android.graphics.Insets in=i.getInsets(android.view.WindowInsets.Type.systemBars()
                    |android.view.WindowInsets.Type.displayCutout()|android.view.WindowInsets.Type.ime());
                v.setPadding(in.left,in.top,in.right,in.bottom);
                return android.view.WindowInsets.CONSUMED;
            });
            int lightBars=android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                |android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getInsetsController().setSystemBarsAppearance(lightBars,lightBars);
        }
        setContentView(view);
        view.setWebChromeClient(new WebChromeClient());
        WebSettings s=view.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        view.addJavascriptInterface(new Bridge(),"ParentApp");
        view.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                String url=r.getUrl().toString();
                if(url.startsWith(ORIGIN)){
                    String file=url.substring(ORIGIN.length());
                    if(file.matches("index[.]html|app[.]js|practice[.]js|checkin[.]js|guide[.]js|style[.]css|birds[.]svg|arabic[.]woff2")){
                        String mime=file.endsWith(".js")?"application/javascript":file.endsWith(".css")?"text/css":
                            file.endsWith(".woff2")?"font/woff2":file.endsWith(".svg")?"image/svg+xml":"text/html";
                        try{return new WebResourceResponse(mime,mime.startsWith("font")?null:"UTF-8",getAssets().open(file));}
                        catch(IOException ignored){}
                    }
                }
                return new WebResourceResponse("text/plain","utf-8",404,"Missing",Collections.emptyMap(),null);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
                Uri uri=req.getUrl();
                if(req.isForMainFrame() && req.hasGesture()){
                    String action="https".equals(uri.getScheme())?Intent.ACTION_VIEW:
                        uri.toString().matches("tel:(123|16000|16328)")?Intent.ACTION_DIAL:null;
                    if(action!=null)try{startActivity(new Intent(action,uri));}
                    catch(ActivityNotFoundException e){toast("مفيش تطبيق يفتح الرابط");}
                }
                return true;
            }
            @Override public void onPageFinished(WebView v,String url){
                loaded=true; route();
            }
        });
        view.loadUrl(ORIGIN+"index.html");
    }
    private void toast(String msg){Toast.makeText(this,msg,Toast.LENGTH_SHORT).show();}
    private void js(String code){if(loaded)view.evaluateJavascript(code,null);}
    private void route(){
        if(!loaded)return;
        String type=getIntent().getStringExtra("open");
        getIntent().removeExtra("open");
        if(type!=null)js("notificationOpen('"+("weekly".equals(type)?"weekly":"bell")+"')");
    }
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);route();}
    @Override protected void onResume(){super.onResume();js("resumed()");}
    @Override public void onBackPressed(){js("back()");}
    @Override protected void onDestroy(){loaded=false;view.destroy();super.onDestroy();}
    void ask(){
        if(Build.VERSION.SDK_INT>=33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0)
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},1);
        else if(!Reminders.allowed(this))openSettings();
        else js("render(false)");
    }
    void openSettings(){
        startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));
    }
    @Override public void onRequestPermissionsResult(int code,String[] p,int[] results){
        super.onRequestPermissionsResult(code,p,results);
        js("render(false)");
        if(!Reminders.allowed(this))toast("الإشعارات مقفولة. تقدر تفتحها من إعدادات أندرويد.");
    }
    final class Bridge {
        @JavascriptInterface public String parentName(){return prefs.getString("parent","");}
        @JavascriptInterface public boolean parentPending(){return prefs.getBoolean("parentPending",false);}
        @JavascriptInterface public boolean saveParent(String name){
            if(name==null||name.length()>60||(!name.isEmpty()&&!name.matches("\\p{L}[\\p{L}\\p{M} '’.-]*")))return false;
            Context app=getApplicationContext();
            if(!ParentJob.save(app,name))return false;
            new Thread(()->{
                ParentJob.upload(app);
                runOnUiThread(()->js("parentStatus()"));
            }).start();
            return true;
        }
        @JavascriptInterface public String settings(){
            try{
                JSONObject o=new JSONObject();
                for(String k:new String[]{"daily","weekly","remote"})o.put(k,prefs.getBoolean(k,false));
                o.put("time",prefs.getString("time","19:00")).put("day",prefs.getInt("day",5))
                    .put("allowed",Reminders.allowed(MainActivity.this))
                    .put("inbox",new JSONArray(prefs.getString("inbox","[]")));
                return o.toString();
            } catch(JSONException e){throw new IllegalStateException(e);}
        }
        @JavascriptInterface public void configure(boolean daily,boolean weekly,boolean remote,String time,int day){
            if(time==null||!time.matches("([01][0-9]|2[0-3]):[0-5][0-9]")||day<0||day>6)return;
            runOnUiThread(()->{
                prefs.edit().putBoolean("daily",daily).putBoolean("weekly",weekly)
                    .putBoolean("remote",remote).putString("time",time).putInt("day",day).apply();
                Reminders.schedule(MainActivity.this);
                if(daily||weekly||remote)ask();
                js("render(false);say('اتحفظت اختياراتك')");
            });
        }
        @JavascriptInterface public void test(){runOnUiThread(()->{
            if(!Reminders.allowed(MainActivity.this)){ask();return;}
            Reminders.post(MainActivity.this,"test","اختبار قريب منك","تجربة على موبايلك بس.","test");
        });}
        @JavascriptInterface public void finishApp(){runOnUiThread(MainActivity.this::finish);}
        @JavascriptInterface public void permission(){runOnUiThread(MainActivity.this::ask);}
        @JavascriptInterface public void systemSettings(){runOnUiThread(MainActivity.this::openSettings);}
    }
}
