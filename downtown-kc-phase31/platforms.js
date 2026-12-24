// Phase 24. Streetcar platforms on Main: raised slab, tactile strip, name pylon, blue-framed shelter,
// arrival sign. 487703992472105, 302396531329507, 178531627478963, 3924399834280052, 209942724271811.
import * as T from './vendor/three.module.js';
import {PLATFORMS,mainNB,mainSB} from './traffic.js';
import {radial} from './hybrid.js';
import {look} from './hours.js';
const EDGE=1.41,HALF=14.2,RAMP=2.6,TOP=.41,line=p=>p.side<0?mainSB:mainNB;
// Slab depth reaches the curb; Metro Center northbound sits a little farther from it.
const deep=p=>p.z===-163?3.76:3.05;
// Point at distance d outward from the track center, at z.
const at=(p,d,z)=>[line(p)(z)+p.side*d,z];
export const onPlatform=(x,z,m=0)=>PLATFORMS.some(p=>{const d=(x-line(p)(z))*p.side;return Math.abs(z-p.z)<HALF+m&&d>0&&d<EDGE+deep(p)+m;});
// Slab pieces for drawing and collision: [corner points, height]. The ends step down in low treads.
export function slabs(){
  const out=[];for(const p of PLATFORMS){
    for(let z=p.z-HALF+RAMP;z<p.z+HALF-RAMP-.01;z+=4)out.push([p,z,Math.min(p.z+HALF-RAMP,z+4),TOP]);
    for(const e of [-1,1])for(const [a,b,h] of [[0,RAMP/2,.345],[RAMP/2,RAMP,.28]]){const z=p.z+e*(HALF-RAMP+a),q=p.z+e*(HALF-RAMP+b);out.push([p,Math.min(z,q),Math.max(z,q),h]);}
  }
  return out.map(([p,a,b,h])=>({p,h,pts:[at(p,EDGE,a),at(p,EDGE+deep(p),a),at(p,EDGE+deep(p),b),at(p,EDGE,b)]}));
}
export function platformTriangles(triangle){
  const V=(q,y)=>new T.Vector3(q[0],y,q[1]);
  for(const {pts,h} of slabs()){const t=pts.map(q=>V(q,h)),b=pts.map(q=>V(q,.02));
    const up=(t[1].z-t[0].z)*(t[2].x-t[0].x)-(t[1].x-t[0].x)*(t[2].z-t[0].z)>0,o=up?[0,1,2,3]:[0,3,2,1];
    triangle('Streetcar platform',[t[o[0]],t[o[1]],t[o[2]]],'Sidewalks material');triangle('Streetcar platform',[t[o[0]],t[o[2]],t[o[3]]],'Sidewalks material');
    for(let i=0;i<4;i++){const j=(i+1)%4;triangle('Streetcar platform',[b[i],b[j],t[j]],'Building gray');triangle('Streetcar platform',[b[i],t[j],t[i]],'Building gray');}}
  for(const p of PLATFORMS){const back=EDGE+deep(p)-.55;for(const [u,w,d,h] of [[0,4.3,.3,2.6],[p.side<0?12.2:-10.6,.6,.3,4.9]]){const z=p.z+u,c=at(p,u?EDGE+.95:back,z),x0=c[0]-d/2,x1=c[0]+d/2,z0=z-w/2,z1=z+w/2;
    for(const [a,b] of [[[x0,z0],[x1,z0]],[[x1,z0],[x1,z1]],[[x1,z1],[x0,z1]],[[x0,z1],[x0,z0]]]){triangle('Streetcar platform',[V(a,.1),V(b,.1),V(b,h)],'Building gray');triangle('Streetcar platform',[V(a,.1),V(b,h),V(a,h)],'Building gray');}}}
}
export function buildPlatforms(city){
  const M=(o,mode='fixture')=>{const m=new T.MeshStandardMaterial(o);radial(m,mode);return m;},O=new T.Object3D(),boxes=[],cols=[],col=new T.Color();
  const box=(x,y,z,w,h,d,c,yaw=0)=>{O.position.set(x,y,z);O.rotation.set(0,yaw,0);O.scale.set(w,h,d);O.updateMatrix();boxes.push(O.matrix.clone());cols.push(col.set(c).clone());};
  const BLUE=0x0b7fc7,STEEL=0x5a6064,PALE=0xc9ccce;
  // Concrete slab with a face, and the dark blue-gray tactile strip.
  const grain=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#b9b8b2';g.fillRect(0,0,256,256);for(let i=0;i<5200;i++){const v=150+Math.random()*70|0;g.fillStyle=`rgba(${v},${v},${v-6},.35)`;g.fillRect(Math.random()*256,Math.random()*256,1.6,1.6);}g.fillStyle='rgba(70,70,66,.6)';g.fillRect(0,0,256,2);g.fillRect(0,0,2,256);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;})();
  const P=[],U=[],N=[],S=[],SU=[],quad=(L,UV,q,n)=>{const e=k=>q[2].map((_,m)=>q[k][m]-q[0][m]),A=e(1),B=e(2),c=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],w=n?c.reduce((s,v,m)=>s+v*n[m],0):c[1];for(const i of w<0?[0,2,1,0,3,2]:[0,1,2,0,2,3]){L.push(...q[i]);UV.push(q[i][0]/1.8,(q[i][2]+q[i][1]*3)/1.8);if(L===P)N.push(...n);}};
  for(const {p,h,pts} of slabs()){const t=pts.map(([x,z])=>[x,h,z]),b=pts.map(([x,z])=>[x,.03,z]);quad(P,U,t,[0,1,0]);quad(P,U,[b[0],t[0],t[3],b[3]],[-p.side,0,0]);quad(P,U,[b[1],t[1],t[2],b[2]],[p.side,0,0]);quad(P,U,[b[0],t[0],t[1],b[1]],[0,0,-1]);quad(P,U,[b[3],t[3],t[2],b[2]],[0,0,1]);
    if(h===TOP){const [a,z0]=pts[0],[c,z1]=pts[3];quad(S,SU,[[a+p.side*.04,h+.006,z0],[a+p.side*.66,h+.006,z0],[c+p.side*.66,h+.006,z1],[c+p.side*.04,h+.006,z1]]);}}
  const mesh=(L,UV,n,m,name)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(L,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));if(n)g.setAttribute('normal',new T.Float32BufferAttribute(n,3));else{const a=new Float32Array(L.length);for(let i=1;i<a.length;i+=3)a[i]=1;g.setAttribute('normal',new T.BufferAttribute(a,3));}const o=new T.Mesh(g,m);o.name=name;o.receiveShadow=true;city.add(o);return o;};
  mesh(P,U,N,M({map:grain,color:0xbfbfba,roughness:.92,side:T.DoubleSide},'surface'),'Streetcar platforms').castShadow=true;
  const bumps=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#4a5560';g.fillRect(0,0,128,128);for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.fillStyle='#38424b';g.beginPath();g.arc(x*16+9,y*16+9,5,0,7);g.fill();g.fillStyle='#6d7985';g.beginPath();g.arc(x*16+7.4,y*16+7.4,3.6,0,7);g.fill();}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;})();
  mesh(S,SU.map(v=>v*2.4),null,M({map:bumps,roughness:.8,side:T.DoubleSide},'surface'),'Streetcar platform tactile strip');
  const glassM=M({color:0xa9c6cf,transparent:true,opacity:.3,roughness:.1,metalness:.2,depthWrite:false,side:T.DoubleSide}),label=(text,x,y,z,w,h,yaw,{bg,fg,vertical,lit=.1,led})=>{
    const c=document.createElement('canvas');c.width=vertical?128:512;c.height=vertical?1024:Math.round(512*h/w);const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
    if(vertical){g.translate(66,c.height*.42);g.rotate(Math.PI/2);g.font='600 74px Arial';g.fillText(text,0,0,760);}else{const L=text.split('|');g.font=`${led?700:600} ${c.height/L.length*.62|0}px Arial`;L.forEach((s,i)=>g.fillText(s,c.width/2,c.height*(i+.54)/L.length,490));}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const o=new T.Mesh(new T.PlaneGeometry(w,h),M({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:lit+(led?.6:.55)*look.dusk,roughness:.5}));o.position.set(x,y,z);o.rotation.y=yaw;o.name='Streetcar platform sign';city.add(o);};
  for(const p of PLATFORMS){
    const s=p.side,lean=-.0573,face=s>0?-Math.PI/2:Math.PI/2; // toward the track
    // Shelter: a deep blue portal with glass, a blank panel, a glass canopy over the platform and a bench.
    const [x,z]=at(p,EDGE+deep(p)-.55,p.z),q=u=>[x+lean*u,z+u];
    for(const [y,h] of [[TOP+.32,.22],[TOP+2.62,.22]])box(x,y,z,.3,h,4.3,BLUE,lean);for(const u of [-2.04,2.04]){const [a,b]=q(u);box(a,TOP+1.47,b,.3,2.5,.22,BLUE,lean);}for(const u of [-1.4,1.4]){const [a,b]=q(u);box(a,TOP+.1,b,.12,.24,.12,STEEL,lean);}
    const g=new T.Mesh(new T.BoxGeometry(.03,2.1,2.0),glassM);{const [a,b]=q(-.95);g.position.set(a,TOP+1.47,b);g.rotation.y=lean;g.name='Streetcar shelter glass';city.add(g);}
    {const [a,b]=q(.98);box(a,TOP+1.47,b,.1,2.1,1.86,0x14324a,lean);}
    const roof=new T.Mesh(new T.BoxGeometry(1.75,.03,4.5),glassM);roof.position.set(x-s*.72,TOP+2.86,z);roof.rotation.set(0,lean,0);roof.name='Streetcar shelter roof';city.add(roof);
    for(let u=-2.2;u<=2.21;u+=.55){const [a,b]=q(u);box(a-s*.72,TOP+2.82,b,1.72,.05,.04,PALE,lean);}
    {const [a,b]=q(0);box(a-s*.42,TOP+.46,b,.42,.06,2.6,0x7b8084,lean);for(const u of [-1,1]){const [c,d]=q(u);box(c-s*.42,TOP+.22,d,.3,.44,.06,STEEL,lean);}}
    // Name pylon at the end the car's nose reaches, arrival sign behind it, bins at the back.
    const pz=p.z+(s<0?12.2:-10.6),[px]=at(p,EDGE+.95,pz);box(px,TOP+2.45,pz,.2,4.9,.56,PALE);
    for(const f of [0,1]){const yaw=f?Math.PI:0;for(const e of [-1,1])if((e>0)===!f){box(px,TOP+3.55,pz+e*.282,.17,2.5,.01,BLUE);}
      label(p.name,px+(f?-1:1)*.104,TOP+3.5,pz,.5,2.6,f?-Math.PI/2:Math.PI/2,{bg:'#0b7fc7',fg:'#f5f8fa',vertical:true,lit:.12});}
    const [lx]=at(p,EDGE+2.35,pz+(s<0?-1.4:1.4)),lz=pz+(s<0?-1.4:1.4);box(lx,TOP+1.75,lz,.11,3.5,.11,STEEL);box(lx,TOP+3.05,lz,.95,.52,.2,0x111314);
    for(const f of [0,Math.PI])label((s<0?'UMKC':'Riverfront')+'|4 min   14 min',lx,TOP+3.05,lz+(f?-.105:.105),.88,.44,f,{bg:'#0b0b0b',fg:'#ff5a2a',lit:.75,led:true});
    for(const u of [s<0?8.4:-7.2]){const [a,b]=at(p,EDGE+2.5,p.z+u);box(a,TOP+.45,b,.5,.9,.5,0x8d9396);box(a,TOP+.93,b,.54,.07,.54,0x3c4144);}
  }
  const o=new T.InstancedMesh(new T.BoxGeometry(),M({color:0xffffff,roughness:.45,metalness:.25}),boxes.length);boxes.forEach((m,i)=>{o.setMatrixAt(i,m);o.setColorAt(i,cols[i]);});o.name='Streetcar platform frames';o.castShadow=o.receiveShadow=true;city.add(o);
}
