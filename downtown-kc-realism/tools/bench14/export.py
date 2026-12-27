# Exports the block's world geometry (site coordinates) for baking.
import asyncio,json,base64;from kc import *;V=json.load(open('V.json'))
async def main():
    async with async_playwright() as p:
        pg=await page(p,False)
        c=V['mid0'];await shoot(pg,[c],'/tmp/',3)
        tex=await pg.evaluate("""()=>{const o=[],seen=new Set();__dbg.localCity.traverse(m=>{const t=m.material?.map;if(!m.isMesh||!(m.material.alphaTest>0)||!t?.image)return;if(seen.has(t.uuid))return;seen.add(t.uuid);const i=t.image,c=document.createElement('canvas');c.width=Math.min(1024,i.width);c.height=Math.min(1024,i.height);const g=c.getContext('2d');try{g.drawImage(i,0,0,c.width,c.height);o.push([t.uuid,c.toDataURL('image/png')]);}catch(e){}});return o}""")
        import os;os.makedirs('exp_tex',exist_ok=True)
        for u,t in tex:open(f'exp_tex/{u}.png','wb').write(base64.b64decode(t.split(',')[1]))
        r=await pg.evaluate("""async()=>{const d=__dbg,T=d.T,out=[],B=[];let at=0;const M=new T.Matrix4(),I=new T.Matrix4(),v=new T.Vector3();
        const inv=d.localCity.matrixWorld.clone().invert();d.scene.updateMatrixWorld(true);
        const O=[-139.6,164.45],n=Math.hypot(1,.055),st=(x,z)=>[((x-O[0])+(z-O[1])*.055)/n,((z-O[1])-(x-O[0])*.055)/n];
        const near=(x,z)=>{const [u,w]=st(x,z);return u>-75&&u<62&&w>-45&&w<45};
        d.localCity.traverse(o=>{if(!o.isMesh||!o.visible)return;let q=o,ok=true;while(q){if(!q.visible)ok=false;q=q.parent}if(!ok)return;
          const g=o.geometry,p=g.attributes.position;if(!p)return;const ix=g.index,c=ix?ix.count:p.count,mat=o.material;
          const N=o.isInstancedMesh?o.count:1;const pos=[],uv=[],uv1=[];const U=g.attributes.uv,W=g.attributes.uv1;
          if(c*N>4e6)return;
          for(let i=0;i<N;i++){M.multiplyMatrices(inv,o.matrixWorld);if(N>1||o.isInstancedMesh){o.getMatrixAt(i,I);M.multiply(I);if(!near(M.elements[12],M.elements[14]))continue;}
            for(let k=0;k<c;k+=3){const t=[];let s=[0,0];for(let j=0;j<3;j++){const e=ix?ix.getX(k+j):k+j;v.fromBufferAttribute(p,e).applyMatrix4(M);t.push([v.x,v.y,v.z,e]);s[0]+=v.x/3;s[1]+=v.z/3;}
              if(!near(...s)&&mat.userData?.finish!=='b14')continue;for(const a of t){pos.push(a[0],a[1],a[2]);uv.push(U?U.getX(a[3]):0,U?U.getY(a[3]):0);uv1.push(W?W.getX(a[3]):0,W?W.getY(a[3]):0);}}}
          if(!pos.length)return;const f=new Float32Array([...pos.length?[]:[]]);
          const add=a=>{const f=new Float32Array(a);B.push(new Uint8Array(f.buffer));at+=f.byteLength;};add(pos);add(uv);add(uv1);
          const c3=mat.color||{r:1,g:1,b:1};out.push({name:o.name,verts:pos.length/3,color:[c3.r,c3.g,c3.b],alpha:mat.alphaTest||0,op:mat.transparent?mat.opacity:1,metal:mat.metalness||0,em:mat.emissiveIntensity||0,cast:o.castShadow,finish:mat.userData?.finish||'',mname:mat.name||'',map:mat.map?mat.map.uuid:'',flip:mat.map?mat.map.flipY:true});});
        const all=new Uint8Array(at);let k=0;for(const b of B){all.set(b,k);k+=b.length;}
        window.__exp=all;return {parts:out,size:at}}""")
        print(len(r['parts']),r['size']/1e6);f=open('exp.bin','wb');n=r['size'];s=3*2**22
        for a in range(0,n,s):
            t=await pg.evaluate("([a,s])=>{const b=__exp.subarray(a,a+s);let t='';for(let i=0;i<b.length;i+=32768)t+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(t)}",[a,s]);f.write(base64.b64decode(t))
        json.dump(r['parts'],open('exp.json','w'))
        for q in sorted(r['parts'],key=lambda q:-q['verts'])[:60]:print(q['verts'],q['name'],q['finish'],'cast' if q['cast'] else '-',q['alpha'],q['op'])
asyncio.run(main())
