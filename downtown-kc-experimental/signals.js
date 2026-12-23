// Phase 23. Every traffic light and walk signal in the district, driven by one clock.
// Mast placement follows the photos listed in PHASE_23.md: black poles, a level arm from the far
// right corner, one or two heads over the lanes, one on the pole. Baltimore has post heads only.
import * as T from './vendor/three.module.js';
import {JUNCTIONS,phase} from './traffic.js';
import {radial} from './hybrid.js';
import {look} from './hours.js';
export const clock={t:0};
export const heads=[],peds=[];
// Center of the amber lens, facing yaw. gap is the lens spacing, r the lens radius.
export const lens=(x,y,z,yaw,id,axis,gap=.36,r=.125)=>heads.push({x,y,z,yaw,id,axis,gap,r});
export const ped=(x,y,z,yaw,id,axis)=>peds.push({x,y,z,yaw,id,axis});
const NAMES={main:'Main St',walnut:'Walnut St',grand:'Grand Blvd',mcgee:'McGee St',oak:'Oak St',balt:'Baltimore Ave','12':'12th St','13':'13th St','14':'14th St',trumanN:'Truman Rd N Dr',trumanS:'Truman Rd S Dr'};
// Approaches whose masts already stand in the block files.
const BUILT={M12:'E',W12:'E',G12:'E',C12:'E',O12:'E',G13:'NS',G14:'NS',O13:'NS',OT:'NS',M14:'E'};

