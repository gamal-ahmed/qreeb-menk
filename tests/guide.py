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
 pg.set_default_timeout(1600)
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
 click('week:0');pg.locator('[data-check]').first.click();click('forward')
 pg.screenshot(path='talk.png')
 pg.reload();click('week:0');assert pg.locator('.bubble').count()==2
 click('previous');assert pg.locator('[data-check]').first.is_checked()
 click('home'); click('plan'); pg.locator('[type=search]').fill('الثقة');assert 0<pg.locator('#list button').count()<16
 pg.locator('[type=search]').fill('')
 for i in range(16):
  click('plan');click('week:'+str(i));click('forward')
  while pg.locator('.bubble').count():click('forward')
  pg.locator('summary').first.click();click('forward');click('complete')
 assert 'كمّلتوا' in pg.locator('h1').inner_text()
 click('intro');assert pg.locator('[data-check]').count()==6
 click('help');assert pg.locator('[href]').count()>=9
 for w in [320,390,550]:
  pg.set_viewport_size({'width':w,'height':780})
  for route in ['home','plan','bell','help','saved']:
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
 assert not errors
