from playwright.sync_api import sync_playwright
import pathlib, json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__("os").environ.get("CHROMIUM"),args=['--no-sandbox'])
 pg=b.new_page(viewport={'width':390,'height':844},locale='ar-EG')
 errors=[]
 pg.on('pageerror',lambda e: errors.append(str(e)))
 pg.add_init_script("""window.ParentApp={
   settings:()=>JSON.stringify({daily:true,weekly:false,remote:true,time:'17:15',day:4,allowed:true,inbox:[{at:Date.now(),title:'tip',text:'<img src=x>'}]}),
 configure:(...args)=>window.received=args, test:()=>window.testTapped=true,
   parentName:()=>localStorage.fakeName||'',
   parentPending:()=>localStorage.fakePending==='1',
   saveParent:name=>{localStorage.fakeName=name;localStorage.fakePending='1';return true}
 }""")
 pg.goto(pathlib.Path('app/src/main/assets/index.html').resolve().as_uri())
 pg.wait_for_function('document.fonts.status==="loaded"')
 pg.screenshot(path='phone.png')
 print(pg.locator('body').inner_text()[:260],errors)
 pg.set_default_timeout(4500)
 def click(c):pg.locator('button[data-go="'+c+'"]').first.click()
 assert pg.locator('input').count()==1
 pg.locator('#parent-name').fill('123')
 pg.locator('form button').click()
 assert pg.locator('#name-error').inner_text()
 pg.locator('#parent-name').fill('سارة')
 pg.locator('form button').click()
 assert 'سارة' in pg.locator('.greeting').inner_text()
 assert pg.locator('#parent-status').inner_text()
 pg.reload()
 assert pg.locator('#parent-form').count()==0
 click('profile')
 pg.locator('#parent-name').fill('أحمد جمال')
 pg.locator('form button').click()
 assert 'أحمد جمال' in pg.locator('.greeting').inner_text()
 click('profile')
 pg.once('dialog',lambda dialog:dialog.accept())
 click('removeName')
 assert pg.evaluate('localStorage.fakeName')==''
 pg.evaluate('localStorage.clear()')
 pg.reload();click('skip');pg.reload()
 assert pg.locator('#parent-form').count()==0
 click('week:0');click('cancelCheck');pg.locator('#prepare summary').click();pg.locator('[data-check]').first.click();click('forward')
 click('leaveQuiz')
 pg.screenshot(path='talk.png')
 pg.reload();click('week:0');assert pg.locator('.bubble').count()==2
 click('previous');assert pg.locator('[data-check]').first.is_checked()
 click('home'); click('plan'); pg.locator('[type=search]').fill('الثقة');assert 0<pg.locator('#list button').count()<16
 pg.locator('[type=search]').fill('')
 for i in range(16):
  click('plan');click('week:'+str(i))
  if not i:
   pg.screenshot(path='focus.png')
   click('topic:0');click('topic:2');click('topic:1')
   assert pg.locator('[aria-pressed=true]').count()==2
   click('take');pg.screenshot(path='observe.png')
  click('freq:'+str(3-i%4));click('freq:4')
  if not i: click('duration:1')
  click('effect:0')
  if i: click('effort:0')
  click('goal:0')
  if not i:pg.screenshot(path='recap.png')
  click('record')
  click('forward')
  assert pg.locator('[data-go^="respond:"]').count()==2
  click('respond:'+str(i%2))
  if not i:pg.screenshot(path='quiz.png')
  assert pg.locator('.best').count()==1
  click('leaveQuiz')

  while pg.locator('.bubble').count():click('forward')
  pg.locator('summary').first.click();click('forward');click('complete')
  click('reflect:'+str(i%4))
  if not i:pg.screenshot(path='celebrate.png')
  click('home')
 assert 'كمّلتوا' in pg.locator('h1').inner_text()
 assert pg.evaluate('track.skills.length===16 && track.logs.length===16 && track.closing.length===16')
 click('journey')
 assert 'متداخلتين' in pg.locator('.insight').first.inner_text()
 assert 'مش متأكد' in pg.locator('.insight').last.inner_text()
 pg.evaluate("track.logs[0].at-=86400000*7;persist()")
 pg.reload(); click('journey')
 assert 'أيام أقل' in pg.locator('.insight').first.inner_text()
 pg.screenshot(path='journey.png')
 pg.evaluate('track.logs[0].answers[0]=0;track.logs[15].answers[0]=2;render()')
 assert 'أيام أكتر' in pg.locator('.insight').first.inner_text()
 pg.evaluate('track.logs[15].answers[0]=0;render()')
 assert 'نفس عدد' in pg.locator('.insight').first.inner_text()
 click('home');click('intro');assert pg.locator('[data-check]').count()==6
 click('help');assert pg.locator('[href]').count()>=9
 for w in [320,390,550]:
  pg.set_viewport_size({'width':w,'height':780})
  for route in ['home','plan','journey','bell','help','saved']:
   click(route);assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,route)
 print('all sessions, resume, support, search, layouts',errors)
 pg.reload(); click('bell')
 assert pg.locator('article img').count()==0
 pg.locator('[name=weekly]').click()
 pg.locator('form button').click()
 assert pg.evaluate('received')==[True,True,True,'17:15',4]
 click('test');assert pg.evaluate('testTapped')
 pg.evaluate("notificationOpen('weekly')")
 assert pg.locator('form').count()==1
 pg.evaluate('go("home")')
 pg.locator('.tip button').click()
 click('saved')
 assert pg.locator('.tip').count()==1
 click('journey')
 pg.locator('details summary').first.click();click('standalone:0');click('respond:1');click('leaveQuiz')
 assert pg.evaluate('track.skills.length===16')
 click('editLog:15');click('freq:1');click('freq:2');click('effect:1');click('effort:1');click('record')
 assert pg.evaluate('track.logs.length===16&&track.logs[15].answers[0]===1')
 pg.once('dialog',lambda d:d.accept());click('clearChild')
 assert pg.evaluate('!track.logs.length&&!track.closing.length&&track.skills.length===16&&state.done.length===16')
 click('monitor');click('topic:8');click('take');click('freq:0');click('record')
 pg.evaluate('track.logs[0].at-=8*86400000;render()')
 click('monitor');click('freq:3');click('record')
 assert 'أيام أكتر' in pg.locator('.insight').inner_text()
 pg.reload();click('journey');assert pg.evaluate('track.logs.length===2')
 assert not errors
 print('Quiz retries, updating, deleting child observations and positive trend passed')

 requests=[]
 pg.on('request',lambda req: requests.append(req.url) if req.url.startswith('http') else None)
 pg.evaluate("localStorage.clear();localStorage.setItem('parent.prompted','1')")
 pg.reload()
 def layout():
  assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),pg.locator("body").inner_text()
  assert pg.evaluate("Array.from(document.querySelectorAll('button')).filter(e=>e.offsetHeight).every(e=>e.offsetHeight>=48)")
 for w in (320,390,550):
  pg.set_viewport_size({'width':w,'height':730})
  pg.evaluate("document.documentElement.style.fontSize='125%'")
  click('startAssessment');layout();click('topic:3');click('take');layout()
  click('freq:1');layout();click('duration:2');layout();click('effect:2');layout()
  assert pg.locator('.care').count()==1
  click('help');assert pg.locator('main [href="tel:123"]').count()==1
  click('back');assert pg.evaluate('page==="recap" && draft.effect===2')
  click('cancelCheck');assert pg.evaluate("!track.logs.length && !localStorage.getItem(trackerKey)")
 pg.set_viewport_size({'width':390,'height':844})
 pg.reload()
 pg.screenshot(path='home-check.png')
 click('startAssessment');click('topic:5');click('take')
 click('freq:2');click('back');assert pg.locator('[data-go="freq:2"]').get_attribute('aria-pressed')=='true'
 click('freq:3');click('duration:3');click('effect:2')
 pg.locator('summary').first.click();click('fix:1');click('duration:1')
 assert pg.evaluate("page==='recap' && draft.duration===1 && draft.effect===2")
 click('goal:1');click('record')
 assert pg.evaluate('track.logs.length===1 && track.logs[0].goal===1')
 click('week:2');assert pg.evaluate('page==="week"')
 pg.evaluate("track.logs[0].at-=8*86400000;persist()")
 pg.reload();click('journey');click('monitor');click('freq:4');click('effect:3');click('effort:2')
 assert 'فرصة' in pg.locator('h1').inner_text()
 click('record')
 assert pg.evaluate('track.logs[1].previousGoal===1 && track.logs[1].effort===2')
 assert 'مش متأكد' in pg.locator('.insight').inner_text()
 pg.evaluate("track={topics:[6],logs:[{at:Date.now()-86400000*10,week:4,answers:[2]}],closing:[],skills:[4]};persist()")
 pg.reload();click('journey');click('monitor');click('freq:1');click('duration:0');click('effect:0');click('record')
 assert pg.evaluate('track.logs.length===2 && track.logs[0].answers[0]===2 && track.skills[0]===4')
 assert not requests,requests
 assert not errors,errors
 print('Small screens, larger type, urgent help and return, cancellation, corrections, goal follow-up, offline observations and v1.1 history passed')
