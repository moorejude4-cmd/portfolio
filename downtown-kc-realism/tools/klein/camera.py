"""One opening of the game that stays open. Many jobs, many buildings, one hour of the day.
python camera.py GAME_DIR ROOT HOUR QUERY   then one job (json) per line on stdin; pictures and results are written below ROOT, "@@done" or "@@fail why" answers.
Same steps as stage.py, plus: every job starts from the untouched street (what earlier jobs hid is shown again, the sun is back), and
{"do":"attach","ids":[...],"rev":n} puts a building's newest paint into the running game without opening it again.
The game itself is not changed: the few hooks this needs are added to its files on their way into this browser."""
import sys,os,json,time,base64,subprocess,names
from playwright.sync_api import sync_playwright
import numpy as np
D,ROOT,HOUR,QUERY=sys.argv[1:5];J={};T0=time.time();W,H=int(os.environ.get("VW","1344")),int(os.environ.get("VH","896"));at=lambda f:(os.makedirs(os.path.dirname(ROOT+f),exist_ok=True),ROOT+f)[1];port=8300+os.getpid()%600
HOOK='  let previous=performance.now(),acc=0;const fixed=1/90;';CAM='avatar.update(player'
src=open(D+'/game.js').read();assert HOOK in src and CAM in src
src=src.replace(HOOK,HOOK+"\n  window.__snap=true;window.__d={T,player,renderer,scene,localCity,camera,go(y,p){yaw=y;pitch=p;first=true;},put(x,z){player.x=x;player.z=z;},free:null};",1)
src=src.replace(CAM,"if(window.__d.free){camera.position.set(...__d.free[0]);camera.lookAt(...__d.free[1]);const f=__d.free[2]||67;if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix();}}"+CAM,1)
# Software rendering is the normal way here, because Modal gives containers no NVIDIA graphics libraries. A job that says "hardware" gets real hardware or fails, never a quiet fallback.
BASE_=['--no-sandbox','--ignore-gpu-blocklist','--enable-unsafe-webgpu','--disable-gpu-watchdog'];SOFT=BASE_+['--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-webgpu-adapter=swiftshader'];HARD=BASE_+['--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--disable-software-rasterizer']
assert src.count('  const pools=')==1;src=src.replace("window.__d={T,","window.__lamps=()=>{window.__fresh=1;for(let i=0;i<4;i++)pools?.(camera,0);window.__fresh=0;};window.__d={T,",1)
POOLS=open(D+'/pools.js').read();GPU=open(D+'/gpu.js').read();KL=open(D+'/klein14.js').read()
def hook(q,a,b):assert q.count(a)==1,a;return q.replace(a,b)
GPU=hook(GPU,"  const cache=new WeakMap(),recipes=new Map(),shared=recipeStats,masks={};","  const cache=new WeakMap(),recipes=new Map(),shared=recipeStats,masks={};window.__live={origin:new WeakMap()};")
GPU=hook(GPU,"    cache.set(source,m);return m;","    cache.set(source,m);window.__live.origin.set(m,source);return m;")
KL+='\nwindow.__kl={klein,claim,renew,makeIndex};\n'
POOLS=hook(POOLS,'previous===null?1:','previous===null||window.__fresh?1:') # the lamps fade from place to place with the clock, and the clock stands still here
SHIM="""const R=window.requestAnimationFrame.bind(window);let q=[];window.requestAnimationFrame=f=>window.__d&&!window.__free?(q.push(f),0):R(f);window.__step=()=>{const a=q;q=[];for(const f of a)f(performance.now());};
const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){if(k!=='webgpu')return get.call(this,k,...a);if(this.__ctx)return this.__ctx;const cv=this;let c=null,t=null;
return this.__ctx={canvas:cv,configure(x){c=x;t=null;const d=window.__dev=x.device;if(!d.__w){d.__w=1;const o=d.createBindGroupLayout.bind(d);d.createBindGroupLayout=q=>{window.__maxTex=Math.max(window.__maxTex||0,q.entries.filter(e=>e.texture&&(e.visibility&2)).length);return o(q);};}},unconfigure(){c=null},getConfiguration(){return c},getCurrentTexture(){if(!t||t.width!==cv.width||t.height!==cv.height){t=c.device.createTexture({size:[cv.width,cv.height],format:c.format,usage:c.usage|1|16});t.f=c.format;cv.__tex=t;}return t;}};};
window.__read=async()=>{const t=document.querySelector('#view').__tex,d=window.__dev,w=t.width,h=t.height,r=Math.ceil(w*4/256)*256,b=d.createBuffer({size:r*h,usage:9}),e=d.createCommandEncoder();e.copyTextureToBuffer({texture:t},{buffer:b,bytesPerRow:r},[w,h]);d.queue.submit([e.finish()]);await b.mapAsync(1);const s=new Uint8Array(b.getMappedRange()),o=new Uint8ClampedArray(w*h*4),g=t.f.startsWith('bgra');for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*r+x*4,j=(y*w+x)*4;o[j]=s[i+(g?2:0)];o[j+1]=s[i+1];o[j+2]=s[i+(g?0:2)];o[j+3]=255;}b.unmap();b.destroy();const k=new OffscreenCanvas(w,h);k.getContext('2d').putImageData(new ImageData(o,w,h),0,0);const u=new Uint8Array(await (await k.convertToBlob()).arrayBuffer());let t2='';for(let i=0;i<u.length;i+=9000)t2+=String.fromCharCode(...u.subarray(i,i+9000));return btoa(t2);};"""
LIB=r"""(()=>{const [RU,RV]=FRAME,T=__d.T,M=new T.Matrix4(),I=new T.Matrix4(),v=new T.Vector3(),C=new T.Color();
const uv=(x,z)=>[x*RU[0]+z*RU[1]+RU[2],x*RV[0]+z*RV[1]+RV[2]],MOVES=/avaturn|guest|moving|Moving|Traffic|Streetcar on|Tram|litter|fallen|Rain/i;
const eachTri=(o,f)=>{const g=o.geometry,p=g?.attributes?.position;if(!p)return;const ix=g.index,c=ix?ix.count:p.count,n=o.isInstancedMesh?o.count:1;for(let i=0;i<n;i++){M.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(i,I);M.multiply(I);}if(f(M,i,c,ix,p,g)===false)return;}};
const shown=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return o.layers.mask!==0;};
const key=(o,m)=>o.name+'|'+m.name+'|'+(m.metalness>.8?'mirror':m.transparent?'clear':'solid');
const orig=o=>[].concat(o.material)[0];
window.__k={still(){const t=1e6;performance.now=()=>t;__d.scene.traverse(o=>{if(MOVES.test(o.name)||o.isSkinnedMesh)o.layers.mask=0;});},
 // whatever stands in front of a wall, by place and not by name: copies of a shape and single triangles go far below the ground until the job is over.
 // zone: in front of the building. Plants go right up to the wall, other things only when they stand 3 m clear of it, because canopies belong to the building. ball: around a camera
 sink(o,l,d){for(const i of l){o.getMatrixAt(i,I);if(d>0&&I.elements[13]>-300)continue;I.elements[13]+=d;o.setMatrixAt(i,I);}o.instanceMatrix.needsUpdate=true;},
 cut(o,test,far){const g=o.geometry,p=g?.attributes?.position,q=new T.Vector3();if(!p||p.isInterleavedBufferAttribute)return;const had=(window.__cuts??=new Map()).get(o),l=[];
  if(!g.boundingBox)g.computeBoundingBox();
  if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,I);g.boundingBox.getCenter(q).applyMatrix4(I).applyMatrix4(o.matrixWorld);if(test(q))l.push(i);}if(!l.length)return;__cuts.set(o,[null,[...(had?.[1]||[]),...l]]);__k.sink(o,l,-500);return;}
  const e=g.boundingBox;if(!had&&e.getCenter(q).applyMatrix4(o.matrixWorld)&&far(q,e.getSize(new T.Vector3()).length()/2))return;
  const ix=g.index,n=ix?ix.count:p.count,go=new Set(),stay=new Set();for(let k=0;k+2<n;k+=3){q.set(0,0,0);const t=[0,1,2].map(j=>ix?ix.getX(k+j):k+j);for(const i of t)q.add(v.fromBufferAttribute(p,i));q.multiplyScalar(1/3).applyMatrix4(o.matrixWorld);const out=test(q);for(const i of t)(out?go:stay).add(i);}
  for(const i of go)if(!stay.has(i))l.push(i);if(!l.length)return;__cuts.set(o,[p,[...(had?.[1]||[]),...l]]);for(const i of l)p.setY(i,p.getY(i)-500);p.needsUpdate=true;},
 each(f){__d.scene.updateMatrixWorld(true);const L=[];__d.scene.traverse(o=>{if(o.isMesh&&o.layers.mask&&!o.isSkinnedMesh&&!/sky|ground|road|paving|walk$/i.test(o.name))L.push(o);});L.forEach(f);},
 front(z){const PLANT=new RegExp(PLANTS,'i'),at=q=>uv(q.x,q.z);const deny=z.hide&&new RegExp(z.hide,'i');__k.each(o=>{if(deny&&deny.test(o.name))return;const w1=z.s0-(PLANT.test(o.name)?.2:3);__k.cut(o,q=>{const [u,w]=at(q);return u>z.u0&&u<z.u1&&w>z.v0&&w<w1&&q.y>.35&&q.y<z.y1+4;},(c,r)=>{const [u,w]=at(c);return u+r<z.u0||u-r>z.u1||w+r<z.v0||w-r>w1;});});},
 ball(c,r){const C=new T.Vector3(...c);__k.each(o=>__k.cut(o,q=>q.distanceToSquared(C)<r*r&&q.y>.35,(m,k)=>m.distanceTo(C)-k>r));},
 // hide everything standing between the cameras and the front that is not in keep
 clear(z,keep){const R=new RegExp(keep,'i'),L=[];__d.scene.updateMatrixWorld(true);if(!window.__done){__k.front(z);window.__done=1;}__d.scene.traverse(o=>{if(!o.isMesh||!o.layers.mask||o.userData.cellKey!==undefined||o.userData.cut||R.test(o.name)||/sky/i.test(o.name))return;let hit=false,part=false;const deny=z.hide&&new RegExp(z.hide,'i').test(o.name);eachTri(o,(m,i,c,ix,p)=>{const step=Math.max(3,Math.floor(c/3/400)*3);for(let k=0;k+2<c;k+=step){v.fromBufferAttribute(p,ix?ix.getX(k):k).applyMatrix4(m);const [u,w]=uv(v.x,v.z);if(!deny&&u>z.su0&&u<z.su1&&w>z.s0&&w<z.s1&&v.y>.9&&v.y<z.y1){part=true;return false;}if(v.y>.75&&v.y<z.y1&&(u>z.u0&&u<z.u1&&w>z.v0&&w<z.v1||(z.more||[]).some(b=>u>b[0]&&u<b[1]&&w>b[2]&&w<b[3])))hit=true;}});if(hit&&!part||deny){(window.__hid??=new Map()).has(o)||__hid.set(o,o.layers.mask);o.layers.mask=0;L.push(o.name);}});return [...new Set(L)];},
 restore(){window.__done=0;for(const [o,[p,l]] of window.__cuts||[]){if(!p){__k.sink(o,l,500);continue;}for(const i of l)p.setY(i,p.getY(i)+500);p.needsUpdate=true;}window.__cuts=new Map();for(const [o,m] of window.__hid||[])o.layers.mask=m;window.__hid=new Map();__d.scene.traverse(o=>{if(o.isDirectionalLight&&o.__i!==undefined){const v=o.__i;delete o.intensity;o.intensity=v;o.__i=undefined;}});},
 // a wall's newest paint in the running game: its row of the table, its pictures, and for a wall that is new here the surfaces that belong to it
 async attach(id,rev){const {klein,claim,renew,makeIndex}=__kl,L=__live,dir='./assets/klein/',box=await fetch(dir+id+'/building.json?r='+rev,{cache:'no-store'}).then(r=>r.json()),city=__d.localCity,sky=dir+(box.reflect?.from||id)+'/reflect-HOUR';
  let b=klein.list.find(q=>q.id===id);const fresh=!b,was=b&&JSON.stringify([b.box.parts,b.box.glass]);if(fresh){b={id,box,dir:dir+id+'/',sky,far:null,near:null,full:false,busy:false,n:klein.list.length+1};klein.list.push(b);}
  klein.update=()=>{};b.sky=sky;b.box=box;const split=klein.split;
  if(fresh||was!==JSON.stringify([box.parts,box.glass])){city.traverse(o=>{if(o.isMesh){const a=[].concat(o.material).map(m=>L.origin.get(m)||m);o.material=Array.isArray(o.material)?a:a[0];}});claim(await makeIndex(city),b);city.traverse(__d.renderer.kcPrepare);}
  const ok=await renew(id,box);return {id,rev,fresh,ok,split:klein.split-split,row:b.n};},
 export(z){const parts=[],B=[];let at=0;__d.scene.updateMatrixWorld(true);__d.scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||!shown(o)||/sky/i.test(o.name))return;const m=orig(o),pos=[],col=[];const K=m.vertexColors?o.geometry.attributes.color:null;
   eachTri(o,(X,i,c,ix,p)=>{C.set(1,1,1);if(o.instanceColor)o.getColorAt(i,C);for(let k=0;k+2<c;k+=3){const t=[];let ok=false;for(let j=0;j<3;j++){const e=ix?ix.getX(k+j):k+j;v.fromBufferAttribute(p,e).applyMatrix4(X);const [u,w]=uv(v.x,v.z);t.push(v.x,v.y,v.z);if(u>z.u0&&u<z.u1&&w>z.v0&&w<z.v1)ok=true;if(K&&j===0)C.setRGB(K.getX(e),K.getY(e),K.getZ(e));}
     if(!ok){const a=uv(t[0],t[2]),b=uv(t[3],t[5]),d=uv(t[6],t[8]);if(Math.max(a[0],b[0],d[0])<z.u0||Math.min(a[0],b[0],d[0])>z.u1||Math.max(a[1],b[1],d[1])<z.v0||Math.min(a[1],b[1],d[1])>z.v1)continue;}
     pos.push(...t);col.push(C.r,C.g,C.b);}});
   if(!pos.length)return;const f=new Float32Array(pos),q=new Float32Array(col);B.push(new Uint8Array(f.buffer),new Uint8Array(q.buffer));at+=f.byteLength+q.byteLength;const c=m.color||{r:1,g:1,b:1};
   parts.push({map:m.map?m.map.uuid:'',key:key(o,m),name:o.name,mat:m.name,tris:pos.length/9,color:[c.r,c.g,c.b],metal:m.metalness||0,clear:!!m.transparent,kind:m.type});});
   const all=new Uint8Array(at);let k=0;for(const b of B){all.set(b,k);k+=b.length;}window.__bin=all;return {parts,size:at};}};})()"""
