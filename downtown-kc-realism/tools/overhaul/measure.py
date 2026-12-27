"""Old page against new page on this machine: software graphics, so timings compare the two builds and are NOT phone results."""
from kc import *
import statistics as st
R={}
JS="""()=>{const seen=new Set(),T=__d.T;let b=0,n=0,c=0;const add=t=>{if(!t?.isTexture||seen.has(t.source))return;seen.add(t.source);n++;if(t.isCompressedTexture){c++;for(const m of t.mipmaps)b+=m.data?.byteLength||0;return;}const i=t.image;if(!i)return;const d=i.depth||1,w=i.width||i.videoWidth||0,h=i.height||0;const px=t.isData3DTexture?8:t.type===T.HalfFloatType?8:4;b+=w*h*d*px*(t.generateMipmaps&&!t.isData3DTexture?1.333:1);};
 const walk=(o,k)=>{if(!o||k>2)return;if(o.isTexture)return add(o);if(typeof o==='object')for(const v of Object.values(o))if(v&&typeof v==='object'&&(v.isTexture||k<1||Array.isArray(v)))walk(v,k+1);};
 __d.scene.traverse(o=>{for(const m of [].concat(o.material||[])){for(const v of Object.values(m))if(v?.isTexture)add(v);walk(m.userData,0);}});
 let tri=0,geo=0,meshes=0;const G=new Set();__d.scene.traverse(o=>{if(o.isMesh){meshes++;const g=o.geometry;if(!G.has(g)){G.add(g);for(const a of [...Object.values(g.attributes),g.index])if(a?.array)geo+=a.array.byteLength;}}});
 return {textures:n,compressed:c,textureMB:+(b/1048576).toFixed(1),geometryMB:+(geo/1048576).toFixed(1),meshes}}"""
for name,d in(('previous','/home/claude/kc/r/downtown-kc-experimental'),('updated','game')):
  for kind,kw in(('phone',dict(phone=True,size=(402,760))),('desktop',{})):
    size=[0]
    g=Game(d=d,mode='webgl',**kw);seen=set();by=0
    for s,u in g.reqs:
        f=d+'/'+u.split('?')[0]
        if u not in seen and os.path.isfile(f):seen.add(u);by+=os.path.getsize(f)
    g.shot('/tmp/m.png',1.5708,n=3);m=g.pg.evaluate(JS)
    T=[]
    for _ in range(6):t=time.time();g.pg.evaluate("()=>{__step();const gl=__d.renderer.getContext();gl.finish?.();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));}");T.append(time.time()-t)
    calls=g.pg.evaluate("()=>{const r=__d.renderer,i=r.info;i.autoReset=false;i.reset();__step();const o={calls:i.render.calls,triangles:i.render.triangles};i.autoReset=true;return o}")
    R[f'{name} {kind}']=dict(load_s=round(g.load,1),download_MB=round(by/1048576,1),files=len(seen),software_frame_ms=round(st.median(T)*1000),**m,**calls,errors=[e[:160] for e in g.errors if 'ERR_' not in e]);print(name,kind,R[f'{name} {kind}'],flush=True);g.close()
json.dump(R,open('final/measurements.json','w'),indent=1)
