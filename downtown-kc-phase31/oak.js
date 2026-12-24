// Phase 21. Oak Street from 12th to Truman, and the east side of T-Mobile Center.
// Survey grid before geo-frame alignment. Evidence and limits are in PHASE_21.md.
// Called from crossblocks.js with its shared wall, glazing and lettering tools.
import {lens,ped} from './signals.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import {radial,eastDetail} from './hybrid.js';
import {look} from './hours.js';
import {options} from './options.js';
import {seeded} from './district-materials.js';
import {oak,oakW,oakE,oakYaw,n13,s13,nTr,sTr} from './oak-street.js';

const BUFF=[1,1,1],LIME=[.86,.76,.60],GRANITE=[.36,.37,.38],CREAM=[.76,.665,.45],WHITE=[.93,.92,.88],COURT=[.80,.53,.52],DEEP=[.62,.50,.49],CONC=[.70,.66,.56];
const INK=0x17191a;
// Corners from the photo solve: [north-west, south-west] and depth to the east.
const ATT=[[219.8,226],[217.2,272.4]],ATTW=84,KES=[[230.2,41.6],[229.4,56.0]],KESW=46,JCC=[[241.9,-98.5],[239.4,-54.5]],JCCW=66;
export const oakSolids=[
  [...ATT[0],...ATT[1],-1,ATTW,40],[...KES[0],...KES[1],-1,KESW,32],[...JCC[0],...JCC[1],-1,JCCW,28],
  [oakE(-34)+5.9,-34,oakE(1.4)+5.9,1.4,-1,.35,1.5],[oakE(9)+5.9,9,oakE(24)+5.9,24,-1,.35,1.3],[oakE(58)+5.9,58,oakE(100)+5.9,100,-1,.3,1.9],
  [oakW(144)-6.1,144,oakW(228)-6.1,228,1,.12,2.6],[191.2,110.4,194.6,110.6,1,.8,6],[oakW(-62)-6.5,-62,oakW(-24)-6.5,-24,1,.4,3.2],[oakW(-12)-6.3,-12,oakW(22)-6.3,22,1,.4,1.15],
  [66,13.8,101,15.76,1,.35,1.9],[101,-18,101,15.9,-1,.3,2.9],[40,13.7,44,13.92,1,.2,2.5],[27,11.2,57.5,12.9,1,.12,1.9],
  [oakW(291)-.9,291,oakW(328)-.9,328,1,.3,1.2],[oakE(291)+.9,291,oakE(328)+.9,328,-1,.3,1.2],
  ...[104,107,110,113,122,125,128].map(z=>[oakW(z)-4.4,z-.12,oakW(z)-4.4,z+.12,1,.24,1])
];

// Downtown street lamps, shared by Oak and 12th. Local +x points over the road.
// tall: single arm over the road with a walk lamp behind. small: walk lamp only.
let lampSet=null;
function lampParts(){
  if(lampSet)return lampSet;
    const cyl=(r0,r1,h,y,x=0,z=0)=>new T.CylinderGeometry(r1,r0,h,8).translate(x,y+h/2,z),rod=(a,b,r)=>{const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p);return new T.CylinderGeometry(r,r,d.length(),5,1,true).applyMatrix4(new T.Matrix4().compose(p.lerp(q,.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),new T.Vector3(1,1,1)));};
    const foot=[cyl(.36,.36,.28,0),cyl(.30,.24,.5,.28),cyl(.22,.2,.5,.78),cyl(.25,.25,.08,1.28)];
    const curve=(x,y,s)=>Array.from({length:4},(_,i)=>{const p=t=>[s*x*(1-Math.cos(t*Math.PI/2)),y-1.15+1.05*Math.sin(t*Math.PI/2),0];return rod(p(i/4),p((i+1)/4),.022);});
    const head=(x,y)=>[cyl(.07,.05,.22,y-.02,x),new T.CylinderGeometry(.11,.30,.24,12).translate(x,y-.14,0),new T.CylinderGeometry(.30,.30,.04,12).translate(x,y-.27,0)];
    const strip=g=>{const o=g.index?g.toNonIndexed():g;return o;};
    const tall=mergeGeometries([...foot,cyl(.13,.075,10.2,1.3),rod([0,11.2,0],[2.3,11.2,0],.04),...curve(2.2,11.1,1),...head(2.1,10.8),rod([0,5.6,0],[-1.3,5.6,0],.03),...curve(1.2,5.5,-1),...head(-1.15,5.25),rod([0,7.4,0],[-.95,7.4,0],.02)].map(strip));
    const small=mergeGeometries([...foot,cyl(.10,.07,4.9,1.3),rod([0,5.9,0],[-1.35,5.9,0],.032),...curve(1.25,5.8,-1),...head(-1.2,5.55)].map(strip));
    const S=o=>new T.MeshStandardMaterial(o),night=look.dusk;const metal=S({color:0x1b1e20,roughness:.5,metalness:.55});radial(metal,'fixture');const lens=S({color:0xffffff,emissive:0xffd59a,emissiveIntensity:.05+2.5*night,roughness:.4});radial(lens,'fixture');
    return lampSet={tall:[tall,[[2.1,10.42],[-1.15,4.87]]],small:[small,[[-1.2,5.17]]],metal,lens};
}
export function streetLamps(owner,name,kind,list,hide){
  const {metal,lens,[kind]:[g,L]}=lampParts();
    const o=new T.InstancedMesh(g,metal,list.length),M=new T.Object3D(),lights=[];list.forEach(([x,z,t],i)=>{M.position.set(x,.22,z);M.rotation.set(0,t,0);M.updateMatrix();o.setMatrixAt(i,M.matrix);for(const [a,b] of L)lights.push([new T.Vector3(a,b,0).applyMatrix4(M.matrix)]);});
      o.name=name;o.castShadow=o.receiveShadow=true;owner.add(o);const q=new T.InstancedMesh(new T.SphereGeometry(.17,8,5).scale(1,1.15,1),lens,lights.length);lights.forEach(([p],i)=>q.setMatrixAt(i,new T.Matrix4().makeTranslation(p.x,p.y,p.z)));q.name=name+' lens';owner.add(q);eastDetail.push({o,...hide},{o:q,...hide});
}

