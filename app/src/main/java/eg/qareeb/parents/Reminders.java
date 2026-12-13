package eg.qareeb.parents;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.graphics.Color;
import java.io.*;
import java.time.*;
import java.util.*;
import org.json.*;

public class Reminders extends BroadcastReceiver {
    private static final int SYNC=331;
    static SharedPreferences prefs(Context c){return c.getSharedPreferences("guide",0);}
    static boolean allowed(Context c){return c.getSystemService(NotificationManager.class).areNotificationsEnabled();}
    static void schedule(Context c){
        SharedPreferences p=prefs(c);
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        String[] ids={"daily","weekly","remote","test"};
        String[] names={"نصيحة يومية","قعدة الأسبوع","رسائل قريب منك","التجربة"};
        for(int i=0;i<ids.length;i++)
            nm.createNotificationChannel(new NotificationChannel(ids[i],names[i],NotificationManager.IMPORTANCE_DEFAULT));
        alarm(c);
        JobScheduler jobs=c.getSystemService(JobScheduler.class);
        if(!p.getBoolean("remote",false)){jobs.cancel(SYNC);return;}
        if(jobs.getPendingJob(SYNC)==null){
            jobs.schedule(new JobInfo.Builder(SYNC,new ComponentName(c,FeedJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(15*60*1000L).setPersisted(true).build());
        }
    }
    static void alarm(Context c){
        SharedPreferences p=prefs(c);
        AlarmManager am=c.getSystemService(AlarmManager.class);
        PendingIntent pi=PendingIntent.getBroadcast(c,1,new Intent(c,Reminders.class).setAction("eg.qareeb.TICK"),PendingIntent.FLAG_IMMUTABLE);
        if(!p.getBoolean("daily",false)&&!p.getBoolean("weekly",false)){am.cancel(pi);return;}
        ZonedDateTime now=ZonedDateTime.now();
        LocalTime t=LocalTime.parse(p.getString("time","19:00"));
        ZonedDateTime next=now.toLocalDate().atTime(t).atZone(now.getZone());
        if(!next.isAfter(now))next=next.plusDays(1);
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next.toInstant().toEpochMilli(),pi);
    }
    @Override public void onReceive(Context c,Intent i){
        if(!"eg.qareeb.TICK".equals(i.getAction())){schedule(c);return;}
        alarm(c);
        SharedPreferences p=prefs(c);
        LocalDate d=LocalDate.now();
        if(p.getBoolean("daily",false)){
            ArrayList<String> lines=new ArrayList<>();
            try(BufferedReader in=new BufferedReader(new InputStreamReader(c.getAssets().open("tips.txt"),"UTF-8"))){
                String line;while((line=in.readLine())!=null)if(!line.trim().isEmpty())lines.add(line);
            }catch(IOException ignored){}
            if(!lines.isEmpty())post(c,"daily","نصيحة النهارده",lines.get((int)(d.toEpochDay()%lines.size())),"daily-"+d);
        }
        if(p.getBoolean("weekly",false)&&p.getInt("day",5)==d.getDayOfWeek().getValue()%7)
            post(c,"weekly","ميعاد قعدتكم","جهّزوا مكان هادي وسيبوا الموبايل بعيد. افتح القعدة لما تكونوا جاهزين.","weekly-"+d);
    }
    static synchronized void post(Context c,String type,String title,String text,String id){
        SharedPreferences p=prefs(c);
        if(!"test".equals(type)&&!p.getBoolean(type,false))return;
        try{
            JSONArray seen=new JSONArray(p.getString("seen","[]")),next=new JSONArray();
            for(int i=0;i<seen.length();i++){
                if(seen.getString(i).equals(id))return;
                if(i>=seen.length()-255)next.put(seen.get(i));
            }
            if(!"test".equals(type)){
                JSONArray box=new JSONArray(p.getString("inbox","[]")),out=new JSONArray();
                out.put(new JSONObject().put("title",title).put("text",text).put("at",System.currentTimeMillis()));
                for(int i=0;i<Math.min(box.length(),29);i++)out.put(box.get(i));
                p.edit().putString("inbox",out.toString()).putString("seen",next.put(id).toString()).apply();
            }
        }catch(JSONException ignored){return;}
        if(!allowed(c))return;
        Intent open=new Intent(c,MainActivity.class).putExtra("open",type)
            .setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap=PendingIntent.getActivity(c,type.hashCode(),open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n=new Notification.Builder(c,type)
            .setSmallIcon(R.drawable.heart).setColor(Color.rgb(7,104,89))
            .setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text))
            .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).setContentIntent(tap).build();
        try{c.getSystemService(NotificationManager.class).notify(id.hashCode(),n);}catch(SecurityException ignored){}
    }
}
