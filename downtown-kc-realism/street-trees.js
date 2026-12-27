// Phase 27. Street trees grown in code: trunk, rising limbs, side shoots, and small leaf clusters on
// the shoots. Shapes, sizes and tree pits by street follow the photos listed in PHASE_27.md.
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import {seeded} from './district-materials.js';
import {radial} from './hybrid.js';
import {options} from './options.js';
import {gridToLocal} from './geo-frame.js';
import {walnut} from './traffic.js';
import {pic,airy} from './bench14.js';

// H height, base first leaves, R widest radius, w height of the widest point (0 to 1), tip how pointed,
// rise slope of limbs, limbs, side shoots per limb, t trunk radius, gap how open the crown is.
const KIND={
  broad:{H:9.4,base:1.75,R:2.95,w:.36,tip:.75,rise:1.05,limbs:19,shoots:7,t:.15,gap:.06,leaf:'fan',bark:0xb5a58e,tint:[.93,1,.80]},   // ginkgos on 14th, Main to Walnut
  block:{H:9.4,base:1.62,R:2.85,w:.38,tip:.6,rise:1.15,limbs:23,shoots:8,t:.14,gap:.04,leaf:'real',bark:0xffffff,tint:[1,1,1]},   // Phase 30: the benchmark block, denser, leaves from modelled shoots
  open:{H:9.0,base:2.5,R:2.35,w:.40,tip:.8,rise:1.35,limbs:16,shoots:6,t:.125,gap:.26,leaf:'fan',bark:0xc3b59d,tint:[1.06,1.04,.72]}, // 14th, Walnut to Grand
  street:{H:7.9,base:2.15,R:2.05,w:.38,tip:.7,rise:1.15,limbs:16,shoots:6,t:.12,gap:.10,leaf:'fan',bark:0xa7977f,tint:[.84,.93,.80]},   // Main and Walnut
  small:{H:5.7,base:1.9,R:1.45,w:.42,tip:.7,rise:1.1,limbs:12,shoots:5,t:.085,gap:.12,leaf:'fan',bark:0xa7977f,tint:[.9,.97,.8]},
  shade:{H:9.6,base:2.7,R:3.7,w:.52,tip:.18,rise:.72,limbs:17,shoots:8,t:.19,gap:.10,leaf:'oval',bark:0x7d7468,tint:[.86,.94,.74],fork:1}    // Oak Street, arena side of Grand, the park
};
export const treeSize=k=>KIND[k];

// What stands where. Returns null for a tree that is not there in the photos.
export function treePlan(x,z){
  const mid14=164.45+(x+139.6)*.055,on14=Math.abs(z-mid14)<9;
  if(z<-105)return z<-138&&x>-78&&x<-38?{kind:'shade',s:1.02,pit:'keep'}:{kind:'small',s:.92,pit:'keep'};
  if(x>150)return {kind:'shade',s:z>30&&z<165&&x<195?1.03:.86,pit:'keep'};
  if(on14&&x>-183&&x<-109)return {kind:'block',s:1,pit:'planter'};
  if(on14&&x>-92&&x<-18)return {kind:'open',s:1,pit:'planter'};
  if(on14&&x<-200)return {kind:'street',s:z>mid14?.94:1.1,pit:z>mid14?'grate':'planter'};            // 177422830928975, 2867848696798469
  if(z>20&&z<256){const w=walnut(z);
    if(Math.abs(x-w)<11){const west=x<w;
      if(z<158){if(west)return z<112?null:{kind:'street',s:1.02,pit:'grate'};                            // garage side is bare, 466838081063121
        return z>122&&z<148?null:{kind:'street',s:.96,pit:'grate'};}                                     // 807650479873923, 1241689849560927
      if(west)return z<206?{kind:'broad',s:.92,pit:'hedge'}:null;                                        // 154298829994844
      return z>190&&z<198?{kind:'street',s:1,pit:'planter'}:null;}                                       // no trees along Two Light, 836163956986607
  }
  if(x>-22&&x<24&&z>20)return {kind:'shade',s:x>4?.72:.76,pit:'keep'};                                   // 349437766602060, 159320389472341
  if(x>-300&&x<-268)return {kind:'small',s:.86,pit:'keep'};                                              // Baltimore
  if(x>-215&&x<-160&&z<30)return {kind:'street',s:.92,pit:'grate'};
  if(x>-215&&x<-178&&z<160)return {kind:'street',s:x<-196?1.12:1,pit:x>-196?'hedge':'planter'};           // Main, 13th to 14th
  return {kind:'street',s:.95,pit:'keep'};
}

