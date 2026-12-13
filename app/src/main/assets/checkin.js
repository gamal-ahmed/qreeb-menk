'use strict';
// The IDs align with the existing v1 topic order, for upgrade compatibility.
// Each entry supplies an everyday example, a conversation starter and a related session.
const areas=[
 ['صعب نبدأ كلام','ممكن تحكي لي عن يومك، أو نتمشّى شوية من غير كلام. إيه أريح لك؟',0,'chat'],
 ['بنتخانق','عايز أسمعك للآخر. لو صوتي علي، هاخد دقيقة وأرجع أسمعك.',1,'chat'],
 ['باين عليه توتر','حسّيت إن فيه حاجة شاغلاك. تحب أسمعك من غير ما أديك حلول؟',12,'heart'],
 ['باين عليه حزن','أنا معاك حتى لو مش لاقي كلام. تحب نقعد جنب بعض شوية؟',12,'heart'],
 ['بعيد عن اللي بيحبه','وحشني وقتنا سوا. تحب نعمل حاجة بتحبها، حتى لو خمس دقايق؟',12,'sun'],
 ['النوم صعب','إيه اللي بيصعّب عليك النوم؟ في حاجة أقدر أساعد فيها؟',2,'moon'],
 ['صعب يركّز في دراسته','نختار حاجة صغيرة نبدأ بيها؟ قول لي تحب أساعدك إزاي.',4,'book'],
 ['خلاف على الموبايل','إيه رأيك نختار وقت نسيب فيه موبايلاتنا إحنا الاتنين؟',2,'phone'],
 ['عايزين وقت حلو سوا','إيه أكتر حاجة استمتعت بيها معايا وعايز نكررها؟',0,'sun']
];
const durationLabels=['أقل من أسبوع','من أسبوع لأقل من أسبوعين','أسبوعين أو أكتر','مش متأكد'];
const effectLabels=['قدر يكمّل يومه كالمعتاد','بعض الحاجات بقت أصعب','في حاجات مهمة ماقدرش يعملها','مش متأكد'];
const effectShort=['اليوم ماشي كالمعتاد','صعوبة في بعض الحاجات','تعطّل حاجات مهمة','مش متأكد'];
const attemptLabels=['جرّبتها','جرّبت جزء منها','لسّه ما جاتش فرصة'];
const goalLabels=['أسمع من غير مقاطعة','نقضي ٥ دقايق سوا'];
const urgentLink=()=>btn(icon('help')+' محتاج مساعدة حالًا','help','ghost needHelp');
const detailMode=()=>['observe','selectFocus','recap'].includes(page);
function newCheck(target,editing=-1){
 const old=track.logs[editing],last=track.logs[track.logs.length-1];
 const previous=old?track.logs[editing-1]:last;
 draft={target,editing,at:old?.at??Date.now(),topics:track.topics.slice(),index:0,
   answers:old?old.answers.slice():[],duration:old?.duration,effect:old?.effect,
   effort:old?.effort,previousGoal:old?old.previousGoal:previous?.goal,goal:old?.goal,
   askDuration:old?editing===0||old.duration!==undefined:!track.logs.some(r=>r.duration!==undefined)};
 go(draft.topics.length?'observe':'selectFocus');
}
function homeCheck(){
 const last=track.logs[track.logs.length-1];
 if(!last)return `<section class="checkStart"><span class="pill">للأهل · سن ١٣–١٨</span>
 <h2>إيه اللي اتغيّر على ابنك أو بنتك؟</h2>
 <p>اختار اللي لاحظته، وخد فكرة تبدأ بيها الكلام.</p>
 ${btn('ابدأ المتابعة الأولى','startAssessment')}</section>`;
 return row('متابعتنا سوا',last.goal!==undefined?'خطوتي · '+goalLabels[last.goal]:'آخر متابعة · '+dayLabel(last.at),'journey',icon('heart'));
}
function focusScreen(){
 const count=draft.topics.length;
 return `<div class="row"><span class="pill">متابعة للسن من ١٣ لـ ١٨</span>${urgentLink()}</div>
 <h1>إيه اللي لاحظته؟</h1>
 <p>فكّر في ابنك أو بنتك. اختار أهم حاجة مقلقاك الأول، وممكن تضيف حاجة تانية لنفس الطفل.</p>
 <div class="focus-grid">${areas.map(([name,,,symbol],i)=>{
   const selected=draft.topics.includes(i);
   return `<button class="pick" aria-pressed="${selected}" data-go="topic:${i}">${icon(selected?'yes':symbol)}<span>${name}</span></button>`
 }).join('')}</div>
 <div class="selection" aria-live="polite">${count===2?'اخترت حاجتين. اضغط على أي واحدة عشان تشيلها.':count===1?'حاجة واحدة كفاية، وممكن تضيف كمان واحدة.':'لو مفيش حاجة مقلقاك، اختار «وقت حلو سوا».'}</div>
 <button class="primary" data-go="take" ${count?'':'disabled'}>كمّل</button>
 ${btn('تخطّي دلوقتي','cancelCheck','ghost')}
 <small>دي متابعة لملاحظاتك، مش تشخيص. من غير اسم للطفل.</small>${privacy}`;
}
function checkSteps(){
 const steps=draft.topics.map((topic,i)=>({
   key:'freq',col:i,title:'في كام يوم '+focusAreas[topic][1]+'؟',tag:focusAreas[topic][0],
   hint:'اختار أقرب إجابة، حتى لو مش فاكر بالظبط.',labels:frequency,selected:draft.answers[i]
 }));
 const hasConcern=draft.topics.some(t=>t!==8);
 if(hasConcern&&draft.askDuration)steps.push({key:'duration',title:'بقالك قد إيه ملاحظ ده؟',
   tag:focusAreas[leadTopic(draft,draft.topics)][0],hint:'مش لازم تفتكر التاريخ بالظبط.',
   labels:durationLabels,selected:draft.duration});
 if(hasConcern)steps.push({key:'effect',title:'ده أثّر على يومه قد إيه؟',
   tag:focusAreas[leadTopic(draft,draft.topics)][0],hint:'فكّر في البيت أو المدرسة أو وقته مع صحابه.',
   labels:effectLabels,selected:draft.effect});
 if(Number.isInteger(draft.previousGoal))steps.push({key:'effort',title:'لحقت تجرّب خطوتك؟',
   tag:'خطوتي كولي أمر',hint:'كنت ناوي '+goalLabels[draft.previousGoal]+'. حتى المحاولة الصغيرة بتفرق.',
   labels:attemptLabels,selected:draft.effort});
 return steps;
}
function questionScreen(){
 const steps=checkSteps(),q=steps[draft.index],n=draft.index+1;
 const date=new Date(draft.at);date.setDate(date.getDate()-6);
 const period=dayLabel(date.getTime())+' – '+dayLabel(draft.at);
 return `<div class="row"><b>سؤال ${digits(n)} من ${digits(steps.length)}</b>${urgentLink()}</div>
 <div class="checkSteps" aria-hidden="true">${steps.map((_,j)=>'<i class="'+(j<draft.index?'filled':j===draft.index?'here':'')+'"></i>').join('')}</div>
 <div class="card question"><span class="pill">${q.tag}</span>
 <h1>${q.title}</h1><p class="muted">${q.hint}</p>
 ${['freq','effect'].includes(q.key)?'<small>آخر ٧ أيام · '+period+'</small>':''}
 ${q.labels.map((label,i)=>`<button class="pick" data-go="${q.key}:${i}" aria-pressed="${q.selected===i}">${q.key==='freq'&&i<4?'<span class="days" aria-hidden="true">'+[0,1,2].map(j=>'<i class="'+(j<i?'paint':'')+'"></i>').join('')+'</span>':''}<span>${label}</span>${q.selected===i?icon('yes'):''}</button>`).join('')}
 </div>
 ${btn('تخطّي المتابعة','cancelCheck','ghost')}${privacy}`;
}
function chooseAnswer(key,i){
 const steps=checkSteps(),q=steps[draft.index];
 if(key!==q.key||!q.labels[i])return;
 if(key==='freq')draft.answers[q.col]=i;
 else draft[key]=i;
 if(draft.correcting){draft.correcting=false;go('recap')}
 else if(draft.index+1<steps.length){draft.index++;render()}
 else go('recap');
}
function noteFor(rec,topics){
 if(rec.effect===2||rec.duration===2||rec.effect===1){
   return '<section class="care"><h2>خد خطوة دعم كمان</h2><p>لو التغيير مستمر أو مأثّر على يومه، اتكلم مع طبيب أو أخصائي نفسي للمراهقين. مش لازم تستنى المتابعة الجاية.</p>'+btn('طرق طلب المساعدة','help','soft')+'</section>';
 }
 if(rec.effect===3||rec.duration===3||rec.answers.includes(4))
   return '<p class="guidance">عادي لو مش متأكد. اسأل بهدوء عن وجهة نظره من غير ما تضغط عليه.</p>';
 if(topics.some(t=>t!==8))return '<p class="muted">لو التغيير استمر أو عطّل يومه، تواصل مع مختص.</p>';
 return '';
}
function recordRows(r,topics,editing=false){
 const parts=topics.map((id,i)=>[focusAreas[id][0],frequency[r.answers[i]]]);
 if(r.duration!==undefined)parts.push(['من إمتى · '+focusAreas[leadTopic(r,topics)][0],durationLabels[r.duration]]);
 if(r.effect!==undefined)parts.push(['تأثير '+focusAreas[leadTopic(r,topics)][0]+' على اليوم',effectShort[r.effect]]);
 if(r.effort!==undefined)parts.push([goalLabels[r.previousGoal],attemptLabels[r.effort]]);
 return parts.map(([label,v],i)=>editing?
  `<button data-go="fix:${i}" class="answerRow"><span>${label}<b>${v}</b></span><span>تعديل</span></button>`:
  `<div class="measurement"><small>${label}</small><b>${v}</b></div>`).join('');
}
function leadTopic(r,topics){
 const i=topics.findIndex(t=>t!==8);
 return i<0?topics[0]:topics[i];
}
function recap(){
 const topic=leadTopic(draft,draft.topics);
 const past=draft.editing>=0&&draft.editing<track.logs.length-1;
 const title=draft.editing>=0?'راجع ملاحظتك':draft.effort===0?'جرّبت خطوتك ورجعت تتابع':draft.effort===1?'بدأت بخطوة صغيرة':draft.effort===2?'لسّه قدّامك فرصة':track.logs.length?'شكرًا إنك متابع':'كده عندك نقطة بداية';
 return `<div class="row"><span class="pill">آخر خطوة</span>${urgentLink()}</div>
 <h1>${title}</h1>
 ${noteFor(draft,draft.topics)}
 ${past?'':`<section class="card starter"><b>${icon('chat')} جرّب تبدأ بالكلام ده</b><p>«${areas[topic][1]}»</p><small>اسأله إذا كان الوقت مناسب. سيب له فرصة يقول رأيه أو يأجّل الكلام.</small></section>
 <h2>اختار خطوة لنفسك لو حابب</h2>
 <div class="goals">${goalLabels.map((label,i)=>`<button class="pick" data-go="goal:${i}" aria-pressed="${draft.goal===i}">${icon(draft.goal===i?'yes':i?'sun':'chat')}${label}</button>`).join('')}</div>`}
 ${btn(draft.target==='week'?'احفظ وابدأ القعدة':'احفظ المتابعة','record')}
 <details><summary>راجع إجاباتك أو عدّلها</summary>${recordRows(draft,draft.topics,true)}</details>
 ${btn('خروج من غير حفظ','cancelCheck','ghost')}${privacy}`;
}
function saveCheck(){
 const old=track.logs[draft.editing];
 const rec={at:draft.at,week:old?old.week:draft.target==='week'?week:null,
     answers:draft.answers.slice(),duration:draft.duration,effect:draft.effect,previousGoal:draft.previousGoal,
     effort:draft.effort,goal:draft.goal};
 if(old)track.logs[draft.editing]=rec;
 else track.logs.push(rec);
 track.topics=draft.topics.slice();
 const dest=draft.target==='week'?'week':'journey';
 persist();draft=null;go(dest);say('اتحفظت ملاحظتك على الموبايل');
}
function goalSummary(){
 const logs=track.logs,last=logs[logs.length-1];
 if(!last)return '';
 const topic=leadTopic(last,track.topics);
 const practiced=logs.filter(r=>r.effort===0||r.effort===1).length;
 const next=new Date(last.at);next.setDate(next.getDate()+7);
 const related=areas[topic][2];
 return `<section class="card actionPlan"><div class="row"><span class="pill">${icon('yes')} متابعة محفوظة</span><small>${dayLabel(last.at)}</small></div>
 <h2>${last.goal!==undefined?goalLabels[last.goal]:'فكرة للأسبوع ده'}</h2>
 <p>«${areas[topic][1]}»</p>
 ${practiced?'<small>مرات جرّبت فيها خطوتك · '+digits(practiced)+'</small>':''}
 <small>المتابعة المقترحة · ${dayLabel(next.getTime())}</small>
 ${row(weeks[related].title,'قعدة مقترحة ليكم','week:'+related,icon('chat'))}</section>${noteFor(last,track.topics)}`;
}
function impactSummary(){
 const records=track.logs.filter(r=>Number.isInteger(r.effect));
 if(!records.length)return '';
 const first=records[0],last=records[records.length-1];
 return `<article class="card"><h2>تأثير ${focusAreas[leadTopic(last,track.topics)][0]} على يومه</h2>
 ${first!==last?'<small>أول إجابة · '+dayLabel(first.at)+'</small><b>'+effectShort[first.effect]+'</b>':''}
 <small>آخر إجابة · ${dayLabel(last.at)}</small><b>${effectShort[last.effect]}</b>
 ${last.duration!==undefined?'<p>من إمتى · '+durationLabels[last.duration]+'</p>':''}
 </article>`;
}
