package eg.qareeb.parents;

import android.app.job.*;
import java.net.*;
import java.io.*;
import org.json.*;

public class FeedJob extends JobService {
    private volatile Thread active;
    @Override public boolean onStartJob(JobParameters job){
        if(!Reminders.prefs(this).getBoolean("remote",false))return false;
        active=new Thread(()->{
            HttpURLConnection conn=null;
            try{
                conn=(HttpURLConnection)new URL("https://qareeb-notes.agamal-halem.chatgpt.site/feed").openConnection();
                conn.setConnectTimeout(9000);conn.setReadTimeout(9000);
                conn.setInstanceFollowRedirects(false);conn.setUseCaches(false);
                if(conn.getResponseCode()!=200)return;
                ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                try(InputStream in=conn.getInputStream()){
                    byte[] buf=new byte[4096];int n;
                    while((n=in.read(buf))!=-1){if(bytes.size()+n>150000)return;bytes.write(buf,0,n);}
                }
                JSONArray list=new JSONArray(bytes.toString("UTF-8"));
                for(int i=0;i<Math.min(120,list.length())&&active==Thread.currentThread();i++){
                    JSONObject m=list.getJSONObject(i);
                    String id=m.getString("id"),text=m.getString("text");
                    if(text.length()>220||!id.matches("[a-f0-9-]{36}"))continue;
                    String title="tip".equals(m.optString("kind"))?"نصيحة من قريب منك":"تذكير من قريب منك";
                    Reminders.post(this,"remote",title,text,id);
                }
            }catch(IOException|JSONException ignored){
                // Another periodic sync will run when Android allows it.
            }finally{
                if(conn!=null)conn.disconnect();
                if(active==Thread.currentThread()){active=null;jobFinished(job,false);}
            }
        });
        active.start();return true;
    }
    @Override public boolean onStopJob(JobParameters job){active=null;return false;}
}
