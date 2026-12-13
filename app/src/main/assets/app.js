'use strict';
const android=window.ParentApp, $=s=>document.querySelector(s);
const paths={
 home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
 heart:'M12 21 3.5 12.5C-2 5 7 0 12 7c5-7 14-2 8.5 5.5Z',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 bell:'M5 10a7 7 0 0 1 14 0q0 5 2 7H3q2-2 2-7M10 20q2 3 4 0',
 help:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M6 6l3 3m6 6 3 3M6 18l3-3m6-6 3-3',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 mark:'M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5Z',
 left:'M15 6l-6 6 6 6',back:'M9 6l6 6-6 6',yes:'M4 12l5 5L20 6',
 chat:'M21 11a9 8 0 0 1-10 8l-7 2 1-5a9 8 0 1 1 16-5M8 11h.1m4 0h.1m4 0h.1'
};
const icon=(k,solid=false)=>`<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="${solid?'currentColor':'none'}" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[k]}"/></svg>`;
const digits=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const read=()=>JSON.parse(localStorage.getItem('parent.v1')||'null');
const state=read()||{done:[],saved:[],positions:{},checks:{},last:0,ready:[]};
function save(){localStorage.setItem('parent.v1',JSON.stringify(state))}
function toggle(arr,i){if(arr.includes(i))arr.splice(arr.indexOf(i),1);else arr.push(i);save()}
let page='home',week=state.last,cat='الكل',query='',filterDone=false,toastTimer;
const say=msg=>{clearTimeout(toastTimer);$('#toast').textContent=msg;toastTimer=setTimeout(()=>$('#toast').textContent='',3100)};
const cfg=()=>android?JSON.parse(android.settings()):{daily:false,weekly:false,remote:false,time:'19:00',day:5,allowed:false,inbox:[]};
const btn=(label,action,c='primary')=>`<button class="${c}" data-go="${action}">${label}</button>`;
const row=(label,sub,action,badge,warm=false)=>btn(`<span class="face ${warm?'warm':''}">${badge}</span><div>${label}<small>${sub}</small></div>${icon('left')}`,action,'link');
const progress=(n,max)=>`<div class="track"><i style="width:${100*n/max}%"></i></div>`;
function today(){const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)%tips.length}
function tip(i){let saved=state.saved.includes(i);return `<div class="card tip"><div class="row"><b>${icon('sun')} &nbsp;${i===today()?'نصيحة النهارده':'نصيحة محفوظة'}</b><button class="icon" aria-label="${saved?'إلغاء الحفظ':'حفظ النصيحة'}" aria-pressed="${saved}" data-go="save:${i}">${icon('mark',saved)}</button></div><p>${tips[i]}</p></div>`}
function current(){return !state.done.includes(state.last)?state.last:weeks.findIndex((_,i)=>!state.done.includes(i))}
let parentName=android?.parentName?.()||'';
const needsName=()=>!parentName&&!localStorage.getItem('parent.prompted');
if(needsName())page='profile';
function parentStatus(){
 const status=$('#parent-status');
 if(status)status.textContent=android?.parentPending?.()?'هنزامن التغيير أول ما يتوفر الإنترنت.':'';
}
function profile(){
 return `<div class="welcome"><img src="birds.svg" alt="">
 <h1>أهلًا بيك في قريب منك</h1>
 <form id="parent-form" class="card">
 <label for="parent-name">تحب نناديك بإيه؟</label>
 <input id="parent-name" name="name" type="text" placeholder="اسمك الأول" autocomplete="given-name" dir="auto" maxlength="60" value="${escapeText(parentName)}" required>
 <small>اكتب اسمك إنت، مش اسم ابنك أو بنتك. هنحفظه على الموبايل وعندنا، وصاحب التطبيق بس يقدر يشوفه في لوحة الإدارة.</small>
 <div role="alert" id="name-error"></div>
 <button class="primary">${parentName?'حفظ التعديل':'احفظ وابدأ'}</button>
 </form>${btn(needsName()?'تخطّي':'رجوع','skip','ghost')}
 ${parentName?btn('امسح اسمي من التطبيق والسجل','removeName','ghost'):''}</div>`;
}
function storeName(value){
 if(!android?.saveParent?.(value)){
  $('#name-error').textContent='تعذّر حفظ الاسم. حاول تاني.';return;
 }
 parentName=value;localStorage.setItem('parent.prompted','1');go('home');
}
function submitName(form){
 const value=form.elements.name.value.normalize('NFC').trim().replace(/\s+/gu,' ');
 if(!/^\p{L}[\p{L}\p{M} '’.-]*$/u.test(value)||value.length>60){
  $('#name-error').textContent='اكتب اسمك بالحروف، لحد ٦٠ حرف.';return;
 }
 storeName(value);
}

function home(){
 let i=current(),finished=i<0,n=state.done.length;
 return `<div class="row"><button class="ghost greeting" aria-label="تعديل اسم ولي الأمر" data-go="profile">${new Date().getHours()<12?'صباح الخير':'مساء الخير'}${parentName?' يا <bdi>'+escapeText(parentName)+'</bdi>':''} <span>تعديل الاسم</span></button><span class="muted">${new Date().toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'})}</span></div>
 <small id="parent-status" role="status"></small><section class="hero"><img src="birds.svg" alt=""><span class="pill">${finished?'أحسنتم':'قعدة الأسبوع '+digits(i+1)}</span>
 <h1>${finished?'كمّلتوا الرحلة!':weeks[i].title}</h1>
 <div class="row muted"><span>${digits(n)} من ١٦ قعدة</span><span>٢٠–٣٠ دقيقة</span></div>${progress(n,16)}
 ${btn(finished?'راجع القعدات':state.positions[i]?'كمّل من آخر خطوة':'ابدأ القعدة',finished?'plan':'week:'+i)}</section>
 ${tip(today())}
 ${row('قبل أول قعدة','اختبر استعدادك وجرّب جُمل جديدة','intro',icon('chat'))}
 ${row('مواعيدنا','نصيحة كل يوم وتذكير أسبوعي','bell',icon('bell'),true)}
 ${row('نصايح محفوظة',digits(state.saved.length)+' محفوظة','saved',icon('mark'))}`
}
const cats=['الكل',...new Set(weeks.map(w=>w.cat))];
function plan(){return `<h1>رحلة ١٦ أسبوع</h1><p class="muted">ابدأ بالموضوع اللي يهمّك. كل قعدة ليها ٤ خطوات.</p>
 ${progress(state.done.length,16)}
 <input type="search" placeholder="دوّر على موضوع" aria-label="بحث" value="${escapeText(query)}">
 <div class="stack">${cats.map((c,j)=>btn(c,'cat:'+j,'chip '+(cat===c?'on':''))).join('')}</div>
 <div class="row"><span>${digits(state.done.length)} مكتملة</span>${btn(filterDone?'عرض الكل':'اللي لسه مخلصناهوش','filter','ghost')}</div>
 <div id="list">${listing()}</div>`}
function listing(){return weeks.map((w,i)=>{let done=state.done.includes(i);
 if(filterDone&&done||cat!==cats[0]&&cat!==w.cat||!(w.title+' '+w.cat+' '+w.goal).includes(query.trim()))return '';
 return row(w.title,w.cat+' · '+(done?'مكتملة':state.positions[i]?'قيد التنفيذ':'٢٠–٣٠ دقيقة'),'week:'+i,done?icon('yes'):digits(i+1),!done)
}).join('')||'<p>مفيش قعدات بالاختيارات دي.</p>'}
function checklist(list){return readItems.map((r,i)=>`<label><input type="checkbox" data-check="${i}" ${list.includes(i)?'checked':''}>${r}</label>`).join('')}
function session(){
 const w=weeks[week], pos=state.positions[week]||0,done=state.done.includes(week),count=Math.ceil(w.dialog.length/2);
 const stage=pos===0?0:pos<=count?1:pos===count+1?2:3;
 let html=`<div class="row"><span class="pill">الأسبوع ${digits(week+1)}</span><span class="muted">الخطوة ${digits(stage+1)} من ٤</span></div>${progress(stage+1,4)}<h1>${w.title}</h1>`;
 if(w.flag)html+=`<div class="alert">${w.flag} ${btn('المساعدة','help','ghost')}</div>`;
 if(!stage)html+=`<div class="card"><h2>حضّر نفسك</h2>${w.goal}<p>${w.prep}</p></div><div class="card"><h3>جاهز تسمع؟</h3><small>لو محتاج تهدى، ارجع للقعدة وقت ما تحب.</small>${checklist(state.checks[week]||[])}</div>`;
 if(stage===1)html+=`<div class="row"><h2>جرّب تقول</h2><small>${digits(pos)} من ${digits(count)}</small></div><small>دي أمثلة. استخدم كلامك وخد وقتك في السماع.</small>${w.dialog.slice(pos*2-2,pos*2).map((t,i)=>`<div class="bubble ${i?'teen':''}"><b>${i?'رد محتمل':'أنت'}</b>${t}</div>`).join('')}${btn('لو رد بشكل مختلف','branch','ghost')}`;
 if(stage===2)html+=`<h2>لو سمعت الجملة دي...</h2><p>اختار رد عشان تشوف اقتراح للحوار.</p>${w.branches.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}<div class="card tip">${w.avoid}</div>`;
 if(stage===3)html+=`<section class="card"><h2>اتفاق الأسبوع</h2>${w.action}<h2>اسأل المرة الجاية</h2>${w.follow}</section>`;
 return html+btn(stage===3?(done?'إلغاء علامة الإنجاز':'خلصنا القعدة'):stage===0?'ابدأ الحوار':stage===2?'نتفق على إيه؟':pos===count?'جرّب ردود تانية':'كمّل الحوار',stage===3?'complete':'forward')+
 (pos?btn('الخطوة السابقة','previous','soft'):'')+btn('احفظ واخرج','home','ghost');
}
const days=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
function reminders(){
 const s=cfg(), sw=(key,label)=>`<label class="switch">${label}<input role="switch" type="checkbox" name="${key}" ${s[key]?'checked':''}></label>`;
 return `<h1>التذكيرات والرسائل</h1><p>اختار اللي يناسبك. تقدر تغيّره في أي وقت.</p>
 ${!s.allowed?btn('السماح بالإشعارات','permission','soft'):''}
 <form class="card">${sw('daily','نصيحة كل يوم')}${sw('weekly','تذكير بالقعدة الأسبوعية')}
 <label class="row">يوم القعدة<select name="day">${days.map((d,i)=>`<option value="${i}" ${s.day===i?'selected':''}>${d}</option>`).join('')}</select></label>
 <label class="row">وقت التذكير<input type="time" name="time" value="${s.time}" required></label>
 <small>بتوقيت موبايلك. توفير البطارية ممكن يأخر التنبيه.</small>
 ${sw('remote','رسائل من فريق قريب منك')}
 <small>الموبايل بيتحقق من الرسائل دوريًا لما يكون فيه إنترنت. تقدّمك بيفضل على الجهاز.</small>
 <button class="primary">حفظ المواعيد</button></form>
 ${btn('جرّب إشعار على الجهاز ده','test','soft')}
 ${btn('إعدادات إشعارات أندرويد','system','ghost')}
 <h2>وصل لك</h2>${s.inbox.map(m=>`<article class="card"><small>${escapeText(m.title)} · ${new Date(m.at).toLocaleDateString('ar-EG')}</small>${escapeText(m.text)}</article>`).join('')||'<p>الرسائل هتظهر هنا لما توصلك.</p>'}`
}
function render(scroll=true){
 const tabs={home:'النهارده',plan:'القعدات',bell:'التذكيرات',help:'مساعدة'};
 document.body.classList.toggle('onboard',page==='profile');
 if(page==='profile'){
   $('header').innerHTML='<div>'+icon('heart',true)+' قريب منك</div>';
   $('nav').innerHTML='';$('main').innerHTML=profile();window.scrollTo(0,0);return;
 }
 const top=tabs[page];
 $('header').innerHTML=`<div>${icon('heart',true)} قريب منك</div>`+
 (top?'<button class="icon" aria-label="المحفوظات" data-go="saved">'+icon('mark')+'</button>':btn(icon('back')+' رجوع','back','ghost'));
 $('nav').innerHTML=Object.entries(tabs).map(([id,title])=>btn('<i>'+icon(id==='plan'?'book':id)+'</i>'+title,id,(id===page||page==='week'&&id==='plan')?'on':'')).join('');
 const main=$('main');
 if(page==='intro'||page==='help'){
 main.innerHTML=$(page==='intro'?'#primer':'#support').innerHTML;
 if(page==='intro'){$('#readiness').innerHTML=checklist(state.ready);main.innerHTML+=btn('افتح القعدات','plan')}
 else main.innerHTML+='<a href="https://qareeb-menk.agamal-halem.chatgpt.site/">افتح الموقع الأصلي</a>';
 }else main.innerHTML=({home,plan,bell:reminders,week:session,saved:()=>'<h1>نصايح محفوظة</h1>'+(state.saved.map(tip).join('')||'<p>اضغط علامة الحفظ على نصيحة النهارده عشان ترجع لها هنا.</p>')})[page]();
 parentStatus();
 if(scroll)window.scrollTo(0,0);
}
function go(p){page=p;render()}
function back(){if(page==='home'||(page==='profile'&&needsName())){android?.finishApp();return}go(page==='week'?'plan':'home')}
function resumed(){if(page==='home')render(false);else if(page==='bell'&&cfg().allowed&&$('[data-go="permission"]'))$('[data-go="permission"]').remove()}
function notificationOpen(type){if(page==='profile'&&needsName())return;if(type==='weekly'&&current()>=0){week=current();go('week')}else go('bell')}
document.addEventListener('click',e=>{
 const el=e.target.closest('button[data-go]');if(!el)return;
 const [cmd,value]=el.dataset.go.split(':'),i=Number(value);
 switch(cmd){
 case 'skip':localStorage.setItem('parent.prompted','1');go('home');break;
 case 'removeName':if(confirm('تمسح اسمك من الجهاز ومن سجل الأهل؟'))storeName('');break;
 case 'week':state.last=week=i;save();go('week');break;
 case 'back':back();break;
 case 'cat':cat=cats[i];render(false);$('.chip.on').scrollIntoView({block:'nearest',inline:'center'});break;
 case 'filter':filterDone=!filterDone;render(false);break;
 case 'save':toggle(state.saved,i);render(false);say(state.saved.includes(i)?'اتحفظت في نصايحك':'اتشالت من المحفوظات');break;
 case 'branch':state.positions[week]=Math.ceil(weeks[week].dialog.length/2)+1;save();render();break;
 case 'previous':case 'forward':state.positions[week]=(state.positions[week]||0)+(cmd==='previous'?-1:1);save();render();break;
 case 'complete':toggle(state.done,week);delete state.positions[week];delete state.checks[week];save();go('home');say(state.done.includes(week)?'سجّلنا القعدة. افتكروا اتفاقكم الأسبوع ده.':'رجّعنا القعدة للجدول');break;
 case 'test':android?.test();break;
 case 'system':android?.systemSettings();break;
 case 'permission':android?.permission();break;
 default:go(cmd)
 }
});
document.addEventListener('input',e=>{if(e.target.type==='search'){query=e.target.value;$('#list').innerHTML=listing()}});
document.addEventListener('change',e=>{
 if(e.target.hasAttribute('data-check')){
 if(page==='week'&&!state.checks[week])state.checks[week]=[];
 toggle(page==='week'?state.checks[week]:state.ready,+e.target.dataset.check)
 }
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='parent-form'){submitName(e.target);return}
 const f=new FormData(e.target);
 android?.configure(f.has('daily'),f.has('weekly'),f.has('remote'),f.get('time'),Number(f.get('day')));
});
render();
