"""Every surface of the running game, for every pass it is drawn in: which pictures its shader needs at once, and which program it is.
python audit.py GAME_DIR OUT.json [QUERY] [phone] [walk=x,z;x,z]
The real game builds its real shaders for the real WebGPU backend. Only the last step, turning finished shader text into machine code, is left out, so it takes a minute instead of twenty.
Nothing is drawn. A surface over the limit of the standard (16 sampled pictures, 16 samplers) is reported by name with its list."""
import sys,os,json,time,subprocess,collections
from playwright.sync_api import sync_playwright
D,OUT=sys.argv[1:3];QUERY=sys.argv[3] if len(sys.argv)>3 else '';PHONE='phone' in sys.argv[4:];T0=time.time();said=[];port=8300+os.getpid()%600
src=open(D+'/game.js').read();gpu=open(D+'/gpu.js').read()
def swap(s,a,b):assert s.count(a)>=1,a;return s.replace(a,b,1)
src=swap(src,"await prep.view(say(0,.35));","window.__audit={T,renderer,scene,camera,localCity,pipeline,sun,blocks,updateShadows,develop,sky,sunDirection,get spawn(){return spawn;}};await window.__auditStart(renderer);await prep.view(say(0,.35));await prep.around(say(.35,.35));await prep.ahead(say(.7,.28));await prep.rest(200,{near:pipeline.near,reach:()=>true,linkedAll:()=>{}}).catch(e=>console.warn('rest',e));window.__auditDone=1;await new Promise(()=>{});")
gpu=gpu.replace("console.error(e.error.message);retryGL(e.error);","(window.__gpuErrors??=[]).push(e.error.message);").replace("},{once:true});","});")
JS=r"""window.__auditStart=async r=>{const seen=new Map(),rows=[];window.__rows=rows;const name=t=>t?.name||t?.image?.src?.split('/').pop()?.slice(0,50)||t?.image?.currentSrc||(t?.isDepthTexture?'depth':'')||t?.constructor?.name||'?';
const P=r._pipelines;P.getForRender=ro=>{const st=ro.getNodeBuilderState(),frag=st.fragmentShader,L=[];let ubo=0,store=0;for(const g of ro.getBindings())for(const b of g.bindings){if(b.isSampledTexture&&(b.visibility&2))L.push([name(b.texture),b.texture?.uuid?.slice(0,8)||'',b.name,b.isStorageTexture?1:0]);else if(b.isUniformBuffer)ubo++;else if(b.isStorageBuffer)store++;}
 const samplers=ro.getBindings().reduce((a,g)=>a+g.bindings.filter(b=>b.isSampler&&!b.isSampledTexture&&(b.visibility&2)).length,0),m=ro.material,tgt=ro.context.renderTarget?.texture?.name||'';
 const k=m.uuid+'|'+frag.length+'|'+L.length+'|'+tgt;if(seen.has(k)){seen.get(k).n++;return {};}const h=s=>{let a=5381;for(let i=0;i<s.length;i++)a=(a*33^s.charCodeAt(i))>>>0;return a.toString(36);};
 const row={object:ro.object.name||ro.object.type,material:m.name||m.type,klein:m.userData.klein||0,glass:m.userData.kleinGlass||0,reuse:m.userData.reuse?1:0,keys:Object.keys(m.userData).filter(q=>/b14|fx|probe|room|gi|leaf|weather|detail|klein|labelAtlas/.test(q)).join(' '),textures:L.length,samplers,ubo,store,list:L,frag:h(frag),vert:h(st.vertexShader),size:frag.length,clear:m.transparent?1:0,n:1};seen.set(k,row);rows.push(row);(window.__src??={})[row.frag]=frag;(window.__vsrc??={})[row.vert]=st.vertexShader;return {};};
};"""
# One whole frame from the street, with the renderer's own culling and all its passes. The last call, the one to the graphics card, is counted instead of made
FRAME=r'''async([x,z,yaw])=>{const A=__audit,{renderer:r,camera:c,sun,sky,T}=A,b=r.backend,old=b.draw,o={},ready=r._pipelines.isReady;r._pipelines.isReady=()=>true;window.__fr??=50;
 c.position.set(x-3.4*Math.sin(yaw),1.75,z+3.4*Math.cos(yaw));c.lookAt(x+Math.sin(yaw)*10,1.6,z-Math.cos(yaw)*10);c.updateMatrixWorld();sky.position.copy(c.position);sun.target.position.set(x,1.4,z);sun.position.copy(sun.target.position).addScaledVector(A.sunDirection,160);
 A.develop?.(c);if(A.blocks){for(let k=0;k<3;k++)A.blocks.update(1e6+(window.__fr+=9)*1000);}A.updateShadows?.(window.__fr++,true);
 b.draw=ro=>{const p=ro.getDrawParameters();if(!p)return;const t=ro.context.renderTarget,k=ro.context.textures?.length>1?'street':ro.object.isQuadMesh||/Quad|Fullscreen/.test(ro.object.type)?'screen':ro.camera.isOrthographicCamera?'shadow':ro.camera===c?'street extra':'other',q=o[k]??={draws:0,instances:0,triangles:0,klein:0};q.draws++;q.instances+=p.instanceCount;q.triangles+=p.vertexCount/3*p.instanceCount;if(ro.object.userData.kw)q.klein++;};
 r._nodes?.nodeFrame?.update?.();try{A.pipeline.render(0);}finally{b.draw=old;r._pipelines.isReady=ready;}let n=0,v=0;A.scene.traverse(q=>{if(q.isMesh)n++;});A.scene.traverseVisible(q=>{if(q.isMesh&&q.layers.test(c.layers))v++;});for(const q of Object.values(o))q.triangles=Math.round(q.triangles);return {meshes:n,shown:v,passes:o,draws:Object.values(o).reduce((s,q)=>s+q.draws,0)};}'''