export function buildSignals(city,lanes){
  const boxes=[],tubes=[],blades=[];
  const O=new T.Object3D(),put=(list,x,y,z,w,h,d,yaw=0)=>{O.position.set(x,y,z);O.rotation.set(0,yaw,0);O.scale.set(w,h,d);O.updateMatrix();list.push(O.matrix.clone());};
  const face=(yaw,x,z,u,d)=>[x+Math.cos(yaw)*u+Math.sin(yaw)*d,z-Math.sin(yaw)*u+Math.cos(yaw)*d];
  const head=(x,y,z,yaw,id,axis)=>{put(boxes,x,y,z,.38,1.14,.26,yaw);for(let i=0;i<3;i++){const [a,b]=face(yaw,x,z,0,.23);put(boxes,a,y+.52-i*.36,b,.3,.03,.2,yaw);for(const q of [-.14,.14]){const [c,d]=face(yaw,x,z,q,.2);put(boxes,c,y+.46-i*.36,d,.03,.12,.14,yaw);}}
    const [a,b]=face(yaw,x,z,0,.136);lens(a,y,b,yaw,id,axis);};
  const walk=(x,z,yaw,id,axis)=>{const [a,b]=face(yaw,x,z,0,.27);put(boxes,a,2.72,b,.46,.46,.3,yaw);const [c,d]=face(yaw,x,z,0,.43);ped(c,2.72,d,yaw,id,axis);};
  for(const j of JUNCTIONS){
    if(!j.curb||j.rule)continue;
    const [w,e,n,s]=j.curb,xc=(w+e)/2,zc=(n+s)/2,skewX=z=>-.06*(z-zc),skewZ=x=>.055*(x-xc);
    const street={N:j.ns,S:j.ns,E:j.ew,W:j.ew};
    for(const dir of 'NESW'){
      const mine=lanes.filter(l=>l.lane.dir===dir&&l.joint?.id===j.id);if(!mine.length||(BUILT[j.id]||'').includes(dir))continue;
      const ns=dir==='N'||dir==='S',axis=ns?'NS':'EW',yaw={N:0,S:Math.PI,E:-Math.PI/2,W:Math.PI/2}[dir]-(ns?.06:.055);
      // Far right corner of the approach.
      let x,z;if(dir==='N'){z=n-2.2;x=e+skewX(z)+1.45;}if(dir==='S'){z=s+1.7;x=w+skewX(z)-1.05;}if(dir==='E'){x=e+1.7;z=s+skewZ(x)+1.05;}if(dir==='W'){x=w-2.4;z=n+skewZ(x)-1.45;}
      const lane=mine.filter(l=>!l.lane.bus).map(l=>l.lane.at(ns?z:x)),from=ns?x:z,reach=lane.map(v=>Math.abs(v-from)).sort((a,b)=>b-a),L=j.post?0:reach[0]+.35;
      const pole=j.post?4.6:6.9;put(tubes,x,pole/2,z,.2,pole,.2);put(tubes,x,.55,z,.42,1.1,.42);put(tubes,x,1.16,z,.3,.12,.3);put(tubes,x,pole+.05,z,.26,.1,.26);
      const inward={N:-1,S:1,E:-1,W:1}[dir],ux=ns?inward:0,uz=ns?0:inward,s2=ns?-.0*inward:0;
      if(L){
        put(boxes,x+ux*L/2,6.35,z+uz*L/2+(ns?ux*.055*L/2:0),ns?L:.13,.13,ns?.13:L,ns?-.055:0);
        const at=[...new Set(reach.length>1?reach.slice(0,2):[reach[0],Math.max(2.2,reach[0]-2.6)])].filter((v,i,a)=>v>1.6&&(i===0||a[0]-v>1.6));
        for(const d of at){const [a,b]=face(yaw,x+ux*d,z+uz*d+(ns?ux*.055*d:0),0,.2);head(a,6.2,b,yaw,j.id,axis);}
        const bx=1.75;blades.push({x:x+ux*bx,y:6.86,z:z+uz*bx,yaw,text:NAMES[ns?j.ew:j.ns]});
      }
      {const [a,b]=face(yaw,x,z,-Math.sign(dir==='N'||dir==='E'?1:1)*.0,.24);head(a,3.86,b,yaw,j.id,axis);}
      walk(x,z,yaw,j.id,axis);
      // The same corner serves the crossing at right angles.
      const other={N:-Math.PI/2,S:Math.PI/2,E:Math.PI,W:0}[dir]-(ns?.055:.06);walk(x,z,other,j.id,ns?'EW':'NS');
    }
  }
  const M=o=>{const m=new T.MeshStandardMaterial(o);radial(m,'fixture');return m;};
  const add=(name,g,m,list,cap=list.length)=>{const o=new T.InstancedMesh(g,m,Math.max(1,cap));list.forEach((q,i)=>o.setMatrixAt(i,q));o.count=list.length;o.name='Signals • '+name;o.frustumCulled=false;o.receiveShadow=true;city.add(o);return o;};
  const black=M({color:0x17191a,roughness:.5,metalness:.35});
  const poles=add('poles',new T.CylinderGeometry(.5,.5,1,12),black,tubes),arms=add('arms and housings',new T.BoxGeometry(),black,boxes);poles.castShadow=arms.castShadow=true;
  // Street names over the arms, both faces.
  {
    const texts=[...new Set(blades.map(b=>b.text))],c=document.createElement('canvas');c.width=512;c.height=Math.max(1,texts.length)*96;const g=c.getContext('2d');
    texts.forEach((t,i)=>{g.fillStyle='#1b2348';g.fillRect(0,i*96,512,96);g.strokeStyle='#e9e9e4';g.lineWidth=3;g.strokeRect(5,i*96+5,502,86);g.fillStyle='#f4f4ef';g.font='600 58px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(t,256,i*96+51,470);});
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const p=[],u=[],n=[],ix=[];for(const b of blades)for(const f of [0,Math.PI]){const y=b.yaw+f,i=texts.indexOf(b.text),o=p.length/3,W=1.9;for(const [a,h] of [[-1,0],[1,0],[1,1],[-1,1]]){const [X,Z]=face(y,b.x,b.z,a*W/2,.04);p.push(X,b.y+(h-.5)*.36,Z);u.push((a+1)/2,1-(i+1-h)/texts.length);n.push(Math.sin(y),0,Math.cos(y));}ix.push(o,o+1,o+2,o,o+2,o+3);}
    const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('normal',new T.Float32BufferAttribute(n,3));G.setAttribute('uv',new T.Float32BufferAttribute(u,2));G.setIndex(ix);
    const o=new T.Mesh(G,M({map,roughness:.6}));o.name='Signals • street names';city.add(o);
  }
  // Lenses: every lens has a dark disc, the lit ones get a second, bright disc in front.
  const disc=new T.CircleGeometry(1,20),spot=(h,i,d)=>{O.position.set(h.x+Math.sin(h.yaw)*d,h.y+(1-i)*h.gap,h.z+Math.cos(h.yaw)*d);O.rotation.set(0,h.yaw,0);O.scale.setScalar(h.r*(d>.008?1.0:1.12));O.updateMatrix();return O.matrix.clone();};
  const dark=[];for(const h of heads)for(let i=0;i<3;i++)dark.push(spot(h,i,.004));
  const off=add('unlit lenses',disc,M({color:0xffffff,roughness:.3}),dark),tint=[0x3a0f0c,0x37280a,0x08291c].map(c=>new T.Color(c));dark.forEach((_,i)=>off.setColorAt(i,tint[i%3]));
  const power=2.0+1.6*look.dusk,lit=[0xff2414,0xffa012,0x18ffa0].map((c,i)=>add(['red','amber','green'][i]+' lenses',disc,M({color:0x111111,roughness:.4,emissive:c,emissiveIntensity:power}),[],heads.length));
  const place=heads.map(h=>[0,1,2].map(i=>spot(h,i,.012)));
  // Walk signals share one drawn atlas: a walker, a raised hand, and the hand with its countdown.
  const cells=8,atlas=document.createElement('canvas');atlas.width=1024;atlas.height=1024;const g=atlas.getContext('2d');g.fillStyle='#050505';g.fillRect(0,0,1024,1024);
  const cell=(i,fn)=>{g.save();g.translate(i%cells*128,(i/cells|0)*128);fn();g.restore();};
  const man=()=>{g.fillStyle='#ffffff';g.strokeStyle='#ffffff';g.lineCap='round';g.beginPath();g.arc(58,26,9,0,7);g.fill();g.lineWidth=13;g.beginPath();g.moveTo(56,44);g.lineTo(54,72);g.stroke();g.lineWidth=9;g.beginPath();g.moveTo(54,72);g.lineTo(70,92);g.lineTo(74,110);g.moveTo(54,72);g.lineTo(42,92);g.lineTo(28,106);g.stroke();g.lineWidth=7;g.beginPath();g.moveTo(56,44);g.lineTo(74,60);g.lineTo(84,54);g.moveTo(56,44);g.lineTo(38,56);g.lineTo(34,72);g.stroke();};
  const hand=()=>{g.fillStyle=g.strokeStyle='#ff7a1c';g.lineCap='round';g.lineWidth=8;for(const [x,t] of [[24,40],[34,28],[44,26],[54,34]]){g.beginPath();g.moveTo(x,t);g.lineTo(x,70);g.stroke();}g.beginPath();g.roundRect(20,62,39,36,10);g.fill();g.lineWidth=9;g.beginPath();g.moveTo(56,84);g.lineTo(68,66);g.stroke();};
  const digits=n=>{g.fillStyle='#ff7a1c';g.font='700 54px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(n,96,68,60);};
  cell(0,man);cell(1,hand);for(let n=1;n<=18;n++){cell(1+n,()=>{hand();digits(n);});cell(20+n,()=>digits(n));}
  const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const glow=new T.MeshStandardMaterial({map,emissiveMap:map,color:0xffffff,emissive:0xffffff,emissiveIntensity:1.5+1.0*look.dusk,roughness:.6});glow.userData.labelAtlas=true;
  glow.onBeforeCompile=s=>{s.vertexShader='attribute vec4 labelRect;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv=labelRect.xy+uv*labelRect.zw; vEmissiveMapUv=vMapUv;');};
  glow.customProgramCacheKey=()=>'walk-signal-atlas-v1';radial(glow,'fixture');
  const plane=new T.PlaneGeometry(.4,.4),rect=new T.InstancedBufferAttribute(new Float32Array(peds.length*4),4);plane.setAttribute('labelRect',rect);
  const list=peds.map(p=>{O.position.set(p.x,p.y,p.z);O.rotation.set(0,p.yaw,0);O.scale.setScalar(1);O.updateMatrix();return O.matrix.clone();});
  add('walk signals',plane,glow,list);
  const groups=new Map(),key=h=>h.id+h.axis;for(const h of [...heads,...peds])groups.set(key(h),[h.id,h.axis]);
  let carKey='',walkKey='';
  return ()=>{
    const now=new Map();let a='',b='';const blink=clock.t%1<.55;
    for(const [k,[id,axis]] of groups){const p=phase(id,axis,clock.t);p.cell=p.walk==='walk'?0:p.walk==='stop'?1:(blink?1:20)+Math.max(1,Math.min(18,p.left));now.set(k,p);a+=p.car;b+=p.cell+',';}
    if(a!==carKey){carKey=a;for(const m of lit)m.count=0;heads.forEach((h,i)=>{const s='ryg'.indexOf(now.get(key(h)).car),m=lit[s];m.setMatrixAt(m.count++,place[i][s]);});for(const m of lit){m.instanceMatrix.needsUpdate=true;m.visible=m.count>0;}}
    if(b!==walkKey){walkKey=b;peds.forEach((p,i)=>{const c=now.get(key(p)).cell;rect.setXYZW(i,(c%cells)/cells+.002,1-((c/cells|0)+1)/cells+.002,1/cells-.004,1/cells-.004);});rect.needsUpdate=true;}
  };
}
