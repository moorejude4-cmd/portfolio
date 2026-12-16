"""Real controls with a temporary in-memory state observer. Keep external requests blocked."""
import os,json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage'])
 pg=b.new_page(viewport={'width':490,'height':324})
 pg.on('pageerror',lambda e:print('ERROR',e))
 pg.on('console',lambda m:print(m.type,m.text[:160]) if m.type in ('warning','error') and 'GL Driver' not in m.text else None)
 pg.add_init_script("""Object.defineProperty(navigator,'gpu',{value:undefined});
 const Audio=window.AudioContext;window.AudioContext=class extends Audio {constructor(...args){super(...args);window.ac=this;}}""")
 def route(r):
    if not r.request.url.startswith('http://127.0.0.1:8123/'):return r.abort()
    if not r.request.url.endswith('/game.js'):return r.continue_()
    resp=r.fetch()
    s=resp.text().replace('  function frame(now){',"""  window.track=[]; window.readState=()=>({x:player.x,y:player.y,z:player.z,active,weather:options.weather,sound:options.sound,ac:window.ac?.state,dpr:renderer.getPixelRatio(),panel:panel.open});
  function frame(now){track.push([now,player.x,player.y,player.z,active,renderer.getPixelRatio()]);""")
    r.fulfill(response=resp,body=s)
 pg.route('**/*',route)
 pg.goto('http://127.0.0.1:8123/?renderer=webgpu&quality=low',wait_until='commit')
 pg.wait_for_url('**/*renderer=webgl*',timeout=90000)
 pg.wait_for_function("()=>window.track?.length>=2",timeout=180000)
 def state():
    s=pg.evaluate('readState()');print(s,flush=True);return s
 start=state()
 pg.locator('#tune').click(timeout=60000)
 pg.locator('select[name=weather]').select_option('passing')
 pg.locator('button[name=apply]').click()
 assert state()['weather']=='passing'
 pg.locator('#start').click()
 pg.wait_for_function('()=>readState().active')
 pg.keyboard.down('Shift');pg.keyboard.down('w');pg.keyboard.press('Space')
 pg.wait_for_function('()=>track.filter(s=>s[4]).length>=6',timeout=90000)
 pg.keyboard.up('w');pg.keyboard.up('Shift')
 pg.keyboard.press('m');pg.keyboard.press('r')
 moved=state();assert moved['x']!=start['x'] and moved['sound']==False and moved['weather']=='rain'
 pg.set_viewport_size({'width':610,'height':360})
 pg.wait_for_function('()=>track.filter(s=>s[4]).length>=28',timeout=150000)
 settled=state()
 traces=pg.evaluate('track')
 print('peak jump above start',max(row[2] for row in traces)-start['y'],'m, observed frames',len(traces))
 assert max(row[2] for row in traces)>start['y']+.1
 print('adaptive resolution',settled['dpr'])
 print('frame intervals (ms)',[round(b[0]-a[0],1) for a,b in zip(traces,traces[1:]) if a[4] and b[4]])
 pg.keyboard.press('g');assert state()['panel']
 pg.locator('button[data-close]').click()
 print('PASS')
 b.close()