const V=(x,y,z)=>new T.Vector3(x,y,z),up=V(0,1,0);
function leafMap(kind,mass){
  const c=document.createElement('canvas'),s=c.width=c.height=options.low?256:512,g=c.getContext('2d'),r=seeded(kind==='fan'?2701:2702);g.scale(s/512,s/512);
  const greens=kind==='fan'?['#7d9d45','#93ac52','#678542','#a5b862','#587439','#86a24a']:['#5f7f3a','#6f9043','#4f6d33','#7f9c4c','#466230','#688a3e'];
  const leaf=(x,y,q,a)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=greens[r()*6|0];g.beginPath();
    if(kind==='fan'){g.moveTo(0,0);g.quadraticCurveTo(-q*.35,-q*.45,-q*.62,-q*.62);g.quadraticCurveTo(-q*.42,-q*1.02,-q*.06,-q*.96);g.lineTo(0,-q*.8);g.lineTo(q*.08,-q*.97);g.quadraticCurveTo(q*.46,-q*1.0,q*.62,-q*.6);g.quadraticCurveTo(q*.33,-q*.42,0,0);}
    else{g.moveTo(0,0);g.bezierCurveTo(-q*.5,-q*.25,-q*.42,-q*.85,0,-q*1.12);g.bezierCurveTo(q*.42,-q*.85,q*.5,-q*.25,0,0);}
    g.fill();if(!mass){g.strokeStyle='rgba(225,235,150,.35)';g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(0,-q*.8);if(kind==='fan'){g.moveTo(0,0);g.lineTo(-q*.35,-q*.7);g.moveTo(0,0);g.lineTo(q*.35,-q*.7);}g.stroke();}g.restore();};
  if(mass){ // Many small leaves in loose clumps, round outline.
    for(let k=0;k<17;k++){const a=k*2.4,d=k?40+150*Math.sqrt(k/17):0,cx=256+Math.cos(a)*d,cy=256+Math.sin(a)*d;for(let i=0;i<30;i++){const b=r()*6.28,e=62*Math.sqrt(r());leaf(cx+Math.cos(b)*e,cy+Math.sin(b)*e,15+r()*9,r()*6.28);}}
  }else{ // One shoot with side twigs. The stem starts at the bottom center.
    g.strokeStyle='#75663f';g.lineCap='round';const twig=(x,y,a,l,w)=>{g.lineWidth=w;const X=x+Math.sin(a)*l,Y=y-Math.cos(a)*l;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+X)/2+(r()-.5)*18,(y+Y)/2,X,Y);g.stroke();return [X,Y];};
    const pts=[];const grow=(x,y,a,l,w,n)=>{const e=twig(x,y,a,l,w);const n2=Math.ceil(l/24);for(let i=0;i<n2;i++){const t=(i+.6)/n2;pts.push([x+(e[0]-x)*t,y+(e[1]-y)*t,a]);}pts.push([...e,a]);if(n)for(const [t,b] of [[.3,-.85],[.48,.8],[.68,-.7],[.86,.62]])grow(x+(e[0]-x)*t,y+(e[1]-y)*t,a+b*(.8+.4*r()),l*(.5+.12*r()),w*.6,n-1);};
    grow(256,500,(r()-.5)*.15,330,6,1);grow(256,470,-.75,215,4,1);grow(256,470,.75,215,4,1);
    for(const [x,y,a] of pts)for(let k=0;k<2;k++)leaf(x+(r()-.5)*30,y+(r()-.5)*30,(kind==='fan'?21:19)+r()*13,a+(k?1:-1)*(.5+r()*.9));
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function barkMap(){const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d'),r=seeded(2703);g.fillStyle='#d8d2c8';g.fillRect(0,0,128,256);
  for(let i=0;i<420;i++){const v=r();g.fillStyle=v<.6?`rgba(70,60,50,${.08+.2*r()})`:`rgba(255,250,240,${.08+.16*r()})`;g.fillRect(r()*128,r()*256,1+r()*3,8+r()*44);}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;return t;}

