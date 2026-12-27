// Phase 18. 14th and 13th between Main and Walnut, plus the brick walls just
// south of 14th. Survey grid before geo-frame alignment, like walnut.js.
// Evidence and limits are in PHASE_18.md. Visual only: no physics proxies here.
import * as T from './vendor/three.module.js';
import {radial,EAST,eastDetail} from './hybrid.js';
import {buildTwelfth} from './twelfth.js';
import {look} from './hours.js';
import {options} from './options.js';
import {fit} from './memory.js';
import {seeded} from './district-materials.js';
import {mapMeters} from './finishes.js';
import {buildGrand} from './grand.js';
import {buildOak} from './oak.js';
import {buildMainSouth} from './main-south.js';
import {buildThreeLight} from './three-light.js';

const BRICK=[.80,.81,.76],RED=[1.0,1.0,.92],DEEP=[.62,.63,.62],LIME=[.83,.80,.72],TAN=[.76,.69,.53];
const noise=(a,b)=>.5+.27*Math.sin(a*.61+b*.37)+.23*Math.sin(a*.217-b*1.13+1.9);

function canvas(w,h,paint,color=true){
  const c=document.createElement('canvas'),k=fit(w,h),g=c.getContext('2d');
  // Phones paint at the size they keep, so the full-size picture never exists.
  c.width=Math.round(w*k);c.height=Math.round(h*k);if(k<1)g.scale(c.width/w,c.height/h);paint(g,w,h);
  const t=new T.CanvasTexture(c);if(color)t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
function stoneMap(){
  const r=seeded(551);
  return canvas(512,512,(g,s)=>{
    g.fillStyle='#e9e6df';g.fillRect(0,0,s,s);
    // Four courses of large cut slabs over 2.4 m, each slab with its own value.
    for(let row=0;row<4;row++)for(let k=-1;k<3;k++){
      const x=k*256+(row%2)*128,y=row*128,v=222+r()*30|0;
      g.fillStyle=`rgb(${v},${v-3-r()*6|0},${v-10-r()*13|0})`;g.fillRect(x+1.5,y+1.5,253,125);
      for(let j=0;j<26;j++){g.fillStyle=`rgba(${r()<.5?'95,85,68':'255,252,240'},${.02+.05*r()})`;g.fillRect(x+r()*230,y+r()*120,8+r()*60,1+r()*4);}
    }
  });
}
// Generic lit interiors for storefront glass. No real layout is claimed.
function interior(dining){
  const r=seeded(dining?4412:4410);
  return canvas(1024,512,(g,w,h)=>{
    const b=g.createLinearGradient(0,0,0,h);b.addColorStop(0,dining?'#2a1d15':'#4a4036');b.addColorStop(.5,dining?'#5d3f29':'#8a7a66');b.addColorStop(1,dining?'#20160f':'#4d4338');g.fillStyle=b;g.fillRect(0,0,w,h);
    const goods=['#b9a58a','#7d6a55','#d8cbb4','#5b6b70','#8c4a3a','#c4b08c','#445058','#a8764a','#e6ddcb','#6d7a5c'];
    if(dining){
      for(let u=0;u<4;u++){const x=u*256+34;g.fillStyle='#1c130d';g.fillRect(x,120,188,130);
        for(let k=0;k<3;k++){g.fillStyle='#7c5733';g.fillRect(x,160+k*42,188,4);let q=x+5;while(q<x+180){const c=16+r()*15;g.fillStyle=['#b98a3f','#4c6b45','#caa56b','#7a3b26','#d9c9a4'][r()*5|0];g.fillRect(q,160+k*42-c,4.5,c);q+=8+r()*3;}}
        g.fillStyle='#8a6240';g.fillRect(x-20,285,226,12);g.fillStyle='#3a271a';g.fillRect(x-14,297,214,88);}
      for(let i=0;i<8;i++){const x=20+i*128+r()*20;g.fillStyle='#120d0a';for(const e of [0,64]){g.fillRect(x+e,378,26,7);g.fillRect(x+e+(e?21:0),340,5,120);g.fillRect(x+e+4,385,4,80);}g.fillStyle='#a5764a';g.fillRect(x+12,372,66,7);g.fillStyle='#1a120d';g.fillRect(x+42,379,6,90);g.fillStyle='rgba(255,214,140,.9)';g.fillRect(x+42,360,6,11);}
    }else{
      g.fillStyle='#b9ab95';g.fillRect(0,96,w,200);
      for(let u=0;u<5;u++){const x=u*205+18;g.fillStyle='#6e573f';g.fillRect(x,128,150,176);
        for(let k=0;k<4;k++){const y=134+k*43;g.fillStyle='#d5c5a8';g.fillRect(x+4,y,142,37);let q=x+8;while(q<x+138){const a=7+r()*20,c=9+r()*24;g.fillStyle=goods[r()*goods.length|0];g.fillRect(q,y+37-c,Math.min(a,x+143-q),c);q+=a+2+r()*5;}}}
      for(let i=0;i<4;i++){const x=70+i*250;g.fillStyle='#8f6b46';g.fillRect(x-70,372,160,10);g.fillStyle='#54402c';g.fillRect(x-62,382,8,90);g.fillRect(x+74,382,8,90);for(let k=0;k<7;k++){const c=14+r()*24;g.fillStyle=goods[r()*goods.length|0];g.fillRect(x-62+k*21,372-c,15,c);}}
    }
    for(let i=0;i<9;i++){const x=58+i*113,y=62+(i%2)*16,q=g.createRadialGradient(x,y,2,x,y,78);q.addColorStop(0,'rgba(255,230,176,.95)');q.addColorStop(.12,'rgba(255,208,138,.5)');q.addColorStop(1,'rgba(255,190,110,0)');g.fillStyle='#15110d';g.fillRect(x-1,0,2,y);g.fillStyle=q;g.fillRect(x-78,y-78,156,156);}
    const s=g.createLinearGradient(0,0,w*.7,h);s.addColorStop(0,'rgba(190,210,222,.34)');s.addColorStop(.45,'rgba(120,142,156,.10)');s.addColorStop(1,'rgba(16,20,24,.42)');g.fillStyle=s;g.fillRect(0,0,w,h);
  });
}
function panelMap(){
  const r=seeded(77);
  return canvas(512,512,(g,s)=>{for(let y=0;y<3;y++)for(let x=0;x<2;x++){const v=205+r()*22|0;g.fillStyle=`rgb(${v},${v+1},${v+3})`;g.fillRect(x*256,y*171,256,171);}
    g.strokeStyle='#6c7276';g.lineWidth=3;for(let y=0;y<3;y++){g.beginPath();g.moveTo(0,y*171);g.lineTo(s,y*171);g.stroke();}for(let x=0;x<2;x++){g.beginPath();g.moveTo(x*256,0);g.lineTo(x*256,s);g.stroke();}
    for(let i=0;i<60;i++){g.fillStyle=`rgba(70,74,78,${r()*.05})`;g.fillRect(r()*s,r()*s,3+r()*9,40+r()*160);}});
}
function glowMap(){
  const r=seeded(87);
  return canvas(256,256,(g,s)=>{
    g.fillStyle='#17110c';g.fillRect(0,0,s,s);
    for(let i=0;i<34;i++){
      const x=r()*s,y=20+r()*170,d=5+r()*24,q=g.createRadialGradient(x,y,0,x,y,d);
      q.addColorStop(0,`rgba(255,${180+r()*40|0},${95+r()*60|0},${.35+.5*r()})`);q.addColorStop(1,'rgba(255,170,80,0)');
      g.fillStyle=q;g.fillRect(x-d,y-d,2*d,2*d);
    }
    g.fillStyle='#0d0a08';for(let i=0;i<12;i++)g.fillRect(r()*s,170+r()*30,14+r()*30,90);
  });
}

// Solid boxes for the parts that stand proud of the surveyed walls:
// [x0,z0,x1,z1,side,outer face,height]. district.js adds them to collision.
export const solids=[
  [-89.75,157.72,-78,158.26,1,.5,3],[-88.3,160.02,-65.5,161.25,1,.05,2.2],[-90.2,159,-88.3,159.1,1,1.0,.75],[-66,158.9,-61,159.18,1,.26,3],[-61.35,160.88,-57.1,161.14,1,.26,3],[-57,156.8,-49.7,157.2,1,.42,3],
  [-49.7,157.2,-28.9,158.5,1,.7,3],[-49.2,160.95,-29.4,162.15,1,.08,1.3],[-28.75,161.34,-15.35,162.12,1,.7,3],
  [-92.55,180.95,-86.75,181.3,-1,.36,3],[-86.8,179.42,-16.9,183.78,-1,.5,3],
  ...[-47.4,-45.9,-44.4,-30.6,-29.1,-20.6,-19.1].map(x=>[x-.45,168+.063*(x+79.4)-7.5,x+.45,168+.063*(x+79.4)-7.5,1,1,.95]),
  [-111.48,178.38,-123.3,177.72,1,.42,3],[-111.9,177.96,-112.5,190,-1,.42,3],[-112.0,181.5,-112.4,188.2,-1,2.1,1.55],
  [-113.08,190,-114.2,212,-1,.34,3],[-90.86,182.6,-92.7,214.9,1,.36,3],
  [-110.72,151.75,-109.83,143.9,1,.62,3],
  [-109.92,159.95,-109.54,153.35+4.15,1,1.95,.95],[-114.83,158.68,-109.86,158.98,1,.97,.95],[-109.65,155.1,-109.46,151.75,1,1.75,.7], // Chipotle planter walls, bench14.js
  [-181.2,2.32,-169.7,2.92,1,.46,3],[-161,3.38,-127.6,5.12,1,.46,3],
  [-128.2,21,-122.6,21.32,-1,1.02,1.1],[-122.6,21.32,-116.6,21.72,-1,1.02,1.1],[-116.6,21.72,-111.4,22.55,-1,1.02,1.1],[-111.4,22.55,-106.6,24.4,-1,1.02,1.1]
];

export function crossBlocks(owner,clay,relief){
  const lists=new Map(),cube=new T.BoxGeometry(),M=new T.Object3D();
  // Every instanced box shares one draw per material family.
  const mats={
    paint:new T.MeshStandardMaterial({roughness:.72}),
    metal:new T.MeshStandardMaterial({roughness:.43,metalness:.55}),
    glow:new T.MeshStandardMaterial({roughness:.6,emissive:0xffc67a,emissiveIntensity:.42+1.5*look.dusk}),
    yellow:new T.MeshStandardMaterial({color:0xf3d24c,roughness:.5,emissive:0xffd23c,emissiveIntensity:.65+1.7*look.dusk})
  };
  function box(x,y,z,w,h,d,c,yaw=0,kind='paint',tilt=0){
    if(!lists.has(kind))lists.set(kind,[]);
    M.position.set(x,y,z);M.rotation.set(tilt,yaw,0,'YXZ');M.scale.set(w,h,d);M.updateMatrix();
    lists.get(kind).push([M.matrix.clone(),new T.Color(c)]);
  }
  const quads={},pots=[],extra={};
  function quad(kind,p,n,uv,col){
    const q=quads[kind]??={v:[],n:[],u:[],c:[]};
    const e=(i,j)=>p[j].map((v,k)=>v-p[i][k]),a=e(0,1),b=e(0,2);
    const f=(a[1]*b[2]-a[2]*b[1])*n[0]+(a[2]*b[0]-a[0]*b[2])*n[1]+(a[0]*b[1]-a[1]*b[0])*n[2];
    for(const i of f>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]){q.v.push(...p[i]);q.n.push(...n);q.u.push(...uv[i]);q.c.push(...col[i]);}
  }
  // A straight frontage. s runs from a to b, d is distance out from the line.
  function front(a,b,side){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/len,(b[1]-a[1])/len],n=[-u[1]*side,u[0]*side];
    const yaw=Math.atan2(-u[1],u[0]);
    const at=(s,y,d)=>[a[0]+u[0]*s+n[0]*d,y,a[1]+u[1]*s+n[1]*d];
    const F={len,u,n,yaw,at,side,
      bar(s,y,d,w,h,t,c,kind){const p=at(s,y,d);box(p[0],y,p[2],w,h,t,c,yaw,kind);}};
    return F;
  }
  function shade(s,y,d,k,ledges,seed,edge){
    const w=noise(s+seed,y*.6);
    let v=1-(.10+.34*w)*Math.exp(-1.35*Math.max(0,y-.2));
    for(const h of ledges)if(y<h+.01)v*=1-(.13+.24*noise(s*2.3+seed,h))*Math.exp(-1.9*(h-y));
    v*=.93+.11*noise(s*.33+seed,y*.27);
    if(edge)v*=1-.18*Math.exp(-3*edge);
    return k.map(c=>c*v);
  }
  // Wall with real openings, 1 m grime sampling and returns at each opening.
  function wall(F,kind,s0,s1,y0,y1,d,tint,{holes=[],ledges=[y1],seed=0,reveal=.24,scale=2.1,step=1}={}){
    const cuts=(a,b,list,step)=>{
      const k=[a,b,...list.filter(v=>v>a&&v<b)].sort((p,q)=>p-q),o=[a];
      for(let i=1;i<k.length;i++){const n=Math.max(1,Math.ceil((k[i]-k[i-1])/step-1e-6));for(let j=1;j<=n;j++)o.push(k[i-1]+(k[i]-k[i-1])*j/n);}
      return o.filter((v,i)=>!i||v-o[i-1]>1e-4);
    };
    const S=cuts(s0,s1,holes.flatMap(h=>[h[0],h[1]]),1.5*step),Y=cuts(y0,y1,[...holes.flatMap(h=>[h[2],h[3]]),y0+.35,...ledges.map(h=>h-.35)],1.1*step);
    const N=[F.n[0],0,F.n[1]],uv=(s,y)=>[(s+seed)/scale,y/scale];
    for(let i=1;i<S.length;i++)for(let j=1;j<Y.length;j++){
      const a=S[i-1],b=S[i],l=Y[j-1],h=Y[j],m=(a+b)/2,k=(l+h)/2;
      if(holes.some(q=>m>q[0]&&m<q[1]&&k>q[2]&&k<q[3]))continue;
      const c=(s,y)=>shade(s,y,d,tint,ledges,seed);
      quad(kind,[F.at(a,l,d),F.at(b,l,d),F.at(b,h,d),F.at(a,h,d)],N,[uv(a,l),uv(b,l),uv(b,h),uv(a,h)],[c(a,l),c(b,l),c(b,h),c(a,h)]);
    }
    for(const [a,b,l,h] of holes){
      const e=d-reveal,U=[F.u[0],0,F.u[1]],dk=tint.map(c=>c*.55),lt=tint.map(c=>c*.8);
      const put=(p,n,t)=>quad(kind,p,n,[[0,0],[reveal/scale,0],[reveal/scale,(h-l)/scale],[0,(h-l)/scale]],[t,dk,dk,t]);
      put([F.at(a,l,d),F.at(a,l,e),F.at(a,h,e),F.at(a,h,d)],U,lt);
      put([F.at(b,l,d),F.at(b,l,e),F.at(b,h,e),F.at(b,h,d)],U.map(v=>-v),lt);
      quad(kind,[F.at(a,h,d),F.at(b,h,d),F.at(b,h,e),F.at(a,h,e)],[0,-1,0],[[0,0],[(b-a)/scale,0],[(b-a)/scale,.06],[0,.06]],[dk,dk,dk,dk]);
      if(l<4)quad(kind,[F.at(a,l,d),F.at(b,l,d),F.at(b,l,e),F.at(a,l,e)],[0,1,0],[[0,0],[(b-a)/scale,0],[(b-a)/scale,.06],[0,.06]],[lt,lt,dk,dk]);
    }
  }
  function side(F,kind,s,y0,y1,d0,d1,tint,dir){
    const N=[F.u[0]*dir,0,F.u[1]*dir],n=Math.ceil((y1-y0)/1.2);
    for(let i=0;i<n;i++){
      const l=y0+(y1-y0)*i/n,h=y0+(y1-y0)*(i+1)/n,c=y=>shade(s,y,0,tint,[y1],7);
      quad(kind,[F.at(s,l,d0),F.at(s,l,d1),F.at(s,h,d1),F.at(s,h,d0)],N,[[d0/2.1,l/2.1],[d1/2.1,l/2.1],[d1/2.1,h/2.1],[d0/2.1,h/2.1]],[c(l),c(l),c(h),c(h)]);
    }
  }
  let paneSeed=1;
  // Reflective glass with mullions. rows may be a count or explicit fractions.
  function glazing(F,s0,s1,y0,y1,d,cols,rows,color=0x74797a,{kind='glass',bar=.055,tint=[1,1,1],sill=0}={}){
    const N=[F.n[0],0,F.n[1]],r=seeded(paneSeed++*97),y=Array.isArray(rows)?[0,...rows,1]:Array.from({length:rows+1},(_,i)=>i/rows);
    for(let i=0;i<cols;i++)for(let j=1;j<y.length;j++){
      const a=s0+(s1-s0)*i/cols,b=s0+(s1-s0)*(i+1)/cols,l=y0+(y1-y0)*y[j-1],h=y0+(y1-y0)*y[j],v=.84+.27*r(),c=tint.map(t=>t*v);
      // Very small normal differences keep neighboring panes from reflecting as one sheet.
      const t=[N[0]+(r()-.5)*.016,(r()-.5)*.016,N[2]+(r()-.5)*.016];
      quad(kind,[F.at(a,l,d),F.at(b,l,d),F.at(b,h,d),F.at(a,h,d)],t,[[i/cols,y[j-1]],[(i+1)/cols,y[j-1]],[(i+1)/cols,y[j]],[i/cols,y[j]]],[c,c,c,c]);
    }
    for(let i=0;i<=cols;i++)F.bar(s0+(s1-s0)*i/cols,(y0+y1)/2,d+.03,i&&i<cols?bar:bar*1.7,y1-y0,.09,color,'metal');
    y.forEach((v,j)=>F.bar((s0+s1)/2,y0+(y1-y0)*v,d+.03,s1-s0,j&&j<y.length-1?bar:bar*1.7,.09,color,'metal'));
    if(sill)F.bar((s0+s1)/2,y0-.05,d+.18,s1-s0+.16,.1,.36,sill);
  }
  function awning(F,s0,s1,top,low,d,out,c,val=.24){
    const k=new T.Color(c),v=x=>[k.r*x,k.g*x,k.b*x],N=new T.Vector3(F.n[0],out/(top-low),F.n[1]).normalize().toArray();
    const n=Math.max(2,Math.round((s1-s0)/.9));
    for(let i=0;i<n;i++){
      const a=s0+(s1-s0)*i/n,b=s0+(s1-s0)*(i+1)/n,q=.9+.13*((i*7)%3)/2;
      quad('cloth',[F.at(a,low,d+out),F.at(b,low,d+out),F.at(b,top,d),F.at(a,top,d)],N,[[0,0],[1,0],[1,1],[0,1]],[v(q),v(q),v(q*.72),v(q*.72)]);
    }
    quad('cloth',[F.at(s0,low-val,d+out),F.at(s1,low-val,d+out),F.at(s1,low,d+out),F.at(s0,low,d+out)],[F.n[0],0,F.n[1]],[[0,0],[1,0],[1,1],[0,1]],[v(.8),v(.8),v(.95),v(.95)]);
    for(const [s,q] of [[s0,-1],[s1,1]])quad('cloth',[F.at(s,low,d),F.at(s,low,d+out),F.at(s,top,d),F.at(s,top,d)],[F.u[0]*q,0,F.u[1]*q],[[0,0],[1,0],[0,1],[0,1]],[v(.6),v(.75),v(.7),v(.7)]);
  }
  function lettering(text,x,y,z,w,h,yaw,{bg='#1b1d1c',fg='#f0dfb5',vertical=false,font='Georgia',lit=.25}={}){
    const map=canvas(vertical?192:1024,vertical?1024:256,(g,W,H)=>{
      g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle=fg;g.lineWidth=5;g.strokeRect(9,9,W-18,H-18);
      g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
      if(vertical){const p=(H-60)/text.length;g.font=`700 ${Math.min(p*.93,120)|0}px ${font}`;[...text].forEach((c,i)=>g.fillText(c,W/2,30+p*(i+.54)));}
      else{g.font=`700 150px ${font}`;g.fillText(text,W/2,H/2+6,W-90);}
    });
    const m=new T.MeshStandardMaterial({map,roughness:.6,emissive:0xffffff,emissiveMap:map,emissiveIntensity:lit+look.dusk*.9,side:T.FrontSide});
    radial(m,'fixture');const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.y=yaw;o.name='Cross blocks • '+text;owner.add(o);
  }
  // Remove superseded render triangles only. Collision triangles are separate.
  function cull(name,inside){
    owner.parent?.traverse?.(()=>{});
    let root=owner;while(root.parent)root=root.parent;
    root.traverse(o=>{
      if(!o.isMesh||!name.test(o.name))return;
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=g.attributes.position,keep=[];
      for(let i=0;i<p.count;i+=3){
        const c=[0,1,2].map(k=>(p.getComponent(i,k)+p.getComponent(i+1,k)+p.getComponent(i+2,k))/3);
        if(!inside(...c))keep.push(i,i+1,i+2);
      }
      if(keep.length===p.count)return;
      const out=new T.BufferGeometry();
      for(const [k,a] of Object.entries(g.attributes)){const v=[];for(const i of keep)for(let j=0;j<a.itemSize;j++)v.push(a.getComponent(i,j));out.setAttribute(k,new T.Float32BufferAttribute(v,a.itemSize));}
      o.geometry=out;
    });
  }

  neighbors();chophouse();service();sushi();chipotle();arena();
  overhead([-178,-166.4,-154.8,-143.2,-131.6,-120,-109.4],x=>164.45+(x+139.6)*.055,-.055,'Main to Walnut');
  crossing([[-103.9,162.75],[-92.35,163.45],[-93.05,171.3],[-104.35,170.55]],'14th and Walnut • concrete center');
  market();copaken();
  clearBlock();countyRoad();panels();hooley();retail();markers();evergreens();
  overhead([-86,-74.6,-63.2,-51.8,-40.4,-29],x=>168+(x+79.4)*.063,-.063,'Walnut to Grand');
  // Lit colors for signals and neon trim.
  for(const [k,c,e] of [['lampr',0xff3a28,1.2],['lampg',0x4dff8e,1.1],['neon',0xff2c38,.75]])mats[k]=new T.MeshStandardMaterial({color:0xffffff,roughness:.5,emissive:c,emissiveIntensity:e+1.2*look.dusk});
  const steel=new T.MeshStandardMaterial({color:0xaeb3b5,roughness:.4,metalness:.6,side:T.DoubleSide});radial(steel,'fixture');
  const kitGrand={box,quad,front,wall,side,glazing,awning,lettering,cull,beam,extra,canvas,owner,clay,relief,steel,kit:gardenKit};
  buildGrand(kitGrand);buildOak(kitGrand);buildTwelfth(kitGrand);buildMainSouth(kitGrand);buildThreeLight(kitGrand);
  finish();

  // The rest of the 14th and Walnut brick buildings used oversized, near-black
  // courses. Give them the same scale and range as the photos.
  function neighbors(){
    const tones={'Building 186583315':0xf3efe2,'Building 195846019':0xfff4e6,'Building 14367343':0xe9e2d6,'181 East 14th Street':0xfff8ea,'Building 1084359213':0xfffaf0,'Building 186583444':0xe6ddd2};
    let root=owner;while(root.parent)root=root.parent;
    root.traverse(o=>{
      if(!o.isMesh||!(o.name in tones)||!['heritage','historic','district','brick'].includes(o.material.userData.finish))return;
      const m=new T.MeshStandardMaterial({map:clay,normalMap:relief,normalScale:new T.Vector2(.5,-.5),color:tones[o.name],roughness:.94,side:T.DoubleSide});
      m.userData={finish:'heritage',meters:2.1};mapMeters(o.geometry,2.1);radial(m,'surface');o.material=m;
    });
  }

  // 801 Chophouse, southwest corner of 14th and Walnut.
  // lvl5 266853268474716, 496193674907322, 4447579115308973, 3032143457019894.
  function chophouse(){
    cull(/^HD Building 186583315 - (canopy|soffit|rod)$/,(x,y,z)=>x>-123.6&&z<180);
    const D=.42,N=front([-111.9+D,178.38],[-123.3,177.72],1),E=front([-111.9,178.38-D],[-112.50,190.0],-1);
    const green=0x1d4a37,top=10.15;
    // Four large grid windows on 14th, continuing the existing storefront line.
    const ground=[[1.25,5.35],[6.45,10.55]],upper=[[1.7,4.9],[6.9,10.1]];
    wall(N,'brick',0,N.len,0,top,D,BRICK,{holes:[...ground.map(([a,b])=>[a,b,.95,3.72]),...upper.map(([a,b])=>[a,b,5.4,8.25])],ledges:[4.25,9.7],seed:3});
    for(const [a,b] of ground){glazing(N,a,b,.95,3.72,D-.23,4,[.36,.72],0x85898a,{sill:0xa79d8c,tint:[.62,.64,.64]});}
    for(const [a,b] of upper){glazing(N,a,b,5.4,8.25,D-.23,3,2,0x3d4443,{tint:[.5,.54,.55]});awning(N,a-.3,b+.3,8.75,6.35,D,1.35,green);
      for(const y of [6.36])N.bar((a+b)/2,y,D+1.36,b-a+.62,.035,.02,0xf0dc8a,'yellow');}
    const eg=[[.95,3.2],[6.05,8.35]],eu=[[1.2,3.7],[6.1,8.3]];
    wall(E,'brick',0,E.len,0,top,D,BRICK,{holes:[...eg.map(([a,b])=>[a,b,.95,3.72]),[3.95,5.55,.62,3.72],...eu.map(([a,b])=>[a,b,5.4,8.25])],ledges:[4.25,9.7],seed:14});
    for(const [a,b] of eg)glazing(E,a,b,.95,3.72,D-.23,2,[.36,.72],0x85898a,{sill:0xa79d8c,tint:[.62,.64,.64]});
    glazing(E,3.95,5.55,.62,3.72,D-.22,2,[.74],0x8d9191,{tint:[.6,.62,.62]});
    for(const s of [4.66,4.84])E.bar(s,1.62,D-.12,.035,.62,.05,0xc3c6c4,'metal');
    glazing(E,...eu[0],5.4,8.25,D-.23,3,2,0x3d4443,{tint:[.5,.54,.55]});glazing(E,...eu[1],5.4,8.25,D-.23,2,3,0x3d4443,{tint:[.5,.54,.55]});
    awning(E,.9,4,8.75,6.35,D,1.35,green);E.bar(2.45,6.36,D+1.36,3.12,.035,.02,0xf0dc8a,'yellow');
    side(E,'brick',E.len,0,top,D,-1.6,BRICK,1);
    // Canopy wraps the corner with two thin yellow light lines.
    for(const [F,s,w,d] of [[N,5.3,12.2,D],[E,3.2,8.0,D]]){
      F.bar(s,4.18,d+.78,w,.3,1.75,0x24282a,'metal');F.bar(s,4.02,d+.74,w-.3,.03,1.5,0x4b4c49);
      for(const y of [4.09,4.27])F.bar(s,y,d+1.67,w,.038,.035,0xf3d24c,'yellow');
      for(let i=0;i<4;i++)F.bar(s-w/2+w*(i+.5)/4,3.99,d+.8,.16,.03,.16,0xffdfa3,'glow');
    }
    for(const [F,w] of [[N,N.len],[E,E.len]]){
      F.bar(w/2,9.86,D+.08,w+.2,.18,.24,0xb4aa99);F.bar(w/2,10.16,D+.2,w+.5,.34,.62,0xa9a59b);
      F.bar(w/2,4.72,D+.03,w,.1,.08,0x9a5f4c);
    }
    for(const [F,s] of [[N,.62],[N,5.9],[N,11],[E,.45],[E,3.58],[E,5.8]]){F.bar(s,2.86,D+.08,.17,.34,.14,0xf6e2bd,'glow');F.bar(s,2.86,D+.03,.24,.42,.08,0x4c4a45,'metal');}
    // Entrance landing, steps toward 14th and the railed ramp along Walnut.
    E.bar(4.75,.4,1.2,2.5,.4,1.6,0xaaa79e);
    for(let i=0;i<2;i++)E.bar(3.3-i*.34,.34-i*.12,1.2,.34,.24-i*.02,1.55,0xb2afa6);
    E.bar(8,.44,1.26,4.2,.46,1.72,0xa9a69d);
    for(let s=5.9;s<10.1;s+=.14)E.bar(s,1.12,2.06,.022,.92,.022,0x1e2122,'metal');
    for(const y of [.72,1.6])E.bar(8,y,2.06,4.2,.05,.05,0x1e2122,'metal');
    // Plain letters in place of the neon blade.
    const p=E.at(.35,0,1.52);
    box(p[0],7.1,p[2],1.24,4.3,.3,0x1c2a24,E.yaw+Math.PI/2);
    for(const y of [5.6,8.6]){const q=E.at(.35,y,.74);box(q[0],y,q[2],.7,.06,.06,0x202325,E.yaw+Math.PI/2,'metal');}
    for(const sgn of [-1,1]){const q=E.at(.35+sgn*.157,0,1.52);lettering('CHOPHOUSE',q[0],7.1,q[2],1.12,4.16,Math.atan2(E.u[0]*sgn,E.u[1]*sgn),{vertical:true,bg:'#173527',fg:'#f1dc9b',lit:.35});}
  }

  // Brick wing south of the restaurant. lvl5 836163956986607, 154298829994844.
  function service(){
    const F=front([-113.08,190.0],[-114.2,212.0],-1),L=F.len;
    const tall=[2.1,5.5,8.9],high=[13.2,17.3],w=1.75;
    const holes=[...tall.flatMap(s=>[[s,s+w,.75,8.45]]),...high.map(s=>[s,s+w,5.35,8.45]),[12.95,14.55,.12,2.62],[17.15,20.45,.1,4.05]];
    wall(F,'brick',0,L,0,10.5,.32,RED,{holes,ledges:[10.2],seed:29});
    side(F,'brick',L,0,10.5,.32,-.7,RED,1);
    for(const s of tall){
      glazing(F,s,s+w,.75,4.55,.08,3,[.25,.72],0x8c9390,{sill:0xa79d8c});
      F.bar(s+w/2,4.95,.12,w,.8,.1,0x8fa08c);glazing(F,s,s+w,5.35,8.45,.08,3,4,0x8c9390);
    }
    for(const s of high)glazing(F,s,s+w,5.35,8.45,.08,3,4,0x8c9390,{sill:0xa79d8c});
    // Orange double door, pale sectional door, lights and bollards.
    F.bar(13.75,1.36,.12,1.56,2.5,.07,0xcf7a42);F.bar(13.75,1.36,.165,.022,2.46,.02,0x8f4d27);
    for(const s of [13.62,13.88])F.bar(s,1.22,.18,.035,.3,.05,0x45433e,'metal');
    for(let i=0;i<8;i++)F.bar(18.8,.36+i*.49,.11,3.28,.475,.07,i%2?0xb9b8b1:0xc1c0b8);
    for(const s of [13.75,18.8])F.bar(s,s<15?3.05:4.42,.47,.62,.24,.3,0x2b2b2a,'metal');
    for(const s of [4.68,8.08,11.5,15.6])F.bar(s,2.92,.4,.19,.36,.15,0xf6e2bd,'glow');
    const post=new T.CylinderGeometry(.13,.13,1.12,14),dome=new T.SphereGeometry(.13,14,7,0,6.3,0,1.6);
    for(const s of [16.65,20.9]){const p=F.at(s,.78,1.25);for(const [g,y] of [[post,.78],[dome,1.34]]){const m=mats.bollard??=new T.MeshStandardMaterial({color:0xe2a51d,roughness:.55}),o=new T.Mesh(g,m);o.position.set(p[0],y,p[2]);o.castShadow=true;o.name='Cross blocks • bollard';owner.add(o);}}
    F.bar(L/2,10.55,.36,L+.1,.14,.3,0xaaa59a);
  }

  // Blue Sushi Sake Grill side wall on Walnut. The 2018 tenant graphics are left off.
  // lvl5 266853268474716, 836163956986607.
  function sushi(){
    const F=front([-90.86,182.6],[-92.70,214.9],1),L=F.len,D=.34,cut=18.4;
    const s=[2.5,6.5,10.5],w=2.7;
    wall(F,'brick',0,cut,0,8,D,RED,{holes:s.flatMap(a=>[[a,a+w,1.02,2.95],[a,a+w,4.95,7.1]]),ledges:[7.9],seed:41});
    wall(F,'brick',cut,L,0,3.7,D,RED,{holes:[[27.6,29.1,.12,2.55]],ledges:[3.7],seed:41});
    side(F,'brick',0,0,8,D,-.8,RED,-1);side(F,'brick',L,0,8,D,-.6,RED,1);
    for(const a of s){
      glazing(F,a,a+w,1.02,2.95,D-.23,3,1,0x23282a,{sill:0xcdb98e,tint:[.5,.52,.54]});glazing(F,a,a+w,4.95,7.1,D-.23,4,3,0x23282a,{tint:[.5,.52,.54]});
      awning(F,a-.18,a+w+.18,4.35,3.02,D,1.12,0x2c3130);
    }
    for(const a of [1.7,5.85,9.85,13.85]){F.bar(a,2.95,D+.16,.05,.05,.3,0x222526,'metal');F.bar(a,2.95,D+.33,.23,.23,.23,0xffefd2,'glow');}
    // Pale ribbed panels with small square openings above a brick base.
    for(let a=cut;a<L-.2;a+=.3){const k=(Math.round(a*10)%2)?0xb7ab95:0xb1a48d;F.bar(a+.15,5.85,D-.02+((Math.round((a-cut)/.3)%2)?.035:0),.29,4.3,.1,k);}
    const r=seeded(63);for(let i=0;i<15;i++)F.bar(cut+1+r()*(L-cut-2.2),4.4+r()*3.1,D+.075,.27,.36,.05,0x34312c);
    F.bar(cut/2,8.1,D+.1,cut+.3,.3,.52,0xbfb5a1);F.bar((cut+L)/2,8.05,D+.03,L-cut,.12,.2,0x9b907c);
    F.bar(28.35,1.33,D-.2,1.48,2.42,.07,0xcf7a42);F.bar(28.35,1.33,D-.155,.022,2.4,.02,0x8f4d27);
  }

  // Chipotle corner. lvl5 505041097513363, 3032143457019894.
  function chipotle(){
    let root=owner;while(root.parent)root=root.parent;
    root.traverse(o=>{
      if(!/Chipotle/.test(o.name)||!o.isMesh)return;
      if(/canopy$/.test(o.name)){o.material=o.material.clone();o.material.color.set(0x25292b);radial(o.material,'surface');}
      if(/umbrellas/.test(o.name)){o.material=o.material.clone();o.material.color.set(0x3a3531);radial(o.material,'surface');}
      if(/brick terrace/.test(o.name))o.visible=false;
    });
    // Terrace base: brick with a limestone cap.
    const E=front([-109.86,159.0],[-109.45,151.6],1),S=front([-128.4,157.85],[-109.86,158.98],1);
    for(const [F,a,b] of [[E,0,E.len],[S,0,S.len]]){
      wall(F,'brick',a,b,0,1.14,.07,RED,{ledges:[1.14],seed:77});
      F.bar((a+b)/2,1.2,.05,b-a+.12,.13,.34,0xcfc6b0);
    }
    // Leaves along the terrace edge. The sidewalk below is too narrow for a second planter.
    mats.beds=[[S,1.8,14.6,-.38,1.2]];
    // Walnut side, north of the patio: blue painted brick, corrugated red panel, brick, limestone base.
    const W=front([-110.72,151.75],[-109.83,143.9],1),D=.52;
    wall(W,'painted',0,3.1,1.72,9,D,[.075,.068,.235],{ledges:[8.9],seed:9});
    wall(W,'brick',5.2,W.len,1.72,9,D,RED,{ledges:[8.9],seed:13});
    W.bar(4.15,5.36,D-.1,2.1,7.28,.1,0x6e2422);
    for(let s=3.1;s<5.2;s+=.13)W.bar(s+.065,5.36,D-.04+((Math.round(s/.13)%2)?.05:0),.125,7.28,.08,0x8f2f2b,'metal');
    wall(W,'stone',0,W.len,0,1.66,D+.08,LIME,{ledges:[1.66],seed:21,scale:2.4});
    W.bar(W.len/2,1.7,D+.06,W.len+.1,.1,.34,0xd3cab5);W.bar(W.len/2,9.08,D+.06,W.len+.2,.2,.42,0x8f8a80);
    side(W,'painted',0,1.7,9,D,-.8,[.075,.068,.235],-1);side(W,'brick',W.len,1.7,9,D,-.7,RED,1);side(W,'stone',W.len,0,1.7,D+.08,-.7,LIME,1);
  }

  // T-Mobile Center glass. lvl5 210282154035998, 294800702279195, 472455657369648.
  function arena(){
    let root=owner;while(root.parent)root=root.parent;
    root.traverse(o=>{
      if(o.name==='HD T-Mobile Center - base'){
        // Pale stone, storefront glass and a white band under the glass bowl. 472455657369648.
        const b=new T.MeshStandardMaterial({color:0xffffff,roughness:.62,metalness:.08,side:T.DoubleSide,emissive:0xffc98a,emissiveIntensity:.55*look.dusk});
        b.customProgramCacheKey=()=>'kc-arena-base';b.userData.port='arenaBase';
        b.onBeforeCompile=s=>{
          s.vertexShader='varying vec3 baseP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbaseP=position;');
          s.fragmentShader='varying vec3 baseP;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
          float arcB=atan(baseP.z-163.9,baseP.x-95.8)*72.,cellB=floor(arcB/9.),hB=fract(sin(cellB*91.7)*4375.5);
          float glassB=step(.46,hB)*step(.35,baseP.y)*step(baseP.y,2.35);
          vec2 gB=abs(fract(vec2(arcB/1.5,baseP.y/1.17)+.5)-.5);float mB=1.-min(smoothstep(.02,.03,gB.x),smoothstep(.02,.03,gB.y));
          vec2 sB=abs(fract(vec2(arcB/1.8,baseP.y/.6)+.5)-.5);float jB=1.-min(smoothstep(.004,.012,sB.x),smoothstep(.01,.03,sB.y));
          vec3 stoneB=vec3(.62,.56,.45)*(1.-.22*jB)*(.9+.12*fract(sin(floor(arcB/1.8)*17.3+floor(baseP.y/.6)*7.1)*913.));
          diffuseColor.rgb=mix(stoneB,mix(vec3(.10,.13,.145),vec3(.55,.57,.57),mB),glassB);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.86,.83),step(2.45,baseP.y));`)
            .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=glassB*(1.-mB);');
        };
        radial(b,'surface');o.material=b;return;
      }
      if(o.name!=='HD T-Mobile Center - glass mosaic')return;
      const m=new T.MeshStandardMaterial({color:0xffffff,metalness:.42,roughness:.2,envMapIntensity:1.15,side:T.DoubleSide,emissive:0xffc98a,emissiveIntensity:.27*look.dusk});
      m.customProgramCacheKey=()=>'kc-arena-frit';m.userData.port='arenaFrit';
      m.onBeforeCompile=s=>{
        s.vertexShader='varying vec3 fritP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfritP=position;');
        s.fragmentShader=`varying vec3 fritP;
        float fritH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float ang=atan(fritP.z-163.9,fritP.x-95.8);
        float arc=ang*72.,lift=fritP.y-3.;
        float band=min(4.,floor(lift/5.4)),h=lift-band*5.4;
        float lean=(fritH(vec2(band,3.))-.5)*.11+.05;
        float along=(arc+h*lean)/1.55+fritH(vec2(band,9.))*7.;
        float cell=floor(along),q=fritH(vec2(cell,band)),r=fritH(vec2(cell,band+17.));
        float split=.5+.28*(r-.5),f=fract(along);
        float right=step(split,f);q=fract(q+right*.47);
        float bright=.25+.10*band;
        vec3 white=vec3(.93,.95,.95)*(.88+.07*band),aqua=vec3(.60,.76,.77),gray=vec3(.50,.56,.58),clear=vec3(.055,.08,.095);
        vec3 pane=q<bright?white:q<bright+.15?aqua:q<bright+.27?gray:clear;
        pane*=1.16+.26*r;
        float fw=max(fwidth(along),.0001),fy=max(fwidth(lift),.0001);
        float jx=min(min(f,1.-f),abs(f-split));
        float joint=1.-min(smoothstep(.012,.012+fw*1.4,jx),smoothstep(.05,.05+fy*1.4,min(h,5.4-h)));
        float far=smoothstep(.25,.9,fw);
        diffuseColor.rgb=mix(mix(pane,vec3(.10,.12,.13),joint*.55),vec3(.56,.62,.64)+.04*band,far*.7);
        float clearPane=step(bright+.27,q);`)
          .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.34,.07,clearPane);')
          .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=mix(.05,.35+.65*r,clearPane)*(1.-far*.6);')
          .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(.16,.82,clearPane);');
      };
      radial(m,'surface');o.material=m;
    });
  }

  // Pendant lamps and string lights over 14th. lvl5 160914405983535, 210787554189247, 1061377184270500.
  function overhead(rows,z,yaw,tag){
    const k=-yaw;
    const profile=pts=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),20);
    const shade=[
      profile([[.04,.26],[.09,.25],[.12,.17],[.30,.10],[.50,.0],[.47,-.015],[.28,.055],[.1,.1]]),
      profile([[.11,.02],[.23,-.03],[.385,-.115],[.36,-.128],[.21,-.06],[.11,-.02]]),
      profile([[.11,-.13],[.2,-.17],[.30,-.235],[.28,-.247],[.18,-.195],[.11,-.16]])];
    const lamp=new T.CylinderGeometry(.105,.085,.36,14).translate(0,-.2,0),cage=new T.CylinderGeometry(.125,.10,.37,8,1,true).translate(0,-.21,0);
    const iron=new T.MeshStandardMaterial({color:0x26282a,roughness:.5,metalness:.45,side:T.DoubleSide});
    const milk=new T.MeshStandardMaterial({color:0xe4dfd0,roughness:.35,emissive:0xffd08a,emissiveIntensity:.18+2.4*look.dusk});
    const wire=new T.MeshStandardMaterial({color:0x26282a,wireframe:true});
    const pts=[];
    for(const x of rows){
      const c=z(x);
      box(x,6.92,c,.022,.022,12.2,0x2b2d2f,yaw,'metal');
      for(const s of [-1,1]){
        const X=x-s*6.05*k,Z=c+s*6.05;
        box(X,3.75,Z,.115,7.1,.115,0x1f2224,yaw,'metal');box(X,.42,Z,.27,.44,.27,0x1f2224,yaw,'metal');box(X,7.33,Z,.17,.1,.17,0x1f2224,yaw,'metal');
      }
      for(const s of [-1.75,1.75])pts.push([x-s*k,6.62,c+s]);
    }
    for(const [g,m,n] of [...shade.map(g=>[g,iron,'shade']),[lamp,milk,'glass'],[cage,wire,'cage']]){
      if(n==='cage'&&options.low)continue;
      radial(m,'fixture');const o=new T.InstancedMesh(g,m,pts.length);o.name='14th • three-tier pendant '+n+' '+tag;o.castShadow=n==='shade';
      pts.forEach((p,i)=>o.setMatrixAt(i,new T.Matrix4().makeTranslation(...p)));owner.add(o);
    }
    for(const p of pts)box(p[0],6.9,p[2],.03,.1,.03,0x2b2d2f,0,'metal');
    // Zigzag string lights between the cables.
    const bulbs=[];
    for(let i=1;i<rows.length;i++)for(const s of [-1,1]){
      const a=[rows[i-1]-s*5.9*k,z(rows[i-1])+s*5.9],b=[rows[i]+s*5.9*k,z(rows[i])-s*5.9],n=11;let q=null;
      for(let k=0;k<=n;k++){
        const t=k/n,p=[a[0]+(b[0]-a[0])*t,6.98-.42*4*t*(1-t),a[1]+(b[1]-a[1])*t];
        if(q){const l=Math.hypot(p[0]-q[0],p[2]-q[2]);box((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,.012,.012,l+.01,0x37393a,Math.atan2(p[0]-q[0],p[2]-q[2]),'metal',-Math.atan2(p[1]-q[1],l));}
        q=p;if(k&&k<n)bulbs.push(p);
      }
    }
    const bulb=new T.InstancedMesh(new T.SphereGeometry(.034,7,5),milk,bulbs.length);bulb.name='14th • string bulbs '+tag;
    bulbs.forEach((p,i)=>bulb.setMatrixAt(i,new T.Matrix4().makeTranslation(p[0],p[1]-.04,p[2])));owner.add(bulb);
  }

  // Gray center at 14th and Walnut inside the red crosswalk bands.
  // lvl5 3032143457019894, 505041097513363, 266853268474716.
  function crossing(q,name){
    const r=seeded(33);
    const map=canvas(1024,1024,(g,s)=>{
      g.fillStyle='#8f8e89';g.fillRect(0,0,s,s);
      for(let i=0;i<2600;i++){g.fillStyle=`rgba(${r()<.5?'40,38,34':'232,230,220'},${r()*.06})`;g.fillRect(r()*s,r()*s,2+r()*26,2+r()*26);}
      g.fillStyle='rgba(70,69,66,.35)';g.fillRect(560,80,220,330);
      g.strokeStyle='#5a5954';g.lineWidth=5;for(const v of [340,684]){g.beginPath();g.moveTo(v,0);g.lineTo(v,s);g.moveTo(0,v);g.lineTo(s,v);g.stroke();}
      for(let i=0;i<9;i++){g.strokeStyle='rgba(60,58,54,.5)';g.lineWidth=1.6;g.beginPath();let x=r()*s,y=r()*s;g.moveTo(x,y);for(let k=0;k<16;k++){x+=r()*40-14;y+=r()*40-14;g.lineTo(x,y);}g.stroke();}
      g.strokeStyle='#e9e6dc';g.lineWidth=30;g.strokeRect(15,15,s-30,s-30);
      for(const [x,y] of [[250,560],[800,770]]){g.fillStyle='#4a4947';g.beginPath();g.arc(x,y,33,0,7);g.fill();g.strokeStyle='#74726c';g.lineWidth=4;g.beginPath();g.arc(x,y,24,0,7);g.stroke();}
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([0,3,2,0,2,1].flatMap(i=>[q[i][0],.0668,q[i][1]]),3));
    const uv=[[0,1],[1,1],[1,0],[0,0]];g.setAttribute('uv',new T.Float32BufferAttribute([0,3,2,0,2,1].flatMap(i=>uv[i]),2));g.computeVertexNormals();
    const m=new T.MeshStandardMaterial({map,roughness:.9,polygonOffset:true,polygonOffsetFactor:-9,polygonOffsetUnits:-9});radial(m,'surface');
    const o=new T.Mesh(g,m);o.name=name;o.receiveShadow=true;owner.add(o);
  }

  // Brick and limestone building on the north side of 13th. eric64113 495229485134206.
  function market(){
    const F=front([-181.2,2.32],[-127.6,5.12],1),L=F.len,D=.36,X=x=>(x+181.2)*L/53.6;
    // x from Main to the One Light joint. The two inventory storefronts stay visible.
    const shop=[X(-169.5),X(-161.2)],windows=[[.9,5.2]];
    for(let s=21.5;s+5.4<L;s+=6.85)windows.push([s,s+5.35]);
    const holes=[...windows.map(([a,b])=>[a,b,1.78,5.95]),[...shop,1.6,3.75]];
    wall(F,'brick',0,L,1.6,7.35,D,DEEP,{holes,ledges:[7.3],seed:51});
    wall(F,'stone',0,shop[0],0,1.6,D+.07,LIME,{ledges:[1.6],seed:4,scale:2.4});wall(F,'stone',shop[1],L,0,1.6,D+.07,LIME,{ledges:[1.6],seed:4,scale:2.4});
    for(const [a,b] of [[0,shop[0]],[shop[1],L]])F.bar((a+b)/2,1.63,D+.06,b-a,.1,.3,0xd6cebb);
    for(const [a,b] of windows){glazing(F,a,b,1.78,5.95,D-.23,4,[.74],0x9a9c98,{sill:0xb8b0a0});F.bar((a+b)/2,6.12,D+.02,b-a+.5,.34,.12,0x6d7170,'metal');}
    F.bar((shop[0]+shop[1])/2,3.86,D,shop[1]-shop[0]+.3,.24,.16,0x6d7170,'metal');
    for(const s of shop)side(F,'stone',s,0,1.6,D+.07,0,LIME,s===shop[0]?1:-1);
    F.bar(L/2,7.6,D+.09,L+.2,.52,.36,0xcfc7b4);
    // Ribbon windows: clear and white panels under a thin roof edge.
    const r=seeded(18),n=Math.round(L/1.22);
    for(let i=0;i<n;i++){
      const a=L*i/n,b=L*(i+1)/n,white=r()<.36;
      glazing(F,a,b,7.86,10.35,D-.06,1,1,0x8b8f8d,{kind:white?'frit':'glass',bar:.034,tint:white?[.9,.92,.92]:[1.1,1.15,1.15]});
    }
    F.bar(L/2,10.48,D+.12,L+.4,.24,.6,0x8c8d89,'metal');
    side(F,'brick',L,0,10.5,D,-.5,DEEP,1);side(F,'brick',0,0,10.5,D,-.5,DEEP,-1);
    // Projecting glass bay above the entrance canopy.
    const a=5.9,b=20.3,P=2.35,Y=[4.72,11.35];
    glazing(F,a,b,...Y,D+P,10,[.24,.5,.76],0xa3a6a3,{tint:[1.15,1.24,1.24],bar:.07});
    for(const [s,q] of [[a,-1],[b,1]]){
      const p=F.at(s,0,D),e=F.at(s,0,D+P),R=front([p[0],p[2]],[e[0],e[2]],1);
      if(R.n[0]*F.u[0]*q+R.n[1]*F.u[1]*q<0){R.n[0]*=-1;R.n[1]*=-1;const u=R.u;R.at=(t,y,d)=>[p[0]+u[0]*t+R.n[0]*d,y,p[2]+u[1]*t+R.n[1]*d];}
      glazing(R,0,P,...Y,0,2,[.24,.5,.76],0xa3a6a3,{tint:[1.1,1.18,1.18],bar:.07});
    }
    F.bar((a+b)/2,4.55,D+P/2,b-a+.24,.36,P+.2,0xa7a9a5,'metal');F.bar((a+b)/2,11.5,D+P/2+.35,b-a+1.3,.22,P+1.3,0x85888a,'metal');
    F.bar((a+b)/2+1,3.98,D+1.6,9.6,.18,3.1,0xa7a9a5,'metal');for(let i=0;i<5;i++)F.bar(10.2+i*1.8,3.87,D+1.7,.18,.03,.18,0xffe2ac,'glow');
  }

  // Tan stone building on the south side of 13th. The 2020 frame is oblique, so
  // only the coursing, metal band, curved glass band and low wall are restored.
  function copaken(){
    const pts=[[-128.2,21.0],[-122.6,21.32],[-116.6,21.72],[-111.4,22.55],[-106.6,24.4]];
    for(let i=1;i<pts.length;i++){
      const F=front(pts[i-1],pts[i],-1),L=F.len;
      wall(F,'stone',0,L,0,9.6,.22,TAN,{ledges:[9.6],seed:i*5.3,scale:2.4});
      F.bar(L/2,9.86,.42,L+.14,.52,.62,0x7d8284,'metal');F.bar(L/2,14.75,.34,L+.12,.42,.56,0x878c8e,'metal');
      glazing(F,0,L,10.12,14.55,.26,4,[.5],0x8d9596,{tint:[.72,1.02,1.0],bar:.06});
      // Low stone wall and planted strip beside the sidewalk.
      const O=front(pts[i-1],pts[i],-1);
      wall(O,'stone',-.05,L+.05,0,1.02,.96,TAN,{ledges:[1.02],seed:i*3.1,scale:2.4});
      F.bar(L/2,1.06,.84,L+.14,.1,.36,0xbfb39a);F.bar(L/2,.8,.46,L,.12,.5,0x3b3027);
      (mats.beds??=[]).push([F,.3,L-.3,.48,.88,true]);
      if(i===1)side(F,'stone',0,0,9.6,.22,-1.4,TAN,-1);
    }
  }


  // ---- Phase 19. 14th from Walnut to Grand. See PHASE_19.md. ----
  function clearBlock(){
    // An OSM courtyard roof ran over the 14th St patio on white posts. No photo shows it there.
    cull(/^Building 1084359204/,(x,y,z)=>x>-93&&x<-15&&z>155.4);
    cull(/^HD (Building 1084359213|181 East 14th Street) - (canopy|soffit|rod|stone)$/,(x,y,z)=>x>-93&&x<-15.2&&z>155&&z<185);
  }
  // County Road Ice House terrace. lvl5 583983445915653, 210282154035998.
  function countyRoad(){
    const A=front([-89.75,157.72],[-78.0,158.26],1),B=front([-78.0,155.86],[-65.3,156.44],1),D=.42,top=11.15;
    const deck=1.22;
    for(const [F,holes,upper] of [[A,[[.9,3.5],[4.5,7.1],[8.1,10.8]],[[1.1,3.4],[4.7,7],[8.3,10.6]]],[B,[[1.2,4],[5,7.8],[8.8,11.6]],[[1.4,3.8],[5.2,7.6],[9,11.4]]]]){
      wall(F,'brick',0,F.len,0,top,D,RED,{holes:[...holes.map(([a,b])=>[a,b,deck,4.35]),...upper.map(([a,b])=>[a,b,6.3,9.5])],ledges:[4.9,10.9],seed:F===A?103:117});
      holes.forEach(([a,b],i)=>{glazing(F,a,b,deck,4.35,D-.23,4,[.72],0x2c3032,{kind:'dining'});if(i===1)for(const s of [(a+b)/2-.09,(a+b)/2+.09])F.bar(s,2.3,D-.12,.035,.55,.05,0xc3c6c4,'metal');});
      for(const [a,b] of upper)glazing(F,a,b,6.3,9.5,D-.23,3,4,0x2c3032,{tint:[.6,.63,.64],sill:0xb8ad97});
      F.bar(F.len/2,11.1,D+.1,F.len+.3,.24,.5,0x9a948a);
    }
    // Red metal bays between the brick columns, as in the terrace view.
    for(const s of [3.55,7.15])A.bar(s+.43,2.8,D+.06,.72,3.1,.12,0x8c2f2c,'metal');
    side(A,'brick',A.len,0,top,D,-2.4,RED,1);
    A.bar(A.len/2,5.0,D+1.05,A.len+.5,.26,2.15,0x23272a,'metal');B.bar(B.len/2,5.0,D+.95,B.len-.1,.24,1.9,0x23272a,'metal');
    for(let s=.8;s<A.len;s+=2.4)A.bar(s,5.55,D+.75,.05,.05,1.7,0x23272a,'metal');
    const p=A.at(4.9,0,D+2.18);
    sign2(p[0],5.86,p[2],6.3,1.42,Math.atan2(A.n[0],A.n[1]));
    for(const s of [2.2,7.6])A.bar(s,5.5,D+2.05,.07,.8,.07,0x23272a,'metal');
    // Limestone terrace wall, black cable rail and steps to the corner.
    const T=front([-88.3,160.02],[-65.5,161.25],1),L=T.len;
    wall(T,'stone',0,L,0,deck,0,LIME,{ledges:[deck],seed:31,scale:2.4});side(T,'stone',0,0,deck,0,-2.1,LIME,-1);side(T,'stone',L,0,deck,0,-4.6,LIME,1);
    T.bar(L/2,deck+.02,-.12,L+.1,.1,.34,0xd6cdb8);
    quad('stone',[T.at(0,deck,0),T.at(L,deck,0),T.at(L,deck,-4.9),T.at(0,deck,-4.9)],[0,1,0],[[0,0],[L/2.4,0],[L/2.4,2],[0,2]],[[.52,.5,.46],[.52,.5,.46],[.44,.42,.39],[.44,.42,.39]]);
    for(let s=0;s<=L+.01;s+=L/12)T.bar(s,deck+.52,-.12,.055,1.0,.055,0x24282a,'metal');
    T.bar(L/2,deck+1.03,-.12,L,.06,.07,0x24282a,'metal');for(let k=1;k<7;k++)T.bar(L/2,deck+.13*k+.06,-.12,L,.014,.014,0x3b4042,'metal');
    for(let i=0;i<6;i++)T.bar(-.16-i*.31,(deck-.2*(i+1)+.02)/2+.1,-1.05,.31,deck-.2*(i+1)+.02,1.9,0xbdb7a8);
    for(const d of [-.14,-1.96]){const a=T.at(.05,0,d),b=T.at(-1.9,0,d);beam(a,deck+.95,b,1.0,.045,0xd6d9d8);for(const [q,h] of [[a,deck+.45],[b,.55]])box(q[0],h,q[2],.05,1,.05,0xd6d9d8,0,'metal');}
    // Low adirondack chairs behind the rail.
    [0x2a66b0,0x2a66b0,0xb52f2c,0x2a66b0,0xb52f2c].forEach((c,i)=>{const s=3+i*3.9;T.bar(s,deck+.3,-1.0,.62,.07,.6,c);T.bar(s,deck+.62,-1.3,.62,.62,.07,c);for(const e of [-.31,.31])T.bar(s+e,deck+.42,-1.0,.07,.05,.7,c);for(const e of [-.27,.27])T.bar(s+e,deck+.17,-.78,.07,.34,.07,c);});
  }
  function sign2(x,y,z,w,h,yaw){
    const map=canvas(1024,230,(g,W,H)=>{g.fillStyle='#1b1a1a';g.fillRect(0,0,W,H);g.textAlign='center';g.textBaseline='middle';
      g.font='700 122px Arial';g.fillStyle='#ffb05a';g.fillText('COUNTY ROAD',W/2,76,W-60);g.font='700 82px Arial';g.fillStyle='#5b9dff';g.fillText('ICE HOUSE',W/2,178,W-300);});
    const m=new T.MeshStandardMaterial({map,roughness:.6,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.35+look.dusk});radial(m,'fixture');
    const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.y=yaw;o.name='Cross blocks • County Road 14th';owner.add(o);
  }
  function beam(a,ya,b,yb,t,c){
    const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz),n=Math.hypot(l,yb-ya);
    box((a[0]+b[0])/2,(ya+yb)/2,(a[2]+b[2])/2,t,t,n,c,Math.atan2(dx,dz),'metal',-Math.atan2(yb-ya,l));
  }
  // Gray panel block and the garage opening beside it. lvl5 186668873321441, 210282154035998.
  function panels(){
    const top=11.3,c=[.62,.65,.68];
    for(const [a,b,back,out] of [[[-66.0,158.9],[-61.0,159.18],-3.4,-.2],[[-61.35,160.88],[-57.1,161.14],-2.2,-4.6]]){
      const F=front(a,b,1),D=.2;
      wall(F,'panel',0,F.len,0,top,D,c,{ledges:[],seed:2,scale:3.6});side(F,'panel',0,0,top,D,back,c,-1);side(F,'panel',F.len,0,top,D,out,c,1);
      F.bar(F.len/2,11.33,-.2,F.len+.2,.12,1.0,0x9aa0a4,'metal');
    }
    const G=front([-57.0,156.8],[-49.7,157.2],1),e=.36;
    for(let s=0,i=0;s<G.len;s+=.3,i++)G.bar(s+.15,7.6,e-.04+(i%2?.05:0),.29,7.4,.1,i%2?0xc9ccca:0xbfc3c2);
    wall(G,'panel',0,G.len,0,3.9,e,[.60,.63,.65],{holes:[[1.7,6.0,.06,3.45]],ledges:[3.9],seed:6,scale:3.6});
    for(let i=0;i<9;i++)G.bar(3.85,.27+i*.38,e-.2,4.3,.365,.06,i%2?0x9da3a5:0xa6acae,'metal');
    // White pipe guards beside the drive.
    for(const s of [.25,.75,1.25]){G.bar(s,1.5,e+.55,.07,3.0,.07,0xe7e9e6);G.bar(s,2.97,e+.3,.07,.07,.55,0xe7e9e6);}
    // Gooseneck lamps along the brick wall edge.
    for(let i=0;i<4;i++){const s=.6+i*1.7,a=G.at(s,0,e),b=G.at(s,0,e+1.05);beam(a,5.0,b,5.35,.045,0x25282a);const q=G.at(s,0,e+1.25);box(q[0],5.24,q[2],.34,.13,.34,0x25282a,G.yaw,'metal');}
  }
  // KC Hooley House. The 2018 tenant names are replaced. lvl5 294800702279195, 186668873321441.
  function hooley(){
    const F=front([-49.7,157.2],[-28.9,158.5],1),L=F.len,D=.62,top=11.15;
    const big=[.9,4.6,8.3,12.0,15.7].map(s=>[s,s+2.75]),doors=[1.3,5.3,9.3,13.3,17.2].map(s=>[s,s+2.1]);
    wall(F,'brick',0,L,0,top,D,RED,{holes:[...big.map(([a,b])=>[a,b,6.35,10.1]),...big.map(([a,b])=>[a,b,4.75,5.7]),...doors.map(([a,b])=>[a,b,.12,3.05])],ledges:[4.3,10.8],seed:141});
    for(const [a,b] of big){glazing(F,a,b,6.35,10.1,D-.23,4,5,0x24282a,{tint:[.72,.75,.76],sill:0xa9694f});glazing(F,a,b,4.75,5.7,D-.23,4,1,0x24282a,{tint:[.66,.69,.7]});}
    doors.forEach(([a,b],i)=>{
      glazing(F,a,b,.12,2.5,D-.22,4,[.3],0xd7d3c5,{kind:'dining',bar:.07});glazing(F,a,b,2.5,3.05,D-.22,4,1,0xd7d3c5,{kind:'dining'});
      F.bar((a+b)/2,3.42,D+.07,b-a+.5,.58,.12,0x1f4a38);
      for(const s of [a-.36,b+.36]){F.bar(s,2.55,D+.2,.2,.42,.2,0xe9c179,'glow');F.bar(s,2.82,D+.2,.28,.08,.28,0x6d5429,'metal');}
    });
    [['KC HOOLEY',1],['IRISH PUB',2],['HOUSE',3]].forEach(([t,i])=>{const [a,b]=doors[i],p=F.at((a+b)/2,0,D+.14);lettering(t,p[0],3.42,p[2],b-a+.36,.5,Math.atan2(F.n[0],F.n[1]),{bg:'#1f4a38',fg:'#ecd9a0',lit:.2});});
    // Brown canopy on open brackets.
    const N=new T.Vector3(F.n[0]*.16,1,F.n[1]*.16).normalize().toArray(),c=[.17,.125,.105];
    quad('cloth',[F.at(0,4.05,D+2.7),F.at(L-.2,4.05,D+2.7),F.at(L-.2,4.55,D),F.at(0,4.55,D)],N,[[0,0],[1,0],[1,1],[0,1]],[c,c,c,c]);
    F.bar(L/2-.1,3.97,D+2.7,L-.2,.2,.08,0x3a2b25);
    for(let s=.3;s<L;s+=2.02){const a=F.at(s,0,D),b=F.at(s,0,D+2.62);beam(a,4.02,b,4.0,.06,0x232628);beam(a,3.42,b,3.95,.05,0x232628);for(const t of [.33,.66]){const q=F.at(s,0,D+2.62*t);box(q[0],3.9-.17*(1-t),q[2],.035,.3*(1-t)+.12,.035,0x232628,0,'metal');}}
    F.bar(L/2,11.1,D+.1,L+.2,.26,.55,0xa59c8e);side(F,'brick',0,0,top,D,-.6,RED,-1);
    // Fenced patio with tables.
    const P=front([-49.2,160.95],[-29.4,162.15],1),W=P.len;
    for(let s=0;s<=W+.01;s+=W/11)P.bar(s,.76,0,.06,1.12,.06,0x202426,'metal');
    for(const y of [.36,1.3])P.bar(W/2,y,0,W,.05,.05,0x202426,'metal');for(let s=.15;s<W;s+=.15)P.bar(s,.83,0,.016,.94,.016,0x2b3032,'metal');
    for(let i=0;i<6;i++){const s=1.8+i*3.2;P.bar(s,.95,-1.6,.75,.04,.75,0x3b3f41,'metal');P.bar(s,.58,-1.6,.07,.72,.07,0x3b3f41,'metal');for(const e of [-.72,.72]){P.bar(s+e,.66,-1.6,.42,.04,.42,0x2a2d2f,'metal');P.bar(s+e*1.27,.92,-1.6,.04,.5,.4,0x2a2d2f,'metal');}}
    // Corner block with the dark timber pub front.
    const C=front([-28.75,161.34],[-15.35,162.12],1),M=C.len,E=.4;
    const w=[[1.2,3.1],[5.3,7.6],[9.9,12.2]];
    wall(C,'brick',0,M,0,top,E,RED,{holes:[...w.map(([a,b])=>[a,b,5.6,9.6]),[.7,5.1,.1,3.7],[9.0,12.4,.8,3.5]],ledges:[4.4,10.8],seed:163});
    for(const [a,b] of w)glazing(C,a,b,5.6,9.6,E-.23,3,6,0x24282a,{tint:[.72,.75,.76],sill:0xa9694f});
    glazing(C,9.0,12.4,.8,3.5,E-.23,4,[.74],0x24282a,{kind:'dining',sill:0xa9694f});
    C.bar(2.9,2.0,E+.1,4.9,3.95,.3,0x16191a);
    glazing(C,1.0,2.1,1.0,3.05,E+.28,2,3,0x2b2f30,{kind:'dining'});glazing(C,3.75,4.85,1.0,3.05,E+.28,2,3,0x2b2f30,{kind:'dining'});
    C.bar(2.92,1.45,E+.28,1.15,2.6,.08,0x6b1f22);C.bar(2.92,2.0,E+.33,.8,1.1,.03,0x9db0b4,'metal');C.bar(3.35,1.35,E+.36,.05,.28,.05,0xc9a24e,'metal');
    for(const s of [.55,2.2,3.64,5.25])C.bar(s,2.05,E+.3,.16,3.7,.2,0x1d2122);
    C.bar(2.9,4.12,E+.35,5.2,.5,.42,0x16191a);C.bar(2.9,4.42,E+.42,5.5,.12,.62,0x2a2f30);C.bar(2.9,3.84,E+.44,5.3,.06,.5,0xb08c45);
    const q=C.at(2.9,0,E+.575);lettering('HOOLEY HOUSE',q[0],4.13,q[2],4.4,.42,Math.atan2(C.n[0],C.n[1]),{bg:'#16191a',fg:'#dcb65f',lit:.3});
    C.bar(2.9,4.78,E+.35,2.1,.66,.3,0x16191a);C.bar(2.9,5.13,E+.38,1.5,.1,.42,0x2a2f30);
    C.bar(6.9,4.0,E+.12,3.1,.62,.3,0x5b2023);C.bar(6.9,4.34,E+.2,3.3,.09,.46,0x7a3a35);
    for(const s of [5.7,8.4]){const a=C.at(s,0,E),b=C.at(s,0,E+.7);beam(a,3.6,b,3.8,.04,0x25282a);const r=C.at(s,0,E+.8);box(r[0],3.68,r[2],.26,.14,.26,0x25282a,C.yaw,'metal');}
    C.bar(M/2,11.1,E+.1,M+.3,.26,.55,0xa59c8e);side(C,'brick',0,0,top,E,-3.2,RED,-1);side(C,'brick',M,0,top,E,-.7,RED,1);
    // Tapered gray pots with evergreens on the curb side, not trees.
    const K=x=>168+.063*(x+79.4)-7.0;
    for(const x of [-47.4,-45.9,-44.4,-30.6,-29.1,-20.6,-19.1])pot(x,K(x));
  }
  function pot(x,z){
    const yaw=-.063;box(x,.56,z,.86,.7,.86,0x4c5358,yaw);box(x,.93,z,.96,.09,.96,0x596167,yaw);box(x,.965,z,.78,.05,.78,0x33281f,yaw);pots.push([x,z]);
  }
  // Blue Sushi, Made in KC with Rainy Day Books, and Rally House.
  // lvl5 266853268474716, 294800702279195, 186668873321441. Current tenants from 2026 reporting.
  function retail(){
    const Q=front([-92.55,180.95],[-86.75,181.3],-1),d=.32,top=8.15;
    wall(Q,'brick',0,Q.len,0,top,d,RED,{holes:[[1.0,4.6,.1,3.15],[1.1,4.5,4.85,7.1]],ledges:[3.6,7.8],seed:171});
    glazing(Q,1.0,4.6,.1,3.15,d-.23,4,[.76],0x23282a,{kind:'dining'});glazing(Q,1.1,4.5,4.85,7.1,d-.23,4,2,0x23282a,{tint:[.55,.58,.6],sill:0xcdb98e});
    Q.bar(2.9,3.72,d+1.05,6.5,.42,2.4,0xbfb49d);Q.bar(2.9,3.98,d+1.05,6.8,.12,2.7,0xd2c8b2);
    for(const s of [.3,1.6,4,5.4])Q.bar(s,2.75,d+.24,.22,.22,.22,0xffefd2,'glow');
    Q.bar(Q.len/2,8.2,d+.12,Q.len+.4,.3,.55,0xbfb5a1);
    side(Q,'brick',0,0,top,d,-.8,RED,-1);
    const p=Q.at(2.8,0,d+.1);lettering('BLUE SUSHI',p[0],7.5,p[2],3.5,.5,Math.atan2(Q.n[0],Q.n[1]),{bg:'#8e4a34',fg:'#f4f1ea',font:'Arial',lit:.25});
    const F=front([-86.8,179.42],[-16.9,183.78],-1),L=F.len,D=.46,n=11,b=L/n,H=8.7;
    side(F,'brick',0,0,H,D,-2,RED,-1);side(F,'brick',L,0,H,D,-.8,RED,1);
    const style=['b','b','b','c','s','c','k','k','k','r','r'];
    for(let i=0;i<n;i++){
      const a=i*b,z=a+b,k=style[i],l=a+.62,r=z-.62;
      if(k==='b'){
        wall(F,'brick',a,z,0,H,D,RED,{holes:[[a+1.1,z-1.1,.95,3.35],[a+1.3,z-1.3,5.0,7.3]],ledges:[4.0,8.3],seed:180});
        glazing(F,a+1.1,z-1.1,.95,3.35,D-.23,4,[.7],0x23282a,{kind:'dining',sill:0xcdb98e});glazing(F,a+1.3,z-1.3,5.0,7.3,D-.23,4,3,0x23282a,{tint:[.55,.58,.6],sill:0xcdb98e});
        awning(F,a+.95,z-.95,4.55,3.42,D,1.15,0x2b2f2e);
      }else{
        // Brick columns, double-height black steel shopfronts and a flat canopy.
        const up=k==='s'?[.62,.42,.27]:k==='c'||k==='r'?[.115,.125,.13]:null;
        wall(F,'brick',a,z,0,H,D,k==='r'?BRICK:RED,{holes:[[l,r,.12,up?4.2:7.45]],ledges:[8.3],seed:180});
        glazing(F,l,r,.42,3.55,D-.2,4,[.72],0x1d2123,{kind:'shop',bar:.075});F.bar((l+r)/2,.27,D-.14,r-l,.3,.14,0x1d2123,'metal');
        if(up){wall(F,'painted',l-.02,r+.02,4.55,H-.35,D+.07,up,{holes:[[l+.8,r-.8,5.5,7.35]],ledges:[H],seed:3,reveal:.2});glazing(F,l+.8,r-.8,5.5,7.35,D-.1,5,1,0x1d2123,{tint:[.7,.74,.76]});}
        else{glazing(F,l,r,4.25,7.45,D-.2,4,2,0x1d2123,{tint:[.85,.89,.9]});}
        F.bar((l+r)/2,3.95,D+.95,r-l+.5,.28,2.0,0x202426,'metal');
        for(const s of [l+.3,r-.3]){const q=F.at(s,0,D),e=F.at(s,0,D+1.8);beam(q,5.35,e,4.1,.035,0x202426);}
        for(const s of [l+1,(l+r)/2,r-1])F.bar(s,3.8,D+1,.16,.03,.16,0xffe2ac,'glow');
        for(const s of [a+.3,z-.3])F.bar(s,2.75,D+.11,.16,.4,.16,0xf6e2bd,'glow');
        const m=F.at((l+r)/2-.02,0,D-.12);
        F.bar((l+r)/2+.55,1.45,D-.13,1.0,2.35,.05,0x25292b,'metal');F.bar((l+r)/2+.55,1.55,D-.1,.82,1.95,.03,0x7e8d92,'metal');F.bar((l+r)/2+.2,1.35,D-.05,.04,.7,.05,0xc7cac8,'metal');
      }
    }
    F.bar(L/2,H+.04,D+.08,L+.3,.2,.5,0x3a3d3e,'metal');F.bar(3*b/2,8.45,D+.1,3*b,.3,.48,0xbfb5a1);
    const yaw=Math.atan2(F.n[0],F.n[1]);
    for(const [t,s,w,o] of [['BLUE SUSHI SAKE GRILL',.5*b,4.6,{bg:'#22282c',fg:'#eef3f5',font:'Arial'}],['MADE IN KC',6.5*b,4.6,{bg:'#f1ede2',fg:'#22262a',font:'Arial'}],['RAINY DAY BOOKS',7.5*b,4.6,{bg:'#22405c',fg:'#f6edd2'}],['RALLY HOUSE',9.98*b,4.7,{bg:'#1f2326',fg:'#f7f7f5',font:'Arial'}]]){
      const q=F.at(s,0,D+(s<b?.09:1.98)),y=s<b?4.78:4.42;if(s>b)F.bar(s,y,D+1.92,w+.1,.7,.08,0x202426);lettering(t,q[0],y,q[2],w,s<b?.42:.62,yaw,{...o,lit:.3});
    }
  }
  // Two-tone district markers and the convention sign. lvl5 278205684040075, 210282154035998.
  function markers(){
    for(const [x,z] of [[-107.3,173.3],[-50.6,176.35]]){
      box(x,1.6,z,.16,3.1,.16,0x1d2022,-.06,'metal');box(x,4.3,z+.27,.42,2.6,.62,0x3d4144,-.06);box(x,4.3,z-.3,.42,2.6,.52,0xc3262e,-.06);
    }
    const x=-66.6,z=174.95;box(x,2.3,z,.17,4.4,.17,0x1d2022,-.06,'metal');box(x+.0,3.75,z,1.62,2.25,.12,0x26365e,-.06+Math.PI/2);
    const map=canvas(512,700,(g,W,H)=>{
      g.fillStyle='#20242a';g.fillRect(0,0,W,120);g.fillStyle='#26468f';g.fillRect(0,120,W,H-120);g.fillStyle='#9ba0a4';g.fillRect(0,430,W,60);
      g.fillStyle='#fff';g.font='700 62px Arial';g.fillText('CONVENTION',64,82,430);g.font='700 58px Arial';
      g.fillText('\u2190',30,196);g.fillText('College B-Ball Exp',30,286,460);g.fillText('Financial District',30,382,460);g.fillText('\u2192',30,562);g.fillText('Crossroads Arts Dist',30,652,460);
    });
    const m=new T.MeshStandardMaterial({map,roughness:.6});radial(m,'fixture');const o=new T.Mesh(new T.PlaneGeometry(1.58,2.2),m);o.position.set(x-.105,3.75,z);o.rotation.y=-Math.PI/2-.06;o.name='Cross blocks • wayfinding';owner.add(o);
  }
  function evergreens(){
    const k=gardenKit(),r=seeded(90),M=new T.Object3D(),cards=[],col=new T.Color();
    radial(k.leafMat,'fixture');radial(k.bloomMat,'fixture');
    for(const [x,z] of pots){
      const turn=r()*6,H=1.35+.3*r();
      for(let i=0;i<34;i++){const v=i/33,R=.34*Math.pow(1-v,.8)+.02,a=i*2.4+turn;cards.push([x+Math.cos(a)*R*.62,1.0+v*H,z+Math.sin(a)*R*.62,a,.40+.62*(1-v),0x4a6a35+((r()*3|0)*0x040804)]);}
    }
    const o=new T.InstancedMesh(k.leafy,k.leafMat,cards.length),f=new T.InstancedMesh(k.tuft,k.bloomMat,pots.length*5);
    cards.forEach(([x,y,z,a,s,c],i)=>{M.position.set(x,y,z);M.rotation.set(0,a,0);M.scale.set(s,s*1.15,s);M.updateMatrix();o.setMatrixAt(i,M.matrix);o.setColorAt(i,col.set(c));});
    pots.forEach(([x,z],i)=>{for(let j=0;j<5;j++){const a=j*1.257;M.position.set(x+Math.cos(a)*.32,.94,z+Math.sin(a)*.32);M.scale.setScalar(.62+.2*r());M.rotation.set(0,r()*6,0);M.updateMatrix();f.setMatrixAt(i*5+j,M.matrix);f.setColorAt(i*5+j,col.set(petals[(i*3+j)%petals.length]));}});
    for(const [q,n] of [[o,'evergreens'],[f,'pot flowers']]){q.name='Cross blocks • '+n;q.castShadow=q.receiveShadow=true;owner.add(q);}
  }

  function finish(){
    const glow=glowMap(),flat=canvas(8,8,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,8,8);});
    const stone=stoneMap();
    const surface={
      brick:new T.MeshStandardMaterial({map:clay,normalMap:relief,normalScale:new T.Vector2(.55,-.55),roughness:.94}),
      stone:new T.MeshStandardMaterial({map:stone,roughness:.9}),
      painted:new T.MeshStandardMaterial({normalMap:relief,normalScale:new T.Vector2(.9,-.9),roughness:.6}),
      cloth:new T.MeshStandardMaterial({roughness:.97,side:T.DoubleSide}),
      glass:new T.MeshStandardMaterial({color:0x92a0a6,metalness:.86,roughness:.085,envMapIntensity:1.18,emissive:0xffffff,emissiveMap:glow,emissiveIntensity:.05+.62*look.dusk}),
      shop:new T.MeshStandardMaterial({map:interior(false),roughness:.16,metalness:.22,envMapIntensity:.75,emissive:0xffffff,emissiveMap:null,emissiveIntensity:0}),
      dining:new T.MeshStandardMaterial({map:interior(true),roughness:.16,metalness:.22,envMapIntensity:.75,emissive:0xffffff}),
      panel:new T.MeshStandardMaterial({map:panelMap(),roughness:.42,metalness:.35}),
      frit:new T.MeshStandardMaterial({color:0xd9dddc,metalness:.1,roughness:.24,map:flat})
    };
    Object.assign(surface,extra);
    for(const k of ['shop','dining']){surface[k].emissiveMap=surface[k].map;surface[k].emissiveIntensity=.22+.7*look.dusk;}
    // Oak and 12th get their own meshes, so they drop out of the frame when the camera looks elsewhere.
    const zone=(x,z)=>x>EAST?z<60?' • Oak north':' • Oak south':z<-100&&x>-174?x<-60?' • 12th west':' • 12th east':x<-163.6&&z>160&&z<256?' • Main south':'';
    const hide={' • Oak north':{x:70},' • Oak south':{x:70},' • 12th west':{box:[-75,-300,40,-205],r:140},' • 12th east':{box:[40,-300,212,-205],r:140},' • Main south':{box:[-160,55,-62,150],r:210}};
    for(const [k,all] of Object.entries(quads)){
      const m=surface[k],parts=new Map();m.vertexColors=true;radial(m,m.userData.ground?'surface':'fixture');
      const push=(to,from,a,b)=>{for(let i=a;i<b;i++)to.push(from[i]);};
      for(let i=0;i<all.v.length/18;i++){const id=zone(all.v[i*18],all.v[i*18+2]);if(!parts.has(id))parts.set(id,{v:[],n:[],u:[],c:[]});
        const q=parts.get(id);push(q.v,all.v,i*18,i*18+18);push(q.n,all.n,i*18,i*18+18);push(q.u,all.u,i*12,i*12+12);push(q.c,all.c,i*18,i*18+18);}
      for(const [side,q] of parts){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(q.v,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.n,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(q.u,2));g.setAttribute('color',new T.Float32BufferAttribute(q.c,3));
        const o=new T.Mesh(g,m);o.name='Cross blocks • '+k+side;o.castShadow=!['glass','dull','core','slab','lot','shop','dining','deck','pave','mark','decal','strip','turf','pane','bridge'].includes(k);o.receiveShadow=true;owner.add(o);}
    }
    for(const [k,all] of lists){
      const m=mats[k],parts=new Map();radial(m,'fixture');
      for(const e of all){const id=zone(e[0].elements[12],e[0].elements[14]);if(!parts.has(id))parts.set(id,[]);parts.get(id).push(e);}
      for(const [side,l] of parts){
        const o=new T.InstancedMesh(cube,m,l.length);
        l.forEach(([a,c],i)=>{o.setMatrixAt(i,a);o.setColorAt(i,c);});
        o.name='Cross blocks • '+k+' detail'+side;o.castShadow=k==='paint'||k==='metal';o.receiveShadow=true;owner.add(o);
        if(side)eastDetail.push({o,...hide[side]});}
    }
    if(mats.bollard)radial(mats.bollard,'fixture');
    planting(owner,mats.beds||[]);
  }
}

// Instanced leaves and flowers used in the building beds here and in the
// 14th St planters from district.js.
let kit=null;
export function gardenKit(){
  if(kit)return kit;
  const r=seeded(712);
  const ear=canvas(256,256,(g,s)=>{
    g.clearRect(0,0,s,s);
    const q=g.createLinearGradient(0,s,0,0);q.addColorStop(0,'#2f5426');q.addColorStop(.55,'#4d7a34');q.addColorStop(1,'#6d9743');g.fillStyle=q;
    g.beginPath();g.moveTo(128,10);g.bezierCurveTo(205,50,250,128,232,206);g.bezierCurveTo(222,250,166,246,134,204);g.lineTo(128,190);g.lineTo(122,204);
    g.bezierCurveTo(90,246,34,250,24,206);g.bezierCurveTo(6,128,51,50,128,10);g.fill();
    g.strokeStyle='rgba(196,214,130,.75)';g.lineWidth=5;g.beginPath();g.moveTo(128,200);g.lineTo(128,18);g.stroke();g.lineWidth=2.4;
    for(const k of [-1,1])for(let i=0;i<6;i++){g.beginPath();g.moveTo(128,190-i*25);g.quadraticCurveTo(128+k*50,175-i*26,128+k*(96-i*8),165-i*24);g.stroke();}
  });
  const bloom=canvas(256,256,(g,s)=>{
    g.clearRect(0,0,s,s);
    for(let i=0;i<150;i++){g.fillStyle=['#4d6f33','#668a41','#3e5c2b'][r()*3|0];g.beginPath();g.ellipse(128+(r()-.5)*220,128+(r()-.5)*210,7+r()*9,3+r()*4,r()*3,0,7);g.fill();}
    for(let i=0;i<46;i++){const x=128+(r()-.5)*206,y=128+(r()-.5)*196,d=9+r()*6;
      for(let k=0;k<5;k++){const a=k*1.257+i;g.fillStyle=k%2?'#ffffff':'#ece6ee';g.beginPath();g.ellipse(x+Math.cos(a)*d*.6,y+Math.sin(a)*d*.6,d*.62,d*.5,a,0,7);g.fill();}
      g.fillStyle='#e9d98e';g.beginPath();g.arc(x,y,2.4,0,7);g.fill();}
  });
  ear.wrapS=ear.wrapT=bloom.wrapS=bloom.wrapT=T.ClampToEdgeWrapping;
  // One plant: six arching heart-shaped leaves on thin stems.
  const parts=[];
  const rr=seeded(9);
  for(let i=0;i<6;i++){
    const w=.36+.2*rr(),l=.5+.26*rr(),g=new T.PlaneGeometry(w,l,2,4),p=g.attributes.position;
    for(let k=0;k<p.count;k++){const v=p.getY(k)/l+.5,x=p.getX(k);p.setXYZ(k,x,p.getY(k)+l/2,-.34*v*v*l-.18*Math.abs(x));}
    g.rotateX(-.95+.62*rr());g.translate(0,.44+.5*rr(),.10+.1*rr());g.rotateY(i*1.047+.5*rr());parts.push(g);
  }
  const merge=list=>{const o=new T.BufferGeometry();for(const n of ['position','normal','uv']){const v=[];for(const g of list)v.push(...g.toNonIndexed().attributes[n].array);o.setAttribute(n,new T.Float32BufferAttribute(v,n==='uv'?2:3));}
    const nn=o.attributes.normal;for(let i=0;i<nn.count;i++){const v=new T.Vector3(nn.getX(i),Math.abs(nn.getY(i))+.55,nn.getZ(i)).normalize();nn.setXYZ(i,v.x,v.y,v.z);}
    o.setIndex(Array.from({length:o.attributes.position.count},(_,i)=>i));return o;};
  const tuft=[];for(let i=0;i<4;i++)tuft.push(new T.PlaneGeometry(.62,.5).rotateX(-1.05+.32*(i%3)).rotateY(i*1.57+.3).translate(0,.1+.04*i,0));
  const leafy=canvas(256,256,(g,s)=>{g.clearRect(0,0,s,s);
    for(let i=0;i<230;i++){const v=150+r()*105|0;g.fillStyle=`rgb(${v},${v},${v*.92|0})`;g.beginPath();g.ellipse(128+(r()-.5)*224,128+(r()-.5)*214,8+r()*10,4+r()*5,r()*3,0,7);g.fill();}});
  leafy.wrapS=leafy.wrapT=T.ClampToEdgeWrapping;
  kit={leafy:merge(tuft.map(g=>g.clone())),leafMat:new T.MeshStandardMaterial({map:leafy,alphaTest:.45,side:T.DoubleSide,roughness:.9}),ear:merge(parts),tuft:merge(tuft),
    earMat:new T.MeshStandardMaterial({map:ear,alphaTest:.5,side:T.DoubleSide,roughness:.72}),
    bloomMat:new T.MeshStandardMaterial({map:bloom,alphaTest:.45,side:T.DoubleSide,roughness:.9})};
  return kit;
}
export const petals=[0xffffff,0xffffff,0xe46fae,0xd64a93,0xf3b7d6,0xc85aa6];
function planting(owner,beds){
  const k=gardenKit(),r=seeded(414),ears=[],tufts=[];
  for(const [F,a,b,d,y,quiet] of beds){
    for(let s=a;s<b;s+=quiet?.62:.4){const p=F.at(s,y,d+(r()-.5)*.36);tufts.push([p,.8+.5*r(),quiet?0x7f9658:[0x8d2a36,0x6e2338,0xa6343c,0x587640][r()*4|0]]);}
    if(!quiet&&!options.low)for(let s=a+.3;s<b;s+=.95)ears.push([F.at(s,y-.1,d-.1+(r()-.5)*.2),1.0+.4*r(),0xf2f7ea]);
  }
  for(const [g,m,l,n] of [[k.ear,k.earMat,ears,'elephant ears'],[k.tuft,k.bloomMat,tufts,'bed plants']]){
    if(!l.length)continue;radial(m,'fixture');const o=new T.InstancedMesh(g,m,l.length),M=new T.Object3D();
    l.forEach(([p,s,c],i)=>{M.position.set(...p);M.rotation.y=r()*6.28;M.scale.setScalar(s);M.updateMatrix();o.setMatrixAt(i,M.matrix);o.setColorAt(i,new T.Color(c));});
    o.name='Cross blocks • '+n;o.castShadow=true;o.receiveShadow=true;owner.add(o);
  }
}
