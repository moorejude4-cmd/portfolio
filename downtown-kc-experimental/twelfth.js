// Phase 22. 12th Street, Main to Oak: both frontages, the skywalk, Oppenstein Park,
// lamps, signals and markings. Survey grid before geo-frame alignment.
// Evidence, dates and limits are in PHASE_22.md. Photo ids are Mapillary.
import {lens,ped} from './signals.js';
import * as T from './vendor/three.module.js';
import {radial,eastDetail} from './hybrid.js';
import {look} from './hours.js';
import {options} from './options.js';
import {seeded} from './district-materials.js';
import {curbW,curbE} from './grand-street.js';
import {oakW,oakE} from './oak-street.js';
import {streetLamps} from './oak.js';
import {S,N,yaw12,mainE,walW,walE,mcW,mcE,RECESS} from './twelfth-street.js';

const INK=0x17191a,GRAN=[.80,.77,.70],GRANITE=[.55,.54,.51],CREAM=[.80,.74,.60],TERRA=[.62,.50,.35],ORANGE=[.72,.20,.12],BROWN=[.42,.32,.24],WHITE=[.86,.85,.80],ROSE=[.60,.54,.49],RED=[.86,.58,.50],LIME=[.86,.80,.68];
// North faces sit 3.1 m behind the curb. South faces sit on the surveyed building line.
const NB=x=>N(x)-3.1,SB=x=>S(x)+5.5;
const nb=(a,b)=>[a,NB(a),b,NB(b)];
export const twelfthSolids=[
  [-168.4,N(-168.4)-5.3,-149,N(-149)-5.3,-1,60,16],[-149,NB(-149)-3,-139.5,NB(-139.5)-3,-1,50,12],[...nb(-139.5,-99.8),-1,34,26],
  [-73,N(-73)-5.1,-52,N(-52)-5.1,-1,.5,.9],[...nb(-37.3,-.4),-1,26,34],[-37.4,-188,-37.4,-162,1,30,30],
  [...nb(31,79),-1,18,60],[...nb(79,103.5),-1,30,13],[...nb(129.5,168),-1,34,41],[...nb(168,206.5),-1,40,33],
  [-168.6,SB(-168.6),-144.5,SB(-144.5),1,16,8],[-144.5,SB(-144.5),-94.5,SB(-94.5),1,16,8.4],
  [-36,SB(-36)+6,-48,SB(-48)+6,-1,.4,3],
  [31,S(31)+5.9,62.4,S(62.4)+5.9,1,.12,2],[72,S(72)+5.9,85.5,S(85.5)+5.9,1,.12,2],
  ...[[-145.6,-1],[-141.2,-1],[-145.6,1],[-141.2,1]].map(([x,s])=>[x-.5,s<0?N(x)-.95:S(x)+.95,x+.5,s<0?N(x)-.95:S(x)+.95,1,1,5]).map(([a,b,c,d,s,o,h])=>[a,b-.5,c,d-.5,s,o,h]),
  [27.5,S(29)+3.2,33.5,S(29)+3.4,1,.2,2.6],[47,S(49)+3.2,52.6,S(49)+3.4,1,.2,2.6]
];