function limb(a,b,c,r0,r1,sides,segs,out){ // Tapered tube along a bent line a, b, c.
  const p=t=>a.clone().multiplyScalar((1-t)*(1-t)).add(b.clone().multiplyScalar(2*t*(1-t))).add(c.clone().multiplyScalar(t*t)),pos=[],nor=[],uv=[],ix=[];
  for(let i=0;i<=segs;i++){const t=i/segs,q=p(t),d=p(Math.min(1,t+.02)).sub(p(Math.max(0,t-.02))).normalize(),u=(Math.abs(d.y)>.95?V(1,0,0):up).clone().cross(d).normalize(),w=d.clone().cross(u),R=r0+(r1-r0)*t;
    for(let k=0;k<=sides;k++){const s=k/sides*Math.PI*2,n=u.clone().multiplyScalar(Math.cos(s)).add(w.clone().multiplyScalar(Math.sin(s)));pos.push(q.x+n.x*R,q.y+n.y*R,q.z+n.z*R);nor.push(n.x,n.y,n.z);uv.push(k/sides*2,q.y*.7);}}
  for(let i=0;i<segs;i++)for(let k=0;k<sides;k++){const o=i*(sides+1)+k;ix.push(o,o+1,o+sides+1,o+1,o+sides+2,o+sides+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);out.push(g);return p;
}
function grow(kind,seed){
  const K=KIND[kind],r=seeded(seed),near=[],far=[],pads=[],mass=[],top=K.H,lean=V((r()-.5)*.35,0,(r()-.5)*.35);
  const radius=v=>K.R*(v<K.w?Math.pow(v/K.w,.42)*.94+.06:Math.pow(Math.max(0,1-(v-K.w)/(1-K.w)),.55+K.tip*.6)+.05);
  const trunkTop=K.fork?K.base+K.H*.30:K.H*.86,axis=limb(V(0,-.05,0),V(lean.x*.2,trunkTop*.5,lean.z*.2),V(lean.x,trunkTop,lean.z),K.t*1.12,K.fork?K.t*.55:.022,10,8,near);
  limb(V(0,-.05,0),V(lean.x*.2,trunkTop*.5,lean.z*.2),V(lean.x,trunkTop,lean.z),K.t*1.12,K.fork?K.t*.5:.03,6,3,far);
  // Root flare.
  limb(V(0,-.06,0),V(0,.1,0),V(0,.34,0),K.t*1.62,K.t*1.08,10,2,near);
  const center=V(lean.x*.5,(K.base+K.H)/2,lean.z*.5);
  const pad=(p,size,shade)=>pads.push([p,size,shade]);
  const n=K.limbs+(K.fork?4:3);
  for(let i=0;i<n;i++){
    const last=i>=K.limbs,a=i*2.39996+r()*.55,ve=last?.93+.05*r():Math.min(.93,(i+.7)/K.limbs*.92+.03),R=radius(ve)*(.86+.24*r())*(r()<K.gap?.72:1),y=K.base+(K.H-K.base)*ve;
    const reach=Math.min(trunkTop*.97,Math.max(K.base*.80+ve*K.H*.30+.35*(i%3),y-R*K.rise-.25)),s=axis(reach/trunkTop),e=V(lean.x*y/K.H+Math.cos(a)*R,y,lean.z*y/K.H+Math.sin(a)*R),b=s.clone().lerp(e,.52).add(V(Math.cos(a)*R*.12,-R*.10*(K.fork?1.4:1),Math.sin(a)*R*.12));
    const p=limb(s,b,e,Math.max(.014,K.t*(.40-.22*ve)),.008,5,5,near);if(i%2===0&&!last)limb(s,b,b.clone().lerp(e,.45),Math.max(.02,K.t*(.38-.2*ve)),.012,3,2,far);
    pad(e,1.02,1);
    for(let k=0;k<K.shoots;k++){
      const t=.30+.66*(k+r()*.7)/K.shoots,q=p(t),side=(k%2?1:-1)*(.7+r()*.7),l=(.42+.75*r())*(.55+.45*R/K.R)*(K.fork?1.25:1),d=V(Math.cos(a+side),.25+.75*r()*(K.fork?.6:1),Math.sin(a+side)).normalize(),f=q.clone().addScaledVector(d,l);
      if(r()<K.gap*.8)continue;
      limb(q,q.clone().lerp(f,.5).add(V(0,.03,0)),f,.012,.005,3,2,near);pad(f,.78+.34*r(),t);if(r()>K.gap*1.6)pad(q.clone().lerp(f,.45).add(V((r()-.5)*.2,.1*r(),(r()-.5)*.2)),.68+.25*r(),t*.8);
    }
  }
  const card=(p,size,k,list,shade,flat)=>{
    const g=new T.PlaneGeometry(size,size*1.05);if(!flat)g.translate(0,size*.42,0);
    const o=p.clone().sub(center);o.y*=.55;o.normalize();const yaw=Math.atan2(o.x,o.z)+(r()-.5)*1.9+k*1.45,tilt=flat?(r()-.5)*.9:.25+.75*r();
    if(K.leaf==='real'&&!(flat&&options.low)){const c=r()<.5?0:1,u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,(u.getX(i)+c)/2,(u.getY(i)+(flat?0:1))/2);}
    g.rotateZ((r()-.5)*(flat?6.2:.9));g.rotateX(tilt-(o.y>.5?.4:0));g.rotateY(yaw);g.translate(p.x,p.y-(flat?0:size*.16),p.z);
    const q=g.attributes.position,m=g.attributes.normal,col=[],h=(p.y-K.base)/(K.H-K.base),out=Math.min(1,Math.hypot(p.x,p.z)/(radius(Math.max(.05,h))+.1)),v=(.72+.16*Math.min(1,Math.max(0,h))+.22*out)*(K.leaf==='real'?.86+.28*r():.80+.40*r()),hue=(r()-.5)*(K.leaf==='real'?.09:.14);
    for(let i=0;i<4;i++){const w=V(q.getX(i),q.getY(i),q.getZ(i)).sub(center);w.y=w.y*.55+.95;w.normalize();m.setXYZ(i,w.x,w.y,w.z);const far=flat&&options.low&&K.leaf==='real';col.push(v*(1+hue)*(far?.86:1),v,v*(1-hue*1.4)*(far?.84:1));}
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));list.push(g);};
  const A=[],B=[];for(const [p,size,s] of pads)for(let k=0;k<2;k++)card(p,size*(K.fork?1.08:K.leaf==='real'?.92:1),k,A,s);
  // Distance version: fewer, larger clumps spread over the same crown.
  // Scanned leaves melt together at phone resolution, so far crowns there keep the larger drawn leaves.
  const drawn=K.leaf==='real'&&options.low,real=K.leaf==='real'&&!drawn,N=real?130:drawn?40:options.low?24:46;for(let i=0;i<N;i++){const v=(i+.5)/N,a=i*2.39996+r()*.5,R=radius(v)*(real?.40+.60*Math.sqrt(r()):.48+.56*r());card(V(Math.cos(a)*R+lean.x*v,K.base+.25+(K.H-K.base-.5)*v,Math.sin(a)*R+lean.z*v),(K.R*.50+.55)*(real?.60+.16*r():drawn?.84:1)*(1-.42*Math.max(0,v-.55)/.45)*(1-K.gap*.35),i%2,B,1,!real||i%3>0);}
  const fin=l=>mergeGeometries(l);return {wood:fin(near),leaves:fin(A),farWood:fin(far),farLeaves:fin(B)};
}