export function buildOak(K){
  const {box,quad,front,wall,side,glazing,lettering,cull,beam,extra,canvas,owner}=K,night=look.dusk,low=options.low;
  const S=o=>new T.MeshStandardMaterial(o),yawOf=F=>Math.atan2(F.n[0],F.n[1]);

  // ---- Materials ----
  const buff=canvas(512,512,(g,s)=>{const r=seeded(1425);g.fillStyle='#a8987a';g.fillRect(0,0,s,s);
    for(let y=0;y<32;y++)for(let x=-1;x<9;x++){const v=r(),c=[186+v*26,166+v*24,130+v*22].map(q=>q*(.88+.16*r())|0);g.fillStyle=`rgb(${c})`;g.fillRect(x*64+(y%2)*32+1,y*16+1,62,14);}});
  // Two sash columns per strip. Eight floors, each a window over a gray metal panel.
  const cells=(lit)=>canvas(256,1024,(g,W,H)=>{const r=seeded(77);g.fillStyle=lit?'#000':'#6f7476';g.fillRect(0,0,W,H);
    for(let f=0;f<8;f++)for(let c=0;c<2;c++){const x=10+c*128,y=f*128,on=r()<.3,v=r();
      if(lit){g.fillStyle=on?`rgb(${255*(.55+.4*v)|0},${205*(.55+.4*v)|0},${135*(.55+.4*v)|0})`:'#000';g.fillRect(x+6,y+8,96,70);continue;}
      g.fillStyle=`rgb(${128+v*20|0},${133+v*20|0},${136+v*20|0})`;g.fillRect(x,y+84,108,42);g.fillStyle='rgba(40,44,46,.5)';for(let k=0;k<4;k++)g.fillRect(x+12+k*26,y+88,3,36);
      const b=g.createLinearGradient(x,y,x+90,y+80);b.addColorStop(0,v>.7?'#8d9ba3':'#3c4850');b.addColorStop(1,'#1d2529');g.fillStyle='#4e5355';g.fillRect(x,y+2,108,82);g.fillStyle=b;g.fillRect(x+6,y+8,96,70);
      if(r()<.35){g.fillStyle='rgba(205,200,184,.75)';g.fillRect(x+6,y+8,96,18+r()*30);}g.fillStyle='#5b6062';g.fillRect(x+6,y+41,96,4);}
    g.fillStyle=lit?'#000':'#8a7d63';g.fillRect(118,0,20,H);});
  const cell=cells(false),cellLit=cells(true);
  extra.buff=S({map:buff,roughness:.94});
  extra.strip=S({map:cell,roughness:.42,metalness:.25,emissive:0xffffff,emissiveMap:cellLit,emissiveIntensity:.02+.62*night});
  const green=canvas(512,512,(g,s)=>{const r=seeded(18);for(let y=0;y<16;y++)for(let x=0;x<8;x++){const v=r();g.fillStyle=`rgb(${28+v*30|0},${74+v*46|0},${78+v*44|0})`;g.fillRect(x*64,y*32,64,32);}g.strokeStyle='#23393c';g.lineWidth=2;for(let i=0;i<=16;i++){g.beginPath();g.moveTo(0,i*32);g.lineTo(s,i*32);g.stroke();}for(let i=0;i<=8;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,s);g.stroke();}});
  extra.aqua=S({map:green,roughness:.16,metalness:.55,envMapIntensity:1.1,emissive:0x9fd8d0,emissiveMap:green,emissiveIntensity:.02+.4*night});
  // Column of windows from y0 up. Repeats every eight floors.
  const strip=(F,a,b,y0,y1,d,floor=4.35,v0=0)=>{const n=(y1-y0)/floor/8,q=.92;quad('strip',[F.at(a,y0,d),F.at(b,y0,d),F.at(b,y1,d),F.at(a,y1,d)],[F.n[0],0,F.n[1]],[[0,v0],[1,v0],[1,v0+n],[0,v0+n]],Array(4).fill([q,q,q]));
    // Reveals make the strip read as a recess.
    for(const [s,k,t] of [[a,1,.55],[b,-1,.72]])quad(F.kind,[F.at(s,y0,d),F.at(s,y0,d+F.deep),F.at(s,y1,d+F.deep),F.at(s,y1,d)],[F.u[0]*k,0,F.u[1]*k],[[0,0],[.2,0],[.2,(y1-y0)/2.4],[0,(y1-y0)/2.4]],Array(4).fill(F.tint.map(c=>c*t)));};
  const faces=(P,depth)=>{const [a,b]=P,l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(b[1]-a[1])/l,-(b[0]-a[0])/l],c=[a[0]+n[0]*depth,a[1]+n[1]*depth],e=[b[0]+n[0]*depth,b[1]+n[1]*depth];
    // West, north, south, east, each running left to right for a viewer outside.
    return {W:front(a,b,1),N:front(c,a,1),S:front(b,e,1),E:front(e,c,1),a,b,c,e};};
  const roof=(R,y,c,i=0)=>quad('conc',[R.a,R.b,R.e,R.c].map(([x,z])=>[x,y,z]),[0,1,0],[[0,0],[8,0],[8,8],[0,8]],Array(4).fill(c));

  // ---- Markings ----
  const flat=(kind,P,c,uv,y=.0666)=>quad(kind,P.map(([x,z])=>[x,y,z]),[0,1,0],uv||P.map(([x,z])=>[x/4.6,z/4.6]),Array(4).fill(c));
  const W=[.86,.86,.83],Y=[.92,.60,.13],GREEN=[.10,.33,.20];
  const line=(u,w,z0,z1,c=W,u1=u,dash=0,gap=0)=>{const at=z=>u+(u1-u)*(z-z0)/(z1-z0),run=dash?Array.from({length:Math.floor((z1-z0+gap)/(dash+gap))},(_,i)=>[z0+i*(dash+gap),z0+i*(dash+gap)+dash]):Array.from({length:Math.ceil((z1-z0)/12)},(_,i)=>[z0+i*12,Math.min(z1,z0+i*12+12)]);
    for(const [a,b] of run)flat('mark',[[oak(at(a)-w/2,a),a],[oak(at(a)+w/2,a),a],[oak(at(b)+w/2,b),b],[oak(at(b)-w/2,b),b]],c);};
  const slash=(u0,z0,u1,z1,w,c)=>flat('mark',[[oak(u0,z0),z0],[oak(u1,z1),z1],[oak(u1,z1+w),z1+w],[oak(u0,z0+w),z0+w]],c);
  const zebra=(z,h,u0=.5,u1=22,s=.06)=>{for(let u=u0;u<u1;u+=1.32){const k=s*(u-11);flat('mark',[[oak(u,z),z+k],[oak(u+.62,z),z+k],[oak(u+.62,z+h),z+h+k],[oak(u,z+h),z+h+k]],W);}};
  const stamp=(i,u,z,w,l,flip)=>{const f=flip?-1:1,x=oak(u,z),a=Math.sin(oakYaw),b=Math.cos(oakYaw),P=(p,q)=>[x+f*(p*b+q*a),z+f*(-p*a+q*b)];
    flat('decal',[P(-w/2,l/2),P(w/2,l/2),P(w/2,-l/2),P(-w/2,-l/2)],[1,1,1],[[i/5+.002,0],[(i+1)/5-.002,0],[(i+1)/5-.002,1],[i/5+.002,1]]);};
  const pair=(u,a,b,v=u)=>{line(u-.13,.1,a,b,Y,v-.13);line(u+.13,.1,a,b,Y,v+.13);};
  function markings(){
    const c13=n13(214),e13=s13(214),t0=nTr(202);
    // North block, 2779546439052801 and 1256137633339851. South blocks, 2333010070542380 to 896916276303152.
    line(4.9,.13,-106,-46);line(4.9,.13,-38,-26);line(4.9,.13,-10,c13-8);line(8.4,.13,-106,c13-10,W,8.4,2.4,6.2);line(17.35,.13,-106,c13-7);
    pair(11.7,-106,c13-7);pair(14.3,-106,c13-7);for(let z=-101;z<c13-12;z+=9.4)slash(11.9,z+1.8,14.1,z,.16,Y);
    line(4.0,.13,e13+6,114);line(4.0,.13,122,131);line(4.0,.13,143,t0-7);line(15.2,.13,e13+6,135);line(15.2,.13,149,t0-7);
    pair(9.2,e13+6,72,9.2);pair(9.2,72,84,11.5);pair(11.5,84,114);pair(11.5,122,136);pair(11.5,149,t0-7);pair(7.7,232,t0-7);
    line(7.7,.13,82,112,W,7.7,3,6);line(7.7,.13,150,226,W,7.7,3,6);for(let z=236;z<t0-10;z+=9.4)slash(7.9,z+1.8,11.3,z,.16,Y);
    for(const z of [92,106,158,176,212])stamp(2,9.6,z,1.9,3.3,true);
    for(const [z,h] of [[-43.5,3.4],[c13-5.6,3.3],[e13+1.6,3.3],[115.6,3.6],[t0-5.4,3.4],[sTr(202)+1.2,3.2]])zebra(z,h);
    for(const [z,u0,u1] of [[c13-7.4,.4,11.4],[e13+6.1,9.6,17],[t0-7.2,.4,7.4]])flat('mark',[[oak(u0,z),z+.06*(u0-11)],[oak(u1,z),z+.06*(u1-11)],[oak(u1,z),z+.45+.06*(u1-11)],[oak(u0,z),z+.45+.06*(u0-11)]],W);
    // Side legs at 13th and Truman.
    const leg=(x,f0,f1)=>{for(let z=f0(x)+.6;z<f1(x)-.4;z+=1.3)flat('mark',[[x,z],[x+3.2,z+.18],[x+3.2,z+.8],[x,z+.62]],W);};
    leg(oakW(32)-5.4,n13,s13);leg(oakE(32)+1.6,n13,s13);leg(oakW(280)-5.4,nTr,sTr);leg(oakE(280)+1.6,nTr,sTr);
    // Two-way bike track behind posts and wheel stops on the east side. Green where cars cross it.
    line(20,.1,-106,c13-7,Y,20,1.2,3);line(20,.1,e13+6,135,Y,20,1.2,3);line(20,.1,149,t0-7,Y,20,1.2,3);
    const open=z=>[[-46,-39],[0,10],[c13-8,e13+6],[113,122],[135,150],[t0-7,400]].some(([a,b])=>z>a&&z<b);
    for(const [a,b] of [[1.5,8.5],[137,147.5]])for(let z=a;z<b;z+=1.5)flat('mark',[[oak(18.1,z),z],[oak(21.8,z),z],[oak(21.8,z+.8),z+.8],[oak(18.1,z+.8),z+.8]],GREEN);
    for(let z=-105,i=0;z<t0-8;z+=3.1,i++){if(open(z))continue;const x=oak(17.75,z);
      if(i%2){box(x,.14,z,.17,.15,1.75,0xb9b7ae,oakYaw);}else{box(x,.6,z,.1,1.06,.1,0xeeeeea);box(x,.95,z,.115,.12,.115,0xc9ccd0);}}
    for(let z=-101;z<t0-12;z+=34)if(!open(z)&&!open(z+4)){stamp(0,18.95,z,1.3,1.2,true);stamp(1,18.95,z+2.6,.8,1.6,true);stamp(0,21.0,z+6,1.3,1.2);stamp(1,21.0,z+3.4,.8,1.6);}
    for(let z=52;z<t0-10;z+=6.4)if(!open(z)&&!open(z+1.5))slash(15.3,z,17.2,z+1.3,.14,W);
    for(let x=96;x<190;x+=9)flat('mark',[[x,nTr(x)+6.7],[x+3,nTr(x+3)+6.7],[x+3,nTr(x+3)+6.83],[x,nTr(x)+6.83]],W);
    // Stalls in the arena lot.
    for(const x of [171,183])for(let z=150;z<226;z+=2.7)flat('mark',[[x,z],[x+5,z],[x+5,z+.1],[x,z+.1]],W);
  }

  function lamps(){
    const w=[-64,-33,-8.5,20,69,96,122,150,178,206,234,262],e=[-94,-56,-24,12,77,108,132,154,184,214,246,263],ws=[-74,-48,9,53,82,109,136,164,192,220,248],es=[-72,-40,-6,60,92,122,170,199,230];
    const at=(z,s)=>[s<0?oakW(z)-.85:oakE(z)+.85,z,(s<0?0:Math.PI)+oakYaw],put=(k,l,n)=>streetLamps(owner,'Oak • '+n,k,l,{x:35});
    for(const [half,on] of [['north',z=>z<60],['south',z=>z>=60]]){put('tall',[...w.filter(on).map(z=>at(z,-1)),...e.filter(on).map(z=>at(z,1))],'tall lamps '+half);put('small',[...ws.filter(on).map(z=>at(z,-1)),...es.filter(on).map(z=>at(z,1))],'walk lamps '+half);}
  }
  function signals(){
    const head=(x,y,z,yaw,id)=>{const s=Math.sin(yaw),c=Math.cos(yaw);box(x,y,z,.38,1.12,.26,INK,yaw,'metal');lens(x+s*.136,y,z+c*.136,yaw,id,'NS');};
    const mast=(x,z,dir,len,f,text,at)=>{const id=text==='13th St'?'O13':'OT';box(x,.75,z,.5,1.1,.5,INK,0,'metal');box(x,3.6,z,.24,6.8,.24,INK,0,'metal');beam([x,0,z],6.3,[x+dir*len,0,z+dir*len*.06],6.55,.14,INK);const yaw=f>0?oakYaw:oakYaw+Math.PI;
      for(const t of at)head(x+dir*len*t,6.35,z+dir*len*t*.06+f*.16,yaw,id);const sx=x+dir*len*.24;for(const q of [1,-1])lettering(text,sx,6.72,z+dir*len*.24*.06+q*.12,2.4,.42,q>0?oakYaw:oakYaw+Math.PI,{bg:'#171a26',fg:'#f2f2ec',font:'Arial',lit:.12});
      box(x+dir*.42,2.75,z,.42,.46,.3,INK,oakYaw,'metal');ped(x+dir*.42,2.75,z+f*.17,yaw,id,'NS');};
    const a=n13(214),b=s13(214),c=nTr(202),d=sTr(202);
    mast(oakE(a-4)+1,a-3.2,-1,10.5,1,'13th St',[.98,.62]);mast(oakW(b+4)-1,b+2.6,1,9.5,-1,'13th St',[.98,.6]);
    mast(oakE(c-4)+1,c-3,-1,10.5,1,'Truman Rd N Dr',[.98,.62]);mast(oakW(d+4)-1,d+2.4,1,9.5,-1,'Truman Rd N Dr',[.98,.6]);
  }

  // ---- AT&T building, 1425 Oak. 843990445368562, 836588840291575, 1230578515720303. ----
  function tower(){
    const R=faces(ATT,ATTW),H=91,b=R.W;for(const F of [R.W,R.N,R.S,R.E])Object.assign(F,{kind:'buff',tint:BUFF,deep:.55});
    const L=b.len,n=7,e0=3.6,bw=(L-2*e0)/n,holes=[];
    // Seven bays on Oak: framed three-story openings, then paired window strips to the parapet.
    for(let i=0;i<n;i++){const m=e0+(i+.5)*bw;holes.push([m-1.55,m+1.55,1.0,10.6],[m-1.4,m+1.4,12.4,H-5]);}
    const ends=[1.8,L-1.8];for(const s of ends)holes.push([s-.75,s+.75,1.6,6.2],[s-.6,s+.6,7.4,9.7]);
    wall(R.W,'buff',-.55,L+.55,0,H,.55,BUFF,{step:4,holes,ledges:[H],seed:3,scale:2.6,reveal:.5});
    for(let i=0;i<n;i++){const m=e0+(i+.5)*bw;strip(R.W,m-1.4,m+1.4,12.4,H-5,.03,4.35,(i*3%8)/8);
      glazing(R.W,m-1.5,m+1.5,7.0,10.5,.12,3,[.45,.72],0x3c4143,{tint:[.62,.72,.80]});R.W.bar(m,6.2,.12,3.0,1.6,.12,0x2c3134);glazing(R.W,m-1.5,m+1.5,1.05,5.4,.1,4,[.5],0x34393c,{tint:[.20,.23,.25]});
      for(const q of [-1,1]){R.W.bar(m+q*1.78,5.9,.72,.4,9.9,.42,0xc3b797);R.W.bar(m+q*2.35,50,.72,.32,75,.36,0x9d8d6d);}R.W.bar(m,10.95,.75,4.1,.6,.5,0xcabf9f);}
    for(const s of ends){glazing(R.W,s-.75,s+.75,1.6,6.2,.15,1,[.5],0x34393c,{tint:[.3,.34,.36]});glazing(R.W,s-.6,s+.6,7.4,9.7,.15,1,[.5],0x34393c,{tint:[.4,.46,.5]});}
    wall(R.W,'stone',-.62,L+.62,0,1.75,.62,GRANITE,{holes:holes.filter(h=>h[2]<2).map(([a,c,l,h])=>[a,c,0,h]),ledges:[],scale:2.4,reveal:.1});
    // North side: fourteen strips below, only four carry on above the ninth floor.
    const N=R.N,M=N.len,k=15,w=M/k,hi=new Set([0,5,8,13]),nh=[];
    for(let i=0;i<k;i++){const m=(i+.5)*w;nh.push([m-1.25,m+1.25,4.6,hi.has(i)?H-5:41]);if(i%2)nh.push([m-1.1,m+1.1,.8,3.6]);}
    wall(N,'buff',-.55,M+.55,0,H,.55,BUFF,{step:4,holes:nh,ledges:[H],seed:17,scale:2.6,reveal:.5});
    for(let i=0;i<k;i++){const m=(i+.5)*w;strip(N,m-1.25,m+1.25,4.6,hi.has(i)?H-5:41,.03,4.35,(i*5%8)/8);if(i%2)glazing(N,m-1.1,m+1.1,.8,3.6,.1,3,[.6],0x34393c,{tint:[.25,.28,.3]});N.bar(i*w+.1,H/2+1,.72,.34,H-4,.34,0x9d8d6d);}
    wall(N,'stone',-.62,M+.62,0,.8,.62,GRANITE,{ledges:[],scale:2.4});
    const Z=R.S,q=Z.len/k,sh=[];for(let i=0;i<k;i++)sh.push([(i+.5)*q-1.25,(i+.5)*q+1.25,5,i%3?41:H-5]);wall(Z,'buff',-.55,Z.len+.55,0,H,.55,BUFF,{step:4,holes:sh,ledges:[H],seed:31,scale:2.6,reveal:.5});sh.forEach(([a,c,l,h],i)=>strip(Z,a,c,l,h,.03,4.35,(i*3%8)/8));
    wall(R.E,'buff',-.55,R.E.len+.55,0,H,.55,BUFF,{step:4,ledges:[H],scale:2.6});roof(R,H-.4,[.42,.41,.39]);
    for(const F of [R.W,R.N,R.S,R.E])F.bar(F.len/2,H+.1,.5,F.len+1.2,.5,.8,0xb5a684);
    // Setback plant floors and the stack, seen over Kessler in 2779546439052801.
    const c=b.at(L*.5,0,-ATTW*.5);box(c[0]+6,H+4,c[2],46,8,28,0xa99a79,b.yaw);box(c[0]+22,H+11,c[2]+3,6,22,6,0x9b8c6e,b.yaw);box(c[0]-16,H+2.4,c[2]-6,9,4.6,7,0x7f8486,b.yaw,'metal');
    // Fence and lawn on the north apron.
    fence(oakE(153)+6,153,312,157.6,1.3);
  }
  function fence(x0,z0,x1,z1,h,c=0x1b1e1f,y=.22,step=.14){const F=front([x0,z0],[x1,z1],1),L=F.len;for(const q of [.12,h-.06])F.bar(L/2,y+q,0,L,.045,.045,c,'metal');for(let s=0;s<=L;s+=2.6)F.bar(s,y+h/2+.05,0,.07,h+.12,.07,c,'metal');
    for(let s=.1;s<L;s+=low?step*3:step)F.bar(s,y+h/2,0,.018,h-.1,.018,c,'metal');}

  // ---- Kessler Building, 1301 Oak, 1919. 1256137633339851, 2951059678551590. ----
  function kessler(){
    const R=faces(KES,KESW),H=32.4,B=8.9;
    const floors=[10.3,14.7,19.1,23.5,27.9],face=(F,bays,per)=>{const L=F.len,w=(L-.8)/bays,h=[],v=[],ww=per>2?1.15:1.35,g=.42;
      for(let i=0;i<bays;i++){const m=.4+(i+.5)*w,W=per*ww+(per-1)*g;for(const y of floors)for(let j=0;j<per;j++){const a=m-W/2+j*(ww+g);h.push([a,a+ww,y,y+2.55]);}v.push(m);}
      wall(F,'brick',-.3,L+.3,B,H,.3,[.60,.45,.43],{step:4,holes:h,ledges:[H-.4],seed:F.yaw*9,reveal:.2});
      for(const [a,b,y,t] of h){glazing(F,a,b,y,t,.13,1,[.5],0xdcd3b6,{tint:[.62,.66,.64],bar:.09});F.bar((a+b)/2,y-.08,.38,ww+.25,.14,.22,0xd9d0b4);}
      // White two-story base with yellow panels between floors.
      const p=v.map(m=>[m-w/2+.5,m+w/2-.5]);wall(F,'painted',-.42,L+.42,0,B,.42,WHITE,{holes:p.map(([a,b])=>[a,b,.55,8.0]),ledges:[],seed:2,reveal:.35});
      for(const [a,b] of p){glazing(F,a,b,.55,4.2,.1,4,1,0x8d9294,{kind:'glass',tint:[.5,.56,.6]});F.bar((a+b)/2,4.75,.16,b-a,1.05,.14,0xdb9f2e);glazing(F,a,b,5.3,8.0,.1,4,1,0x8d9294,{tint:[.45,.5,.54]});F.bar((a+b)/2,8.02,.2,b-a,.08,.1,0xdb9f2e);}
      F.bar(L/2,B,.62,L+.6,.34,.62,0xe8e4d8);F.bar(L/2,H-.1,.42,L+.5,.45,.5,0x5b4643);F.bar(L/2,H-1.5,.36,L+.2,.18,.16,0x6b5450);};
    face(R.W,3,3);face(R.N,7,2);
    // Painted cream party wall on the south, few windows.
    const sh=[];for(const y of [5.6,...floors])for(const s of [5.5,13,24,35])sh.push([s,s+1.3,y,y+2.1]);
    wall(R.S,'painted',-.25,R.S.len+.25,0,H,.25,CREAM,{step:4,holes:sh,ledges:[H],seed:5,reveal:.18});for(const [a,b,l,h] of sh)glazing(R.S,a,b,l,h,.1,1,[.5],0xc9bf9f,{tint:[.42,.45,.45]});
    wall(R.E,'brick',-.25,R.E.len+.25,0,H,.25,DEEP,{step:4,ledges:[H]});roof(R,H-.3,[.35,.34,.33]);
    {const F=R.W;F.bar(F.len/2,3.2,1.0,4.4,.2,1.4,0x9fb6bb,'metal');const q=R.N.at(R.N.len-.32,0,.66);lettering('1301',q[0],6.4,q[2],.5,2.2,yawOf(R.N),{vertical:true,bg:'#ecebe2',fg:'#3a3d3f',font:'Arial',lit:.05});}
    for(let i=0;i<7;i++){const p=R.N.at(6+i*5.6,0,-3-((i*7)%5));box(p[0],H+1.5,p[2],.18,3.4,.18,0x9ea3a5,0,'metal');box(p[0],H+2.6,p[2],.5,1.5,.3,0xb7babb);}
    // Low concrete deck wall south of the building, with plain panels where 2026 banners hang.
    const D=front([oakE(58)+5.9,58],[oakE(100)+5.9,100],1);wall(D,'conc',0,D.len,0,1.95,.1,[.78,.76,.70],{ledges:[1.95],scale:3});D.bar(D.len/2,2.0,0,D.len+.1,.1,.4,0xa9a69b);for(const [s,c] of [[3,0xb23a34],[7.4,0x50607c],[18,0xc6b24a]])D.bar(s,1.1,.14,2.4,1.3,.05,c);
  }

  // ---- Jackson County Courthouse. 496428811703536, 2596927973822136, 1063782598181773. ----
  function courthouse(){
    const R=faces(JCC,JCCW),H=29;for(const F of [R.W,R.N,R.S,R.E])Object.assign(F,{kind:'stone',tint:LIME,deep:.6});
    const face=(F,n,h=H,y0=0,d=0)=>{const L=F.len,w=L/n,hh=[];for(let i=0;i<n;i++){const m=(i+.5)*w;hh.push([m-1.1,m+1.1,y0+5.2,y0+17.6],[m-1.1,m+1.1,y0+19.6,y0+22],[m-1.0,m+1.0,y0+.9,y0+3.6]);}
      wall(F,'stone',-.6,L+.6,y0,y0+h,.6,LIME,{step:4,holes:hh,ledges:[y0+4.4,y0+h-1],seed:n,scale:3.2,reveal:.55});
      for(let i=0;i<n;i++){const m=(i+.5)*w;strip(F,m-1.1,m+1.1,y0+5.2,y0+17.6,.05,4.15,(i*3%8)/8);glazing(F,m-1.1,m+1.1,y0+19.6,y0+22,.1,2,1,0x54595b,{tint:[.5,.55,.55]});glazing(F,m-1,m+1,y0+.9,y0+3.6,.1,2,[.5],0x54595b,{tint:[.45,.5,.5]});}
      F.bar(L/2,y0+4.4,.75,L+1.4,.4,.5,0xd8cdb3);F.bar(L/2,y0+h-.3,.75,L+1.5,.7,.5,0xd8cdb3);for(let s=w;s<L-1;s+=w*2)F.bar(s,y0+25.4,.66,w*1.2,1.5,.12,0xc9bd9f);};
    face(R.W,9);face(R.S,12);face(R.N,12);wall(R.E,'stone',-.6,R.E.len+.6,0,H,.6,LIME,{step:4,ledges:[H],scale:3.2});roof(R,H-.3,[.5,.48,.43]);
    // Stepped tower.
    const tier=(inset,y0,y1,n)=>{const p=(s,d)=>{const q=R.W.at(s,0,d);return [q[0],q[2]];},a=p(inset,-inset*.95),b=p(R.W.len-inset,-inset*.95),Q=faces([a,b],JCCW-inset*1.9);
      for(const F of [Q.W,Q.N,Q.S,Q.E]){Object.assign(F,{kind:'stone',tint:LIME,deep:.6});const L=F.len,m=L*.62,w=m/n,h=[];for(let i=0;i<n;i++)h.push([L/2-m/2+i*w+w*.18,L/2-m/2+(i+1)*w-w*.18,y0+2,y1-3.5]);for(let y=y0+3;y<y1-5;y+=4.2)for(const s of [L*.09,L*.91])h.push([s-.7,s+.7,y,y+2.1]);
        wall(F,'stone',-.6,L+.6,y0,y1,.6,LIME,{step:4,holes:h,ledges:[y1],seed:n*3,scale:3.2,reveal:.5});h.forEach(([a,b,l,t],i)=>i<n?strip(F,a,b,l,t,.05,4.2,(i*3%8)/8):glazing(F,a,b,l,t,.12,1,[.5],0x54595b,{tint:[.45,.5,.5]}));F.bar(L/2,y1-.4,.75,L+1.5,.8,.5,0xd8cdb3);}
      roof(Q,y1-.2,[.5,.48,.43]);};
    tier(8.5,H-.5,70,7);tier(11.5,70,90,5);
    // Steps on Oak, terrace lawn, retaining walls and iron fence around the lot.
    for(let i=0;i<9;i++)box(oakE(-84)+7.2+i*.36,.24+i*.08,-84,.4,.16+i*.16,17,0xc4bca6,oakYaw);
    const lawn=(P,c)=>flat('turf',P,c,P.map(([x,z])=>[x/3,z/3]),.235);
    lawn([[oakE(-122)+6.6,-121],[238,-120],[238,-95],[oakE(-95)+6.6,-95]],[.6,.64,.5]);lawn([[oakE(-73)+6.6,-73],[238,-73],[236,-40],[oakE(-40)+6.6,-40]],[.6,.64,.5]);
    for(const [a,b,h] of [[-36,-24,1.75],[-24,-12,1.3],[-12,1.4,.85],[9,25,1.05]]){const F=front([oakE(a)+5.9,a],[oakE(b)+5.9,b],1);wall(F,'conc',0,F.len,0,h+.2,.1,CONC,{ledges:[h],scale:3});F.bar(F.len/2,h+.22,-.05,F.len+.05,.1,.4,0xa89d83);fence(oakE(a)+6.05,a,oakE(b)+6.05,b,1.35,0x1b1e1f,h+.2);}
    for(const [x,z] of [[oakE(1)+6.8,.9],[oakE(9)+6.8,8.9]]){box(x,.75,z,.2,1.4,.2,0xe2b52c);}box(oakE(5)+8.6,1.1,2.2,.34,1.9,.34,0xb5302a);box(oakE(5)+8.6,1.28,5,.09,.1,5.2,0xe8e8e4);
  }

  // ---- Missouri Court of Appeals, west side of Oak. 2358797161270321, 1230578515720303. ----
  function appeals(){
    cull(/^Missouri Court of Appeals/,(x,y,z)=>x>186.4&&z<101&&y<10.4);
    const H=11.6,E=front([197.4,54.2],[194.9,100.0],-1),N=front([183,49.7],[197.4,54.2],-1),L=E.len,n=8,p=(L-3)/n;
    const sq=[];for(let i=0;i<n;i++)for(const q of [-1.75,-.6,.55,1.7])sq.push([1.5+(i+.5)*p+q-.36,1.5+(i+.5)*p+q+.36,3.05,4.0]);
    wall(E,'brick',-.3,L+.3,0,H,.3,COURT,{step:4,holes:sq,ledges:[1.9],seed:41,reveal:.22});for(const h of sq)E.bar((h[0]+h[1])/2,(h[2]+h[3])/2,.09,.74,.98,.03,0x23272a,'metal');
    wall(N,'brick',0,N.len+.3,0,H,.3,COURT,{step:4,ledges:[1.9],seed:52});wall(front([194.9,100],[176,98.9],-1),'brick',-.3,18.9,0,H,.3,COURT,{step:4,ledges:[1.9],seed:60});
    for(const F of [E,N]){F.bar(F.len/2,2.05,.36,F.len+.3,.17,.16,0xd6ccb6);F.bar(F.len/2,H+.04,.24,F.len+.4,.16,.5,0xa8473f);F.bar(F.len/2,.1,.4,F.len+.2,.2,.2,0xb8ab95);}
    for(const [F,s] of [[E,.35],[N,N.len-.35]])F.bar(s,5.15,.36,.75,.42,.2,0xd6ccb6);
    // Half-round windows with a brick arch, stone springers and a fan of mullions.
    const R=1.85,ring=[],pane=[],arc=(a,b)=>{const s=new T.Shape();s.absarc(0,0,b,0,Math.PI,false);if(a)s.absarc(0,0,a,Math.PI,0,true);return new T.ShapeGeometry(s,20);};
    for(let i=0;i<n;i++){const s=1.5+(i+.5)*p,put=(g,d)=>g.applyMatrix4(new T.Matrix4().makeRotationY(yawOf(E))).translate(...E.at(s,5.3,d));
      pane.push(put(arc(0,R),.33));ring.push(put(arc(R,R+.42),.345));
      for(let k=1;k<6;k++){const t=k*Math.PI/6,a=E.at(s+Math.cos(t)*1.0,0,.37),b=E.at(s+Math.cos(t)*R,0,.37);beam(a,5.3+Math.sin(t)*1.0,b,5.3+Math.sin(t)*R,.055,0x2b3033);}
      for(let k=0;k<10;k++){const t=k*Math.PI/10,u=(k+1)*Math.PI/10;for(const q of [1.0,R])beam(E.at(s+Math.cos(t)*q,0,.37),5.3+Math.sin(t)*q,E.at(s+Math.cos(u)*q,0,.37),5.3+Math.sin(u)*q,.06,0x2b3033);}
      E.bar(s,5.2,.4,2*R+1.1,.2,.24,0xd6ccb6);for(const q of [-1,1])E.bar(s+q*(R+.42),5.42,.38,.5,.3,.18,0xd6ccb6);}
    const glass=S({color:0x43525a,metalness:.7,roughness:.12,envMapIntensity:1.1,emissive:0xffc98a,emissiveIntensity:.45*night,side:T.DoubleSide}),arch=S({color:0x7d3a33,roughness:.9,side:T.DoubleSide});
    for(const [g,m,t] of [[pane,glass,'arched glass'],[ring,arch,'brick arches']]){radial(m,'fixture');const o=new T.Mesh(mergeGeometries(g),m);o.name='Oak • '+t;o.receiveShadow=true;owner.add(o);}
    quad('conc',[[183,H-.3,49.7],[197.4,H-.3,54.2],[194.9,H-.3,100],[176,H-.3,98.9]],[0,1,0],[[0,0],[5,0],[5,12],[0,12]],Array(4).fill([.4,.39,.37]));
    wall(front([176,98.9],[183,49.7],-1),'brick',0,49.7,9.5,H,0,COURT,{step:4,ledges:[],seed:63});
    // Hedge and low wall at 13th.
    const w=front([184,44.2],[oakW(46)-5.8,46],-1);wall(w,'brick',0,w.len,0,1.5,.15,COURT,{step:4,ledges:[]});w.bar(w.len/2,1.55,.05,w.len+.2,.16,.5,0xd6ccb6);for(let i=0;i<9;i++)box(186+i*1.25,1.5,47.4+(i%2)*.5+i*.07,1.5,1.5+((i*3)%4)*.18,1.4,[0x35482a,0x3f5531,0x2e4127][i%3]);
  }

  // ---- School board garage: a low brick deck, not three open floors. 1256137633339851, 1105154123302743. ----
  function deck(){
    cull(/^Board of Education Garage/,()=>true);
    const h=3.3,P=[[128.5,-27.5],[oakW(-27)-6.5,-25.6],[oakW(21)-6.6,20.6],[126.6,16.6]],RED=[.88,.70,.62];
    const F=[[P[0],P[1]],[P[1],P[2]],[P[2],P[3]],[P[3],P[0]]].map(([a,b])=>front(a,b,-1));
    for(const [i,f] of F.entries()){wall(f,'brick',0,f.len,0,i===1?h:h-.4,.15,RED,{holes:i===1?[[3.2,10.8,.06,2.35]]:[],ledges:[h],seed:70+i});f.bar(f.len/2,(i===1?h:h-.4)+.05,.1,f.len+.3,.14,.5,0xc9c1b0);}
    quad('conc',P.map(([x,z])=>[x,h-.55,z]),[0,1,0],[[0,0],[16,0],[16,10],[0,10]],Array(4).fill([.46,.45,.42]));
    const E=F[1];quad('conc',[E.at(-1,.06,-6),E.at(15,.06,-6),E.at(15,2.9,-6),E.at(-1,2.9,-6)],[E.n[0],0,E.n[1]],[[0,0],[2,0],[2,1],[0,1]],Array(4).fill([.1,.1,.1]));
    E.bar(7,2.75,2.2,11.5,.55,5.4,0xc6bba3);{const q=E.at(7,0,4.95);lettering("CLEARANCE 7'6\"",q[0],2.75,q[2],4.6,.42,yawOf(E),{bg:'#c6bba3',fg:'#2c2e2f',font:'Arial',lit:.05});}
    for(const s of [2.2,11.8])E.bar(s,1.3,3.4,.9,2.6,1.6,0x9c5a48);for(const s of [5.4,6,8.2,8.8])E.bar(s,.75,4.2,.17,1.4,.17,0xe2b52c);
    // Brick wall and walk planter toward 13th.
    const w=front([oakW(-12)-6.3,-12],[oakW(21)-6.3,21],-1);wall(w,'brick',0,w.len,0,1.1,.1,RED,{ledges:[]});w.bar(w.len/2,1.14,0,w.len+.1,.14,.44,0xc9c1b0);
    const n=front([oakW(-62)-6.5,-62],[oakW(-28)-6.5,-28],-1);wall(n,'brick',0,n.len,0,3.0,.15,RED,{ledges:[],seed:9});n.bar(n.len/2,3.05,.05,n.len+.1,.14,.5,0xc9c1b0);
    // Berm trees along 13th are in the base map. Blue panels, printed on both faces.
    panel(oakW(-6)-1.5,-6,'GOVERNMENT',['\u2191','Federal Building','State Building','\u2192','Convention District','Power & Light Dist']);panel(oakW(146)-1.5,146,'GOVERNMENT',['\u2191','Crossroads Arts Dist','\u2190','State Building','','']);
  }
  function panel(x,z,top,L){box(x,2.1,z,.16,4.2,.16,INK,oakYaw,'metal');box(x,3.4,z,1.5,2.4,.12,0x1f2c55,oakYaw);
    const map=canvas(480,768,(g,W,H)=>{g.fillStyle='#1f2c55';g.fillRect(0,0,W,H);g.fillStyle='#6b5a4c';g.fillRect(0,0,W,70);g.fillStyle='#fff';g.font='700 40px Arial';g.fillText(top,30,50,W-50);[150,226,302,430,506,582].forEach((v,i)=>{if(L[i]){g.font=`700 ${L[i].length<2?56:46}px Arial`;g.fillText(L[i],30,v,W-56);}});});
    const m=S({map,roughness:.6,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.05+.12*night});radial(m,'fixture');for(const q of [1,-1]){const o=new T.Mesh(new T.PlaneGeometry(1.46,2.34),m);o.position.set(x+Math.sin(oakYaw)*.075*q,3.4,z+Math.cos(oakYaw)*.075*q);o.rotation.y=oakYaw+(q>0?0:Math.PI);o.name='Oak • wayfinding';owner.add(o);}}

  // ---- Arena east side: marquee, bollards, fence with panels, lot. 2333010070542380, 1483512706712418. ----
  function arena(){
    const x=192.9,z=110.5;box(x,.85,z,3.5,1.3,.95,0x6d6e70,oakYaw);box(x,4.1,z,3.4,5.2,.8,0xc41d63,oakYaw);box(x+.1,6.2,z,3.3,1.9,.86,0xc9cdd0,oakYaw);box(x,7.0,z,3.4,.3,.84,0xc9cdd0,oakYaw);
    const map=canvas(640,640,(g,W,H)=>{const r=seeded(1407),b=g.createLinearGradient(0,0,W,H);b.addColorStop(0,'#101a3a');b.addColorStop(.6,'#5b2a6b');b.addColorStop(1,'#e0603d');g.fillStyle=b;g.fillRect(0,0,W,H);for(let i=0;i<40;i++){g.fillStyle=`rgba(255,${170+r()*80|0},${90+r()*120|0},${.05+r()*.14})`;g.beginPath();g.moveTo(r()*W,0);g.lineTo(r()*W,H);g.lineTo(r()*W,H);g.fill();}g.fillStyle='#fff';g.textAlign='center';g.font='700 104px Arial';g.fillText('LIVE IN KC',W/2,470,W-80);g.font='700 56px Arial';g.fillText('TONIGHT',W/2,560,W-80);});
    const m=S({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.75+.4*night,roughness:.5});radial(m,'fixture');
    for(const q of [1,-1]){const yaw=oakYaw+(q>0?0:Math.PI),dx=Math.sin(yaw),dz=Math.cos(yaw),o=new T.Mesh(new T.PlaneGeometry(2.9,2.9),m);o.position.set(x+dx*.42,3.55,z+dz*.42);o.rotation.y=yaw;o.name='Oak • arena marquee';owner.add(o);lettering('T-MOBILE CENTER',x+dx*.45,6.2,z+dz*.45,3.0,.95,yaw,{bg:'#c9cdd0',fg:'#c41d63',font:'Arial',lit:.12});}
    for(const q of [104,107,110,113,122,125,128])box(oakW(q)-4.4,.68,q,.2,.95,.2,0x70777b,0,'metal');
    // Welded mesh fence with display panels. Artwork here is plain color, not the 2026 ads.
    const F=front([oakW(144)-6.1,144],[oakW(228)-6.1,228],-1),L=F.len;for(let s=0;s<=L+.1;s+=2.62)F.bar(s,1.45,0,.08,2.75,.08,0x1c2022,'metal');for(let y=.35;y<2.8;y+=low?.5:.2)F.bar(L/2,y,0,L,.018,.018,0x23282a,'metal');
    [[2.6,7.9,0x3d6f86],[10.5,2.5,0xb9bec0],[15.8,2.5,0x2f9ac0],[21,2.5,0xc58f4a],[31.5,2.5,0x3d8f8a],[39.3,2.5,0x7b8d9c],[49.8,2.5,0x2f7fb8],[60.3,2.5,0xc4a25a],[70.7,2.5,0x587f95]].forEach(([s,w,c])=>{const q=F.at(s+w/2,0,.06),t=new T.Color(c),a=[t.r,t.g,t.b],d=a.map(v=>v*.45);quad('painted',[F.at(s,.55,.06),F.at(s+w,.55,.06),F.at(s+w,2.75,.06),F.at(s,2.75,.06)],[F.n[0],0,F.n[1]],[[0,0],[.01,0],[.01,.01],[0,.01]],[d,d,a,a]);});
    // Lawn between the lot and Truman.
    flat('turf',[[120,233],[oakW(233)-6,235],[oakW(262)-6,nTr(184)-4],[120,nTr(120)-4]],[.6,.62,.5],[[0,0],[24,0],[24,9],[0,9]],.075);
  }

  // ---- North side of 13th from Grand to McGee: sunken lot wall, fence, bus shelter. 281681280277843, 491120708599102. ----
  function lot(){
    const N=x=>n13(x)-5.2,seg=[[66,1.15],[74,1.6],[83,2.1],[92,2.55],[101,2.9]];
    for(let i=1;i<seg.length;i++){const [a,h0]=seg[i-1],[b,h1]=seg[i],h=h1,F=front([a,N(a)],[b,N(b)],1);wall(F,'conc',0,F.len,0,h,.15,[.80,.78,.70],{holes:[[3.4,4.6,.6,.98]],ledges:[h],seed:i*7,scale:4,reveal:.2});F.bar(4,.79,.0,1.2,.36,.04,0x2a2c2d);F.bar(F.len/2,h+.05,.05,F.len+.05,.12,.45,0xb2ac9b);fence(a,N(a)-.05,b,N(b)-.05,1.2,0x1b1e1f,h+.08);}
    const E=front([101,-18],[101,N(101)],-1);wall(E,'conc',0,E.len,0,2.9,.15,[.80,.78,.70],{ledges:[2.9],seed:3,scale:4});E.bar(E.len/2,2.95,.05,E.len+.05,.12,.45,0xb2ac9b);fence(101,-18,101,N(101),1.2,0x1b1e1f,2.98);
    fence(27,N(27)-.6,57.5,N(57.5)-.6,1.9);
    box(101.02,1.5,N(101)+.02,.62,3,.62,0xbdb8aa,-.056);
    const x=42,z=N(42)+1.9,y=Math.atan2(-.056,1);for(const a of [-1.9,0,1.9])for(const b of [-.7,.7])if(!(b>0&&!a))box(x+a,1.4,z+b+a*.056,.09,2.4,.09,0x20366b,y,'metal');
    box(x,2.66,z,4.5,.14,1.9,0x20366b,y);for(const a of [-1.3,0,1.3])box(x+a,2.82,z+a*.056,1.0,.22,1.3,0xbcc6cc,y);box(x,1.35,z-.7,3.8,1.9,.04,0x4a565c,y,'metal');for(const a of [-1.9,1.9])box(x+a,1.35,z+a*.056,.04,1.9,1.3,0x4a565c,y,'metal');box(x,.62,z-.4,2.8,.08,.42,0x4c5357,y);
    box(x+4.2,.68,z+.1,.8,.95,.8,0x8d7a6b,y);box(x-3.4,1.6,z+1.2,.08,2.8,.08,0x9aa1a5,0,'metal');box(x-3.4,2.7,z+1.2,.05,.7,.5,0x2f66b0);
  }

  // ---- I-670 bridge rails and simple shapes beyond it. 2861965840682597, 896916276303152. ----
  function south(){
    for(const [f,s,q] of [[z=>oakW(z)-.9,-1,-1],[z=>oakE(z)+.9,1,1]]){const F=front([f(291),291],[f(328),328],q);for(const e of [-1,1]){const G=front([f(291)+e*.16,291],[f(328)+e*.16,328],e<0?1:-1);wall(G,'conc',0,G.len,0,1.15,0,[.80,.77,.68],{ledges:[],scale:3});}F.bar(F.len/2,1.2,0,F.len+.1,.12,.46,0xb5ad99);fence(f(291),291,f(328),328,1.3,0x1b1e1f,1.2,.2);}
    const box3=(a,b,h,kind,t,sc,y0=0)=>{const [x0,z0]=a,[x1,z1]=b;for(const [p,q] of [[[x0,z0],[x1,z0]],[[x1,z0],[x1,z1]],[[x1,z1],[x0,z1]],[[x0,z1],[x0,z0]]])wall(front(p,q,-1),kind,0,Math.hypot(q[0]-p[0],q[1]-p[1]),y0,h,0,t,{ledges:[],scale:sc});quad('conc',[[x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1]],[0,1,0],[[0,0],[9,0],[9,9],[0,9]],Array(4).fill([.45,.45,.44]));};
    // The glass press pavilion across the highway, massing only.
    box3([96,353],[178,400],16.5,'aqua',[1,1,1],12);box3([96,358],[150,390],23,'aqua',[.8,.95,1],12,16.4);box3([236,357],[268,400],17,'buff',[.95,.92,.84],2.6);
  }
  extra.turf=S({map:canvas(256,256,(g,s)=>{const r=seeded(6);g.fillStyle='#7c7f52';g.fillRect(0,0,s,s);for(let i=0;i<5200;i++){g.fillStyle=['#8b8a5c','#6d7447','#9a946a','#5f6a3f'][r()*4|0];g.fillRect(r()*s,r()*s,1.5,3+r()*4);}}),roughness:1});extra.turf.userData.ground=true;
  markings();lamps();signals();tower();kessler();courthouse();appeals();deck();arena();lot();south();
}