def rss(): # memory of the browser's processes on this machine, the graphics process apart
    o={}
    for l in subprocess.run(['ps','-eo','rss,args'],capture_output=True,text=True).stdout.splitlines():
        if '/chrome' in l and '--headless' in l or '--type=' in l:k='graphics' if 'gpu-process' in l else 'page' if '--type=renderer' in l else 'rest';o[k]=o.get(k,0)+int(l.split()[0])//1024
    return o
srv=subprocess.Popen([sys.executable,'-m','http.server',str(port),'--directory',D],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7)
try:
  with sync_playwright() as p:
    ex='/usr/bin/google-chrome';b=p.chromium.launch(**({'executable_path':ex} if os.path.exists(ex) else {}),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--enable-unsafe-webgpu','--disable-gpu-watchdog','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-webgpu-adapter=swiftshader'])
    pg=b.new_context(viewport={'width':480,'height':320},**({'device_scale_factor':1.5,'has_touch':True,'is_mobile':True} if PHONE else {})).new_page();pg.set_default_timeout(800000)
    pg.on('pageerror',lambda e:print('PAGE',str(e)[:400],flush=True));pg.on('console',lambda m:(said.append(1),print('CON',m.text[:300],flush=True)) if len(said)<12 and m.type in('error','warning') and 'Validat' not in m.text and 'Invalid Bind' not in m.text and '404' not in m.text and 'accounts' not in m.text and 'Failed to load' not in m.text else None)
    got={} # what this visit really downloaded, by kind
    def seen_(r):
        u=r.url.split('?')[0].split('/')[-1];k=('Klein ' if '/klein/' in r.url or 'klein_' in u else 'other ')+(u.rsplit('.',1)[-1] if '.' in u else '-');n=int(r.headers.get('content-length',0) or 0);q=got.setdefault(k,[0,0]);q[0]+=1;q[1]+=n
    pg.on('response',seen_)
    pg.route('**/game.js',lambda r:r.fulfill(body=src,content_type='text/javascript'));pg.route('**/gpu.js',lambda r:r.fulfill(body=gpu,content_type='text/javascript'));pg.add_init_script(JS);pg.add_init_script(r'''(()=>{const G=window.__gpu={textures:0,textureMB:0,buffers:0,bufferMB:0},D=globalThis.GPUDevice?.prototype;if(!D)return;const size=new WeakMap();
 const bits=f=>/^bc[2-7]|^bc6|etc2-rgba|eac-rg11|astc-4x4/.test(f)?8:/^bc|etc2|eac/.test(f)?4:/32float$/.test(f)&&/^rgba/.test(f)?128:/^rgba16|^rg32/.test(f)?64:/^r8|stencil8/.test(f)?8:/^r16|^rg8/.test(f)?16:32;
 const t=D.createTexture;D.createTexture=function(q){const o=t.call(this,q),s=q.size,w=s.width??s[0],h=s.height??s[1]??1,l=s.depthOrArrayLayers??s[2]??1;let b=0;for(let m=0;m<(q.mipLevelCount||1);m++)b+=Math.max(1,w>>m)*Math.max(1,h>>m)*l*bits(q.format)/8;b*=(q.sampleCount||1)/1048576;size.set(o,b);G.textures++;G.textureMB+=b;return o;};
 const u=D.createBuffer;D.createBuffer=function(q){const o=u.call(this,q);size.set(o,q.size/1048576);G.buffers++;G.bufferMB+=q.size/1048576;return o;};
 for(const [P,n,m] of [[GPUTexture.prototype,'textures','textureMB'],[GPUBuffer.prototype,'buffers','bufferMB']]){const d=P.destroy;P.destroy=function(){const b=size.get(this);if(b!==undefined){size.delete(this);G[n]--;G[m]-=b;}return d.call(this);};}
})()''')
    pg.add_init_script(f"window.__cap={os.environ.get('KC_CAP','45000')}")
    pg.goto(f'http://localhost:{port}/index.html?renderer=webgpu&quality=high&far=built&sound=off&adaptive=off&pack=off{'' if 'cells=' in QUERY else '&cells=off'}{"" if "time=" in QUERY else "&time=day"}{QUERY}',wait_until='domcontentloaded')
    pg.wait_for_function('window.__auditDone',polling=500);R=pg.evaluate('({rows:__rows,errors:[...new Set(window.__gpuErrors||[])],info:{...__audit.renderer.info.memory},gpu:!!__audit.renderer.backend.isWebGPUBackend})')
    R['draws']=pg.evaluate("()=>{const {T,scene,camera}=__audit,F=new T.Frustum(),o={objects:0,painted:0,inView:0,paintedInView:0,short:[]};scene.traverse(q=>{if(!q.isInstancedMesh)return;const need=Math.max(q.count,q.instanceMatrix.count);for(const [k,v] of Object.entries(q.geometry.attributes))if(v.isInstancedBufferAttribute&&v.count*(v.meshPerAttribute||1)<need)o.short.push([q.name,k,v.count,need]);});camera.updateMatrixWorld(true);F.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem);scene.traverseVisible(q=>{if(!q.isMesh)return;const k=q.userData.kw?1:0,v=!q.frustumCulled||F.intersectsObject(q)?1:0;o.objects++;o.painted+=k;o.inView+=v;o.paintedInView+=v*k;});return o}") # every object in view is one draw call, once more in every shadow pass
    R['downloaded']={k:[v[0],round(v[1]/1048576,2)] for k,v in got.items()};R['packed']=pg.evaluate("import('./pack14.js').then(m=>({ktx2:m.packed.ktx2.length,plain:m.packed.plain.length,klein:m.packed.ktx2.filter(q=>q.startsWith('klein_'))}))");print('downloaded',R['downloaded'],'| packed',R['packed'],flush=True)
    if 'src' in sys.argv:json.dump(pg.evaluate('({frag:__src,vert:__vsrc})'),open(OUT+'.src','w'))
    print('draws',R['draws'],flush=True);R['klein']=pg.evaluate("import('./klein14.js').then(m=>({walls:m.klein.list.length,materials:m.klein.materials,split:m.klein.split,shared:m.klein.shared||0,solid:window.__kc?.solid,stats:m.klein.stats,pieces:m.klein.pieces,store:m.klein.store?.use()}))");
    for w in [q[6:] for q in sys.argv if q.startswith('frame=')]: # frame=x,z,yaw;...
        for q in w.split(';'):s=pg.evaluate(FRAME,[float(x) for x in q.split(',')]);R.setdefault('frames',[]).append(dict(at=q,**s));print('frame',q,json.dumps(s),flush=True)
    for w in [q[5:] for q in sys.argv if q.startswith('walk=')]: # walk=x,z;x,z  the loader at these places, one after another: real pictures into real graphics memory
        for q in w.split(';'):s=pg.evaluate(open(os.path.dirname(os.path.abspath(__file__))+'/citywalk.js').read(),[float(x) for x in q.split(',')]);s['processMB']=rss();R.setdefault('walk',[]).append(dict(at=q,**s));print('walk',q,json.dumps(s),flush=True)
    print('downloaded at the end',{k:[v[0],round(v[1]/1048576,2)] for k,v in got.items() if k.startswith('Klein')},flush=True)
    R['errors']=pg.evaluate('[...new Set(window.__gpuErrors||[])]');R['seconds']=round(time.time()-T0,1);json.dump(R,open(OUT,'w'))
finally:srv.kill()
r=R['rows'];mx=lambda k:max((q[k] for q in r),default=0);print('WebGPU',R['gpu'],'| surfaces',len(r),'| programs',len({q['frag'] for q in r}),'| Klein surfaces',sum(q['klein']>0 for q in r),'in',len({q['frag'] for q in r if q['klein']}),'programs | most pictures',mx('textures'),'samplers',mx('samplers'),'| over 16:',sum(q['textures']>16 or q['samplers']>16 for q in r),'|',R['klein'],'|',R['seconds'],'s');print('counts',sorted(collections.Counter(q['textures'] for q in r).items()));print('errors',R['errors'][:3])
for q in sorted(r,key=lambda q:-q['textures'])[:4]:print(q['textures'],q['object'],'|',q['keys'],'|',[x[0] for x in q['list']])
if any(q['textures']>16 or q['samplers']>16 for q in r) or not R['gpu'] or R['errors'] or R['draws']['short']:raise SystemExit(1)