export const wind={value:0};
function leafMaterial(kind,mass){
  const real=kind==='real',m=new T.MeshStandardMaterial({...(real?{normalMap:pic('b14-leaves-normal.jpg',false),normalScale:new T.Vector2(.75,.75)}:{}),map:real?airy('b14-leaves.webp'):leafMap(kind,mass),alphaTest:real?.5:mass?.36:.42,side:T.DoubleSide,roughness:.86,vertexColors:true,envMapIntensity:.95,color:real?new T.Color(1.06,1.27,1.22):0xc9d3a0});if(real)m.userData.leaf=true;
  m.userData.real=real;const prior=m.onBeforeCompile.bind(m);m.customProgramCacheKey=()=>'street-leaf-v1';m.userData.port='leaf';
  m.onBeforeCompile=(s,r)=>{prior(s,r);s.uniforms.kcWind=wind;
    s.vertexShader='uniform float kcWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      { vec2 at=vec2(0.0);
      #ifdef USE_INSTANCING
        at=instanceMatrix[3].xz;
      #endif
        float g=sin(kcWind*1.5+at.x*.31+at.y*.23+position.y*.7)+.45*sin(kcWind*3.3+position.x*2.1+position.z*1.7+at.x);
        float w=.011*max(0.0,position.y-1.6);
        transformed.x+=g*w; transformed.z+=w*.7*sin(kcWind*1.9+position.x*1.3+at.y*.4); }`);
    // Both faces of a leaf card use the crown's normal, so no card turns black. Then sun through the leaves.
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n material.specularColor*=.18;material.specularF90=.12;').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        { float back=pow(max(0.0,dot(-geometryViewDir,directionalLights[0].direction)),3.0);
          reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.0,1.05,.45)*directionalLights[0].color*back*.10; }
      #endif`);};
  radial(m,'fixture');return m;
}
export const trees={update:null};