out={'shots':[]};clear=None
srv=subprocess.Popen([sys.executable,'-m','http.server',str(port),'--directory',D],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7)
try:
  with sync_playwright() as p:
    ex='/usr/bin/google-chrome';b=p.chromium.launch(**({'executable_path':ex} if os.path.exists(ex) else {}),headless=True,args=SOFT)
    pg=b.new_context(viewport={'width':W,'height':H},**({'device_scale_factor':1.5,'has_touch':True,'is_mobile':True} if J.get('phone') else {})).new_page();pg.set_default_timeout(600000);er=[]
    pg.on('pageerror',lambda e:er.append(str(e)[:300]));pg.on('console',lambda m:er.append(m.text[:300]) if m.type=='error' or 'Klein' in m.text or 'WebGPU unavail' in m.text else None)
    pg.route('**/game.js',lambda r:r.fulfill(body=src,content_type='text/javascript'));pg.route('**/gpu.js',lambda r:r.fulfill(body=GPU,content_type='text/javascript'));pg.route('**/pools.js',lambda r:r.fulfill(body=POOLS,content_type='text/javascript'));pg.route('**/klein14.js',lambda r:r.fulfill(body=KL,content_type='text/javascript'))
    def asset(r): # paint made while the game is open
        f=ROOT+'/klein/'+r.request.url.split('/assets/klein/')[1].split('?')[0]
        r.fulfill(body=open(f,'rb').read(),headers={'cache-control':'no-store','content-type':{'json':'application/json','png':'image/png'}.get(f.rsplit('.',1)[1],'image/webp')}) if os.path.exists(f) else r.continue_()
    pg.route('**/assets/klein/**',asset);pg.add_init_script(SHIM)
    pg.goto(f'http://localhost:{port}/index.html?renderer=webgpu&quality=high&far=built&sound=off&adaptive=off&pack=off&cells=off&time={HOUR}{QUERY}',wait_until='domcontentloaded')
    pg.wait_for_function('window.__d&&document.querySelector("#start").disabled===false',polling=300);assert pg.evaluate('!!__d.renderer.backend?.isWebGPUBackend'),'not WebGPU'
    ad=out['adapter']=pg.evaluate("()=>{const a=window.__dev?.adapterInfo;return a?{vendor:a.vendor,architecture:a.architecture,description:a.description}:null}") or {};soft='swiftshader' in str(ad).lower() or 'llvmpipe' in str(ad).lower();out['rendering']='software' if soft else 'hardware' if ad.get('vendor') else 'unknown';print('rendering:',out['rendering'],ad,flush=True)
    print('loaded',round(time.time()-T0,1),'s',flush=True);pg.evaluate('window.__fov0=__d.camera.fov');base_={k:out[k] for k in('adapter','rendering')};print('@@ready',flush=True)
    for line in sys.stdin:
      J=json.loads(line);t0=time.time();out={'shots':[],**base_};clear=None;er.clear()
      try:
        F=J['frame'];pg.evaluate(LIB.replace('FRAME',json.dumps(F)).replace('PLANTS',json.dumps(names.PLANT)).replace('HOUR',json.dumps(HOUR)));out['frame']=F;A=np.array([F[0][:2],F[1][:2]]);inv=np.linalg.inv(A);xz=lambda u,v:[float(q) for q in inv@np.array([u-F[0][2],v-F[1][2]])]
        pg.evaluate("()=>{__k.restore();__k.still();__d.free=null;__d.camera.fov=__fov0;__d.camera.updateProjectionMatrix();return import('./gpu.js').then(m=>{m.kleinTest.value=0;m.kleinShine.value=1;})}")
        for s in J['steps']:
            k=s['do']
            if k=='attach':
                for id in s['ids']:t1=time.time();r=pg.evaluate('([a,b])=>__k.attach(a,b)',[id,s['rev']]);r['sec']=round(time.time()-t1,1);out.setdefault('attached',[]).append(r);print('attached',r,flush=True)
            elif k=='clear':clear=[s['zone'],s['keep']];out['hidden']=sorted(set(out.get('hidden',[]))|set(pg.evaluate('([z,k])=>__k.clear(z,k)',clear)))
            elif k=='export':
                r=pg.evaluate('z=>__k.export(z)',s['zone']);f=open(at(s['file']+'.bin'),'wb')
                for a in range(0,r['size'],6<<20):f.write(base64.b64decode(pg.evaluate("([a,s])=>{const b=__bin.subarray(a,a+s);let t='';for(let i=0;i<b.length;i+=32768)t+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(t)}",[a,6<<20])))
                f.close();json.dump(r['parts'],open(at(s['file']+'.json'),'w'));print('geometry',len(r['parts']),'parts',sum(q['tris'] for q in r['parts']),'triangles',flush=True)
            elif k=='colors': # mean linear colour of every picture used by a material
                out['colors']=pg.evaluate("""async()=>{const o={},c=new OffscreenCanvas(32,32),g=c.getContext('2d',{willReadFrequently:true});const seen=new Map();__d.scene.traverse(q=>{if(!q.isMesh)return;for(const m of [].concat(q.material)){const i=m.map?.image;if(m.map&&!seen.has(m.map.uuid))seen.set(m.map.uuid,null);if(!i||seen.get(m.map?.uuid)||!(i.width>0)||m.map.isCompressedTexture)continue;try{g.drawImage(i,0,0,32,32);const d=g.getImageData(0,0,32,32).data;let s=[0,0,0];for(let k=0;k<d.length;k+=4)for(let j=0;j<3;j++)s[j]+=(d[k+j]/255)**2.2/1024;seen.set(m.map.uuid,s);}catch{}}});__d.scene.traverse(q=>{if(q.isMesh)for(const m of [].concat(q.material))if(m.map&&seen.has(m.map.uuid))o[m.map.uuid]=o[q.name+'|'+m.name]=seen.get(m.map.uuid);});return o}""")
            elif k=='set':pg.evaluate("([a,b])=>import('./gpu.js').then(m=>{if(m.kleinTest)m.kleinTest.value=a;if(m.kleinShine)m.kleinShine.value=b;})",[s.get('gain',0),s.get('shine',1)])
            elif k in('shot','play'): # frames before a picture: measured on Insomnia, more of them give the same picture
                if k=='shot':
                    e,l=s['eye'],s['look'];a,c=xz(*e[:2]),xz(*l[:2]);pg.evaluate('f=>{__d.free=f}',[[a[0],e[2],a[1]],[c[0],l[2],c[1]],s.get('fov',50)]);q=xz(e[0],min(e[1],8));pg.evaluate(f'__d.put({q[0]},{q[1]})')
                else:q=xz(*s['at']);pg.evaluate(f'()=>{{__d.free=null;if(__d.camera.fov!==__fov0){{__d.camera.fov=__fov0;__d.camera.updateProjectionMatrix();}}__d.put({q[0]},{q[1]});__d.go({s["yaw"]},{s.get("pitch",.03)});}}')
                if k=='shot':pg.evaluate('()=>{__d.camera.position.set(...__d.free[0]);__lamps()}') # the street lamps near this camera are lit at once, at every place, not only the first of a job
                if s.get('near'):pg.evaluate('([r])=>{__k.ball(__d.free[0],r)}',[s['near']]) # nothing right in front of the lens
                for i_ in range(s.get('settle',2 if k=='play' else 1 if clear else 0)):
                    pg.evaluate('async()=>{__step();await __dev.queue.onSubmittedWorkDone()}')
                    if k=='play' and not i_:pg.evaluate('()=>__lamps()') # the player's camera has arrived after one frame
                if clear and k=='shot':out['hidden']=sorted(set(out['hidden'])|set(pg.evaluate('([z,k])=>__k.clear(z,k)',clear))) # near versions of trees and cars appear once the camera has moved
                for z_ in range(7): # the first picture of an opening can come back black
                    d_=base64.b64decode(pg.evaluate('async()=>{__step();return __read()}'))
                    if len(d_)>40000:break
                    print('blank picture',os.path.basename(s['file']),len(d_),flush=True);pg.evaluate('async()=>{for(let i=0;i<3;i++){__step();await __dev.queue.onSubmittedWorkDone();}}')
                else:raise RuntimeError('picture stays blank: '+os.path.basename(s['file']))
                open(at(s['file']),'wb').write(d_)
                out['shots'].append({**s,'view':pg.evaluate('[__d.camera.matrixWorldInverse.elements,__d.camera.projectionMatrix.elements]'),'lift':pg.evaluate("import('./gpu.js').then(m=>m.localLift.value)")});print(os.path.basename(s['file']),round(time.time()-t0,1),'s',flush=True)
            elif k=='walk': # hold the walk key in the running game: its own clock, controls and camera, a picture every few frames
                pg.evaluate("document.querySelector('#start').click()");pg.wait_for_timeout(600)
                q=xz(*s['at']);n=s.get('frames',150);ev=s.get('every',15);pg.evaluate(f'()=>{{__d.free=null;__d.put({q[0]},{q[1]});__d.go({s["yaw"]},{s.get("pitch",.03)});window.__t=performance.now();performance.now=()=>__t;for(const k of ["KeyW","ShiftLeft"])document.dispatchEvent(new KeyboardEvent("keydown",{{code:k,bubbles:true}}));}}');W_=[]
                for i in range(n):
                    r=pg.evaluate("async([y])=>{__t+=1000/15;if(y!=null)__d.turn?.(y);const a=Date.now();__step();await __dev.queue.onSubmittedWorkDone();return [Date.now()-a,__d.player.x,__d.player.z]}",[None]);W_.append(r)
                    if i%ev==0:open(at(f"{s['file']}{i//ev:02d}.png"),'wb').write(base64.b64decode(pg.evaluate('async()=>{__step();return __read()}')))
                pg.evaluate('()=>{for(const t of [window,document])t.dispatchEvent(new KeyboardEvent("keyup",{code:"KeyW",key:"w",bubbles:true}))}');P_=[(np.array(F)[:,:2]@np.array(w[1:])+np.array(F)[:,2]).round(2).tolist() for w in W_];out.setdefault('walks',[]).append(dict(id=s['id'],start=P_[0],end=P_[-1],ms=[w[0] for w in W_]));print('walk',s['id'],P_[0],'to',P_[-1],round(time.time()-t0,1),'s',flush=True)
            elif k=='bench': # the same standing frame many times over: what a frame costs here
                q=xz(*s['at']);pg.evaluate(f'()=>{{__d.free=null;__d.put({q[0]},{q[1]});__d.go({s["yaw"]},{s.get("pitch",.03)});}}');m=pg.evaluate("async n=>{const o=[];for(let i=0;i<n;i++){const a=Date.now();__step();await __dev.queue.onSubmittedWorkDone();o.push(Date.now()-a);}return o}",s.get('frames',14))[4:];out.setdefault('bench',[]).append(dict(id=s['id'],median=float(np.median(m)),ms=m));out['memory']=pg.evaluate("Object.fromEntries(Object.entries(__d.renderer.info.memory).filter(([k,v])=>typeof v==='number'))");print('bench',s['id'],np.median(m),'ms',flush=True)
            elif k=='roam': # stand at each place in turn, let the game's own loader react, and read graphics memory from the renderer
                pg.evaluate('()=>{window.__t=performance.now();performance.now=()=>__t}')
                for q0 in s['points']:
                    q=xz(*q0['at']);pg.evaluate(f'()=>{{__d.free=null;__d.put({q[0]},{q[1]});__d.go({q0.get("yaw",0)},{q0.get("pitch",.03)});}}')
                    r=pg.evaluate("async()=>{const K=await import('./klein14.js');for(let i=0;i<4;i++){__t+=1000;__step();await __dev.queue.onSubmittedWorkDone();for(let j=0;j<200&&K.klein.list.some(b=>b.busy);j++)await new Promise(r=>setTimeout(r,50));}const m=__d.renderer.info.memory;return {textures:m.textures,mb:+(m.texturesSize/1048576).toFixed(1),full:K.klein.list.map(b=>[b.id,b.full,+K.reach(b,__d.player).toFixed(1)]),stats:{...K.klein.stats}}}")
                    if q0.get('file'):open(at(q0['file']),'wb').write(base64.b64decode(pg.evaluate('async()=>{__step();return __read()}')))
                    out.setdefault('roam',[]).append({**q0,**r});print('roam',q0['at'],r,round(time.time()-t0,1),'s',flush=True)
            elif k=='city': # the loader alone, at one place after another: no frame is drawn
                for q0 in s['points']:
                    r=pg.evaluate("""async([x,z])=>{const K=await import('./klein14.js'),L=K.klein.list;window.__kt??=1e7;const t0=Date.now();let n=0,same=0,last='';while(n<900&&same<4){n++;__kt+=1000;K.klein.update({x,z},__kt);await new Promise(r=>setTimeout(r,15));for(let j=0;j<400&&L.some(b=>b.busy);j++)await new Promise(r=>setTimeout(r,15));const k=JSON.stringify(K.klein.stats);same=k===last?same+1:0;last=k;}return {textures:__d.renderer.info.memory.textures,rendererMB:+(__d.renderer.info.memory.texturesSize/1048576).toFixed(1),store:{...K.klein.store.use(),quality:undefined,worst:Math.min(...K.klein.store.use().quality)},heapMB:+(performance.memory.usedJSHeapSize/1048576).toFixed(0),nearestFull:L.filter(b=>b.full).length,nearestMissing:L.map(b=>[K.reach(b,{x,z}),b.full]).sort((a,b)=>a[0]-b[0]).findIndex(q=>!q[1]),ms:Date.now()-t0,rounds:n,inReach:L.filter(b=>K.reach(b,{x,z})<60).length,stats:{...K.klein.stats},materials:K.klein.materials,split:K.klein.split,walls:L.length,far:L.filter(b=>b.far).length}}""",q0['at']);out.setdefault('city',[]).append({**q0,**r});print('city',q0['at'],r,round(time.time()-t0,1),'s',flush=True)
            elif k=='sunless':pg.evaluate("()=>__d.scene.traverse(o=>{if(o.isDirectionalLight&&o.__i===undefined){o.__i=o.intensity;Object.defineProperty(o,'intensity',{configurable:true,get:()=>0,set(v){o.__i=v}})}})") # even light: no sunlit patches or tree shadows in the pictures that become paint
            elif k=='fov0':pass # read once, when the game opened
        out['maxTextures']=pg.evaluate('window.__maxTex');out['klein']=pg.evaluate("import('./klein14.js').then(m=>m.klein.list?m.klein.list.map(b=>[b.id,!!b.view]).concat([[m.klein.materials]]):null)");out['errors']=[e for e in er if '404' not in e and 'accounts.google' not in e and 'ERR_' not in e][:8]
        out['seconds']=round(time.time()-t0,1);json.dump(out,open(at(J['out']),'w'));print('@@done',out['seconds'],flush=True)
      except Exception as e:print('@@fail',repr(e)[:600].replace('\n',' '),flush=True)
    b.close()
finally:srv.kill()
