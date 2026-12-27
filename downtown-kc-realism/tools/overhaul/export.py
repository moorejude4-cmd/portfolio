# Writes the block's real geometry, materials and cut-out pictures for Blender. Site frame, metres.
from kc import *
g=Game(mode='webgl');pg=g.pg;g.shot('/tmp/x.png',1.5708)
os.makedirs('exp/tex',exist_ok=True)
for u,n,t in pg.evaluate("""()=>{const o=[],seen=new Set();__d.scene.traverse(m=>{for(const a of [].concat(m.material||[])){const t=a.map;if(!m.isMesh||!t?.image||seen.has(t.uuid))continue;seen.add(t.uuid);const i=t.image,c=document.createElement('canvas');c.width=Math.min(512,i.width||0);c.height=Math.min(512,i.height||0);if(!c.width||!c.height)continue;try{const g=c.getContext('2d');g.drawImage(i,0,0,c.width,c.height);o.push([t.uuid,i.src||'',c.toDataURL('image/png')]);}catch(e){try{const g=c.getContext('2d'),d=t.mipmaps?.[0]||i;if(d?.data?.length===d.width*d.height*4){c.width=d.width;c.height=d.height;g.putImageData(new ImageData(new Uint8ClampedArray(d.data),d.width,d.height),0,0);o.push([t.uuid,'data',c.toDataURL('image/png')]);}}catch(e){}}}});return o}"""):
    open(f'exp/tex/{u}.png','wb').write(base64.b64decode(t.split(',')[1]))
r=pg.evaluate("""()=>{const d=__d,T=d.T,out=[],B=[];let at=0;const M=new T.Matrix4(),I=new T.Matrix4(),v=new T.Vector3(),C=new T.Color();
d.scene.updateMatrixWorld(true);const inv=d.localCity.matrixWorld.clone().invert();
const O=[-139.6,164.45],n=Math.hypot(1,.055),st=(x,z)=>[((x-O[0])+(z-O[1])*.055)/n,((z-O[1])-(x-O[0])*.055)/n];
const near=(x,z)=>{const [u,w]=st(x,z);return u>-80&&u<66&&w>-48&&w<48};
const skip=/^(avaturn|Daytime sky|Rain|Contact|Shade|Parked contact|District guest|14th sidewalk guest|14th fallen|Dining|interior|warm interior|Traffic|Streetcar on|Tram)/;
d.scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||skip.test(o.name))return;let q=o,ok=true;while(q){if(!q.visible)ok=false;q=q.parent}if(!ok)return;
 const mats=[].concat(o.material),mat=mats[0],g=o.geometry,p=g?.attributes?.position;if(!p||!mat)return;const ix=g.index,c=ix?ix.count:p.count,N=o.isInstancedMesh?o.count:1;
 const pos=[],uv=[],uv1=[],col=[];const U=g.attributes.uv,W=g.attributes.uv1,K=mat.vertexColors?g.attributes.color:null;if(c*N>6e6)return;
 for(let i=0;i<N;i++){M.multiplyMatrices(inv,o.matrixWorld);C.set(1,1,1);if(o.isInstancedMesh){o.getMatrixAt(i,I);M.multiply(I);if(!near(M.elements[12],M.elements[14]))continue;if(o.instanceColor)o.getColorAt(i,C);}
  for(let k=0;k+2<c;k+=3){const t=[];let s=[0,0];for(let j=0;j<3;j++){const e=ix?ix.getX(k+j):k+j;v.fromBufferAttribute(p,e).applyMatrix4(M);t.push([v.x,v.y,v.z,e]);s[0]+=v.x/3;s[1]+=v.z/3;}
   if(!near(...s))continue;for(const a of t){pos.push(a[0],a[1],a[2]);uv.push(U?U.getX(a[3]):0,U?U.getY(a[3]):0);uv1.push(W?W.getX(a[3]):0,W?W.getY(a[3]):0);col.push(C.r*(K?K.getX(a[3]):1),C.g*(K?K.getY(a[3]):1),C.b*(K?K.getZ(a[3]):1));}}}
 if(!pos.length)return;const add=a=>{const f=new Float32Array(a);B.push(new Uint8Array(f.buffer));at+=f.byteLength;};add(pos);add(uv);add(uv1);add(col);
 const c3=mat.color||{r:1,g:1,b:1};out.push({name:o.name,verts:pos.length/3,color:[c3.r,c3.g,c3.b],alpha:mat.alphaTest||0,op:mat.transparent?mat.opacity:1,metal:mat.metalness||0,em:mat.emissive?[mat.emissive.r*mat.emissiveIntensity,mat.emissive.g*mat.emissiveIntensity,mat.emissive.b*mat.emissiveIntensity]:[0,0,0],cast:o.castShadow,finish:mat.userData?.finish||'',b14:!!mat.userData?.b14,mname:mat.name||'',side:mat.side,map:mat.map?mat.map.uuid:'',msrc:(mat.map?.image?.src||'').split('/').pop(),rep:mat.map?[mat.map.repeat.x,mat.map.repeat.y,mat.map.offset.x,mat.map.offset.y]:null,flip:mat.map?mat.map.flipY:true});});
 const all=new Uint8Array(at);let k=0;for(const b of B){all.set(b,k);k+=b.length;}window.__exp=all;return {parts:out,size:at,sun:d.look.dir,look:d.look,envrot:d.scene.environmentRotation.y,rot:d.localCity.matrixWorld.elements,spawn:d.where()}}""")
n=r['size'];f=open('exp/exp.bin','wb')
for a in range(0,n,9<<20):f.write(base64.b64decode(pg.evaluate("([a,s])=>{const b=__exp.subarray(a,a+s);let t='';for(let i=0;i<b.length;i+=32768)t+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(t)}",[a,9<<20])))
f.close();json.dump(r,open('exp/exp.json','w'));print(len(r['parts']),n/1e6,'MB verts',sum(p['verts'] for p in r['parts']),r['envrot'],r['look'],[round(x,4) for x in r['rot']])
g.close()
