// The hosting edge authenticates and replaces the oai-authenticated-* headers.
const base={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json=(body,status=200)=>Response.json(body,{status,headers:base});
const page=body=>new Response('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>رسائل قريب منك</title><style>'+css+'</style><main><b>قريب منك &nbsp; / &nbsp; إدارة الرسائل</b>'+body+'</main></html>',{headers:{...base,'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"}});
const key='bulletins-v1.json';
const day=86400000;
// One private object per installation, never part of the public message feed.
// The random device secret is never included in an object key or dashboard response.
const parentPrefix='parents/v1/';
async function saveParent(req,bucket){
  if(req.headers.get('content-type')!=='application/json'||req.headers.has('origin'))
    return json({},403);
  const length=Number(req.headers.get('content-length'));
  if(length<1||length>1024)return json({},413);
  const data=await req.json().catch(()=>null);
  if(typeof data?.device!=='string'||!/^[a-f0-9]{64}$/.test(data.device))return json({},400);
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data.device));
  const path=parentPrefix+Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
  if(data.remove===true){
    await bucket.delete(path);
    return json({removed:true});
  }
  if(typeof data.name!=='string')return json({},400);
  const name=data.name.normalize('NFC').trim().replace(/\s+/gu,' ');
  if(!name||name.length>60||!/^\p{L}[\p{L}\p{M} '’.-]*$/u.test(name))return json({},400);
  await bucket.put(path,JSON.stringify({name}),{httpMetadata:{contentType:'application/json'}});
  return json({saved:true});
}
async function listParents(url,bucket){
  const cursor=url.searchParams.get('cursor')||undefined;
  const result=await bucket.list({prefix:parentPrefix,limit:30,cursor});
  const names=await Promise.all(result.objects.map(async ({key})=>{
    const record=await bucket.get(key);
    return record?(await record.json()).name:null;
  }));
  return json({names:names.filter(Boolean),cursor:result.truncated?result.cursor:null});
}

export default {
  async fetch(req,env) {
    const url=new URL(req.url), get=req.method==='GET';
    const admin=req.headers.get('oai-authenticated-user-id') && env.OWNER_EMAIL &&
      req.headers.get('oai-authenticated-user-email')?.toLowerCase()===env.OWNER_EMAIL.toLowerCase();
    if(url.pathname==='/parent' && req.method==='POST')return saveParent(req,env.BUCKET);
    const feed=url.pathname==='/feed' && get;
    if(!feed && !admin) {
      if(url.pathname==='/' && get) return page('<h1>رسالة تقرّبكم</h1><p>الصفحة دي لصاحب التطبيق بس. لو بتستخدم الدليل مع أولادك، مش محتاج تسجل هنا.</p><a target="_top" href="/signin-with-chatgpt?return_to=%2F">دخول صاحب التطبيق</a>');
      return json({error:'Forbidden'},403);
    }
    if(url.pathname==='/parents' && get && admin)return listParents(url,env.BUCKET);
    if(url.pathname==='/' && get) return page(form);
    if(!feed && url.pathname!=='/messages') return json({},404);
    if(!get && (req.method!=='POST'||req.headers.get('origin')!==url.origin||
        req.headers.get('content-type')!=='application/json')) return json({},403);
    const now=Date.now(), file=await env.BUCKET.get(key);
    let items=(file?await file.json():[]).filter(m=>m.at+day>now);
    if(feed) return json(items.filter(m=>m.at<=now));
    if(get) return json(items);
    const data=await req.json().catch(()=>null);
    if(data?.cancel) items=items.filter(m=>m.id!==data.cancel);
    else {
      const {text,kind,at}=data||{};
      if(typeof text!=='string'||!text.trim()||text.length>220||!['tip','reminder'].includes(kind)
        ||!Number.isSafeInteger(at)||at<now-60000||at>now+90*day) return json({},400);
      if(items.length>=120||items.some(m=>Math.abs(m.at-at)<60000)) return json({},409);
      items.push({id:crypto.randomUUID(), text:text.trim(),kind,at:Math.max(at,now)});
    }
    items.sort((a,b)=>a.at-b.at);
    const saved=await env.BUCKET.put(key,JSON.stringify(items),{onlyIf:file?{etagMatches:file.etag}:{etagDoesNotMatch:'*'}});
    return saved?json(items):json({},409);
  }
};
const css=`
*{box-sizing:border-box}body{background:#f4f7f5;color:#163f39;font:17px/1.8 system-ui;margin:0}
main{max-width:660px;margin:auto;padding:32px 20px}b,small{color:#116b62}h1{margin:20px 0 0}p{margin:6px 0 18px}
form,article{background:white;border:1px solid #dbe6e1;border-radius:22px;padding:20px;margin-bottom:16px}
textarea,select,input,button,a{border:1px solid #b4cdc4;border-radius:14px;padding:11px;font:inherit;width:100%;background:white;color:inherit}
input,textarea,select{display:block;margin:6px 0 14px;min-width:0}button,a{background:#126551;color:white;cursor:pointer;text-decoration:none}
article{overflow-wrap:anywhere}article button{background:#fff3ee;color:#922d1a;width:auto;padding:4px 18px}
details{background:white;border-radius:16px;padding:16px;margin:16px 0}summary{cursor:pointer;font-weight:bold}li{overflow-wrap:anywhere}output{font-weight:bold}label{font-weight:600}button:disabled{opacity:.5}`;
const form=`
<details id="parents"><summary>أسماء أولياء الأمور</summary>
<p>الأسماء اللي سجّلها الأهل في التطبيق. كل تثبيت له سجل مستقل، وممكن الأسماء تتكرر.</p>
<ul></ul><button type="button">عرض الأسماء</button><p role="status"></p></details>
<script>
{
 const panel=document.getElementById('parents'), list=panel.querySelector('ul');
 const load=panel.querySelector('button'), status=panel.querySelector('[role=status]');
 let cursor=null;
 load.onclick=async()=>{
   load.disabled=true;status.textContent='جاري التحميل…';
   try{
     const r=await fetch('/parents'+(cursor?'?cursor='+encodeURIComponent(cursor):''),{cache:'no-store'});
     if(!r.ok)throw Error();
     const data=await r.json();
     if(!cursor)list.replaceChildren();
     for(const name of data.names){
       const li=document.createElement('li');li.textContent=name;list.append(li);
     }
     cursor=data.cursor;
     load.textContent=cursor?'عرض المزيد':'تحديث الأسماء';
     status.textContent=list.children.length?'عدد الأسماء المعروضة '+list.children.length:'مفيش أسماء مسجلة لسه.';
   }catch{status.textContent='تعذّر تحميل الأسماء. حاول تاني.'}
   finally{load.disabled=false}
 };
}
</script>
<h1>اكتب للأهل</h1>
<p>الرسائل عامة لكل المشتركين. بلاش أسماء أو تفاصيل شخصية. بتظهر على الأجهزة مع المزامنة خلال ٢٤ ساعة من موعدها.</p>
<form id="compose">
<label>نوع الرسالة<select name="kind"><option value="tip">نصيحة</option><option value="reminder">تذكير</option></select></label>
<label>نص الإشعار<textarea maxlength="220" name="body" required rows="3" placeholder="اسأل ابنك النهارده إيه أكتر حاجة فرّحته، واسمعه للآخر."></textarea></label>
<label>الموعد بتوقيت جهازك<input type="datetime-local" name="at"></label>
<p>سيب الموعد فاضي للنشر دلوقتي. تقدر تجدول رسائل مختلفة لمدة ٩٠ يوم قدّام.</p>
<button>راجع الرسالة وانشرها</button></form>
<output aria-live="polite"></output><h2>الرسائل الحالية والمجدولة</h2><section></section>
<script>
const $=s=>document.querySelector(s), f=$('form'), out=$('output');
async function sync(data){
 const btn=$('form button');btn.disabled=true;
 try{
 const r=await fetch('/messages',data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{});
 if(!r.ok)throw Error(r.status===409?'حدّث الصفحة وتأكد إن فيه دقيقة بين كل رسالتين.':'تعذّر الحفظ أو التحميل. راجع الموعد وحاول تاني.');
 const list=await r.json();$('section').textContent=list.length?'':'مفيش رسائل لسه.';
 for(const m of list){
 const card=document.createElement('article'),when=document.createElement('small'),body=document.createElement('p'),cancel=document.createElement('button');
 when.textContent=(m.kind==='tip'?'نصيحة':'تذكير')+' · '+new Date(m.at).toLocaleString('ar-EG');
 body.textContent=m.text;cancel.textContent=m.at>Date.now()?'إلغاء الجدولة':'وقف النشر';
 cancel.onclick=()=>{if(confirm('وقف نشر الرسالة؟ ده مش هيسحب الإشعارات اللي وصلت.'))sync({cancel:m.id})};
 card.append(when,body,cancel);$('section').append(card);
 }
 if(data){out.textContent=data.cancel?'تم وقف النشر':data.at>Date.now()?'تمت الجدولة':'تم النشر للمزامنة';if(!data.cancel)f.reset()}
 }catch(e){out.textContent=e.message}finally{btn.disabled=false}
}
f.onsubmit=e=>{e.preventDefault();const v=new FormData(f),text=v.get('body').trim(),at=v.get('at')?new Date(v.get('at')).getTime():Date.now();
 if(text&&confirm(text+'\\n'+new Date(at).toLocaleString('ar-EG')+'\\nنشر لكل المشتركين؟'))sync({text,at,kind:v.get('kind')})};sync();
</script>`;
