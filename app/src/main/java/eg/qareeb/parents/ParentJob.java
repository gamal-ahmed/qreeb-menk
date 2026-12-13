package eg.qareeb.parents;

import android.app.job.*;
import android.content.*;
import java.io.*;
import java.net.*;
import java.security.SecureRandom;
import java.util.Locale;
import org.json.*;

// Profile sync remains separate from notification consent and conversation progress.
public final class ParentJob extends JobService {
    private static final int JOB=332;
    private static final String URL_PARENT="https://qareeb-notes.agamal-halem.chatgpt.site/parent";

    private static final Object STATE=new Object();
    static boolean save(Context c,String name) {
        synchronized(STATE){return saveLocal(c,name);}
    }
    private static boolean saveLocal(Context c,String name) {
        SharedPreferences prefs=Reminders.prefs(c);
        SharedPreferences.Editor edit=prefs.edit().putString("parent",name).putBoolean("parentPending",true);
        if(!prefs.contains("deviceSecret")){
            byte[] random=new byte[32];
            new SecureRandom().nextBytes(random);
            StringBuilder token=new StringBuilder();
            for(byte b:random)token.append(String.format(Locale.ROOT,"%02x",b&255));
            edit.putString("deviceSecret",token.toString());
        }
        if(!edit.commit())return false;
        ensureScheduled(c);
        return true;
    }
    static void ensureScheduled(Context c){
        if(!Reminders.prefs(c).getBoolean("parentPending",false))return;
        JobScheduler jobs=c.getSystemService(JobScheduler.class);
        if(jobs.getPendingJob(JOB)==null){
            jobs.schedule(new JobInfo.Builder(JOB,new ComponentName(c,ParentJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true)
                .setBackoffCriteria(30000,JobInfo.BACKOFF_POLICY_EXPONENTIAL).build());
        }
    }
    static synchronized boolean upload(Context c){
        SharedPreferences p=Reminders.prefs(c);
        if(!p.getBoolean("parentPending",false))return true;
        String name=p.getString("parent","");
        HttpURLConnection conn=null;
        try{
            JSONObject body=new JSONObject().put("device",p.getString("deviceSecret",""));
            if(name.isEmpty())body.put("remove",true);
            else body.put("name",name);
            byte[] payload=body.toString().getBytes("UTF-8");
            conn=(HttpURLConnection)new URL(URL_PARENT).openConnection();
            conn.setConnectTimeout(9000);conn.setReadTimeout(9000);
            conn.setInstanceFollowRedirects(false);conn.setUseCaches(false);
            conn.setRequestMethod("POST");
            conn.setRequestProperty("Content-Type","application/json");
            conn.setDoOutput(true);conn.setFixedLengthStreamingMode(payload.length);
            try(OutputStream out=conn.getOutputStream()){out.write(payload);}
            if(conn.getResponseCode()!=200)return false;
            try(BufferedReader in=new BufferedReader(new InputStreamReader(conn.getInputStream(),"UTF-8"))){
                String line=in.readLine();
                if(line==null||!new JSONObject(line).optBoolean(name.isEmpty()?"removed":"saved"))return false;
            }
            synchronized(STATE){
                if(!p.getString("parent","").equals(name))return false;
                return p.edit().putBoolean("parentPending",false).commit();
            }
        }catch(IOException|JSONException ignored){return false;}
        finally{if(conn!=null)conn.disconnect();}
    }
    private volatile Thread task;
    @Override public boolean onStartJob(JobParameters job){
        task=new Thread(()->{
            boolean ok=upload(this);
            if(task==Thread.currentThread())jobFinished(job,!ok);
        });
        task.start();return true;
    }
    @Override public boolean onStopJob(JobParameters job){task=null;return true;}
}
