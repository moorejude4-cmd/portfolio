"""Captures the block's reflections from the running game: linear light, no player, pedestrians or moving traffic."""
from kc import *
import numpy as np,cv2
C=json.load(open('probe14.json'));W,H=1280,640;A='game/assets/gi/'
def capture(tm):
    g=Game(mode='webgl',tm=tm,q='&nogi14r=1');rows=[]
    for c in C:
        g.pg.evaluate(f'__d.put({c[0]},{c[2]})')
        for _ in range(3):g.pg.evaluate('__step()');g.pg.wait_for_timeout(80)
        d=g.pg.evaluate("""([c,S])=>{const d=__d,T=d.T,R=d.renderer,rt=new T.WebGLRenderTarget(S,S,{type:T.HalfFloatType,samples:4,colorSpace:T.NoColorSpace});
          const off=[];d.scene.traverse(o=>{if(o.visible&&(/^(avaturn|guest|14th sidewalk guest|Traffic|Streetcar|Tram|Rain)/i.test(o.name)||o.isSkinnedMesh||/^Shade|avatar|player/i.test(o.name))){off.push(o);o.visible=false;}});
          // batches of standing guests carry no name: recognise them by their material
          d.scene.traverse(o=>{if(o.isMesh&&o.visible&&[].concat(o.material)[0]?.name==='FLUX pedestrians'){off.push(o);o.visible=false;}});
          const cam=new T.PerspectiveCamera(90,1,.08,900),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],out=[];cam.position.set(...c);
          const tm=R.toneMapping;R.toneMapping=T.NoToneMapping;
          for(const v of dirs){cam.up.set(0,Math.abs(v[1])?0:1,Math.abs(v[1])?1:0);cam.lookAt(c[0]+v[0],c[1]+v[1],c[2]+v[2]);cam.updateMatrixWorld(true);R.setRenderTarget(rt);R.clear();R.render(d.scene,cam);
            const b=new Uint16Array(S*S*4);R.readRenderTargetPixels(rt,0,0,S,S,b);out.push([[...cam.matrixWorldInverse.elements],(()=>{const u=new Uint8Array(b.buffer);let t='';for(let i=0;i<u.length;i+=32768)t+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(t)})()]);}
          R.setRenderTarget(null);R.toneMapping=tm;off.forEach(o=>o.visible=true);rt.dispose();return {out,hidden:off.length};}""",[c,768])
        S=768;az=((np.arange(W)+.5)/W-.5)*2*np.pi;la=(.5-(np.arange(H)+.5)/H)*np.pi;AZ,LA=np.meshgrid(az,la);D=np.stack([np.cos(LA)*np.cos(AZ),np.sin(LA),np.cos(LA)*np.sin(AZ)],-1).astype(np.float32);P=np.zeros((H,W,3),np.float32);best=np.full((H,W),-1.,np.float32)
        for m,b in d['out']:
            f=np.frombuffer(base64.b64decode(b),np.float16).reshape(S,S,4)[...,:3].astype(np.float32);f=np.nan_to_num(f,posinf=60).clip(0,60);V=np.array(m).reshape(4,4).T[:3,:3];q=D@V.T.astype(np.float32);z=-q[...,2]
            x=(q[...,0]/np.maximum(z,1e-6)*.5+.5)*S-.5;y=(q[...,1]/np.maximum(z,1e-6)*.5+.5)*S-.5;k=(z>best)&(z>.5);s=cv2.remap(f,x.astype(np.float32),y.astype(np.float32),1,borderMode=cv2.BORDER_REPLICATE);P[k]=s[k];best[k]=z[k]
        rows.append(P);print(tm,c,'hidden',d['hidden'],'mean',P.mean((0,1)).round(3),flush=True)
    g.close();L=np.concatenate(rows[::-1],0)   # row 0 is probe 0 once the picture is flipped
    im=(np.sqrt((L/4).clip(0,1))*255).round().astype(np.uint8)[...,::-1];cv2.imwrite(A+f'reflect-{tm}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,90]);cv2.imwrite(A+f'phone/reflect-{tm}.webp',cv2.resize(im,(640,1920),interpolation=3),[cv2.IMWRITE_WEBP_QUALITY,86]);return im
if __name__=='__main__':
    for t in sys.argv[1:] or['day']:cv2.imwrite('reflect.jpg',cv2.resize(capture(t),(1024,1536)))
