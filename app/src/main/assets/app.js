'use strict';
const android=window.ParentApp, $=s=>document.querySelector(s);
const paths={
 journey:'M4 20h16M6 16v-3m6 3V8m6 8V4',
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

// Only this WebView's local storage ever receives observations. No names, notes or network calls.
const trackerKey='qareeb.checkins.v1';
const emptyTracker=()=>({topics:[],logs:[],closing:[],skills:[]});
let track=JSON.parse(localStorage.getItem(trackerKey)||'null')||emptyTracker();
function persist(){localStorage.setItem(trackerKey,JSON.stringify(track))}
let draft, answer=null, quizReturn=false, reflectionReturn=false;
const dayLabel=ms=>new Date(ms).toLocaleDateString('ar-EG',{day:'numeric',month:'short',year:'numeric'});
const dateKey=ms=>new Date(ms).toDateString();
const sessionLabel=i=>i===null?'متابعة إضافية':'قعدة '+digits(i+1);
const privacy='<small>الملاحظات دي على الموبايل ده بس. أي حد بيفتح التطبيق عليه يقدر يشوفها.</small>';
const safety='<div class="guidance">لو التغيّر مستمر ومأثّر على يومه، اطلب مساعدة مختص. لو في خطر دلوقتي، اطلب مساعدة فورًا.'+btn('مساعدة عاجلة','help','ghost')+'</div>';
function choices(labels,action){
 return labels.map((label,i)=>btn(label,action+':'+i,'pick')).join('');
}
function beginCheck(target,editing=-1){
 const old=track.logs[editing];
 draft={target,editing,topics:track.topics.slice(),answers:old?old.answers.slice():[],index:0};
 go(draft.topics.length?'observe':'selectFocus');
}
function openWeek(i){
 state.last=week=i;save();
 const last=track.logs[track.logs.length-1];
 const already=track.logs.some(x=>x.week===i)||(last&&last.week===null&&dateKey(last.at)===dateKey(Date.now()));
 if(!state.done.includes(i)&&!already&&!state.positions[i])beginCheck('week');
 else go('week');
}
function selectFocus(){
 const selected=draft.topics;
 return `<span class="pill">قبل ما نبدأ</span><h1>إيه اللي واخد بالك منه؟</h1>
 <p>فكّر في ابنك أو بنتك. اختار حاجة أو اتنين تتابعهم مع نفس الطفل كل مرة.</p>
 <div class="focus-grid">${focusAreas.map(([name],i)=>`<button class="pick" aria-pressed="${selected.includes(i)}" data-go="topic:${i}">${selected.includes(i)?icon('yes'):''}${name}</button>`).join('')}</div>
 <small>مفيش حاجة مقلقاك؟ اختار «وقت سوا».</small>
 <button class="primary" data-go="take" ${selected.length?'':'disabled'}>كمّل</button>
 ${btn('تخطّي دلوقتي','cancelCheck','ghost')}${privacy}${safety}`;
}
function observe(){
 const [title,question]=focusAreas[draft.topics[draft.index]];
 const when=draft.editing>=0?'الـ٧ أيام اللي انتهت يوم '+dayLabel(track.logs[draft.editing].at):'آخر ٧ أيام';
 return `<div class="row"><span class="pill">${title}</span><span>سؤال ${digits(draft.index+1)} من ${digits(draft.topics.length)}</span></div>
 ${progress(draft.index+1,draft.topics.length)}
 <section class="card"><small>${when}</small><h1>في كام يوم ${question}؟</h1>
 ${frequency.map((f,i)=>`<button class="pick" data-go="freq:${i}" aria-pressed="${draft.answers[draft.index]===i}">${f}</button>`).join('')}</section>
 ${btn('تخطّي المتابعة','cancelCheck','ghost')}${privacy}${safety}`;
}
function finishObservation(){
 const old=track.logs[draft.editing];
 const rec={at:old?.at??Date.now(),week:old?old.week:draft.target==='week'?week:null,answers:draft.answers};
 if(old)track.logs[draft.editing]=rec;
 else track.logs.push(rec);
 track.topics=draft.topics.slice();persist();
 go(draft.target);
 say('اتسجّلت ملاحظتك على الموبايل');
}
function practicePage(){
 const [skill,prompt,a,b,best,reason]=practice[week];
 const picked=answer!==null;
 return `<span class="pill">تدريب بسيط للأهل · سؤال واحد</span><h1>${skill}</h1>
 <section class="card"><h2>${prompt}</h2>
 ${[a,b].map((label,i)=>`<button data-go="respond:${i}" class="pick ${picked&&i===best?'best':''}" ${picked?'disabled':''}>${picked&&i===best?icon('yes'):''}${label}</button>`).join('')}</section>
 ${picked?`<div class="card tip" role="status"><h3>${answer===best?'اختيار موفّق':'جرّب الرد اللي عليه علامة صح'}</h3><p>${reason}</p></div>
 <b>مهارات جرّبتها · ${digits(track.skills.length)} من ١٦</b>${progress(track.skills.length,16)}
 ${btn(quizReturn?'ارجع لتقدّمي':'ابدأ الحوار','leaveQuiz')}`:
 '<p class="muted">اختار رد واحد. مفيش درجات.</p>'+btn(quizReturn?'رجوع':'تخطّي التدريب','leaveQuiz','ghost')}`;
}
function reflection(){
 return `<span class="pill">${sessionLabel(week)} · بعد الكلام</span>
 <h1>المشاركة في الكلام كانت إزاي؟</h1>
 <p class="muted">اختار أقرب وصف للي حصل في القعدة دي.</p>
 <div class="card">${choices(comfort,'reflect')}</div>
 ${btn('تخطّي السؤال','skipReflection','ghost')}${privacy}`;
}
function rememberReflection(i){
 const prev=track.closing.find(r=>r.week===week);
 if(prev)prev.value=i;
 else track.closing.push({week,value:i,at:Date.now()});
 persist();go(reflectionReturn?'journey':'celebrate');
}
function celebration(){
 const val=track.closing.find(x=>x.week===week)?.value;
 const message=['احترامك لسكوته خطوة مهمة. سيب الباب مفتوح للكلام وقت ما يحب.','حتى كلمتين ليهم قيمة. افتكر حاجة قالها واسأل عنها بهدوء المرة الجاية.','جميل إنك ادّيت له مساحة يحكي. اشكره على ثقته.','عادي لو مش واضح. سيب لنفسك وقت تلاحظ.'][val];
 return `<section class="hero"><img src="birds.svg" alt=""><span class="pill">خطوة جديدة</span><h1>أحسنتم، خلّصتوا قعدة!</h1><div>كمّلتوا ${digits(state.done.length)} من ١٦ قعدة</div>${progress(state.done.length,16)}</section>
 ${message?'<div class="card">'+message+'</div>':''}
 <div class="card tip"><h2>افتكر الأسبوع ده</h2>${weeks[week].action}</div>
 ${btn('شوف تقدّمنا','journey')}${btn('الرجوع للرئيسية','home','soft')}`;
}
function comparison(topic,col){
 const [,question,idea,positive]=focusAreas[topic];
 const logs=track.logs,first=logs[0],last=logs[logs.length-1];
 const a=first.answers[col],b=last.answers[col];
 const comparable=a!==4&&b!==4;
 const days=ms=>{const d=new Date(ms);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000};
 let note='دي نقطة البداية. سجّل تاني بعد أسبوع عشان تشوف الفرق.';
 if(logs.length>1){
   if(!comparable)note='في إجابة «مش متأكد»، فمش هنحسب فرق.';
   else if(days(last.at)-days(first.at)<7)note='الفترتين متداخلتين. استنوا أسبوع من البداية عشان نقارن.';
   else if(a===b)note='نفس عدد الأيام تقريبًا. جرّبوا خطوة صغيرة الأسبوع ده.';
   else if(positive?b>a:b<a)note='لاحظت تغيير للأحسن عن البداية. إيه اللي ساعدكم؟';
   else note='الموضوع محتاج اهتمام أكتر. اسأل بهدوء إيه اللي اتغيّر.';
 }
 const meter=(label,r)=>`<div class="measurement"><small>${label} · ${dayLabel(r.at)}</small><b>${frequency[r.answers[col]]}</b></div>`;
 return `<article class="card observation"><h2>${focusAreas[topic][0]}</h2>
 <p>في كام يوم ${question}؟</p>
 ${meter('البداية',first)}${logs.length>1?meter('آخر مرة',last):''}
 <p class="insight">${note}</p><small>${idea}</small></article>`;
}
function journey(){
 const n=track.skills.length,logs=track.logs;
 const last=logs[logs.length-1],same=last&&dateKey(last.at)===dateKey(Date.now());
 const end=track.closing;
 const latest=end[end.length-1];
 const practiceIndex=practice.findIndex((_,idx)=>!track.skills.includes(idx));
 return `<h1>تقدّمنا سوا</h1>
 <section class="card"><h2>خطواتي كأب أو أم</h2>
 <b>قعدات خلّصناها · ${digits(state.done.length)} من ١٦</b>${progress(state.done.length,16)}
 <b>مهارات اتدرّبت عليها · ${digits(n)} من ١٦</b>${progress(n,16)}
 ${practiceIndex<0?'<p>جرّبت كل المهارات. راجع أي موقف وقت ما تحب.</p>':btn('جرّب سؤال واحد','standalone:'+practiceIndex,'soft')}
 ${n?'<details><summary>راجع مهاراتك</summary>'+track.skills.map(i=>btn(practice[i][0],'standalone:'+i,'pick')).join('')+'</details>':''}</section>
 <h2>ملاحظاتي على ابني أو بنتي</h2>
 <p class="muted">كل متابعة عن آخر ٧ أيام لنفس الطفل. دي ملاحظاتك، مش تشخيص.</p>
 ${logs.length?track.topics.map(comparison).join(''):'<p>اختار حاجة واحدة وابدأ من اللي لاحظته الأسبوع ده.</p>'}
 ${btn(!last?'ابدأ المتابعة':same?'راجع متابعة النهارده':'سجّل متابعة جديدة',same?'editLog:'+(logs.length-1):'monitor')}
 ${latest?`<section class="card"><h2>المشاركة في الكلام</h2>${end.length>1?'<small>أول قعدة اتسجّلت</small><b>'+comfort[end[0].value]+'</b>':''}<small>آخر قعدة اتسجّلت</small><b>${comfort[latest.value]}</b></section>`:''}
 ${logs.length?`<details><summary>سجل المتابعة</summary>${logs.map((entry,i)=>`<div class="tile"><b>${sessionLabel(entry.week)} · ${dayLabel(entry.at)}</b>${track.topics.map((t,j)=>'<p>'+focusAreas[t][0]+' · '+frequency[entry.answers[j]]+'</p>').join('')}${btn('تعديل','editLog:'+i,'ghost')}</div>`).reverse().join('')}</details>`:''}
 ${state.done.length?`<details><summary>مشاركة ابنك أو بنتك في كل قعدة</summary>${state.done.slice().reverse().map(i=>{
   const rec=end.find(e=>e.week===i);
   return row(weeks[i].title,rec?comfort[rec.value]+' · '+dayLabel(rec.at):'سجّل ملاحظتك','editEnd:'+i,digits(i+1))
 }).join('')}</details>`:''}
 ${privacy}${safety}
 ${logs.length||end.length?btn('مسح ملاحظات الطفل والبدء من جديد','clearChild','ghost'):''}`;
}
function completeWeek(){
 if(state.done.includes(week)){
   state.done=state.done.filter(i=>i!==week);
   track.closing=track.closing.filter(r=>r.week!==week);persist();
   save();go('home');return;
 }
 state.done.push(week);delete state.positions[week];delete state.checks[week];save();
 reflectionReturn=false;go('reflection');
}
function startQuiz(i,standalone){
 week=i;quizReturn=standalone;answer=null;go('practicePage');
}
function leaveQuiz(){
 if(quizReturn){go('journey');return}
 state.positions[week]=1;save();go('week');
}


function home(){
 let i=current(),finished=i<0,n=state.done.length;
 return `<div class="row"><button class="ghost greeting" aria-label="تعديل اسم ولي الأمر" data-go="profile">${new Date().getHours()<12?'صباح الخير':'مساء الخير'}${parentName?' يا <bdi>'+escapeText(parentName)+'</bdi>':''} <span>تعديل الاسم</span></button><span class="muted">${new Date().toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'})}</span></div>
 <small id="parent-status" role="status"></small><section class="hero"><img src="birds.svg" alt=""><span class="pill">${finished?'أحسنتم':'قعدة الأسبوع '+digits(i+1)}</span>
 <h1>${finished?'كمّلتوا الرحلة!':weeks[i].title}</h1>
 <div class="row muted"><span>${digits(n)} من ١٦ قعدة</span><span>٢٠–٣٠ دقيقة</span></div>${progress(n,16)}
 ${btn(finished?'راجع القعدات':state.positions[i]?'كمّل من آخر خطوة':'ابدأ القعدة',finished?'plan':'week:'+i)}</section>
 ${row('تقدّمنا سوا',track.skills.length?'مهارات جرّبتها · '+digits(track.skills.length)+' من ١٦':'جرّب سؤال بسيط وتابع التغيير','journey',icon('journey'))}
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
 if(!stage){
   const recent=track.logs[track.logs.length-1];
   const first=recent&&(recent.week===week||recent.week===null)&&dateKey(recent.at)===dateKey(Date.now());
   html+=`<div class="card"><h2>حضّر نفسك</h2>${w.goal}<p>${w.prep}</p></div>`;
   if(first)html+=`<div class="card tip"><h3>فكرة من متابعتك</h3>${focusAreas[track.topics[0]][2]}</div>`;
   html+=`<details id="prepare"><summary>جاهز تسمع؟ راجع نفسك لو حابب</summary><small>لو محتاج تهدى، ارجع للقعدة وقت ما تحب.</small>${checklist(state.checks[week]||[])}</details>`;
 }
 if(stage===1)html+=`<div class="row"><h2>جرّب تقول</h2><small>${digits(pos)} من ${digits(count)}</small></div><small>دي أمثلة. استخدم كلامك وخد وقتك في السماع.</small>${w.dialog.slice(pos*2-2,pos*2).map((t,i)=>`<div class="bubble ${i?'teen':''}"><b>${i?'رد محتمل':'أنت'}</b>${t}</div>`).join('')}${btn('لو رد بشكل مختلف','branch','ghost')}`;
 if(stage===2)html+=`<h2>لو سمعت الجملة دي...</h2><p>اختار رد عشان تشوف اقتراح للحوار.</p>${w.branches.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}<div class="card tip">${w.avoid}</div>`;
 if(stage===3)html+=`<section class="card"><h2>اتفاق الأسبوع</h2>${w.action}<h2>اسأل المرة الجاية</h2>${w.follow}</section>`;
 return html+btn(stage===3?(done?'إلغاء علامة الإنجاز':'خلصنا القعدة'):stage===0?(done?'راجع الحوار':'جرّب موقف قبل الحوار'):stage===2?'نتفق على إيه؟':pos===count?'جرّب ردود تانية':'كمّل الحوار',stage===3?'complete':'forward')+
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
 const tabs={home:'النهارده',plan:'القعدات',journey:'تقدّمنا',bell:'التذكيرات',help:'مساعدة'};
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
 }else main.innerHTML=({home,plan,journey,selectFocus,observe,practicePage,reflection,celebrate:celebration,bell:reminders,week:session,saved:()=>'<h1>نصايح محفوظة</h1>'+(state.saved.map(tip).join('')||'<p>اضغط علامة الحفظ على نصيحة النهارده عشان ترجع لها هنا.</p>')})[page]();
 parentStatus();
 if(scroll)window.scrollTo(0,0);
}
function go(p){clearTimeout(toastTimer);$('#toast').textContent='';page=p;render()}
function back(){
 if(page==='observe'){
  if(draft.index){draft.index--;render();return}
  if(!track.topics.length){go('selectFocus');return}
  go(draft.target==='week'?'home':'journey');return;
 }
 if(page==='selectFocus'){go(draft.target==='week'?'home':'journey');return}
 if(page==='practicePage'){go(quizReturn?'journey':'week');return}
 if(page==='reflection'){go(reflectionReturn?'journey':'celebrate');return}
 if(page==='home'||(page==='profile'&&needsName())){android?.finishApp();return}go(page==='week'?'plan':'home')}
function resumed(){if(page==='home')render(false);else if(page==='bell'&&cfg().allowed&&$('[data-go="permission"]'))$('[data-go="permission"]').remove()}
function notificationOpen(type){if(page==='profile'&&needsName())return;if(type==='weekly'&&current()>=0){openWeek(current())}else go('bell')}
document.addEventListener('click',e=>{
 const el=e.target.closest('button[data-go]');if(!el)return;
 const [cmd,value]=el.dataset.go.split(':'),i=Number(value);
 switch(cmd){
 case 'skip':localStorage.setItem('parent.prompted','1');go('home');break;
 case 'removeName':if(confirm('تمسح اسمك من الجهاز ومن سجل الأهل؟'))storeName('');break;
 case 'week':openWeek(i);break;
 case 'monitor':beginCheck('journey');break;
 case 'editLog':beginCheck('journey',i);break;
 case 'editEnd':week=i;reflectionReturn=true;go('reflection');break;
 case 'topic':{
   const a=draft.topics;
   if(a.includes(i))a.splice(a.indexOf(i),1);
   else if(a.length<2)a.push(i);
   else {say('اختار حاجتين بس. اضغط تاني على أي اختيار عشان تشيله.');break}
   render(false);break;
 }
 case 'take':if(draft.topics.length)go('observe');break;
 case 'freq':
   draft.answers[draft.index]=i;
   if(draft.index+1===draft.topics.length)finishObservation();
   else {draft.index++;render()}
   break;
 case 'cancelCheck':go(draft.target);break;
 case 'standalone':startQuiz(i,true);break;
 case 'respond':
   answer=i;
   if(!track.skills.includes(week)){track.skills.push(week);persist()}
   render();break;
 case 'leaveQuiz':leaveQuiz();break;
 case 'reflect':rememberReflection(i);break;
 case 'skipReflection':go(reflectionReturn?'journey':'celebrate');break;
 case 'clearChild':
   if(confirm('تمسح كل متابعات الطفل وملاحظات المشاركة من الموبايل؟ القعدات ومهاراتك هتفضل محفوظة.')){
    track.topics=[];track.logs=[];track.closing=[];draft=null;persist();render();
   }
   break;

 case 'back':back();break;
 case 'cat':cat=cats[i];render(false);$('.chip.on').scrollIntoView({block:'nearest',inline:'center'});break;
 case 'filter':filterDone=!filterDone;render(false);break;
 case 'save':toggle(state.saved,i);render(false);say(state.saved.includes(i)?'اتحفظت في نصايحك':'اتشالت من المحفوظات');break;
 case 'branch':state.positions[week]=Math.ceil(weeks[week].dialog.length/2)+1;save();render();break;
 case 'previous':case 'forward':
 if(cmd==='forward'&&!state.positions[week]&&!state.done.includes(week)){startQuiz(week,false);break}
 state.positions[week]=(state.positions[week]||0)+(cmd==='previous'?-1:1);save();render();break;
 case 'complete':completeWeek();break;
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
