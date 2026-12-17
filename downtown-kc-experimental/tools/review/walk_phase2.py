"""Record a continuous Shift+W walk with the unmodified third-person camera. Localhost only."""
import os,sys,base64,json,pathlib
from playwright.sync_api import sync_playwright
dest=pathlib.Path(sys.argv[1]);dest.mkdir(exist_ok=True,parents=True)
query=sys.argv[2];gpu='webgpu' in query
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage','--enable-features=Vulkan']+(['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--use-vulkan=swiftshader','--disable-vulkan-surface'] if gpu else []))
 pg=b.new_page(viewport={'width':640,'height':360})
 pg.on('pageerror',lambda e:print('ERROR',e,flush=True))
 pg.on('console',lambda m:print(m.type,m.text[:420],flush=True) if m.type in ('error','warning') and 'GL Driver' not in m.text else None)
 def route(r):
    if not r.request.url.startswith('http://127.0.0.1:8123/'):return r.abort()
    if not r.request.url.endswith('/game.js'):return r.continue_()
    resp=r.fetch()
    s=resp.text().replace('  function frame(now){','  window.take=[];window.ready=true;function frame(now){').replace('    requestAnimationFrame(frame);','''    if(active&&keys.has("KeyW")&&take.length<24)take.push({p:[player.x,player.y,player.z],cam:camera.position.toArray(),t:now,backend:renderer.isWebGPURenderer?'webgpu':'webgl',png:canvas.toDataURL('image/jpeg',.93)});
    requestAnimationFrame(frame);''')
    r.fulfill(response=resp,body=s)
 pg.route('**/*',route)
 pg.goto('http://127.0.0.1:8123/?adaptive=off&'+query,wait_until='commit')
 pg.wait_for_function('()=>window.ready',timeout=180000)
 if gpu:pg.evaluate("document.querySelector('#start').click()")
 else:pg.locator("#start").click(timeout=90000)
 pg.keyboard.down('Shift');pg.keyboard.down('w')
 pg.wait_for_function('()=>window.take?.length>=24',timeout=240000)
 pg.keyboard.up('w');pg.keyboard.up('Shift')
 frames=pg.evaluate('take')
 for i,f in enumerate(frames):
    (dest/('%02d.jpg'%i)).write_bytes(base64.b64decode(f.pop('png').split(',')[1]))
 (dest/'walk.json').write_text(json.dumps(frames,indent=2))
 print(frames[0],frames[-1]);assert frames[0]['p'][0]!=frames[-1]['p'][0]
 assert frames[0]['backend']==('webgpu' if gpu else 'webgl')
 b.close()
