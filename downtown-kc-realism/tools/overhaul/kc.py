# Game harness: serves a build, exposes internals, steps frames by hand.
import sys,time,base64,subprocess,os,json
from playwright.sync_api import sync_playwright
A='  let previous=performance.now(),acc=0;const fixed=1/90;'
HOOK=A+"\n  window.__snap=true;window.__d={T,player,renderer,scene,localCity,camera,sun,look:lighting,go(y,p){yaw=y;pitch=p;first=true;},put(x,z){player.x=x;player.z=z;},where(){return [player.x,player.y,player.z]},free:null};"
CAM="avatar.update(player"
class Game:
    def __init__(s,d='game',mode='webgpu',q='',size=(1280,720),phone=False,quality='high',tm='day',log=True):
        port=8200+os.getpid()%700+int(time.time())%50;s.t0=time.time()
        src=open(d+'/game.js').read();assert A in src and CAM in src
        src=src.replace(A,HOOK).replace(CAM,"if(window.__d.free){camera.position.set(...__d.free[0]);camera.lookAt(...__d.free[1]);if(__d.free[2]&&camera.fov!==__d.free[2]){camera.fov=__d.free[2];camera.updateProjectionMatrix();}}"+CAM,1)
        s.srv=subprocess.Popen(['python3','-m','http.server',str(port),'--directory',d],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.6)
        args=['--no-sandbox','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-angle=swiftshader']+(['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader'] if mode=='webgpu' else [])
        s.p=sync_playwright().start();ex='/usr/bin/google-chrome';s.b=s.p.chromium.launch(**({'executable_path':ex} if os.path.exists(ex) else {}),headless=True,args=args)
        c=s.b.new_context(viewport={'width':size[0],'height':size[1]},**({'device_scale_factor':1.5,'has_touch':True,'is_mobile':True} if phone else {}));s.pg=pg=c.new_page();pg.set_default_timeout(400000);s.errors=[];s.reqs=[]
        pg.route('**/game.js',lambda r:r.fulfill(body=src,content_type='text/javascript'))
        def e(k,t):
            if t not in s.errors:
                s.errors.append(t)
                if log:print(k,t[:400],flush=True)
        pg.on('pageerror',lambda x:e('PAGEERR',str(x)));pg.on('console',lambda m:e(m.type,m.text) if m.type=='error' or 'rror' in m.text else None);pg.on('response',lambda r:s.reqs.append((r.status,r.url.split('/',3)[-1])))
        pg.add_init_script("""const R=window.requestAnimationFrame.bind(window);let q=[];window.requestAnimationFrame=f=>window.__d?(q.push(f),0):R(f);window.__step=()=>{const a=q;q=[];for(const f of a)f(performance.now());};""")
        pg.goto(f'http://localhost:{port}/index.html?renderer={mode}&quality={quality}&time={tm}&far=built&sound=off&adaptive=off&pack=off{q}',wait_until='domcontentloaded')
        pg.wait_for_function('window.__d&&document.querySelector("#start").disabled===false',polling=500);s.load=time.time()-s.t0
        if log:print('ready',round(s.load,1),flush=True)
    def grab(s,f):
        d=s.pg.evaluate('async()=>{const c=document.querySelector("#view");__step();const o=new OffscreenCanvas(c.width,c.height);o.getContext("2d").drawImage(c,0,0);const u=new Uint8Array(await (await o.convertToBlob()).arrayBuffer());let t="";for(let i=0;i<u.length;i+=9000)t+=String.fromCharCode(...u.subarray(i,i+9000));return btoa(t)}')
        open(f,'wb').write(base64.b64decode(d))
    def shot(s,f,yaw=None,pitch=.02,pos=None,free=None,n=3):
        if pos:s.pg.evaluate(f'__d.put({pos[0]},{pos[1]})')
        s.pg.evaluate('f=>{__d.free=f}',free)
        if yaw is not None:s.pg.evaluate(f'__d.go({yaw},{pitch})')
        for _ in range(n):s.pg.evaluate('__step()');s.pg.wait_for_timeout(120)
        s.grab(f)
    def close(s):
        try:s.b.close();s.p.stop()
        finally:s.srv.kill()
