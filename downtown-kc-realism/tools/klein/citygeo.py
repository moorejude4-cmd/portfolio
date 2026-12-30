"""Exports the geometry of the whole game once, for every check that needs no picture. Nothing is drawn: the game is stopped before its first frame.
python citygeo.py GAME_DIR OUT      writes OUT.bin and OUT.json, in the same form as a survey, in world metres"""
import sys,os,json,time,base64,subprocess
from playwright.sync_api import sync_playwright
D,OUT=sys.argv[1:3];T0=time.time();port=8300+os.getpid()%600
src=open(D+'/game.js').read();A='  if(gpu){renderer.kcPrepare=gpu.materials(renderer);';assert src.count(A)==1
src=src.replace(A,'  window.__d={T,scene,localCity,east:eastDetail.map(e=>e.o)};await new Promise(()=>{});\n'+A)
JS=r"""()=>{const T=__d.T,M=new T.Matrix4(),I=new T.Matrix4(),v=new T.Vector3(),C=new T.Color(),parts=[],B=[];let at=0;const far=new Set(__d.east),shown=o=>{for(let q=o;q;q=q.parent)if(!q.visible&&!far.has(q))return false;return o.layers.mask!==0;};
__d.scene.updateMatrixWorld(true);const mean=new Map(),cv=new OffscreenCanvas(32,32),g=cv.getContext('2d',{willReadFrequently:true});
const look=t=>{const i=t?.image;if(!i||!(i.width>0))return null;if(!mean.has(t.uuid)){let s=null;try{g.clearRect(0,0,32,32);g.drawImage(i,0,0,32,32);const d=g.getImageData(0,0,32,32).data;s=[0,0,0];for(let k=0;k<d.length;k+=4)for(let j=0;j<3;j++)s[j]+=(d[k+j]/255)**2.2/1024;}catch(e){}mean.set(t.uuid,{id:t.uuid,name:t.name||'',src:(i.src||i.currentSrc||'').split('/').pop().slice(0,60),w:i.width,h:i.height,mean:s});}return t.uuid;};
__d.scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||!shown(o)||/sky/i.test(o.name))return;const ms=[].concat(o.material),m=ms[0],geo=o.geometry,p=geo?.attributes?.position;if(!p)return;const K=m.vertexColors?geo.attributes.color:null,ix=geo.index,c=ix?ix.count:p.count,n=o.isInstancedMesh?o.count:1,N=Math.floor(c/3)*n;if(!N)return;const f=new Float32Array(N*9),q=new Float32Array(N*3);let a=0,b=0;
 for(let i=0;i<n;i++){M.copy(o.matrixWorld);C.set(1,1,1);if(o.isInstancedMesh){o.getMatrixAt(i,I);M.multiply(I);if(o.instanceColor)o.getColorAt(i,C);}for(let k=0;k+2<c;k+=3){for(let j=0;j<3;j++){const e=ix?ix.getX(k+j):k+j;v.fromBufferAttribute(p,e).applyMatrix4(M);f[a++]=v.x;f[a++]=v.y;f[a++]=v.z;if(K&&!j)C.setRGB(K.getX(e),K.getY(e),K.getZ(e));}q[b++]=C.r;q[b++]=C.g;q[b++]=C.b;}}
 B.push(new Uint8Array(f.buffer),new Uint8Array(q.buffer));at+=f.byteLength+q.byteLength;const k=m.color||{r:1,g:1,b:1};
 parts.push({map:look(m.map)||'',key:o.name+'|'+m.name+'|'+(m.metalness>.8?'mirror':m.transparent?'clear':'solid'),name:o.name,mat:m.name,tris:N,color:[k.r,k.g,k.b],metal:m.metalness||0,rough:m.roughness??1,clear:!!m.transparent,copies:n,kind:m.type,klein:m.userData.klein||0});});
const all=new Uint8Array(at);let k=0;for(const b of B){all.set(b,k);k+=b.length;}window.__bin=all;return {parts,size:at,maps:[...mean.values()]};}"""
srv=subprocess.Popen([sys.executable,'-m','http.server',str(port),'--directory',D],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.7)
try:
  with sync_playwright() as p:
    ex='/usr/bin/google-chrome';b=p.chromium.launch(**({'executable_path':ex} if os.path.exists(ex) else {}),headless=True,args=['--no-sandbox','--ignore-gpu-blocklist','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-webgpu-adapter=swiftshader'])
    pg=b.new_context(viewport={'width':480,'height':320}).new_page();pg.set_default_timeout(500000);pg.on('pageerror',lambda e:print('page',str(e)[:300],flush=True));pg.on('console',lambda m:print('console',m.text[:200],flush=True) if m.type in('error','warning') else None)
    pg.route('**/game.js',lambda r:r.fulfill(body=src,content_type='text/javascript'))
    pg.goto(f'http://localhost:{port}/index.html?renderer=webgpu&quality=high&far=built&sound=off&adaptive=off&pack=off&solid=off&cells=off&time=day&klein=off',wait_until='domcontentloaded')
    pg.wait_for_function('window.__d',polling=300);print('built',round(time.time()-T0,1),'s',flush=True);r=pg.evaluate(JS);print('collected',len(r['parts']),r['size']/1e6,'MB',flush=True)
    with open(OUT+'.bin','wb') as f:
        for a in range(0,r['size'],6<<20):f.write(base64.b64decode(pg.evaluate("([a,s])=>{const b=__bin.subarray(a,a+s);let t='';for(let i=0;i<b.length;i+=32768)t+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(t)}",[a,6<<20])))
    json.dump(r['parts'],open(OUT+'.json','w'));json.dump(r['maps'],open(OUT+'-maps.json','w'));print('done',round(time.time()-T0,1),'s',sum(q['tris'] for q in r['parts']),'triangles',flush=True)
finally:srv.kill()