export function buildTwelfth(K){
  const {box,quad,front,wall,side,glazing,awning,lettering,cull,beam,extra,canvas,owner,kit}=K,night=look.dusk,low=options.low;
  const M=o=>new T.MeshStandardMaterial(o),yawOf=F=>Math.atan2(F.n[0],F.n[1]),four=c=>Array(4).fill(c);
  const rnd=seeded(1200);

  // ---- Window atlas: six window types across, dark row over lit row. ----
  const KIND=6,atlas=lit=>canvas(1536,512,(g,W,H)=>{const r=seeded(212);g.fillStyle=lit?'#000':'#222';g.fillRect(0,0,W,H);
    for(let row=0;row<2;row++)for(let k=0;k<KIND;k++){const x=k*256,y=row*256,on=row===1;
      const frame=['#39332c','#4a4036','#dfd9c8','#c9d0cf','#26292b','#65757e'][k],pane=(a,b,w,h,v=r())=>{
        if(lit){if(!on)return;g.fillStyle=`rgb(${255*(.6+.4*v)|0},${198*(.6+.4*v)|0},${124*(.6+.4*v)|0})`;g.fillRect(x+a,y+b,w,h);return;}
        const q=g.createLinearGradient(x+a,y+b,x+a+w*.7,y+b+h);const tone=k===3?['#7fa3a6','#33565c']:k===4?['#36424a','#12181b']:v>.6?['#8799a3','#26313a']:['#4b5963','#161d22'];q.addColorStop(0,tone[0]);q.addColorStop(1,tone[1]);g.fillStyle=q;g.fillRect(x+a,y+b,w,h);
        if(k!==4&&r()<.4){g.fillStyle='rgba(214,206,186,.72)';g.fillRect(x+a,y+b,w,h*(.15+.35*r()));}};
      if(!lit){g.fillStyle=frame;g.fillRect(x,y,256,256);}
      if(k===0)for(const a of [10,133])for(const b of [10,133])pane(a,b,113,113);
      if(k===1){for(const b of [10,130]){pane(8,b,48,b<20?114:116);pane(200,b,48,b<20?114:116);}pane(66,10,124,236);}
      if(k===2)for(const a of [12,93,174])for(const b of [12,133])pane(a,b,70,111);
      if(k===3)for(let i=0;i<4;i++)pane(5+i*63,8,57,240);
      if(k===4)for(let i=0;i<3;i++){pane(6+i*84,8,76,56);pane(6+i*84,74,76,176);}
      if(k===5)for(let i=0;i<4;i++){pane(6+i*62,10,55,60);pane(6+i*62,80,55,166);}
    }});
  const at0=atlas(false),at1=atlas(true);
  // Pale terra cotta: faint block joints, colored by the wall tint.
  extra.terra=M({map:canvas(512,512,(g,s)=>{const r=seeded(1924);g.fillStyle='#f0eee8';g.fillRect(0,0,s,s);for(let y=0;y<8;y++)for(let x=-1;x<5;x++){const v=226+r()*24|0;g.fillStyle=`rgb(${v},${v},${v-3})`;g.fillRect(x*128+(y%2)*64+1,y*64+1,126,62);}
    for(let i=0;i<900;i++){g.fillStyle=`rgba(90,80,64,${r()*.06})`;g.fillRect(r()*s,r()*s,1+r()*3,2+r()*26);}}),roughness:.86});
  extra.bridge=M({roughness:.12,metalness:.3,envMapIntensity:1.1,emissive:0xcfe6d6,emissiveIntensity:.02+.26*night});
  extra.pane=M({map:at0,roughness:.2,metalness:.38,envMapIntensity:1.0,emissive:0xffffff,emissiveMap:at1,emissiveIntensity:.02+.85*night});
  const pane=(F,a,b,l,h,d,k,q=1)=>{const lit=rnd()<.34?0:.5,u0=k/KIND+.002,u1=(k+1)/KIND-.002,v=(.86+.24*rnd())*q,t=(rnd()-.5)*.014;
    quad('pane',[F.at(a,l,d),F.at(b,l,d),F.at(b,h,d),F.at(a,h,d)],[F.n[0]+t,t,F.n[1]],[[u0,lit+.004],[u1,lit+.004],[u1,lit+.496],[u0,lit+.496]],four([v,v,v]));};
  // Wall with recessed window quads. holes: [a,b,low,high,window type].
  const face=(F,kind,y0,y1,d,tint,holes,{reveal=.3,seed=1,scale=2.4,ledges=[y1],s0=-d,s1=F.len+d}={})=>{wall(F,kind,s0,s1,y0,y1,d,tint,{holes,ledges,seed,scale,reveal,step:4});for(const [a,b,l,h,k,q] of holes)if(k!==undefined)pane(F,a,b,l,h,d-reveal+.02,k,q);};
  const bays=(L,n,w,floors,h,k,e=0,q)=>{const o=[],p=(L-2*e)/n;for(let i=0;i<n;i++)for(const y of floors)o.push([e+(i+.5)*p-w/2,e+(i+.5)*p+w/2,y,y+h,k,q]);return o;};
  const run=(a,step,n)=>Array.from({length:n},(_,i)=>a+i*step);

  // ---- Tower skins: one repeating tile of four bays by four floors. ----
  const skin=(name,fn,o={})=>{const day=canvas(512,512,(g,s)=>fn(g,s,false,seeded(name.length*7))),lit=canvas(512,512,(g,s)=>{g.fillStyle='#000';g.fillRect(0,0,s,s);fn(g,s,true,seeded(name.length*7));});
    extra[name]=M({map:day,roughness:.5,metalness:.2,emissive:0xffffff,emissiveMap:lit,emissiveIntensity:.02+.6*night,...o});};
  const glow=(g,r,x,y,w,h)=>{if(r()<.3){const v=.45+.5*r();g.fillStyle=`rgb(${255*v|0},${205*v|0},${135*v|0})`;g.fillRect(x,y,w,h);}};
  // The Grand: white fins, blue-green glass, gray spandrels. 938586514509530, 744507420985941.
  skin('fin',(g,s,lit,r)=>{for(let f=0;f<4;f++)for(let b=0;b<4;b++){const x=b*128,y=f*128;if(lit){glow(g,r,x+14,y+6,100,72);continue;}
    const v=r();g.fillStyle='#a9b0ae';g.fillRect(x,y,128,128);g.fillStyle=`rgb(${66+v*70|0},${104+v*70|0},${112+v*66|0})`;g.fillRect(x+12,y+4,104,76);g.fillStyle='#8e9695';g.fillRect(x+12,y+80,104,5);g.fillStyle='#eceae2';g.fillRect(x,y,12,128);g.fillStyle='#bdbbb2';g.fillRect(x+12,y,3,128);}});
  // 1201 Walnut: rose-gray granite with paired dark windows. 1072508317352555.
  skin('rose',(g,s,lit,r)=>{for(let f=0;f<4;f++)for(let b=0;b<4;b++){const x=b*128,y=f*128;if(lit){glow(g,r,x+20,y+20,88,76);continue;}
    const v=r();g.fillStyle=`rgb(${186+v*8|0},${176+v*8|0},${165+v*8|0})`;g.fillRect(x,y,128,128);g.fillStyle='rgba(80,70,64,.35)';g.fillRect(x,y,128,2);g.fillRect(x,y,2,128);g.fillStyle='#23303a';g.fillRect(x+18,y+18,92,80);g.fillStyle=v>.6?'#5b7a92':'#324654';g.fillRect(x+22,y+22,40,72);g.fillRect(x+66,y+22,40,72);}});
  // 1111 Main: pale stone grid and green glass, seen over its base in 3555822048061372.
  skin('jade',(g,s,lit,r)=>{for(let f=0;f<4;f++)for(let b=0;b<4;b++){const x=b*128,y=f*128;if(lit){glow(g,r,x+10,y+16,108,80);continue;}
    const v=r();g.fillStyle='#b9bcb6';g.fillRect(x,y,128,128);g.fillStyle=`rgb(${58+v*44|0},${88+v*46|0},${94+v*46|0})`;g.fillRect(x+9,y+14,110,86);g.fillStyle='#8f9c99';g.fillRect(x+62,y+14,4,86);}},{metalness:.35,roughness:.32});
  // City Hall and other limestone: vertical window slots.
  skin('slot',(g,s,lit,r)=>{for(let f=0;f<4;f++)for(let b=0;b<4;b++){const x=b*128,y=f*128;if(lit){glow(g,r,x+38,y+14,52,78);continue;}
    const v=r();g.fillStyle=`rgb(${198+v*8|0},${188+v*8|0},${166+v*8|0})`;g.fillRect(x,y,128,128);g.fillStyle='#6f6c62';g.fillRect(x+36,y,56,128);g.fillStyle='#2c363c';g.fillRect(x+40,y+12,48,82);}},{roughness:.8,metalness:0});
  const clad=(F,k,a,b,y0,y1,d,bw,fh,tint=[1,1,1])=>quad(k,[F.at(a,y0,d),F.at(b,y0,d),F.at(b,y1,d),F.at(a,y1,d)],[F.n[0],0,F.n[1]],[[0,0],[(b-a)/bw/4,0],[(b-a)/bw/4,(y1-y0)/fh/4],[0,(y1-y0)/fh/4]],four(tint));
  // Half-round trim around an arch.
  const ring=(F,m,cy,r0,r1,d,color,n=18)=>{const k=new T.Color(color),c=[k.r,k.g,k.b];for(let i=0;i<n;i++){const t=i/n*Math.PI,u=(i+1)/n*Math.PI,P=(q,R,o)=>F.at(m-Math.cos(q)*R,cy+Math.sin(q)*R,o);
    quad('terra',[P(t,r0,d),P(u,r0,d),P(u,r1,d),P(t,r1,d)],[F.n[0],0,F.n[1]],four([.3,.3]),four(c));const w=(t+u)/2,N3=[-F.u[0]*Math.cos(w),Math.sin(w),-F.u[1]*Math.cos(w)];
    quad('terra',[P(t,r1,d),P(u,r1,d),P(u,r1,0),P(t,r1,0)],N3,four([.3,.3]),four(c.map(v=>v*.9)));quad('terra',[P(t,r0,d),P(u,r0,d),P(u,r0,-.1),P(t,r0,-.1)],N3.map(v=>-v),four([.3,.3]),four(c.map(v=>v*.55)));}};
  // Leafy clumps, one draw per zone. [x,y,z,scale,color]
  const leaves=[],clump=(x,y,z,s,c)=>leaves.push([x,y,z,s,c]);
  // Four faces of a block given its street-side line west to east, depth away from the street, s=-1 north side, 1 south side.
  const mass=(x0,z0,x1,z1,depth,s)=>{const l=Math.hypot(x1-x0,z1-z0),u=[(x1-x0)/l,(z1-z0)/l],n=[-u[1]*s,u[0]*s],a=[x0,z0],b=[x1,z1],c=[x0+n[0]*depth,z0+n[1]*depth],e=[x1+n[0]*depth,z1+n[1]*depth];
    return s<0?{F:front(a,b,1),R:front(b,e,1),B:front(e,c,1),L:front(c,a,1),a,b,c,e}:{F:front(b,a,1),L:front(a,c,1),B:front(c,e,1),R:front(e,b,1),a,b,c,e};};
  const roof=(Q,y,c=[.42,.42,.41])=>quad('conc',[Q.a,Q.b,Q.e,Q.c].map(([x,z])=>[x,y,z]),[0,1,0],[[0,0],[8,0],[8,8],[0,8]],four(c));
  // Letters without a backing panel.
  const sign=(text,F,s,y,d,w,h,color,lit=.15,font='Arial')=>{const map=canvas(1024,Math.max(64,Math.min(512,1024*h/w|0)),(g,W,H)=>{g.clearRect(0,0,W,H);g.font=`700 ${H*.86|0}px ${font}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(text,W/2,H/2+H*.05,W-8);});
    const m=M({map,alphaTest:.42,roughness:.55,emissive:0xffffff,emissiveMap:map,emissiveIntensity:lit+.8*night});radial(m,'fixture');const p=F.at(s,0,d),o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(p[0],y,p[2]);o.rotation.y=yawOf(F);o.name='12th • '+text;owner.add(o);};
  const fence=(x0,z0,x1,z1,h)=>{const F=front([x0,z0],[x1,z1],1),L=F.len;for(const q of [.15,h-.1])F.bar(L/2,.22+q,0,L,.05,.05,INK,'metal');for(let s=0;s<=L;s+=2.5)F.bar(s,.22+h/2,0,.08,h+.1,.08,INK,'metal');for(let s=.12;s<L;s+=low?.5:.16)F.bar(s,.22+h/2,0,.02,h,.02,INK,'metal');};

  markings();lamps();signals();furniture();
  pavilion();skywalk();boley();park();palace();theGrand();argyle();oakGarage();
  bank();chambers();walnutTower();bonfils();lot();dispensary();lawn();skyline();
  {const k=kit();radial(k.leafMat,'fixture');const O=new T.Object3D(),col=new T.Color();for(const [id,on] of [['west',l=>l[0]<-60],['east',l=>l[0]>=-60]]){const L=leaves.filter(on),o=new T.InstancedMesh(k.leafy,k.leafMat,L.length);
    L.forEach(([x,y,z,s,c],i)=>{O.position.set(x,y,z);O.rotation.set(0,rnd()*6.28,0);O.scale.setScalar(s*1.25);O.updateMatrix();o.setMatrixAt(i,O.matrix);o.setColorAt(i,col.set(c));});
    o.name='12th • shrubs '+id;o.receiveShadow=true;owner.add(o);eastDetail.push({o,box:id==='west'?[-75,-240,40,-222]:[40,-240,340,-222],r:120});}}

  // ---- Paint ----
  function markings(){
    const W=[.86,.86,.83],GREEN=[.05,.20,.08],flat=(k,P,c,y=.0668)=>quad(k,P.map(([x,z])=>[x,y,z]),[0,1,0],P.map(([x,z])=>[x/4.6,z/4.6]),four(c));
    const strip=(x0,x1,u,w,c=W)=>flat('mark',[[x0,N(x0)+u],[x1,N(x1)+u],[x1,N(x1)+u+w],[x0,N(x0)+u+w]],c);
    for(const [a,b] of [[-164,-97],[-69,-2],[34,105],[131,203]])for(let x=a;x<b-3;x+=11.5)for(const u of [3.2,6.55])strip(x,x+3.1,u,.12);
    // Zebra across 12th on each side of a junction, then along both walks across the side street.
    const across=(x,c=W,y)=>{for(let u=.5;u<9.8;u+=1.32)flat('mark',[[x,N(x)+u],[x+3.1,N(x+3.1)+u],[x+3.1,N(x+3.1)+u+.62],[x,N(x)+u+.62]],c,y);};
    const along=(x0,x1,off)=>{for(let x=x0+.5;x<x1-.6;x+=1.32)flat('mark',[[x,off(x)],[x+.62,off(x)],[x+.62,off(x)+3],[x,off(x)+3]],W);};
    for(const x of [-190.9,-171.6,-93.6,-76.4,1.2,26.6,108.8,122.8,206.6,236.6])across(x);
    for(const [a,b] of [[-186.2,-174.2],[-88,-78],[5.8,25.2],[114.4,121.6],[212.2,234.6]]){along(a,b,x=>N(x)-3.7);along(a,b,x=>S(x)+.7);}
    for(const x of [-94.6,.2,107.8,205.6])flat('mark',[[x,N(x)+.3],[x+.45,N(x)+.3],[x+.45,S(x)-.3],[x,S(x)-.3]],W);
    // Baltimore's crossings: brown between white lines at 13th, bars at 12th. 380732823246862, 768613513800605.
    const Yb=.0815,BR=[.375,.245,.225],leg=(x0,x1,z0,z1,ns)=>{const t=x=>.055*(x+285),q=(a,b,c,d,k,col,y)=>flat(k,[[a,c+t(a)],[b,c+t(b)],[b,d+t(b)],[a,d+t(a)]],col,y);q(x0,x1,z0,z1,'pave',BR,Yb);
      if(ns)for(const z of [z0,z1-.26])q(x0,x1,z,z+.26,'mark',W,Yb+.0012);else for(const x of [x0,x1-.26])q(x,x+.26,z0,z1,'mark',W,Yb+.0012);};
    leg(-287.7,-281.5,-3.6,-.4,true);leg(-288.8,-282.8,11.0,14.2,true);leg(-293,-289.8,.9,10.1,false);leg(-280.9,-277.7,.9,10.1,false);
    for(let u=.5;u<11.2;u+=1.32)flat('mark',[[-273.6,-147.2+u],[-270.6,-147.2+u],[-270.6,-146.58+u],[-273.6,-146.58+u]],W,Yb);
    // Green bike crossings on both sides of Grand, between the zebra bars and the junction. 938586514509530, 1151058449398659.
    for(const x0 of [6.0,23.2])for(let u=.4;u<9.6;u+=1.7)flat('mark',[[x0,N(x0)+u],[x0+1.7,N(x0+1.7)+u],[x0+1.7,N(x0+1.7)+u+.85],[x0,N(x0)+u+.85]],GREEN);
    // Concrete bus lane from Grand to McGee.
    for(let x=34;x<106;x+=4.6){const e=Math.min(106,x+4.55);flat('pave',[[x,S(x)-3.35],[e,S(e)-3.35],[e,S(e)-.05],[x,S(x)-.05]],[.86,.86,.86],.0662);}
    // BUS ONLY, read from the west.
    const map=canvas(512,512,(g,s)=>{g.clearRect(0,0,s,s);g.fillStyle='#dcdcd4';g.textAlign='center';g.textBaseline='middle';g.font='700 230px Arial';g.fillText('ONLY',s/2,130,490);g.fillText('BUS',s/2,390,470);});
    const m=M({map,alphaTest:.4,roughness:.9});radial(m,'surface');
    for(const x of [-133,-88+48,42]){const o=new T.Mesh(new T.PlaneGeometry(2.3,4.6),m);o.rotation.set(-Math.PI/2,0,-Math.PI/2+yaw12);o.position.set(x,.0675,S(x)-1.75);o.receiveShadow=true;o.name='12th • bus only';owner.add(o);}
    // Bay by the courthouse lawn: angled stalls.
    for(let x=RECESS[0]+5;x<RECESS[1]-4;x+=3.1)flat('mark',[[x,S(x)+.1],[x+.12,S(x)+.1],[x+2.3,S(x)+4.2],[x+2.18,S(x)+4.2]],W);
  }

  function lamps(){
    const hide=x=>({box:x<-60?[-75,-240,40,-222]:[40,-240,340,-222],r:170}),up=Math.PI/2+yaw12,dn=-Math.PI/2+yaw12;
    const s=(x)=>[x,S(x)+.85,up],n=x=>[x,N(x)-.85,dn];
    for(const [id,on] of [['west',x=>x<-60],['east',x=>x>=-60]]){const h=hide(on(-99)?-99:0);
      streetLamps(owner,'12th • tall lamps '+id,'tall',[...[-148.7,-107.5,-46.8,-17,30.4,80.2,127.5,176].filter(on).map(s),...[-134.5,-90.6,-40.7,-3,57.5,103,131,176,208].filter(on).map(n)],h);
      streetLamps(owner,'12th • walk lamps '+id,'small',[...[-160.2,-122.7,-95.6,-60,-31,60,146].filter(on).map(s),...[-160.3,-147.7,-118,-16.4,42,147.7,190].filter(on).map(n)],h);}
  }

  function signals(){
    const Y=-Math.PI/2+yaw12;
    const head=(x,y,z,go)=>{box(x,y,z,.38,1.12,.26,INK,Y,'metal');for(let i=0;i<3;i++)box(x-.21,y+.50-i*.36,z,.16,.03,.3,INK,0,'metal');lens(x-.136,y,z,Y,go,'EW');};
    const pole=(x,z,s,len,go,label)=>{box(x,.75,z,.5,1.1,.5,INK,0,'metal');box(x,3.6,z,.24,6.8,.24,INK,0,'metal');beam([x,0,z],6.3,[x,0,z+s*len],6.5,.13,INK);head(x-.16,6.25,z+s*len,go);
      if(label)for(const q of [1,-1])lettering(label,x-q*.1,6.75,z+s*len*.42,2.1,.4,q>0?Y:Y+Math.PI,{bg:'#1d2f7c',fg:'#f3f3ee',font:'Arial',lit:0});
      box(x-.05,2.75,z-s*.42,.3,.46,.42,INK,0,'metal');ped(x-.22,2.75,z-s*.42,-Math.PI/2,go,'EW');};
    // Far side of each junction, as eastbound drivers see them. signals.js lights them.
    for(const [xs,xn,go,label] of [[mainE(-128)+1.4,mainE(-140)+1.4,'M12','Main St'],[walE(-128)+1.4,walE(-139)+1.4,'W12','Walnut St'],[curbE(-122)+1.4,curbE(-135)+1.4,'G12','Grand Blvd'],[mcE(-117)+1.4,mcE(-128)+1.4,'C12','McGee St'],[oakE(-112)+1.4,oakE(-122)+1.4,'O12','Oak St']]){
      pole(xs,S(xs)+1.3,-1,4.6,go);pole(xn,N(xn)-1.3,1,3.6,go,label);}
  }

  // Black curb planters, bins, boxes and the visible hydrants.
  function furniture(){
    const bed=(x,s,l)=>{const z=(s<0?N(x)-1.45:S(x)+1.45);for(const [u,v,w,d] of [[0,.68,l,.1],[0,-.68,l,.1],[l/2,0,.1,1.4],[-l/2,0,.1,1.4]])box(x+u,.38,z+v+u*.053,w,.34,d,0x1d2021,yaw12,'metal');box(x,.36,z,l-.1,.22,1.28,0x3a2a20,yaw12);
      for(let i=0,n=Math.max(2,l/1.1|0);i<n;i++){const g=[0x5f7a46,0x74905a,0x9aa352,0x56703f][rnd()*4|0],q=.7+rnd()*.5;for(let k=0;k<4;k++)clump(x-l/2+.5+(i+.22*k)*(l-1)/n,.46+(k%2)*.24*q,z+(rnd()-.5)*.55,q,g);}};
    for(const [x,s,l] of [[-154,1,4.4],[-160.5,1,4.4],[-157,-1,4.6],[-151.5,-1,3.6],[-137,-1,4.2],[-126,-1,4.4],[-116,-1,4.4],[-64,1,2.6],[-52,1,2.6],[-27.5,1,4.6],[-19,1,4.6],[-9.5,1,3.0],[137,-1,4.6],[147,-1,3.6],[158,-1,4.4],[196,-1,4.4]])bed(x,s,l);
    for(const [x,s] of [[-166,1],[-1.8,-1],[-74.4,-1],[55,1]])box(x,.72,s<0?N(x)-1.4:S(x)+1.4,.62,1.0,.62,0x1c1f20,yaw12,'metal');
    box(-151,.95,S(-151)+3.4,1.1,1.45,.55,0x8b8c86,yaw12);
    for(const [x,s,c] of [[-129.6,-1,0xc4452c],[29.4,-1,0xb9301f],[128.8,-1,0xb9301f]]){const z=s<0?N(x)-.6:S(x)+.6;box(x,.56,z,.24,.7,.24,c);box(x,.72,z,.46,.15,.15,c);box(x,.95,z,.3,.12,.3,x<0?0x2f8f5c:c);}
    // City wayfinding panels.
    for(const [x,s] of [[-33,-1]]){const z=N(x)-1.6;box(x,2.2,z,.1,4.2,.1,INK,0,'metal');for(const q of [1,-1])lettering('City Hall  →',x-q*.07,3.6,z-.55,1.0,1.7,q>0?-Math.PI/2:Math.PI/2,{bg:'#1b2a55',fg:'#eef0f4',font:'Arial',lit:.1});}
    {const z=S(-49.6)+1.7,G=front([-49.68,z+1],[-49.68,z-1],-1);G.n[0]=-1;G.n[1]=0;box(-49.6,3.2,z,.12,3.1,1.35,0xe9e9e4);sign('P',G,1,4.05,.03,1.2,1.2,'#1766c2',.2);box(-49.68,2.95,z,.03,.5,1.15,0x15181a);sign('PARKING',G,1,2.95,.05,1.05,.3,'#ff5a3c',.8);sign('GARAGE',G,1,2.2,.03,1.1,.28,'#8a8d8e',0);for(const q of [-.5,.5])box(-49.6,.9,z+q,.1,1.6,.1,INK,0,'metal');}
  }

  // ---- 1111 Main base at Main. 1100109994654389, 1589663411808685, 387464913907036. ----
  function pavilion(){
    const z=x=>N(x)-5.3,x0=-168.4,c=5.2,H=16.6;
    // Clipped corner with the tenant sign, then the taller corner bay and the lower wing.
    const A=front([x0,z(x0)-c],[x0+c,z(x0+c)],1),B=front([x0+c,z(x0+c)],[-158.6,z(-158.6)],1),C=front([-158.6,z(-158.6)-.9],[-149,z(-149)-.9],1),W=front([mainE(-200)+4.9,-200],[x0,z(x0)-c],1);
    const pier=(F,s,y1,w=1.1)=>{F.bar(s,y1/2,.38,w,y1,.6,0xc2bcae);F.bar(s,.6,.42,w+.12,1.2,.66,0x8f8e88);};
    for(const [F,h] of [[A,H],[B,H],[C,12.2]]){const L=F.len,o=F===C?[[1.0,4.4,.5,3.6,4],[5.2,8.6,.5,3.6,4],[1.2,3.0,8.4,10.9,5],[3.9,5.7,8.4,10.9,5],[6.6,8.4,8.4,10.9,5]]:[[.75,L-.75,.55,3.9,4],[.75,L-.75,4.6,7.9,5],[.9,L-.9,9.6,12.8,5]];
      face(F,'stone',0,h,.1,GRANITE,o,{reveal:.5,ledges:[8.4,h],seed:F.len*9,s0:0,s1:L});F.bar(L/2,8.55,.35,L,.5,.55,0xaeaba2);F.bar(L/2,h-.2,.3,L+.2,.55,.5,0xaeaba2);for(const s of [.3,L-.3])pier(F,s,8.3);}
    for(let i=0;i<4;i++)B.bar(1.0+i*.9,11.2,.05,.34,3.2,.34,0xc9ccca);
    const L=W.len,n=9,p=L/n,h=[];for(let i=0;i<n;i++){h.push([i*p+.8,(i+1)*p-.8,.5,3.8,4],[i*p+.8,(i+1)*p-.8,4.6,7.8,5],[i*p+1.1,(i+1)*p-1.1,9.4,12,5]);}
    face(W,'stone',0,H-2,.1,GRANITE,h,{reveal:.5,ledges:[8.4],seed:77,s0:0,s1:L});W.bar(L/2,8.55,.35,L,.5,.55,0xaeaba2);W.bar(L/2,H-2.1,.3,L,.5,.5,0xaeaba2);for(let i=0;i<=n;i++)pier(W,Math.min(L-.4,Math.max(.4,i*p)),8.3);
    A.bar(A.len/2,14.3,.35,A.len-.6,1.7,.25,0x9d9b95);sign('Andrews McMeel Universal',A,A.len/2,14.3,.52,A.len-1.2,.72,'#5a3f86',.2);
    A.bar(A.len/2,4.25,.55,A.len-1.4,.72,.12,0x20342f);sign('BANKSIA BISTRO',A,A.len/2,4.25,.63,A.len-2,.46,'#f1ead6',.5);
    // Recessed lobby under a blank granite wall, where the skywalk lands.
    const D=front([-149,NB(-149)-3],[-139.5,NB(-139.5)-3],1);wall(D,'stone',0,D.len,4.3,13,.1,GRANITE,{ledges:[13],seed:60,step:3});for(let y=5.4;y<13;y+=1.9)D.bar(D.len/2,y,.115,D.len,.03,.02,0x8f8d86);
    const E=front([-149,NB(-149)-6],[-139.5,NB(-139.5)-6],1);glazing(E,0,E.len,.1,4.2,0,7,[.72],0x3a3d3e,{kind:'dining'});quad('stone',[D.at(0,4.3,.1),D.at(D.len,4.3,.1),E.at(E.len,4.3,0),E.at(0,4.3,0)],[0,-1,0],[[0,0],[4,0],[4,1],[0,1]],four([.45,.44,.42]));
    side(C,'stone',C.len,0,12.2,.1,-3,GRANITE,1);
    const Q=mass(x0+1,z(x0)-1.5,-141,z(-141)-1.5,44,-1);roof(Q,12.4,[.5,.5,.48]);
  }

  // ---- Glass bridge to 1201 Main. 387464913907036, 296952266480478. ----
  function skywalk(){
    const a=-146.9,b=-139.9,z0=NB(-143.4)-3,z1=SB(-143.4)+.2,y0=5.0,y1=9.5,Lx=(a+b)/2;
    const W=front([a,z1],[a,z0],-1),E=front([b,z0],[b,z1],-1);
    for(const F of [front([a,z0],[a,z1],1),front([b,z1],[b,z0],1)]){const L=F.len,n=3,cut=[0,3.6,L-4.4,L];
      F.bar(L/2,5.55,0,L,1.15,.4,0xc4beae);F.bar(L/2,6.2,.12,L,.18,.5,0xd2ccbc);F.bar(L/2,8.95,.05,L,.55,.5,0xc8c2b2);F.bar(L/2,9.35,.2,L+.1,.22,.85,0xd4cebe);
      for(let i=1;i<cut.length;i++)glazing(F,cut[i-1]+.35,cut[i]-.35,6.3,8.65,.02,Math.max(3,Math.round((cut[i]-cut[i-1])/1.15)),[.72],0xcfd3d0,{kind:'bridge',tint:[.42,.62,.60]});
      for(const s of cut)F.bar(Math.min(L-.3,Math.max(.3,s)),7.4,.1,.75,2.7,.5,0xc8c2b2);for(let s=1.6;s<L;s+=2.3)F.bar(s,5.55,.22,1.7,.7,.04,0xa6a49c);
      F.bar(L/2,5.95,.36,4.6,.8,.2,0x101214,'metal');
      const p=F.at(L/2,0,0);for(const q of [-1,1])beam(F.at(L/2+q*3,0,0),9.5,F.at(L/2,0,0),10.7,.09,0xb5b8b6);}
    quad('stone',[[a,y0,z0],[b,y0,z0],[b,y0,z1],[a,y0,z1]],[0,-1,0],[[0,0],[2,0],[2,6],[0,6]],four([.55,.54,.51]));quad('conc',[[a,y1,z0],[b,y1,z0],[b,y1,z1],[a,y1,z1]],[0,1,0],[[0,0],[2,0],[2,6],[0,6]],four([.5,.5,.48]));
    for(const s of [-1,1])for(const x of [-145.6,-141.2]){const z=s<0?N(x)-.95:S(x)+.95;box(x,2.7,z,.95,4.6,.95,0xbdb7a8,yaw12);box(x,.75,z,1.05,1.1,1.05,0x4b4640,yaw12);box(x,4.35,z,1.2,.3,1.2,0xc8c2b3,yaw12);}
  }

  // ---- Boley Building, 1909. Glass and steel between two cream terra cotta ends. 3655531924764457, 1072508317352555. ----
  function boley(){
    const Q=mass(-139.5,NB(-139.5),-99.8,NB(-99.8),32,-1),H=27,F=Q.F,L=F.len,Rr=Q.R;
    const steel=(G,a,b)=>{const n=Math.round((b-a)/4.1),p=(b-a)/n;quad('conc',[G.at(a,.9,-.06),G.at(b,.9,-.06),G.at(b,H-.4,-.06),G.at(a,H-.4,-.06)],[G.n[0],0,G.n[1]],[[0,0],[1,0],[1,1],[0,1]],four([.03,.035,.04]));for(let f=0;f<6;f++){const y=f?6.6+(f-1)*4.05:.95,h=f?2.9:3.1;for(let i=0;i<n;i++)pane(G,a+i*p+.08,a+(i+1)*p-.08,y,y+h,.0,f?5:4,f?1:.8);
        const y1=f<5?6.6+f*4.05:H,yb=y+h;G.bar((a+b)/2,(yb+y1)/2,.05,b-a,y1-yb,.2,f?0x5f7078:0x37434a);if(f)G.bar((a+b)/2,yb+.12,.2,b-a,.12,.3,0x7a8a90);}
      for(let i=0;i<=n;i++)G.bar(a+i*p,H/2+2,.12,.16,H-4,.22,0x6b7b82);G.bar((a+b)/2,.5,.1,b-a,.95,.3,0xcfc6b0);G.bar((a+b)/2,H-.2,.35,b-a,.5,.9,0x5f7078);};
    const cream=(G,a,b,clock)=>{const w=b-a,m=(a+b)/2,d=.45,r=w/2-1.0,cy=4.6,n=12;
      wall(G,'terra',a,b,0,H+1.4,d,CREAM,{holes:[[a+1,b-1,0,cy+r],...run(8.6,4.05,5).map(y=>[a+1.35,b-1.35,y,y+2.6])],ledges:[7.8,H],seed:a,scale:3,reveal:.4,step:3});
      for(const y of run(8.6,4.05,5))pane(G,a+1.35,b-1.35,y,y+2.6,d-.36,5);
      // Arch in a dark steel hood, filled at the top.
      for(let i=0;i<n;i++){const t=i/n*Math.PI,u=(i+1)/n*Math.PI,P=(q,R,z)=>G.at(m-Math.cos(q)*R,cy+Math.sin(q)*R,z);
        quad('conc',[P(t,r,d),P(u,r,d),G.at(m-Math.cos(u)*r,cy+r+.01,d),G.at(m-Math.cos(t)*r,cy+r+.01,d)],[G.n[0],0,G.n[1]],four([.3,.3]),four(CREAM));
      }ring(G,m,cy,r-.02,r+.34,d+.22,0x4e6069);
      for(let i=0;i<8;i++){const q=(i+.5)/8*Math.PI,hh=Math.sin(q)*r;G.bar(m-Math.cos(q)*r,cy+hh/2,.12,.29*r,hh,.08,0xd8bf9b);}
      G.bar(m,cy-.05,.2,r*2,.35,.3,0xcdb890);pane(G,m-r,m+r,.12,cy-.25,-.05,4,.9);for(const s of [a+.5,b-.5]){G.bar(s,3.2,d+.12,.5,.4,.24,0xd9ceb4);G.bar(s,H+1,d+.15,.7,1.6,.3,0xd9ceb4);}
      G.bar(m,H+1.3,d+.1,w+.3,.4,.5,0xd9ceb4);
      if(clock){const p=G.at(m,cy+r*.42,.34),o=new T.Mesh(new T.CircleGeometry(.62,28),clockFace());o.position.set(p[0],p[1],p[2]);o.rotation.y=yawOf(G);o.name='12th • clock';owner.add(o);}else G.bar(m,cy+r*.45,.2,.9,1.1,.12,0x6a625a);};
    cream(F,0,6.4,false);steel(F,6.4,L-5);cream(F,L-5,L,true);cream(Rr,0,5,true);steel(Rr,5,Rr.len);
    F.bar(17+6,5.35,.24,30.8,1.1,.1,0x37434a);sign('Andrews McMeel Universal',F,24,5.35,.34,12.5,.95,'#b9c2c6',.12);
    wall(Q.L,'terra',0,Q.L.len,0,H+1.2,0,[.62,.50,.33],{ledges:[H],step:4});roof(Q,H-.2);
  }
  function clockFace(){const map=canvas(256,256,(g,s)=>{g.fillStyle='#1c1f21';g.fillRect(0,0,s,s);g.fillStyle='#f4f2ea';g.beginPath();g.arc(128,128,112,0,7);g.fill();g.strokeStyle='#16191b';for(let i=0;i<12;i++){const a=i*Math.PI/6;g.lineWidth=i%3?5:10;g.beginPath();g.moveTo(128+Math.sin(a)*84,128-Math.cos(a)*84);g.lineTo(128+Math.sin(a)*102,128-Math.cos(a)*102);g.stroke();}
      for(const [a,l,w] of [[Math.PI*2*(2.62/12),54,10],[Math.PI*2*(37/60),82,7]]){g.lineWidth=w;g.beginPath();g.moveTo(128,128);g.lineTo(128+Math.sin(a)*l,128-Math.cos(a)*l);g.stroke();}});
    const m=M({map,roughness:.5,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.05+.7*night});radial(m,'fixture');return m;}

  // ---- Oppenstein Brothers Memorial Park and the garage behind it. 368125629434545, 388936613866722, 1128824221872708. ----
  function park(){
    const rock=(P,h)=>{for(let i=1;i<P.length;i++){const F=front(P[i-1],P[i],1),L=F.len;for(const d of [.2,-.2])for(const q of [1])wall(d>0?F:front(P[i],P[i-1],1),'stone',0,L,.2,h,.2,[.78,.72,.58],{ledges:[],seed:i*13,scale:1.5});F.bar(L/2,h,0,L+.4,.16,.56,0xb8ad8e);
      const r=seeded(i*31);for(let y=.32;y<h-.06;y+=.17)for(let s=r()*.4;s<L-.2;s+=.34+r()*.5)for(const d of [.22,-.22])F.bar(s,y,d,.26+r()*.3,.13,.05,[0xa89c80,0xc3b796,0x8f8570,0xb5a583][r()*4|0]);}};
    const w=x=>N(x)-5.2;rock([[-73.5,w(-73.5)-.2],[-52.5,w(-52.5)-.2]],.78);rock([[-73.5,w(-73)-8.2],[-46,w(-46)-7.8]],.66);rock([[-70.5,-160],[-41,-158.6]],.95);rock([[-41.2,-158.6],[-41.2,w(-41)-3]],1.25);
    const grass=(P,y)=>quad('turf',P.map(([x,z])=>[x,y,z]),[0,1,0],P.map(([x,z])=>[x/5,z/5]),four([.55,.72,.36]));grass([[-73.3,w(-73)-8.4],[-46.2,w(-46)-8],[-46.2,-158.4],[-73.3,-159.6]],.5);grass([[-70.4,-160.2],[-41.4,-158.9],[-41.4,-189],[-68.5,-190]],.6);
    for(const [x,z,a] of [[-66,-144.8,0],[-57,-144.4,0],[-49,-143.6,.4]]){box(x,.68,z,1.8,.08,.5,0x2a2c2b,a,'metal');box(x,.98,z-.25,1.8,.5,.06,0x2a2c2b,a,'metal');for(const q of [-.75,.75])box(x+q,.45,z,.08,.45,.45,0x2a2c2b,a,'metal');}
    for(const [x,z] of [[-61,-146.2],[-53.6,-146.4]]){box(x,.95,z,.9,.05,.9,0x35563e,.4,'metal');box(x,.58,z,.08,.75,.08,0x35563e,0,'metal');for(const q of [-1,1])box(x+q*.8,.65,z,.42,.05,.42,0x35563e,.3,'metal');}
    // Ten-level garage, gray louvers between concrete fins, facing the park.
    const F=front([-38.2,-189],[-37.2,-162],1),L=F.len,H=30;wall(F,'conc',0,L,0,3.6,.2,[.66,.52,.42],{ledges:[],step:3});
    for(let i=0;i<9;i++){const y=3.9+i*2.9;quad('conc',[F.at(0,y+1.35,-.5),F.at(L,y+1.35,-.5),F.at(L,y+2.9,-.5),F.at(0,y+2.9,-.5)],[F.n[0],0,F.n[1]],[[0,0],[8,0],[8,.6],[0,.6]],four([.07,.08,.09]));for(let k=0;k<4;k++)F.bar(L/2,y+.18+k*.36,.05,L,.27,.12,k%2?0xb9bdbd:0xa7acad);}
    for(let i=0;i<=6;i++)F.bar(i*L/6,H/2+1.2,.35,.55,H-2.4,.7,0x858a8c);F.bar(L/2,H,.1,L,.8,.5,0x9a9fa0);
    const S0=front([-60,-190.5],[-38.2,-189],1);wall(S0,'conc',0,S0.len,0,34,0,[.15,.16,.17],{ledges:[],step:5});quad('conc',[F.at(0,H,0),F.at(L,H,0),F.at(L,H,-34),F.at(0,H,-34)],[0,1,0],[[0,0],[5,0],[5,5],[0,5]],four([.45,.45,.45]));
  }

  // ---- Palace Clothing Company Building, 1924. 1114405696647147, 917896779808070, 945852873717513. ----
  function palace(){
    const Q=mass(-37.3,NB(-37.3),-.4,NB(-.4),25,-1),H=35,fl=run(10.2,3.95,6);
    for(const [F,n] of [[Q.F,6],[Q.R,4]]){const L=F.len,p=L/n,h=[];
      for(let i=0;i<n;i++){const a=i*p+.65,b=(i+1)*p-.65;h.push([a,b,.7,4.6,4],[a,b,5.7,7.7,1]);for(const y of fl)h.push([a+.25,b-.25,y,y+2.65,1]);}
      face(F,'terra',0,H,.35,TERRA,h,{reveal:.4,ledges:[9.2,H],seed:n*11,scale:3});
      F.bar(L/2,8.75,.5,L+.9,1.0,.35,0xc9b594);F.bar(L/2,9.4,.62,L+1.1,.26,.6,0xd4c2a4);F.bar(L/2,H-.1,.7,L+1.4,.5,.9,0xc9b594);F.bar(L/2,H-1.6,.45,L+.8,.25,.35,0xc9b594);F.bar(L/2,5.15,.45,L+.7,.5,.25,0x2f2c28);
      for(let i=0;i<=n;i++){const s=Math.min(L-.1,Math.max(.1,i*p));F.bar(s,4.9,.52,1.0,8.2,.35,0xc6b190);F.bar(s,8.0,.62,1.25,.8,.5,0xd6c5a8);F.bar(s,.6,.56,1.1,1.2,.42,0x77746d);F.bar(s,(H+9.6)/2,.42,.75,H-9.8,.16,0xc2ad8c);}
      for(const y of fl.slice(1))for(let i=0;i<n;i++)F.bar((i+.5)*p,y-.62,.38,p-1.8,.75,.06,0xb9a27f);
      for(let i=0;i<n;i++)for(let k=0;k<(low?5:14);k++)F.bar(i*p+.8+k*(p-1.6)/(low?4:13),5.75,.55,.05,.5,.05,0x25211d,'metal');}
    sign('The Palace Clothing Co.',Q.F,3.1,8.78,.7,4.6,.5,'#6d5636',0,'Georgia');sign('The Palace Clothing Co.',Q.F,Q.F.len-3.1,8.78,.7,4.6,.5,'#6d5636',0,'Georgia');
    // Orange painted party wall toward the park, small sash windows, black flue and a one-story stub.
    const W=Q.L,L=W.len,h=[];for(let f=0;f<8;f++)for(const s of [4.4,7.0,11.2,13.8,18.0,20.6])if(((f*5+s*3)|0)%7)h.push([s,s+.95,3.4+f*3.9,5.0+f*3.9,0]);
    face(W,'terra',0,H-.6,.1,ORANGE,h,{reveal:.18,ledges:[],seed:5,s0:0,s1:L});for(const [a,b,l] of h)W.bar((a+b)/2,l-.06,.16,1.15,.12,.18,0xb75f46);W.bar(L/2,H-.5,.1,L,.25,.4,0xa8583f);
    const p=W.at(L-2.4,0,.75);for(let y=2;y<H+1;y+=1.4)box(p[0],y+.7,p[2],.62,1.36,.62,0x26282a,0,'metal');
    const G=mass(-40,NB(-40),-37.4,NB(-37.4),5,-1);for(const g of [G.F,G.L])wall(g,'terra',0,g.len,0,6.6,.1,TERRA,{ledges:[6.6]});G.F.bar(1.3,6.7,.2,2.8,.4,.5,0xc9b594);pane(G.F,.7,1.9,3.4,4.8,.13,0);roof(G,6.6);
    wall(Q.B,'buff',0,Q.B.len,0,H,0,BROWN,{ledges:[],step:5});roof(Q,H-.3);
  }

  // ---- The Grand, former Traders National Bank, 73.5 m. 938586514509530, 744507420985941, 1230281764609720. ----
  function theGrand(){
    const Q=mass(31,NB(31),79,NB(79),18,-1),P=16.2,H=73.5;
    for(const [F,n] of [[Q.F,8],[Q.L,3]]){const L=F.len,p=L/n,h=[];
      for(let i=0;i<n;i++){const a=i*p+.55,b=(i+1)*p-.55;h.push([a,b,1.7,4.7,3,.62],[a,b,5.9,8.3,3,.42],[a,b,9.6,11.9,3],[a,b,12.9,15.2,3]);}
      face(F,'terra',0,P,.2,WHITE,h,{reveal:.55,ledges:[],seed:n,scale:4});
      for(let i=0;i<=n;i++)F.bar(Math.min(L,Math.max(0,i*p)),P/2,.45,.85,P,.7,0xdedbd1);F.bar(L/2,5.3,.32,L,.9,.3,0xd2cec2);F.bar(L/2,.35,.3,L,.7,.35,0x2a2c2d);F.bar(L/2,1.2,.28,L,1.0,.2,0xc7bca8);
      if(F===Q.F)for(const y of [1.0,1.35,1.7])F.bar(p*1.9,y,.75,p*3.7,.05,.05,0x9aa0a2,'metal');
      clad(F,'fin',0,L,P,H,.15,F===Q.F?1.5:1.42,3.37);for(let s=0;s<=L+.01;s+=p/4)F.bar(Math.min(L,s),(P+H)/2,.28,.24,H-P,.3,0xe9e7df);F.bar(L/2,H+.4,.2,L+.6,1.3,.6,0xdedbd1);}
    for(const g of [Q.R,Q.B]){wall(g,'conc',0,g.len,0,H,.05,[.80,.74,.63],{ledges:[],step:6,scale:4});}roof(Q,H);
    const c=Q.F.at(24,0,-9);box(c[0],H+3,c[2],26,6,10,0xc9c4b6,yaw12);
    const e=Q.F,s=e.len*(4.05/8);e.bar(s,6.0,1.1,7.6,2.3,1.7,0x1a1c1e);sign('THE GRAND',e,s+.5,6.0,2.0,4.8,.62,'#c98a45',.5);e.bar(s-2.9,6.0,1.98,1.15,1.15,.05,0xb67a3c,'metal');e.bar(s-2.9,6.0,2.01,.85,.85,.05,0x1a1c1e);glazing(e,s-1.2,s+1.2,.15,3.2,.35,2,[.8],0xb9bdbd,{kind:'dining'});
    {const w=Q.L,q=w.len*.2;w.bar(q,4.6,1.0,5.6,2.4,1.5,0x1a1c1e);sign('THE GRAND',w,q,4.6,1.8,4.2,.6,'#c98a45',.5);}
    // Beige brick wing with the dark wall panel, then the white parking decks.
    const G=mass(79,NB(79),103.5,NB(103.5),32,-1),g=G.F,L=g.len;
    wall(g,'buff',0,11.4,0,12.6,.1,[1.05,1.0,.92],{holes:[[1.2,4.4,.1,4.3],[7.8,10.4,.1,2.9]],ledges:[],seed:9});quad('conc',[g.at(1.2,.1,-2),g.at(4.4,.1,-2),g.at(4.4,4.3,-2),g.at(1.2,4.3,-2)],[g.n[0],0,g.n[1]],[[0,0],[1,0],[1,1],[0,1]],four([.12,.12,.12]));g.bar(9.1,1.5,.02,2.5,2.8,.06,0x787f82,'metal');
    g.bar(6.2,8.2,.3,9.6,6.8,.12,0x24272a);sign('THE GRAND',g,6.2,9.6,.4,6.6,.95,'#d9dcdc',.12);g.bar(6.2,8.7,.37,6.6,.05,.03,0xb9bdbd);
    for(let i=0;i<4;i++){const y=.4+i*3.1;quad('conc',[g.at(11.4,y,-1.2),g.at(L,y,-1.2),g.at(L,y+3,-1.2),g.at(11.4,y+3,-1.2)],[g.n[0],0,g.n[1]],[[0,0],[3,0],[3,1],[0,1]],four([.10,.105,.11]));g.bar((11.4+L)/2,y+3.05,.1,L-11.4,1.25,.35,0xe4e2da);if(i)G.R.bar(16,y+3.05-3.1,.1,32,1.25,.35,0xdad8cf);}
    for(const s of [11.6,17.4,L-.2])g.bar(s,6.4,-.1,.5,12.8,.6,0xd5d3ca);for(let s=11.8;s<L;s+=.28)g.bar(s,1.6,.12,.06,2.8,.06,0x202325,'metal');wall(G.R,'conc',0,G.R.len,0,12.8,-.4,[.16,.165,.17],{ledges:[],step:5});roof(G,12.6);
    // Neighbours up Grand, plain.
    const A=mass(33,NB(31)-21,78,NB(79)-21,38,-1);for(const f of [A.L,A.R,A.B])wall(f,'conc',0,f.len,0,24,0,[.86,.77,.62],{ledges:[],step:6});roof(A,24);for(let i=0;i<5;i++)pane(A.L,4+i*6,8+i*6,4,20,.06,3,.8);
  }

  // ---- Argyle Building, 1906 with floors added in 1924. 2596927973822136, 420061467349563. ----
  function argyle(){
    const Q=mass(129.5,NB(129.5),168,NB(168),32,-1),H=42.6,fl=run(7.3,3.82,9);
    for(const [F,n] of [[Q.F,9],[Q.L,7]]){const L=F.len,p=L/n,h=[];for(let i=0;i<n;i++)for(const y of fl)h.push([(i+.5)*p-1.32,(i+.5)*p+1.32,y,y+2.35,2]);
      face(F,'buff',6.2,H,.3,BROWN,h,{reveal:.35,ledges:[H],seed:n*3,scale:2.1});
      // Rusticated piers: raised courses between the windows.
      for(let i=0;i<=n;i++)for(let y=6.8;y<18;y+=.62)F.bar(Math.min(L-.2,Math.max(.2,i*p)),y,.38,p-2.95,.42,.14,((y*10|0)%3)?0x8c6f52:0x7d6248);
      for(const y of [18.1,H-4.4])F.bar(L/2,y,.45,L+.8,.35,.4,0xa38865);F.bar(L/2,H-.1,.6,L+1.2,.7,.8,0x9b815f);
      // Cream band over storefronts.
      F.bar(L/2,5.0,.36,L+.7,2.4,.3,0xcfc4ac);const g=[];for(let i=0;i<n;i++)g.push([i*p+.25,(i+1)*p-.25,.6,3.65,4]);face(F,'painted',0,3.8,.3,[.42,.50,.49],g,{reveal:.25,ledges:[]});F.bar(L/2,3.8,.42,L+.6,.14,.3,0x98a2a4,'metal');}
    const F=Q.F,s=F.len*(5.5/9);F.bar(s,2.5,.5,3.4,4.8,.35,0x33383a);glazing(F,s-1.2,s+1.2,.15,3.6,.72,3,[.75],0x9aa1a3,{kind:'dining'});sign('ARGYLE BLDG',F,s,5.55,.6,4.6,.55,'#4e463a',.05,'Georgia');
    // Curved steel canopy at McGee.
    const c=[129.5,NB(129.5)];for(let i=0;i<9;i++){const a=i/8*Math.PI/2;box(c[0]+4-Math.sin(a)*5.4,3.95,c[1]-4+Math.cos(a)*5.4,1.4,.32,1.9,0x9aa6aa,Math.PI/2-a,'metal');}F.bar(4.5,3.95,1.2,7.5,.32,1.8,0x9aa6aa,'metal');Q.L.bar(Q.L.len-4.5,3.95,1.2,7.5,.32,1.8,0x9aa6aa,'metal');
    for(const g of [Q.B,Q.R])wall(g,'buff',0,g.len,0,H,0,BROWN,{ledges:[],step:5});roof(Q,H-.2);
  }

  // ---- City garage at 11th and Oak, with the gym at street level. 420061467349563, 1063782598181773. ----
  function oakGarage(){
    const Q=mass(168,NB(168),206.5,NB(206.5),46,-1),B=8.6,H=33,F=Q.F,L=F.len,g=L-8.4;
    const h=[];for(const s of [3,11,19])h.push([s,s+5,3.9,7.6]);h.push([22.4,25.6,.1,3.1],[3.2,8.2,.8,3.1],[11.2,16.2,.8,3.1]);
    wall(F,'conc',0,g,0,B,.2,[.93,.80,.62],{holes:h,ledges:[],seed:4,scale:4,reveal:.35});for(const s of [3,11,19]){glazing(F,s,s+5,3.9,7.6,-.1,4,3,0xb7ad86,{kind:'bridge',tint:[.90,.84,.50]});}glazing(F,3.2,8.2,.8,3.1,-.1,4,1,0x4a4d4c,{tint:[.4,.44,.44]});glazing(F,11.2,16.2,.8,3.1,-.1,4,1,0x4a4d4c,{tint:[.4,.44,.44]});glazing(F,22.4,25.6,.1,3.1,-.1,2,[.8],0x7d8486,{kind:'dining'});
    F.bar(L/2-4,.55,.28,g,1.1,.2,0x8d7f6a);F.bar(24,3.4,.7,5.2,.75,1.0,0xe9ebe8);sign('METRO KC FITNESS',F,24,3.42,1.24,4.8,.5,'#1c4a8c',.4);
    const screen=(G,a,b)=>{clad(G,'mesh12',a,b,B,H-1,.1,1.6,1.6);for(let s=a;s<=b+.1;s+=(b-a)/8)G.bar(s,(B+H)/2,.22,.14,H-B,.2,0xa9b0b0,'metal');for(let y=B;y<H;y+=4)G.bar((a+b)/2,y,.2,b-a,.12,.16,0xa9b0b0,'metal');};
    extra.mesh12=M({map:canvas(256,256,(c,s)=>{const r=seeded(9);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=r()*18;c.fillStyle=`rgb(${128+v|0},${140+v|0},${138+v|0})`;c.fillRect(x*32,y*32,32,32);c.fillStyle='rgba(60,72,72,.35)';for(let k=0;k<4;k++)c.fillRect(x*32,y*32+k*8,32,3);}}),roughness:.45,metalness:.45});
    screen(F,0,g);screen(Q.L,0,Q.L.len);wall(Q.L,'conc',0,Q.L.len,0,B,.1,[.93,.80,.62],{ledges:[],step:4});
    // Blue glass stair tower at Oak and the flared roof edge.
    for(const [G,a,b] of [[F,g,L],[Q.R,0,9]]){glazing(G,a,b,1.4,H+.6,.35,7,[...Array(7)].map((_,i)=>(i+1)/8),0x6f8792,{kind:'glass',tint:[.35,.66,.92]});G.bar((a+b)/2,.7,.3,b-a,1.4,.3,0x9c8d76);}
    screen(Q.R,9,Q.R.len);wall(Q.R,'conc',9,Q.R.len,0,B,.1,[.93,.80,.62],{ledges:[],step:4});wall(Q.B,'conc',0,Q.B.len,0,H,0,[.62,.62,.58],{ledges:[],step:6});
    for(let i=0;i<4;i++)F.bar(g/2,H-.8+i*.42,.3+i*.42,g+i*.5,.3,.5+i*.3,0xb4bab9,'metal');roof(Q,H-.4);
  }

  // ---- One-story brick corner at Main with Bank of America and District Tan. 1100109994654389, 1366025097439879. ----
  function bank(){
    const Q=mass(-168.6,SB(-168.6),-144.5,SB(-144.5),16.2,1),F=Q.F,W=Q.L,L=F.len,H=8.4,d=.3,D=0x3b4143,s=x=>-144.5-x; // s along F runs east to west
    const fb=[[1.0,5.2],[6.6,10.8],[13.0,16.2],[17.4,22.6]],wb=[[1.4,6.2],[7.8,12.4]];
    for(const [G,b] of [[F,fb],[W,wb]]){const l=G.len;wall(G,'buff',-d,l+d,0,H,d,[.44,.13,.09],{holes:b.flatMap(([a,c])=>[[a,c,.7,4.3],[a,c,5.0,6.0]]),ledges:[H],seed:l*7});wall(G,'conc',-d-.04,l+d+.04,0,.7,d+.04,[.86,.80,.70],{ledges:[]});
      for(const [a,c] of b){glazing(G,a,c,.7,4.3,d-.24,3,[.72],D,{kind:'shop'});G.bar((a+c)/2,5.5,d-.18,c-a,1.0,.08,0x5b5b57);for(let y=5.1;y<6;y+=.16)G.bar((a+c)/2,y,d-.06,c-a,.07,.1,0x8b8a83,'metal');G.bar((a+c)/2,6.35,d+.08,c-a+.5,.42,.16,0x8c9699);}
      G.bar(l/2,H,d+.1,l+.8,.26,.55,0x6f7a80);G.bar(l/2,4.62,d+.05,l+.6,.2,.14,0xb5a48f);}
    awning(F,17.0,23.2,5.0,3.7,d,1.35,0xb3202b,.34);awning(W,.8,6.6,5.0,3.7,d,1.35,0xb3202b,.34);awning(W,7.4,12.8,5.0,3.7,d,1.35,0xb3202b,.34);
    for(const [G,q,w] of [[F,20.2,5.2],[W,7,5.6]]){G.bar(q,7.25,d+.1,w,.95,.16,0xeeeeea);sign('BANK OF AMERICA',G,q,7.26,d+.2,w-.5,.52,'#1d2c5e',.3);}
    sign('DISTRICT TAN',F,8.7,7.2,d+.06,4.4,.72,'#2f9d8d',.6);
    // Rooftop letters on an open steel frame, facing the corner.
    const x0=-167.5,z0=SB(-167.5)+3,R=front([x0+10.5,z0-.5],[x0-1.2,z0+5.6],1),Lr=R.len;
    for(const [t,y,h,w,c] of [['KANSAS CITY',17.5,1.15,8.8,'#e6483a'],['POWER',15.5,2.3,9.6,'#ff4a3a'],['& LIGHT',13.1,2.3,9.6,'#ff4a3a']])sign(t,R,Lr/2,y,.12,w,h,c,.55);
    for(const y of [9.4,11.8,14.3,16.8,18.2])R.bar(Lr/2,y,-.1,Lr,.09,.09,0x24282a,'metal');for(let q=0;q<=Lr;q+=Lr/8){R.bar(q,13.6,-.15,.09,9.6,.09,0x24282a,'metal');beam(R.at(q,0,-.2),17.6,R.at(q,0,-3.4),8.6,.06,0x24282a);}
    for(let q=0;q<Lr-1;q+=Lr/8)for(const y of [9.4,11.9,14.4])beam(R.at(q,0,-.15),y,R.at(q+Lr/8,0,-.15),y+2.5,.045,0x24282a);
    roof(Q,H-.2,[.36,.36,.36]);
  }

  // ---- Service wall, then the Chambers Building, 25 E. 12th. 3655531924764457, 422026510212140, 1072508317352555. ----
  function chambers(){
    const V=front([-136,SB(-136)],[-144.5,SB(-144.5)],1);wall(V,'conc',0,V.len,0,2.9,.1,[.86,.80,.70],{ledges:[],scale:3});for(let y=3;y<8.6;y+=.42)V.bar(V.len/2,y+.2,.08,V.len,.36,.12,0x74777a);V.bar(V.len/2,8.6,.1,V.len,.2,.4,0x8a8d8f);
    const top=46.5,A=mass(-136,SB(-136),-122.6,SB(-122.6),16,1),T0=mass(-122.6,SB(-122.6),-94.5,SB(-94.5),17,1);
    const store=(F,n)=>{const L=F.len,p=L/n,h=[];for(let i=0;i<n;i++)h.push([i*p+.45,(i+1)*p-.45,.75,3.5],[i*p+.45,(i+1)*p-.45,3.75,5.3]);wall(F,'terra',-.15,L+.15,0,6.9,.15,CREAM,{holes:h,ledges:[6.9],seed:n,scale:3,reveal:.3,step:2});
      for(const [a,b,l,t] of h)glazing(F,a,b,l,t,-.05,l<1?3:3,1,0x9aa0a1,{kind:l<1?'shop':'glass',tint:l<1?[1,1,1]:[.5,.55,.58]});F.bar(L/2,6.6,.35,L+.4,.35,.5,0xd8ceb6);};
    store(A.F,3);roof(A,8.2);wall(A.F,'conc',-.1,A.F.len+.1,6.9,8.3,.1,CREAM,{ledges:[8.3]});
    store(T0.F,6);store(T0.R,4);
    const fl=run(7.9,3.52,11);
    for(const [F,n] of [[T0.F,6],[T0.R,4]]){const L=F.len,p=L/n,h=[];for(let i=0;i<n;i++)for(const y of fl)h.push([(i+.5)*p-1.65,(i+.5)*p+1.65,y,y+2.35,1]);face(F,'terra',6.9,top,.15,WHITE,h,{reveal:.35,ledges:[top],seed:n*5,scale:3});
      for(let i=0;i<=n;i++)F.bar(Math.min(L-.2,Math.max(.2,i*p)),(top+7)/2,.3,.75,top-7,.3,0xe3dfd3);F.bar(L/2,top-.1,.6,L+1.2,.6,.9,0xd8d4c8);F.bar(L/2,top-4,.35,L+.6,.3,.4,0xd8d4c8);}
    // Brick side with paired windows over the skywalk landing.
    const W=T0.L,L=W.len,h=[];for(const y of run(9.6,3.52,10))for(const s of [2.2,6.6,8.3,12.6])h.push([s,s+1.35,y,y+1.9,0]);face(W,'buff',0,top,.05,[.62,.24,.12],h,{reveal:.2,ledges:[],seed:8,s0:0,s1:L});for(const [a,b,l,t] of h)W.bar((a+b)/2,l-.1,.12,1.6,.18,.16,0xd9d2c0);for(const y of run(12.4,3.52,9))W.bar(L/2,y,.1,L,.1,.1,0xd9d2c0);W.bar(L-.35,top/2,.1,.8,top,.2,0xe3dfd3);
    wall(T0.B,'buff',0,T0.B.len,0,top,0,[.62,.24,.12],{ledges:[],step:5});roof(T0,top-.4);
    // F runs from Walnut to Main. The deli holds the corner, the lofts door is two bays west.
    const F=T0.F,p=F.len/6;F.bar(p*1.05,6.0,.42,p*2,.95,.2,0x15181a);sign("PICKLEMAN'S",F,p*1.05,6.02,.55,p*1.7,.68,'#f2f0e4',.45);T0.R.bar(T0.R.len-3,6.0,.42,5.4,.95,.2,0x15181a);sign("PICKLEMAN'S",T0.R,T0.R.len-3,6.02,.55,4.9,.66,'#f2f0e4',.45);
    {const q=F.at(-.2,0,.8);box(q[0],4.6,q[2],.12,1.1,1.6,0x20502c,yaw12);}sign('CHAMBERS LOFTS',F,p*2.5,4.5,.12,p*.72,.36,'#e8efe9',.4);
  }

  // ---- 1201 Walnut, 1991. Granite piers, dark glass lobby at the corner, garage drive at the east end. 368125629434545, 388936613866722, 1114405696647147. ----
  function walnutTower(){
    cull(/^1201 Walnut Building/,()=>true);
    const zf=x=>-122.7+.0575*(x+69.5),Q=mass(-74.8,zf(-74.8),-35.8,zf(-35.8),48.6,1),H=126,B=15.5;
    const u=(F,a,b)=>{};
    const F=Q.F,W=Q.L,L=F.len;
    // Upper shaft. The Walnut corner is a chamfered glass bay from the fourth floor up.
    for(const G of [F,W,Q.B,Q.R]){const l=G.len,c=4.2,a=G===F?0:G===W?c:0,b=G===F?l-c:l;clad(G,'rose',a,b,B,H,.1,3.1,4.05);G.bar((a+b)/2,B,.35,b-a,.8,.6,0x9a8e83);G.bar((a+b)/2,H-.4,.3,b-a,1.2,.5,0x9a8e83);
      for(let s=a;s<=b+.1;s+=(b-a)/Math.round((b-a)/9.3))G.bar(s,(B+H)/2,.25,.9,H-B,.35,0xa79b90);}
    const P=F.at(L-4.2,0,.1),R=W.at(4.2,0,.1),C=front([P[0],P[2]],[R[0],R[2]],1);clad(C,'jade',0,C.len,11.4,H,0,1.5,4.05,[.62,.74,.95]);C.bar(C.len/2,11.4,.1,C.len,1.4,.4,0xa79b90);for(const q of [0,C.len])C.bar(q,13.5,.12,.7,5,.7,0xa79b90);
    wall(F,'stone',L-7,L-4.1,11.2,B+.3,.4,ROSE,{ledges:[],step:3});wall(W,'stone',4.1,9.2,11.2,B+.3,.4,ROSE,{ledges:[],step:3});
    // Setback crown.
    const c0=Q.F.at(L/2,0,-24);box(c0[0],H+3.4,c0[2],28,7,36,0xa79b90,yaw12);box(c0[0],H+8,c0[2],18,3,24,0x8d8379,yaw12);
    // Street level along 12th: broad granite piers with dark glass between, drive opening at the east end.
    const s=x=>(-35.8-x)*1.0015,open=s(-47.8),n=4,a0=open+1,a1=L-6.6,p=(a1-a0)/n;
    const holes=[[1.4,open-.6,.05,4.9]];for(let i=0;i<n;i++)holes.push([a0+i*p+.7,a0+(i+1)*p-.7,1.0,13.2]);wall(F,'stone',0,a1+.5,0,B,.4,ROSE,{holes,ledges:[],seed:12,scale:3,reveal:.8,step:2});
    for(let i=0;i<n;i++)glazing(F,a0+i*p+.7,a0+(i+1)*p-.7,1.0,13.2,-.3,4,[.25,.5,.75],0x1b1e20,{kind:'glass',tint:[.22,.27,.32],bar:.08});
    for(let i=0;i<=n;i++){const q=i<n?a0+i*p:a1;F.bar(q,B/2,.75,1.25,B,.8,0x8e8177);F.bar(q,1.7,.8,1.45,3.4,.95,0x6a5349);}
    F.bar(open/2,1.6,.1,1.0,.1,.1,0x111111);quad('conc',[F.at(1.4,.07,-6),F.at(open-.6,.07,-6),F.at(open-.6,4.9,-6),F.at(1.4,4.9,-6)],[F.n[0],0,F.n[1]],[[0,0],[2,0],[2,1],[0,1]],four([.16,.13,.11]));quad('conc',[F.at(1.4,4.9,.4),F.at(open-.6,4.9,.4),F.at(open-.6,4.9,-6),F.at(1.4,4.9,-6)],[0,-1,0],[[0,0],[2,0],[2,1],[0,1]],four([.3,.28,.25]));
    for(const q of [3.6,6.4,9])F.bar(q,4.82,-2.4,1.1,.08,.4,0xffe2ae,'glow');quad('pave',[F.at(1.4,.0672,5.4),F.at(open-.6,.0672,5.4),F.at(open-.6,.0672,-6),F.at(1.4,.0672,-6)],[0,1,0],[[0,0],[3,0],[3,3],[0,3]],four([.62,.61,.58]));
    // Recessed corner lobby behind two black columns.
    const g=front([F.at(a1+.5,0,-4)[0],F.at(a1+.5,0,-4)[2]],[W.at(9,0,-4)[0],W.at(9,0,-4)[2]],1);glazing(g,0,g.len,.1,11.2,0,8,[.2,.45,.7],0x14171a,{kind:'dining',bar:.09});{const k=C.len/2;C.bar(k,6.6,-.5,C.len-.6,1.35,.25,0x101214);sign('ACADEMY BANK',C,k,6.6,-.34,C.len-1.1,.78,'#f0f2f2',.6);}
    for(const [G,q] of [[F,L-5.2],[W,5.2]]){const e=G.at(q,0,-.5);box(e[0],7.2,e[2],.95,8.6,.95,0x15181a,yaw12,'metal');box(e[0],1.7,e[2],1.15,3.4,1.15,0x6a5349,yaw12);}
    for(const [G,q] of [[F,a1+.5],[W,9]]){const u=G.at(q,0,.3),v=G.at(q,0,-4.2),R2=G===F?front([v[0],v[2]],[u[0],u[2]],1):front([u[0],u[2]],[v[0],v[2]],1);wall(R2,'stone',0,R2.len,0,11.3,0,[.40,.35,.31],{ledges:[],step:4});wall(front(G===F?[u[0],u[2]]:[v[0],v[2]],G===F?[v[0],v[2]]:[u[0],u[2]],1),'stone',0,R2.len,0,11.3,0,[.40,.35,.31],{ledges:[],step:4});}
    quad('stone',[F.at(a1,11.2,.4),F.at(L,11.2,.4),W.at(9.6,11.2,.4),F.at(a1,11.2,-9)],[0,-1,0],[[0,0],[2,0],[2,1],[0,1]],four([.4,.36,.33]));
    {const q=C.at(.4,0,.9);box(q[0],1.9,q[2],.5,3.4,1.3,0x15181a,.6);}
    // Walnut side.
    const k=9,w0=9,pw=(W.len-w0)/k,wh=[];for(let i=0;i<k;i++)wh.push([w0+i*pw+.7,w0+(i+1)*pw-.7,1.0,13.2]);wall(W,'stone',w0-.6,W.len,0,B,.4,ROSE,{holes:wh,ledges:[],seed:15,scale:3,reveal:.8,step:3});for(const [a,b] of wh)glazing(W,a,b,1,13.2,-.3,3,[.25,.5,.75],0x1b1e20,{tint:[.22,.27,.32],bar:.08});for(let i=0;i<=k;i++){W.bar(Math.min(W.len-.6,w0+i*pw),B/2,.75,1.2,B,.8,0x8e8177);W.bar(Math.min(W.len-.6,w0+i*pw),1.7,.8,1.4,3.4,.95,0x6a5349);}
    for(const G of [Q.B,Q.R])wall(G,'stone',0,G.len,0,B,.05,ROSE,{ledges:[],step:5});roof(Q,H-.6);
  }

  // ---- Bonfils Building, 1925, on 12th. Cream arches over a dark storefront. 735163922162423, 917896779808070. ----
  function bonfils(){
    cull(/^Bonfils Building/,(x,y,z)=>z<-113&&y<11.9);
    const F=front([1.0,-118.6],[-34.8,-120.6],1),L=F.len,n=8,e=2.2,p=(L-2*e)/n,d=.35,H=12,seg=10,r=p/2-.62,cy=8.55;
    const h=[];for(let i=0;i<n;i++)h.push([e+i*p+.12,e+(i+1)*p-.12,.95,4.45],[e+(i+.5)*p-r,e+(i+.5)*p+r,6.5,cy+r]);
    wall(F,'terra',-.2,L+.2,0,H,d,CREAM,{holes:h,ledges:[5.4,11.2],seed:31,scale:2.6,reveal:.5,step:2});
    for(let i=0;i<n;i++){const a=e+i*p,m=a+p/2;glazing(F,a+.12,a+p-.12,.95,4.45,d-.35,3,[.72],0x1d2123,{kind:'shop'});pane(F,m-r,m+r,6.5,cy+r,d-.46,1);
      for(let k=0;k<seg;k++){const t=k/seg*Math.PI,u=(k+1)/seg*Math.PI,q=v=>F.at(m-Math.cos(v)*r,cy+Math.sin(v)*r,d);quad('conc',[q(t),q(u),F.at(m-Math.cos(u)*r,cy+r+.01,d),F.at(m-Math.cos(t)*r,cy+r+.01,d)],[F.n[0],0,F.n[1]],four([.3,.3]),four(CREAM));}ring(F,m,cy,r-.02,r+.28,d+.14,0xe4dcc4);
      for(const s of [a,a+p])F.bar(s,7.5,d+.14,.62,2.2,.3,0xd9ccab);F.bar(m,6.38,d+.12,p-1.1,.16,.3,0xd2c5a4);}
    F.bar(L/2,.5,d+.08,L+.5,.95,.3,0x1b1d1e);F.bar(L/2,5.15,d+.4,L+.9,.5,1.0,0xcfc2a0);for(let s=.6;s<L;s+=1.35)F.bar(s,4.86,d+.45,.26,.42,.75,0xc4b592);F.bar(L/2,11.1,d+.25,L+.7,.35,.6,0xd2c5a4);F.bar(L/2,11.95,d+.5,L+1.1,.5,1.1,0xcfc2a0);for(let s=.5;s<L;s+=.9)F.bar(s,11.6,d+.45,.3,.3,.7,0xc4b592);
    for(const s of [.7,L-.7]){F.bar(s,2.9,d+.1,1.5,3.3,.3,0xd9ccab);F.bar(s,.8,d+.16,1.6,1.6,.4,0x141617);}
    side(F,'conc',L,0,H,d,-20,CREAM,1);
    F.bar(e+p*1.1,4.62,d+.1,p*1.9,.6,.14,0xf3f3ef);sign('SIMMONS BANK',F,e+p*1.1,4.63,d+.2,p*1.6,.42,'#b3202c',.4);
    quad('conc',[F.at(0,H,.2),F.at(L,H,.2),F.at(L,H,-36),F.at(0,H,-34)],[0,1,0],[[0,0],[6,0],[6,6],[0,6]],four([.5,.5,.48]));
  }

  // ---- Corner lot at Grand with the MAX bus stop. 744507420985941, 421174963810504, 1230281764609720. ----
  function lot(){
    fence(31,S(31)+5.9,62.4,S(62.4)+5.9,1.75);fence(72,S(72)+5.9,85.5,S(85.5)+5.9,1.75);fence(31,-72.5,31,S(31)+5.9,1.75);
    for(const x of [30.5,49.8]){const z=S(x)+3.3,A=0x9ea5a8,L=5.4;for(const q of [-1,1]){box(x+q*L/2,1.6,z+q*L/2*.053,.42,2.9,.62,0xb4babc,yaw12,'metal');}
      for(const q of [-1,1])quad('glass',[[x-L/2,.7,z+.2-L*.0265],[x+L/2,.7,z+.2+L*.0265],[x+L/2,2.5,z+.2+L*.0265],[x-L/2,2.5,z+.2-L*.0265]],[0,0,q],[[0,0],[1,0],[1,1],[0,1]],four([.8,.95,.95]));box(x,2.72,z+.24,L,.42,.08,0x1f4fa0,yaw12);box(x,3.12,z-.45,L+.9,.12,2.2,A,yaw12,'metal');box(x,.62,z-.1,2.6,.07,.42,0x6d7275,yaw12,'metal');box(x,.45,z+.2,L,.35,.12,A,yaw12,'metal');}
    {const x=42.5,z=S(x)+2.0;box(x,1.35,z,.72,2.3,.22,0xb4babc,Math.PI/2+yaw12,'metal');box(x,3.9,z,.72,2.9,.22,0xc6202c,Math.PI/2+yaw12);for(const q of [1,-1])lettering('12TH AT GRAND',x-q*.13,3.9,z,.62,2.8,q>0?-Math.PI/2:Math.PI/2,{vertical:true,bg:'#c6202c',fg:'#ffffff',font:'Arial',lit:.35});}
    const F=front([62.4,S(40)-.12],[33,S(33)-.12],1);for(let x=34;x<46;x+=3){box(x+1.5,.26,S(x+1.5)-.08,2.94,.2,.14,0xd99a1c,yaw12);}
    // Lot stalls and a pole light.
    for(let x=36;x<84;x+=2.75)for(const z of [-106,-92,-84])quad('mark',[[x,.0668,z],[x+.1,.0668,z],[x+.1,.0668,z+5],[x,.0668,z+5]],[0,1,0],[[0,0],[.02,0],[.02,1],[0,1]],four([.8,.8,.76]));
    for(const [x,z] of [[58,-100],[58,-80]]){box(x,3.4,z,.14,6.6,.14,INK,0,'metal');box(x,6.7,z,1.7,.1,.3,INK,0,'metal');}
  }

  // ---- Brown brick building at McGee, From the Earth. 1151058449398659, 421174963810504. ----
  function dispensary(){
    cull(/^Building 162067761/,()=>true);
    const Q=mass(88.7,-112.3,106.2,-111.3,39.4,1),H=10.6,d=.1,holes=[[9,10.1,6.2,7.2,0],[22,23,3.0,3.7,0],[27,28,3.0,3.7,0]];
    face(Q.L,'buff',0,H,d,[.36,.22,.13],holes,{reveal:.15,ledges:[H],seed:14,scale:2.0});
    const f=Q.F,L=f.len;face(f,'buff',0,H,d,[.36,.22,.13],[[1.2,4.4,.6,3.3,4],[6,9.2,.6,3.3,4],[11.4,14.6,.6,3.3,4],[1.8,3.6,5.4,7.6,0],[6.8,8.6,5.4,7.6,0],[12,13.8,5.4,7.6,0]],{reveal:.25,ledges:[H],seed:15,scale:2.0});
    const r=Q.R,Lr=r.len,h=[];for(let i=0;i<7;i++)h.push([1.5+i*5.4,5.2+i*5.4,.5,3.4,4],[2.1+i*5.4,4.6+i*5.4,5.6,7.9,0]);face(r,'buff',0,H,d,[.36,.22,.13],h,{reveal:.25,ledges:[H],seed:16,scale:2.0});
    for(const [F,l] of [[Q.L,Q.L.len],[f,L],[r,Lr]]){F.bar(l/2,H,d+.08,l+.3,.3,.45,0x5d4530);F.bar(l/2,H-1.1,d+.05,l,.16,.14,0x6b5038);}
    // Painted black wall and sign at the south end, toward the arena.
    const B=Q.B;face(B,'buff',0,H,d,[.30,.19,.12],[],{seed:17});B.bar(B.len/2,2.4,d+.06,B.len,4.2,.1,0x151719);sign('FROM THE EARTH',B,B.len/2,3.4,d+.16,9.5,1.0,'#f4f4f0',.35);r.bar(5,4.2,d+.1,8,1.0,.16,0x151719);sign('FROM THE EARTH',r,5,4.2,d+.22,7,.7,'#f4f4f0',.35);
    roof(Q,H-.2,[.33,.32,.31]);
  }

  // ---- Raised beds at the parking bay and the lawn edge. 2596927973822136, 420061467349563, 1063782598181773. ----
  function lawn(){
    for(const [a,b] of [[131,149],[200.4,205.6]]){const F=front([a,S(a)+2.2],[b,S(b)+2.2],-1),L=F.len;F.bar(L/2,.48,0,L,.55,.3,0x9a978e);F.bar(L/2,.48,-2.9,L,.55,.3,0x9a978e);for(const s of [0,L])F.bar(s,.48,-1.45,.3,.55,3.1,0x9a978e);F.bar(L/2,.4,-1.45,L-.2,.3,2.8,0x4a3a2c);
      const r=seeded(a);for(let i=0;i<L*3;i++){const s=.4+r()*(L-.8),d=-.4-r()*2.2;r()<.45?F.bar(s,.6,d,.2+r()*.2,.14,.2+r()*.16,[0xb3aa9c,0x9b9287,0xc7bfb0][r()*3|0])    :(()=>{const p=F.at(s,.55,d);clump(p[0],.55,p[2],.5+r()*.5,[0xc7a86a,0xa39c5c,0xd2b27a][r()*3|0]);})();}}
    quad('turf',[[124.6,.215,-107.6],[206.4,.215,-103.2],[204.4,.215,-66],[122.4,.215,-70]],[0,1,0],[[0,0],[16,0],[16,8],[0,8]],four([.62,.62,.46]));
    const F=front([150,S(150)+10],[209,S(209)+10],-1);F.bar(F.len/2,.34,0,F.len,.26,.25,0xaaa79d);
  }

  // ---- Skyline past the frontages, simple shapes at listed heights. ----
  function skyline(){
    const tower=(x0,z0,x1,z1,dep,y0,y1,k,bw,fh,t)=>{const Q=mass(x0,z0,x1,z1,dep,-1);for(const F of [Q.F,Q.L,Q.R,Q.B]){clad(F,k,0,F.len,y0,y1,0,bw,fh,t);F.bar(F.len/2,y1,.1,F.len+.3,.8,.5,0xb9b7ad);}roof(Q,y1-.1);return Q;};
    // 1111 Main, 180 m, stepped top.
    tower(-160,-156,-112,-153.5,46,12,150,'jade',3,4.6);tower(-155,-160,-117,-158,38,150,166,'jade',3,4.6);tower(-150,-165,-122,-163.5,28,166,180,'jade',3,4.6,[.9,.95,.95]);
    // Lightwell, 1100 Main, over its modelled base.
    tower(-254,-172,-207,-169.5,38,14,123,'jade',3,4,[.62,.66,.74]);
    // City Hall, 135 m, stepped limestone.
    tower(238.5,-172,313,-168,48,0,22,'slot',4,4.4);tower(252,-178,300,-175.5,38,22,88,'slot',3.4,4.4);tower(257,-181,295,-179,32,88,118,'slot',3.2,4.4);tower(263,-184,289,-182.6,25,118,135,'slot',3,4.4);
    // Block past Locust, closing the view east. 1063782598181773.
    tower(322,-131,356,-129,30,0,24,'slot',3.6,4,[.62,.50,.36]);
    // Block-scale neighbours up Walnut, Grand and McGee.
    tower(128,-176,204,-172,60,0,38,'slot',4,4,[.82,.74,.62]);tower(-34,-172,-3,-170,40,0,46,'rose',3.4,3.9,[.95,.86,.72]);tower(-88+14,-212,-42,-210.4,30,0,58,'rose',3.4,3.9,[.92,.84,.70]);
  }
}
