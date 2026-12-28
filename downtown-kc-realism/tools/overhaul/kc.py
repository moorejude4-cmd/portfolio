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
        if mode=='webgpu':op=open(d+'/options.js').read();assert 'location.replace(url)' in op;pg.route('**/options.js',lambda r:r.fulfill(body=op.replace('location.replace(url)',"console.error('WOULD RESTART',error?.stack||error?.message||error?.reason||String(error))"),content_type='text/javascript'))
        def e(k,t):
            if t not in s.errors:
                s.errors.append(t)
                if log:print(k,t[:400],flush=True)
        pg.on('pageerror',lambda x:e('PAGEERR',str(x)));pg.on('console',lambda m:e(m.type,m.text) if m.type=='error' or 'rror' in m.text or 'prepar' in m.text else None);pg.on('response',lambda r:s.reqs.append((r.status,r.url.split('/',3)[-1])))
        pg.add_init_script("""const R=window.requestAnimationFrame.bind(window);let q=[];window.requestAnimationFrame=f=>window.__d?(q.push(f),0):R(f);window.__step=()=>{const a=q;q=[];for(const f of a)f(performance.now());};""")
        if mode=='webgpu':pg.add_init_script("""// this machine has no presentable WebGPU surface: the game draws into an ordinary texture that is read back
          const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){if(k!=='webgpu')return get.call(this,k,...a);if(this.__ctx)return this.__ctx;const cv=this;let c=null,t=null;
            return this.__ctx={canvas:cv,configure(x){c=x;t=null;window.__gpuDevice=x.device;const dv=x.device;if(!dv.__w){dv.__w=1;const o=dv.createBindGroupLayout.bind(dv);dv.createBindGroupLayout=q=>{const n=q.entries.filter(e=>e.texture&&(e.visibility&2)).length;window.__maxTex=Math.max(window.__maxTex||0,n);(window.__tex??={})[n]=(window.__tex[n]||0)+1;if(n>16)console.error('TEXTURES '+n);return o(q);};}},unconfigure(){c=null},getConfiguration(){return c},getCurrentTexture(){if(!t||t.width!==cv.width||t.height!==cv.height){t=c.device.createTexture({size:[cv.width,cv.height],format:c.format,usage:(c.usage||16)|16|1|4});t.f=c.format;}cv.__tex=t;return t;}};};
          window.__read=async()=>{const cv=document.querySelector('#view'),t=cv.__tex,d=window.__gpuDevice,w=t.width,h=t.height,r=Math.ceil(w*4/256)*256,b=d.createBuffer({size:r*h,usage:9}),e=d.createCommandEncoder();e.copyTextureToBuffer({texture:t},{buffer:b,bytesPerRow:r},[w,h]);d.queue.submit([e.finish()]);await b.mapAsync(1);const s=new Uint8Array(b.getMappedRange()),o=new Uint8ClampedArray(w*h*4),bg=t.f.startsWith('bgra');for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*r+x*4,j=(y*w+x)*4;o[j]=s[i+(bg?2:0)];o[j+1]=s[i+1];o[j+2]=s[i+(bg?0:2)];o[j+3]=255;}b.unmap();b.destroy();const k=new OffscreenCanvas(w,h);k.getContext('2d').putImageData(new ImageData(o,w,h),0,0);return k;};""")
        s.mode=mode
        pg.goto(f'http://localhost:{port}/index.html?renderer={mode}&quality={quality}&time={tm}&far=built&sound=off&adaptive=off&pack=off{q}',wait_until='domcontentloaded')
        pg.wait_for_function('window.__d&&document.querySelector("#start").disabled===false',polling=500);s.load=time.time()-s.t0
        real=pg.evaluate('()=>!!__d.renderer.isWebGPURenderer&&!!__d.renderer.backend?.isWebGPUBackend')
        if mode=='webgpu' and not real:
            s.close();raise RuntimeError('NOT WebGPU: the game fell back to WebGL')
        if log:print('ready',round(s.load,1),flush=True)
    def grab(s,f):
        d=s.pg.evaluate('async()=>{const c=document.querySelector("#view");__step();const o=window.__read?await window.__read():new OffscreenCanvas(c.width,c.height);if(!window.__read)o.getContext("2d").drawImage(c,0,0);const u=new Uint8Array(await (await o.convertToBlob()).arrayBuffer());let t="";for(let i=0;i<u.length;i+=9000)t+=String.fromCharCode(...u.subarray(i,i+9000));return btoa(t)}')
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