// list: [x, y, z, yaw, {kind, s}] in survey coordinates.
export function plantTrees(scene,list){
  const mats={},bark=barkMap(),Y=V(0,1,0),sets=new Map(),all=[],meshes=[],r=seeded(2710);
  const leafOf=(k,mass)=>mats[k+mass]??=leafMaterial(k,mass);
  const make=(name,g,m,n)=>{const o=new T.InstancedMesh(g,m,n);o.name=name;o.castShadow=o.receiveShadow=true;o.count=0;scene.add(o);meshes.push(o);return o;};
  const count={};for(const e of list)count[e[4].kind]=(count[e[4].kind]||0)+1;
  for(const [kind,n] of Object.entries(count)){const K=KIND[kind],woodMat=K.leaf==='real'?new T.MeshStandardMaterial({map:pic('b14-bark.jpg',true,true),normalMap:pic('b14-bark-normal.jpg',false,true),normalScale:new T.Vector2(1.2,1.2),roughness:.95}):new T.MeshStandardMaterial({map:bark,color:K.bark,roughness:.95});radial(woodMat,'fixture');
    for(let v=0;v<2;v++){const g=grow(kind,2720+v*37+kind.length*11);sets.set(kind+v,{near:[make(`Street trees ${kind} ${v} wood`,g.wood,woodMat,n),make(`Street tree leaves ${kind} ${v}`,g.leaves,leafOf(K.leaf,false),n)],far:[make(`Street trees ${kind} ${v} far wood`,g.farWood,woodMat,n),make(`Street tree leaves ${kind} ${v} far`,g.farLeaves,leafOf(options.low&&K.leaf==='real'?'fan':K.leaf,true),n)]});}}
  for(const [x,y,z,yaw,p] of list){const K=KIND[p.kind],s=p.s*(.92+.16*r()),wide=Math.max(.58,Math.min(1,(p.room??9)/(K.R*s*1.08))),v=r()<.5?0:1,c=.90+.16*r(),w=(r()-.5)*.10;
    all.push({set:sets.get(p.kind+v),m:new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromAxisAngle(Y,yaw+r()*6.28),V(s*wide*(.95+.1*r()),s,s*wide*(.95+.1*r()))),c:new T.Color().setRGB(K.tint[0]*c*(1+w),K.tint[1]*c,K.tint[2]*c*(1-w)),p:V(x,3,z).applyMatrix4(gridToLocal)});}
  const last=V(1e9,0,0),look=V(0,0,1),face=V(0,0,1),near=options.low?16:options.high?40:28;
  const fill=eye=>{for(const o of meshes)o.count=0;
    for(const e of all){let d=70;if(eye){const dx=e.p.x-eye.x,dz=e.p.z-eye.z;d=Math.hypot(dx,dz);if(d>190||d>45&&dx*look.x+dz*look.z<-.25*d)continue;}
      const l=d<near?e.set.near:e.set.far;l[1].setColorAt(l[1].count,e.c);for(const o of l)o.setMatrixAt(o.count++,e.m);}
    for(const o of meshes){o.visible=o.count>0;if(!o.count)continue;o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;o.computeBoundingSphere();}};
  fill(null);
  trees.update=(camera,t)=>{wind.value=t;camera.getWorldDirection(face);face.y=0;face.normalize();if(camera.position.distanceToSquared(last)<4&&face.dot(look)>.94)return;last.copy(camera.position);look.copy(face);fill(last);};
  return meshes;
}
