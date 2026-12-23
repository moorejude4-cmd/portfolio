// Phase 20. Grand Boulevard from 12th to Truman, and 13th from Walnut to Grand.
// Survey grid before geo-frame alignment. Evidence and limits are in PHASE_20.md.
// Called from crossblocks.js with its shared wall, glazing and lettering tools.
import * as T from './vendor/three.module.js';
import {radial} from './hybrid.js';
import {look} from './hours.js';
import {options} from './options.js';
import {seeded} from './district-materials.js';
import {lane,curbW,curbE,yawAt} from './grand-street.js';

const CONC=[.56,.52,.45],TANP=[1.02,.76,.47],NAVY=[.075,.095,.17],DARK=[.235,.24,.235],METAL=[.62,.64,.65],SLATE=[.30,.335,.34],DBRICK=[.47,.37,.37],RED=[1,1,.92],LIME=[.80,.75,.64];
const BLACK=0x1b1e20;
// [x0,z0,x1,z1,side,outer face,height], read by district.js for collision.
export const grandSolids=[
  [-7.7,12.2,-6.0,-12.2,1,.9,5.6],[-17.9,133.2,-18.3,146.9,-1,2.5,10],[-14.6,182.3,-14.6,182.9,1,.5,4],
  [16.6,137.5,14.6,163.5,1,.35,.95],[14.6,163.5,13.4,176.5,1,.35,.95],[13.2,181,11.2,203,1,.35,.95],[21.5,130.5,16.6,137.5,1,.35,.95],
  [12.2,238.4,38,243.2,1,.35,3.4],[12.1,229.3,15.1,229.45,1,2.4,2.7]
];

export function buildGrand(K){
  const {box,quad,front,wall,side,glazing,awning,lettering,cull,beam,extra,canvas,owner,clay,relief}=K;
  const night=look.dusk,yawOf=F=>Math.atan2(F.n[0],F.n[1]),r0=seeded(2020);

  // ---- Materials ----
  const pave=canvas(512,512,(g,s)=>{const r=seeded(61);g.fillStyle='#c9c6bd';g.fillRect(0,0,s,s);
    for(let i=0;i<1700;i++){g.fillStyle=`rgba(${r()<.5?'60,56,50':'240,238,228'},${r()*.075})`;g.fillRect(r()*s,r()*s,1+r()*20,1+r()*20);}
    g.strokeStyle='rgba(58,54,50,.75)';g.lineWidth=2.4;g.strokeRect(0,0,s,s);
    for(let i=0;i<4;i++){g.strokeStyle='rgba(60,56,52,.35)';g.lineWidth=1.2;g.beginPath();let x=r()*s,y=r()*s;g.moveTo(x,y);for(let k=0;k<14;k++){x+=r()*34-12;y+=r()*34-12;g.lineTo(x,y);}g.stroke();}});
  const ribs=canvas(256,64,(g,w,h)=>{for(let i=0;i<8;i++){const x=i*32,b=g.createLinearGradient(x,0,x+32,0);b.addColorStop(0,'#8b8f91');b.addColorStop(.12,'#dfe2e3');b.addColorStop(.5,'#d2d5d6');b.addColorStop(.62,'#7e8385');b.addColorStop(.7,'#b9bdbe');b.addColorStop(1,'#c6cacb');g.fillStyle=b;g.fillRect(x,0,32,h);}});
  // One tile per parking bay and level: dark deck, ceiling lamp, cars behind the rail.
  const deck=canvas(1024,256,(g,W,H)=>{const r=seeded(93);
    for(let i=0;i<4;i++){const x=i*256,b=g.createLinearGradient(0,0,0,H);b.addColorStop(0,'#57524a');b.addColorStop(.2,'#3a3631');b.addColorStop(.6,'#23211f');b.addColorStop(1,'#2d2a27');g.fillStyle=b;g.fillRect(x,0,256,H);
      g.fillStyle='#48433c';g.fillRect(x+30+r()*160,30,22,226);
      if(i!==2){const q=x+40+r()*120;g.fillStyle='#ffe9b8';g.fillRect(q,34,62,6);const a=g.createRadialGradient(q+31,38,3,q+31,38,95);a.addColorStop(0,'rgba(255,214,140,.55)');a.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=a;g.fillRect(x,0,256,150);}
      for(let k=0;k<2;k++){if(r()<.3)continue;const q=x+12+k*122,c=['#6d7275','#8f9396','#4a2b2a','#2c3a4c','#a9acab'][r()*5|0];g.fillStyle=c;g.fillRect(q,168,104,48);g.fillRect(q+16,140,72,34);g.fillStyle='#171a1c';g.fillRect(q+22,146,60,22);g.fillRect(q+6,212,22,18);g.fillRect(q+76,212,22,18);}}});
  const decal=canvas(1280,256,(g,W,H)=>{g.clearRect(0,0,W,H);g.fillStyle=g.strokeStyle='#efeee8';
    // 0 bicycle
    g.lineWidth=13;for(const x of [62,194]){g.beginPath();g.arc(x,158,44,0,7);g.stroke();}g.lineWidth=11;g.beginPath();g.moveTo(62,158);g.lineTo(100,92);g.lineTo(166,92);g.lineTo(194,158);g.moveTo(100,92);g.lineTo(128,158);g.lineTo(166,92);g.moveTo(62,158);g.lineTo(128,158);g.moveTo(84,78);g.lineTo(118,78);g.moveTo(166,92);g.lineTo(158,62);g.lineTo(188,62);g.stroke();
    // 1 ahead, 2 left, 3 right
    const tri=(a,b,c)=>{g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...c);g.fill();};
    g.fillRect(370,96,28,150);tri([334,106],[434,106],[384,8]);
    g.lineWidth=28;g.beginPath();g.moveTo(690,248);g.lineTo(690,130);g.quadraticCurveTo(690,86,640,86);g.lineTo(600,86);g.stroke();tri([610,34],[610,138],[526,86]);
    g.beginPath();g.moveTo(846,248);g.lineTo(846,130);g.quadraticCurveTo(846,86,896,86);g.lineTo(936,86);g.stroke();tri([926,34],[926,138],[1010,86]);
    g.font='700 132px Arial';g.textAlign='center';g.fillText('EXIT',1152,176,236);});
  decal.wrapS=decal.wrapT=T.ClampToEdgeWrapping;
  const S=(o)=>new T.MeshStandardMaterial(o);
  extra.pave=S({map:pave,roughness:.92,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});extra.pave.userData.finish='concrete';extra.pave.userData.ground=true;
  extra.mark=S({roughness:.8,polygonOffset:true,polygonOffsetFactor:-11,polygonOffsetUnits:-11});extra.mark.userData.paint=true;extra.mark.userData.ground=true;
  extra.decal=S({map:decal,alphaTest:.5,roughness:.8,polygonOffset:true,polygonOffsetFactor:-12,polygonOffsetUnits:-12});extra.decal.userData.ground=true;
  extra.rib=S({map:ribs,roughness:.46,metalness:.35});
  extra.conc=S({map:pave,roughness:.93});
  extra.deck=S({map:deck,roughness:.95,emissive:0xffffff,emissiveMap:deck,emissiveIntensity:.10+.55*night});
  extra.white=S({roughness:.35,emissive:0xf4f2ea,emissiveIntensity:.05+.5*night});

  const flat=(kind,P,c,uv,y=.0665)=>quad(kind,P.map(([x,z])=>[x,y,z]),[0,1,0],uv||P.map(([x,z])=>[x/4.6,z/4.6]),[c,c,c,c]);
  const steps=(a,b,d)=>{const n=Math.max(1,Math.ceil(Math.abs(b-a)/d));return Array.from({length:n},(_,i)=>[a+(b-a)*i/n,a+(b-a)*(i+1)/n]);};
  const WHITE=[.86,.86,.83],YEL=[.92,.60,.13];
  // A line that follows the curb. A second offset lets it taper.
  function line(u,w,z0,z1,c=WHITE,u1=u,dash=0,gap=0){
    const at=z=>u+(u1-u)*(z-z0)/(z1-z0),runs=dash?Array.from({length:Math.floor((z1-z0+gap)/(dash+gap))},(_,i)=>[z0+i*(dash+gap),z0+i*(dash+gap)+dash]):steps(z0,z1,9);
    for(const [a,b] of runs)flat('mark',[[lane(at(a)-w/2,a),a],[lane(at(a)+w/2,a),a],[lane(at(b)+w/2,b),b],[lane(at(b)-w/2,b),b]],c);
  }
  // Across the road, following the slant of the cross streets.
  const slope=.06,zx=(z,u)=>z+slope*(lane(u,z)-lane(10,z));
  function across(z,h,u0,u1,c=WHITE,kind='mark',y){for(const [a,b] of steps(u0,u1,5))flat(kind,[[lane(a,z),zx(z,a)],[lane(b,z),zx(z,b)],[lane(b,z+h),zx(z+h,b)],[lane(a,z+h),zx(z+h,a)]],c,null,y);}
  function slash(u0,z0,u1,z1,w,c){flat('mark',[[lane(u0,z0),z0],[lane(u1,z1),z1],[lane(u1,z1+w),z1+w],[lane(u0,z0+w),z0+w]],c);}
  function stamp(i,u,z,w,l,flip=false){
    const f=flip?-1:1,x=lane(u,z),ux=Math.sin(yawAt(z)),uz=Math.cos(yawAt(z)),P=(a,b)=>[x+f*(a*uz+b*ux),z+f*(-a*ux+b*uz)];
    flat('decal',[P(-w/2,l/2),P(w/2,l/2),P(w/2,-l/2),P(-w/2,-l/2)],[1,1,1],[[i/5+.002,0],[(i+1)/5-.002,0],[(i+1)/5-.002,1],[i/5+.002,1]]);
  }

  // Individual letters on a wall: no board behind them.
  function letters(t,F,s,y,d,w,h,fg,lit=.3,font='Arial'){
    const map=canvas(2048,Math.max(64,Math.round(2048*h/w)),(g,W,H)=>{g.clearRect(0,0,W,H);g.font=`700 ${H*.94|0}px ${font}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;g.fillText(t,W/2,H*.54,W-16);});
    const m=S({map,alphaTest:.45,roughness:.45,emissive:0xffffff,emissiveMap:map,emissiveIntensity:lit+night*.9});radial(m,'fixture');
    const p=F.at(s,0,d),o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(p[0],y,p[2]);o.rotation.y=yawOf(F);o.name='Cross blocks • '+t;owner.add(o);
  }

  // ---- Street markings. 474104443824335, 2793283720984374, 207954181141556, 884556215457927. ----
  function markings(){
    const runs=[[-128,9.6],[33.2,162.6],[182.6,253.6]];
    for(const [a,b] of runs){
      line(2.35,.1,a+4,b-2);line(4.3,.13,a,b);line(5.12,.13,a,b);line(15.72,.13,a,b);line(16.55,.13,a,b);
      for(let z=a+3;z<b-3;z+=7.4){slash(4.36,z+1.5,5.06,z,.13,WHITE);slash(15.78,z,16.49,z+1.5,.13,WHITE);}
      for(let z=a+16;z<b-10;z+=42){stamp(0,3.35,z,1.5,1.35,true);stamp(1,3.35,z+3.1,.95,1.9,true);stamp(0,17.35,z,1.5,1.35);stamp(1,17.35,z-3.1,.95,1.9);}
    }
    line(18.2,.1,36,104);line(18.2,.1,-104,-20);
    const pair=(u,a,b,v=u)=>{line(u-.13,.1,a,b,YEL,v-.13);line(u+.13,.1,a,b,YEL,v+.13);};
    // Painted medians with double yellow edges, closed ends and sparse diagonals.
    for(const [a,b] of [[-124,-50],[-14,8.8],[70,161.6],[221,252.6]]){
      pair(8.5,a,b);pair(12.15,a,b);for(const z of [a,b-.1])across(z,.1,8.4,12.25,YEL);
      for(let z=a+5;z<b-4;z+=7.6)slash(8.63,z,12.02,z+1.5,.13,YEL);
    }
    // Turn pockets: the double line stays west, a white line bounds the pocket.
    for(const [a,b,t] of [[-41,-22,-1],[42,60,1],[183.4,212,1]]){pair(8.5,a,b);line(12.15,.11,a,b);stamp(2,10.35,(a+b)/2,1.7,3.2);if(b-a>22)stamp(2,10.35,a+6,1.7,3.2);}
    for(const [a,b] of [[-50,-41],[-22,-14],[33.2,42],[60,70],[212,221]])pair(8.5,a,b);
    // Stop bars.
    across(10.0,.42,.3,8.3);across(33.4,.42,12.4,19.6);across(161.9,.42,.3,8.3);across(182.6,.42,12.4,19.6);across(253.6,.42,.3,8.3);
    // Hatched no-parking zones near the corners, 265741775282576 and 481627873176381.
    for(const [u0,u1,a,b] of [[18.2,19.9,214,230],[.2,2.3,-37,-18],[18.2,19.9,106,126]])for(let z=a;z<b;z+=2.1)slash(u0,z,u1,z+.55,.13,WHITE);
    // Mid-block crossing at the arena entrance, from the city map. Yield teeth before it in 884556215457927.
    for(let u=.5;u<19.6;u+=1.05)flat('mark',[[lane(u,117.4),zx(117.4,u)],[lane(u+.55,117.4),zx(117.4,u+.55)],[lane(u+.55,120.4),zx(120.4,u+.55)],[lane(u,120.4),zx(120.4,u)]],WHITE);
    for(const [a,b,z,d] of [[5.4,8.2,112.6,1],[12.5,15.4,125,-1]])for(let u=a;u<b;u+=.62)flat('mark',[[lane(u,z),z],[lane(u+.42,z),z],[lane(u+.21,z),z+.62*d],[lane(u+.21,z),z+.62*d]],WHITE);
    // Red-brown concrete crossings between white lines, gray jointed centers.
    const brown=[.375,.245,.225],gray=[.60,.595,.57];
    const cross=(z,h,u0=0,u1=20)=>{across(z,h,u0,u1,brown,'pave');across(z-.05,.26,u0,u1);across(z+h-.21,.26,u0,u1);};
    for(const [z,h] of [[11.3,3.3],[27.7,3.4],[163.9,3.4],[177.5,3.4],[255,3.5]])cross(z,h);
    across(14.6,13.1,-2.4,21.4,gray,'pave',.0662);across(167.3,10.2,-1.9,20.2,gray,'pave',.0662);
    // Side street crossings run the other way.
    const leg=(x,z0,z1,w)=>{const q=(a,b)=>[a,b];flat('pave',[q(x,z0),q(x+w,z0+.06*w),q(x+w-.35,z1+.06*w),q(x-.35,z1)],brown);for(const e of [0,w-.26])flat('mark',[q(x+e,z0+.06*e),q(x+e+.26,z0+.06*e),q(x+e-.09,z1+.06*e),q(x+e-.35,z1+.06*e)],WHITE);};
    leg(-8.4,14.7,26.4,3.4);leg(18.7,16.9,28.4,3.4);leg(-16.8,167.8,177.0,3.4);
    // 13th St is one-way west. Lane line, turn and exit arrows from 272410944608725 and 306239994287799.
    const z13=(x,o)=>20.5+.056*(x+5)+o;
    const run=(o,a,b,w,dash,gap)=>{for(let x=a;x<b;x+=dash+gap){const e=Math.min(b,x+dash);flat('mark',[[x,z13(x,o)],[e,z13(e,o)],[e,z13(e,o)+w],[x,z13(x,o)+w]],WHITE);}};
    run(.6,-88,-9.5,.12,3,6);run(-2.6,-88,-54,.15,9,0);
    const lay=(i,x,o,w,l)=>flat('decal',[[x+l/2,z13(x,o)+w/2],[x+l/2,z13(x,o)-w/2],[x-l/2,z13(x,o)-w/2],[x-l/2,z13(x,o)+w/2]],[1,1,1],[[i/5+.002,0],[(i+1)/5-.002,0],[(i+1)/5-.002,1],[i/5+.002,1]]);
    lay(3,-66,-3.9,1.7,3.2);lay(4,-46,-4.4,2.2,1.5);
  }

  // ---- Signals on black masts shared with the tall street lamps. 835704223695903, 349437766602060. ----
  function signals(){
    const head=(x,y,z,yaw,state)=>{box(x,y,z,.38,1.12,.26,0x17191a,yaw,'metal');const s=Math.sin(yaw),c=Math.cos(yaw);
      ['r','a','g'].forEach((k,i)=>{const on=k===state,col=on?{r:0xff3022,g:0x35ff8a}[k]:{r:0x2a0c0a,a:0x2a2008,g:0x08251a}[k];box(x+s*.14,y+.36-i*.36,z+c*.14,.24,.24,.03,col,yaw,on?'lamp'+k:'paint');box(x+s*.21,y+.50-i*.36,z+c*.21,.3,.03,.16,0x17191a,yaw,'metal');});};
    const mast=(x,z,dir,len,facing,text,heads)=>{
      const yaw=yawAt(z),ex=x+dir*len,ez=z+dir*len*slope;beam([x,0,z],6.15,[ex,0,ez],6.45,.15,BLACK);
      const f=facing>0?yaw:yaw+Math.PI;
      for(const t of heads)head(x+dir*len*t,6.28,z+dir*len*t*slope+facing*.16,f,'g');
      const t=.2,sx=x+dir*len*t,sz=z+dir*len*t*slope;
      for(const q of [1,-1])lettering(text,sx,6.62,sz+q*.12,1.9,.42,q>0?yaw:yaw+Math.PI,{bg:'#171a26',fg:'#f2f2ec',font:'Arial',lit:.12});
      // Pedestrian head and one-way plate.
      box(x+dir*.42,2.75,z,.42,.46,.3,0x17191a,yaw,'metal');box(x+dir*.42,2.75,z+facing*.17,.26,.28,.03,0xff6a24,yaw,'lampr');
    };
    mast(20,13.1,-1,11.2,1,'13th St',[.98,.6]);mast(-4.8,30.6,1,9.0,-1,'13th St',[.98,.58]);
    mast(8.7,168.5,-1,9.8,1,'14th St',[.98,.58]);mast(-13.1,180.7,1,8.2,-1,'14th St',[.96]);
    for(const [x,z,d] of [[-7.0,28.4,1],[-6.4,13.2,1]])lettering('ONE WAY',x,3.15,z,.95,.32,Math.PI/2*d,{bg:'#141617',fg:'#f4f4f0',font:'Arial',lit:.1});
  }

  // Blue wayfinding panels, printed on both faces. 187451279905031, 481627873176381.
  function wayfinding(){
    cull(/^HD District street details - (wayfinding b sign|sign pole)$/,(x,y,z)=>x>-16&&x<0&&(z>20&&z<36||z>156&&z<170));
    for(const [z,L] of [[157.8,['\u2190','Crossroads Arts Dist','\u2192','Power & Light Dist','Midland Theatre','Convention District']],[3.4,['\u2190','T-Mobile Center','\u2192','Power & Light Dist','Midland Theatre','Convention District']]]){
      const x=curbW(z)-1.15,y=yawAt(z);box(x,2.1,z,.16,4.2,.16,BLACK,y,'metal');box(x,3.35,z,1.5,2.5,.12,0x1f2c55,y);
      const map=canvas(480,800,(g,W,H)=>{g.fillStyle='#1f2c55';g.fillRect(0,0,W,H);g.fillStyle='#6b5a4c';g.fillRect(0,0,W,70);g.fillStyle='#fff';g.font='700 40px Arial';g.fillText('DOWNTOWN',30,50);g.fillStyle='#8f959c';g.fillRect(0,270,W,12);g.fillStyle='#fff';[160,232,360,470,560,650].forEach((v,i)=>{g.font=`700 ${i%2&&i<2||i>2?46:54}px Arial`;g.fillText(L[i],30,v,W-56);});});
      const m=S({map,roughness:.6,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.05+.12*night});radial(m,'fixture');
      for(const q of [1,-1]){const o=new T.Mesh(new T.PlaneGeometry(1.46,2.44),m);o.position.set(x+Math.sin(y)*.075*q,3.35,z+Math.cos(y)*.075*q);o.rotation.y=y+(q>0?0:Math.PI);o.name='Cross blocks • wayfinding';owner.add(o);}
    }
  }

  // ---- 1201 Walnut garage and Arvest Bank. 2793283720984374, 481627873176381, 306239994287799. ----
  function garage(){
    cull(/^1201 Walnut Parking Garage/,(x,y,z)=>(x>-9.6&&z>-86&&z<13.5||z>8.6&&z<13.5&&x>-71.5)&&y<21.7);
    cull(/^(OSM|Storefront|Window)/,()=>false);
    const E=front([-4.7,-84.9],[-7.75,12.4],-1),L=E.len,H=22,lv=3.12,d=.25,s13=L;
    const bank=L-24.6,bays=17,bw=(bank)/bays,holes=[],tones=[0x2fa9a4,0xc9356f,0xe58a2f,0x8fbf3f,0x3b69b1,0xe7c23a];
    // Upper frame runs the full length. The ground level stops at the bank.
    const col=.62;
    const row=(a,b,n,y0,y1)=>{for(let i=0;i<n;i++){const l=a+(b-a)*i/n+col/2,r=a+(b-a)*(i+1)/n-col/2;holes.push([l,r,y0,y1]);}};
    for(let k=0;k<7;k++){const y=k*lv;row(0,bank,bays,k?y+.42:.12,y+lv-.18);if(k>1)row(bank,L,5,y+.42,y+lv-.18);}
    wall(E,'conc',0,L,0,H-.12,d,CONC,{holes,ledges:[H],seed:5,scale:4.4,reveal:.7});
    const r=seeded(1201);
    holes.forEach(([a,b,l,h],i)=>{
      const v=(r()*4|0)/4,k=l/lv|0,c=.92-.05*k+.1*r(),D=d-.72;
      const south=a>bank,louver=south&&k>1&&k<4||(!south&&a>bank-bw&&k>1&&k<4);
      if(louver){quad('panel',[E.at(a,l,D),E.at(b,l,D),E.at(b,h,D),E.at(a,h,D)],[E.n[0],0,E.n[1]],[[0,0],[1,0],[1,1],[0,1]],Array(4).fill([.27,.30,.32]));
        for(let y=l+.1;y<h;y+=.2)E.bar((a+b)/2,y,d-.2,b-a,.09,.16,0x7d898f,'metal');return;}
      // Deck behind the rail, with the slab above catching light.
      quad('deck',[E.at(a,l,D-3),E.at(b,l,D-3),E.at(b,h,D-3),E.at(a,h,D-3)],[E.n[0],0,E.n[1]],[[v,0],[v+.25,0],[v+.25,1],[v,1]],Array(4).fill([c,c,c]));
      quad('conc',[E.at(a,l,D),E.at(b,l,D),E.at(b,l,D-3),E.at(a,l,D-3)],[0,1,0],[[0,0],[1,0],[1,1],[0,1]],[[.34,.32,.29],[.34,.32,.29],[.13,.12,.11],[.13,.12,.11]]);
      quad('conc',[E.at(a,h,D),E.at(b,h,D),E.at(b,h,D-3),E.at(a,h,D-3)],[0,-1,0],[[0,0],[1,0],[1,1],[0,1]],[[.30,.28,.25],[.30,.28,.25],[.12,.11,.10],[.12,.11,.10]]);
      if(k)for(const y of [.28,.62,.96])E.bar((a+b)/2,l+y,d-.45,b-a,y>.9?.1:.07,.06,0xa8a49a);
      // Narrow colored fins inside some bays.
      if(k&&r()<.34){const q=a+.35+r()*(b-a-.9);E.bar(q,(l+h)/2,d-.5,.62,h-l,.08,tones[r()*6|0]);}
    });
    E.bar(L/2,H-.06,d+.05,L+.4,.34,.9,0x8d877a);
    for(let i=0;i<=bays;i+=2)E.bar(i*bw+(i?0:.3),H+1.3,d-.3,.4,2.7,.4,0x857f73);E.bar(bank/2,H+2.6,d-.3,bank,.34,.4,0x857f73);
    // Lit parking blade and the colored panel wall beside it.
    const P=E.at(bank*.46,0,d+1.1);box(P[0],8.0,P[2],.5,6.6,2.3,0xf1e6c4,E.yaw+Math.PI/2,'glow');
    for(const q of [1,-1]){const x=E.at(bank*.46+q*.27,0,d+1.1);lettering('P',x[0],10.2,x[2],1.7,1.9,E.yaw+(q>0?0:Math.PI),{bg:'#f1e6c4',fg:'#2b5fb0',font:'Arial',lit:.45});}
    for(let i=0;i<5;i++)for(let j=0;j<3;j++)E.bar(bank*.46+1.0+i*1.35,9.6+j*2.7,d+.16,1.28,2.6,.12,tones[(i*2+j*3+(i*j))%6]);
    // Planting bed along the base.
    for(let i=0;i<46;i++){const s=2+i*(bank-26)/46+r();E.bar(s,.42,d+1.1+r()*.7,.9+r()*.5,.5+r()*.45,.8,[0x3f4a2c,0x4d3a30,0x55602f][r()*3|0]);}
    E.bar(bank/2-12,.27,d+2.15,bank-25,.22,.18,0x9b968a);
    // Bank. Tan panels with a red line, corner glass and the navy wall.
    const B=front([-5.55,-12.0],[-6.25,9.0],-1),n=B.len,top=5.5,e=.1;
    wall(B,'panel',0,n,0,top,e,TANP,{holes:[[.9,5.4,.06,3.15],[7.0,14.8,.75,2.55]],ledges:[],seed:3,scale:4.8,reveal:2.4});
    quad('deck',[B.at(.9,.06,-2.3),B.at(5.4,.06,-2.3),B.at(5.4,3.15,-2.3),B.at(.9,3.15,-2.3)],[B.n[0],0,B.n[1]],[[.5,0],[.75,0],[.75,1],[.5,1]],Array(4).fill([.7,.7,.7]));
    glazing(B,7.0,14.8,.75,2.55,e-.25,5,1,0x3a4044,{kind:'dining',tint:[.5,.55,.62]});B.bar(10.9,.4,e+.03,8.4,.66,.05,0x7b6a57);
    B.bar(n/2,top+.12,e+.12,n+.3,.3,.7,0xe9e7df);B.bar(n/2,top-.34,e+.05,n,.1,.06,0xff2a35,'neon');
    side(B,'panel',0,0,top,e,-2.6,TANP,-1);
    letters('ARVEST',B,15.2,4.1,e+.1,4.6,1.15,'#20305c',.08);
    // Corner glass box, wrapping onto 13th.
    const G=front([-6.05,9.0],[-6.12,10.5],-1),G2=front([-6.0,12.7],[-6.05,13.6],-1),J=front([-14.4,13.2],[-6.05,13.6],1);
    for(const [F,c] of [[G,1],[G2,1],[J,7]]){glazing(F,0,F.len,.35,3.3,.02,c,1,0x9ba3a5,{kind:'dining',tint:[.42,.5,.58]});glazing(F,0,F.len,3.3,4.55,.02,c,[.5],0xaeb5b6,{tint:[.35,.47,.44]});
      F.bar(F.len/2,.17,.05,F.len+.1,.36,.2,0x8f9698);F.bar(F.len/2,.95,.1,F.len+.1,.07,.1,0xb9bec0,'metal');F.bar(F.len/2,4.58,.12,F.len+.2,.1,.35,0xc3c8c9,'metal');
      wall(F,'panel',0,F.len,4.62,top+.35,.02,TANP,{ledges:[],seed:9,scale:4.8});F.bar(F.len/2,top+.47,.14,F.len+.35,.3,.7,0xe9e7df);F.bar(F.len/2,top+.02,.07,F.len,.1,.06,0xff2a35,'neon');}
    // Navy blade wall with the pale sign box.
    const N=front([-5.35,10.5],[-5.42,12.75],-1);wall(N,'panel',0,N.len,0,11.4,0,NAVY,{ledges:[],seed:1,scale:3.2});side(N,'panel',N.len,0,11.4,0,-9,NAVY,1);side(N,'panel',0,0,11.4,0,-9,NAVY,-1);
    N.bar(N.len/2,11.5,-4.4,N.len+.2,.2,9.3,0x232c48);N.bar(N.len/2,11.62,.05,N.len+.24,.1,.1,0xff2a35,'neon');
    for(const [x,z,w,yw,D] of [[-9.0,12.80,6.6,0,1],[-9.0,10.44,6.6,Math.PI,1],[-5.33,11.62,2.2,yawOf(N),0]]){
      const o=new T.MeshStandardMaterial({map:K.canvas(1024,512,(g,W,H)=>{const b=g.createLinearGradient(0,0,W,H);b.addColorStop(0,'#eef0f0');b.addColorStop(1,'#c9cdd0');g.fillStyle=b;g.fillRect(0,0,W,H);if(D){g.textAlign='center';g.fillStyle='#1d2b4e';g.font='700 210px Georgia';g.fillText('ARVEST',W/2,235,W-120);g.fillRect(110,290,W-220,7);g.font='700 150px Georgia';g.fillText('BANK',W/2,440,620);}}),roughness:.4,emissive:0xffffff,emissiveIntensity:.03+.32*night});
      o.emissiveMap=o.map;radial(o,'fixture');const m=new T.Mesh(new T.PlaneGeometry(w,3.0),o);m.position.set(x,8.3,z);m.rotation.y=yw;m.name='Cross blocks • Arvest sign';owner.add(m);
    }
    // 13th St side: open concrete decks, exit bay and block wall.
    const F=front([-70.6,9.1],[-7.9,12.45],1),M=F.len,h2=[],nb=8,w2=M/nb;
    for(let k=0;k<7;k++)for(let i=0;i<nb;i++)h2.push([i*w2+.45,(i+1)*w2-.45,k?k*lv+1.0:.1,(k+1)*lv-.35]);
    wall(F,'conc',0,M,0,H-.12,.3,[.60,.555,.47],{holes:h2,ledges:[H],seed:40,scale:4.4,reveal:.75});
    h2.forEach(([a,b,l,h],i)=>{const v=(i*3%4)/4,k=i/nb|0,c=.95-.05*k,D=-.45,b2=!k&&(i%nb===3||i%nb===4);
      quad(b2?'conc':'deck',[F.at(a,l,D-(b2?1.2:3)),F.at(b,l,D-(b2?1.2:3)),F.at(b,h,D-(b2?1.2:3)),F.at(a,h,D-(b2?1.2:3))],[F.n[0],0,F.n[1]],b2?[[0,0],[5,0],[5,2],[0,2]]:[[v,0],[v+.25,0],[v+.25,1],[v,1]],Array(4).fill(b2?[.25,.235,.21]:[c,c,c]));
      quad('conc',[F.at(a,l,D),F.at(b,l,D),F.at(b,l,D-3),F.at(a,l,D-3)],[0,1,0],[[0,0],[2,0],[2,1],[0,1]],[[.34,.32,.28],[.34,.32,.28],[.12,.11,.10],[.12,.11,.10]]);
      quad('conc',[F.at(a,h,D),F.at(b,h,D),F.at(b,h,D-3),F.at(a,h,D-3)],[0,-1,0],[[0,0],[2,0],[2,1],[0,1]],[[.30,.28,.25],[.30,.28,.25],[.12,.11,.10],[.12,.11,.10]]);
      if(k){F.bar((a+b)/2,l+.55,.12,b-a+.6,.12,.1,0xaaa69b);F.bar((a+b)/2,l+.26,.12,b-a,.05,.05,0x9a968b);F.bar((a+b)/2,h-.24,-1.6,1.5,.07,.18,0xffe0a0,'glow');F.bar((a+b)/2,k*lv+.42,.32,b-a+1,.05,.03,0x77725f);}
    });
    F.bar(M/2,H-.06,.35,M+.4,.34,.9,0x9a9384);
    {const q=F.at(4*w2+.02,0,.33);lettering('EXIT ONLY',q[0],2.15,q[2],.62,.62,yawOf(F),{bg:'#f0eee6',fg:'#b8301f',font:'Arial',lit:.05});}
    for(const i of [2,4]){const q=F.at(i*w2,0,.5);box(q[0],4.9,q[2],.3,.8,.3,0x5b5f55);box(q[0],5.4,q[2],.26,.34,.26,0xffe7b8,0,'glow');}
  }

  // ---- Bonfils Building: pale two-story terra cotta with a blue wall panel on the south end. ----
  function bonfils(){
    cull(/^Bonfils Building/,(x,y,z)=>x>-3.2&&y<11.8);
    const F=front([1.0,-118.6],[-1.0,-84.7],-1),L=F.len,n=7,b=L/n,holes=[];
    for(let i=0;i<n;i++){holes.push([i*b+.7,(i+1)*b-.7,.4,4.3],[i*b+.7,(i+1)*b-.7,6.0,9.6]);}
    wall(F,'stone',0,L,0,12,.2,LIME,{holes,ledges:[5.4,11],seed:22,scale:2.4,reveal:.35});
    for(const [a,z,l,h] of holes)glazing(F,a,z,l,h,-.13,l<1?4:3,l<1?[.74]:[.5],0x3b3c38,{kind:l<1?'dining':'glass',tint:l<1?[1,1,1]:[.7,.72,.7]});
    for(const [y,t,o] of [[5.0,.5,.5],[10.6,.3,.35],[11.8,.6,.95]])F.bar(L/2,y,.2+o/2,L+.3,t,o,0xd8cfb8);
    for(let i=0;i<=n;i++)F.bar(Math.min(L-.3,Math.max(.3,i*b)),7.8,.3,.7,5.2,.3,0xcfc5ad);
    side(F,'stone',L,0,12,.2,-3.6,LIME,1);const Q=F.at(L+.07,0,-1.7);box(Q[0],5.6,Q[2],3.5,9.6,.08,0x27365e,F.yaw+Math.PI/2);
  }

  // ---- KC Live! east side: brick corner, set-back metal hall with the rooftop sign, brick south end. ----
  // 349437766602060, 5768334886540136, 474104443824335, 835704223695903. Current tenants from 2026 listings.
  function live(){
    const X=z=>-7.6-.056*(z-31.8);
    cull(/^HD Building 186583444 - (canopy|soffit|deck|rail|stone|sign.howl|sign.johnny|sign.kclive|sign.mcfadden)$/,(x,y,z)=>x>-15&&z>29||z<33&&x>-50);
    cull(/^Building 186583444$/,(x,y,z)=>x>X(z)-.4&&z>31&&z<112.6);
    const top=11.1,A=front([X(31.8),31.8],[X(46),46],-1),Bm=front([X(46),46],[X(68),68],-1),C=front([X(68),68],[X(112.1),112.1],-1),d=.3;
    // North end. Dark courses between red fields, as in the corner view.
    const nb=[[1.0,4.4],[5.6,9.0],[10.2,13.4]];
    wall(A,'brick',0,A.len,0,top,d,RED,{holes:[...nb.map(([a,b])=>[a,b,.15,3.35]),[10.4,13.0,5.9,9.0]],ledges:[4.3,10.7],seed:300});
    nb.forEach(([a,b],i)=>{glazing(A,a,b,.15,3.35,d-.24,4,[.3,.72],BLACK,{kind:'dining'});if(i)awning(A,a-.3,b+.3,4.35,3.2,d,1.3,0x202224);});
    for(const [a,b] of [[10.4,13.0]])glazing(A,a,b,5.9,9.0,d-.24,3,4,BLACK,{tint:[.6,.63,.64],sill:0xa9694f});
    for(const y of [4.75,6.4,8.1,9.75])A.bar(A.len/2,y,d+.03,A.len,.2,.07,0x3c2f2c);
    // Tilted square wall panel, plain.
    {const q=A.at(6.6,0,d+.1);box(q[0],7.6,q[2],3.3,2.9,.08,0x28304a,A.yaw,'paint');}
    const sgn=(F,t,s,y,h,o,vertical=true)=>{const p=F.at(s,0,d+.75);box(p[0],y,p[2],.24,h+.2,1.15,BLACK,F.yaw+Math.PI/2+Math.PI/2);for(const q of [1,-1]){const x=F.at(s+q*.13,0,d+.75);lettering(t,x[0],y,x[2],1.05,h,F.yaw+(q>0?0:Math.PI)+0,{vertical,font:'Arial',lit:.55,...o});}};
    // Side-facing blades read along the street.
    const blade=(F,t,s,y,h,o)=>{const p=F.at(s,0,d+.85);box(p[0],y,p[2],.22,h+.2,1.2,BLACK,F.yaw);for(const q of [1,-1]){const x=F.at(s+q*.125,0,d+.85);lettering(t,x[0],y,x[2],1.1,h,F.yaw+q*Math.PI/2,{vertical:true,font:'Arial',lit:.6,...o});}F.bar(s,y+h/2-.3,d+.2,.08,.08,.6,BLACK,'metal');};
    blade(A,"JOHNNY'S",9.6,7.6,4.6,{bg:'#26100f',fg:'#ff5a3c'});
    // Corner of 13th and Grand: pale beam, glass, round marquee and tall blue blade.
    const N=front([-70.0,28.32],[-7.55,31.78],-1),Ln=N.len,o0=24.04;
    const hn=[[25.6,29.2,.2,3.7],[29.9,33.4,.2,3.7],[34.0,37.6,.2,3.7],...[-21,-15.8,-10.6,-5.4,-.2,15.4].map(q=>[q,q+2.5,1.1,3.1]),...[-20.4,-14.8].map(q=>[q,q+2.2,5.9,8.4])].map(([a,b,l,h])=>[a+o0,b+o0,l,h]);
    wall(N,'brick',0,Ln,0,top,d,RED,{holes:hn,ledges:[4.3,10.7],seed:340});
    hn.forEach(([a,b,l,h],i)=>glazing(N,a,b,l,h,d-.24,i<3?4:3,i<3?[.33,.66]:[.5],i<3?0xb9b6aa:BLACK,{kind:i<9?'dining':'glass',tint:i<3?[.7,.62,.56]:[.6,.6,.6],sill:i<3?0:0x8d5f4c}));
    for(const y of [4.75,6.4,8.1,9.75])N.bar(o0+31,y,d+.03,15,.2,.07,0x3c2f2c);
    N.bar(o0+31.8,4.08,d+.3,13.4,.46,.9,0xb5afa1);A.bar(1.6,4.08,d+.3,3.6,.46,.9,0xb5afa1);N.bar(o0+25.1,2.0,d+.12,.7,4.0,.4,0xa9a294);{const q=N.at(12.7,0,d+.1);lettering('PBR BIG SKY',q[0],3.72,q[2],4.4,.62,yawOf(N),{bg:'#20130f',fg:'#f3e3c4',font:'Arial',lit:.35});}
    // Service door behind the driveway cut at 13th.
    N.bar(33.7,1.85,d+.02,4.7,3.5,.1,0x3a3d3f,'metal');for(let y=.3;y<3.5;y+=.4)N.bar(33.7,y,d+.08,4.6,.04,.03,0x24272a,'metal');for(const q of [31.2,36.2])N.bar(q,1.85,d+.06,.22,3.6,.2,0x6a625a);N.bar(33.7,3.7,d+.06,5.2,.24,.2,0x6a625a);
    // Wall wash lamps under the cornice.
    for(let q=2;q<20;q+=3.2)N.bar(q,10.3,d+.35,1.2,.08,.14,0xffb964,'glow');
    // Brown louver grilles over the brick. 306239994287799.
    for(const [s,y,w,h] of [[-6.6,7.3,3.6,4.4],[-1.6,6.6,2.7,3.0],[2.2,7.9,3.2,3.2],[6.6,6.4,3.0,3.8],[10.8,7.6,3.0,4.2],[15.4,6.8,3.2,3.4],[20,7.8,3.0,3.8]].map(q=>[q[0]+o0,...q.slice(1)])){
      N.bar(s,y,d+.08,w,h,.1,0x3a281a);for(let q=y-h/2+.08;q<y+h/2;q+=.17)N.bar(s,q,d+.19,w-.1,.075,.11,0x6d4c2c);for(const e of [-1,1])N.bar(s+e*w/2,y,d+.18,.12,h+.1,.2,0x4a3420);}
    N.bar(Ln/2,top+.05,d+.1,Ln+.3,.24,.6,0x8c8579);A.bar(A.len/2,top+.05,d+.1,A.len+.3,.24,.6,0x8c8579);
    {const x=-6.9,z=31.1;for(let i=0;i<11;i++){const a=-2.5+i*.38;box(x+Math.sin(a)*1.0,5.2,z+Math.cos(a)*-1.0,.42,.75,.1,0x16181a,-a+Math.PI,'paint');}
      box(x,5.62,z,1.9,.1,1.9,0xbec3c4,.78,'metal');box(x,4.78,z,1.9,.1,1.9,0xbec3c4,.78,'metal');
      box(x,8.4,z,.8,6.2,.5,0x1f93b8,.78);for(const q of [0,1]){const w=.78+q*Math.PI;lettering('KC LIVE',x+Math.sin(w)*.27,8.5,z+Math.cos(w)*.27,.72,5.6,w,{vertical:true,bg:'#1f93b8',fg:'#10181d',font:'Arial',lit:.4});}}
    // Middle. Ribbed gray hall flush with the walk, dark storefronts under it.
    const m=Bm.len,sf=[[.8,4.8],[6.0,10.0],[11.4,15.4],[16.8,21.2]];
    wall(Bm,'painted',0,m,0,4.3,d,[.13,.135,.14],{holes:sf.map(([a,b])=>[a,b,.12,3.5]),ledges:[4.2],seed:380});
    for(const [a,b] of sf){glazing(Bm,a,b,.12,3.5,d-.22,5,[.74],BLACK,{kind:'dining'});Bm.bar((a+b)/2,3.95,d+.75,b-a+.4,.22,1.6,0x24282a,'metal');}
    const uw=[[2.2,4.6],[5.4,7.8],[14.2,16.6],[17.4,19.8]];
    wall(Bm,'rib',0,m,4.3,11.9,d,METAL,{holes:uw.map(([a,b])=>[a,b,5.4,9.0]),ledges:[],seed:0,scale:1.9});for(const [a,b] of uw)glazing(Bm,a,b,5.4,9.0,d-.23,3,5,0x24282a,{tint:[.55,.62,.66]});
    side(Bm,'rib',0,11,11.9,d,-9,METAL,-1);side(Bm,'rib',m,11,11.9,d,-9,METAL,1);Bm.bar(m/2,11.95,d-.1,m+.2,.2,.6,0x5b6062,'metal');
    // Rooftop letters on an open frame, red and white.
    for(const [t,y,h,w,fg] of [['KANSAS CITY',15.35,1.0,15,'#fff3e6'],['POWER & LIGHT',13.6,1.95,20.5,'#ff4030']]){const n=[...t],q=w/n.length;
      for(const f of [1,-1]){const map=canvas(2048,256,(g,W,H)=>{g.clearRect(0,0,W,H);g.font='700 236px Arial';g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;n.forEach((c,i)=>g.fillText(c,W*(i+.5)/n.length,H/2+8,W/n.length));});
        const mt=new T.MeshStandardMaterial({map,alphaTest:.45,roughness:.5,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.5+1.1*night});radial(mt,'fixture');
        const p=Bm.at(m/2,0,-.6+f*.05),o=new T.Mesh(new T.PlaneGeometry(w,h),mt);o.position.set(p[0],y,p[2]);o.rotation.y=yawOf(Bm)+(f>0?0:Math.PI);o.name='Cross blocks • rooftop '+t;owner.add(o);}}
    for(const y of [12.5,14.7,16.0])Bm.bar(m/2,y,-.62,21,y<15?.09:.06,.06,0x33383a,'metal');for(const y of [12.47,14.75])Bm.bar(m/2,y,-.5,20.8,.07,.05,0xff3a28,'neon');for(let s=m/2-10.4;s<m/2+10.5;s+=3.46){Bm.bar(s,14,-.65,.09,4.1,.09,0x33383a,'metal');beam(Bm.at(s,0,-.7),15.8,Bm.at(s,0,-3.2),12,.07,0x33383a);}
    {const q=Bm.at(8,0,d+1.58);lettering('PIZZA BAR',q[0],4.3,q[2],4.2,.62,yawOf(Bm),{bg:'#1a1c1e',fg:'#ffd9a0',font:'Arial',lit:.45});}{const q=C.at(10.2,0,d+1.67);lettering('SHARK BAR',q[0],4.42,q[2],4.2,.62,yawOf(C),{bg:'#13232c',fg:'#57d0e6',font:'Arial',lit:.5});}
    // South end. Black sloped awnings upstairs, storefronts below.
    const c=C.len,sb=[[1,5],[8.2,12.2],[15.2,19.2],[21.4,25.4],[28.6,32.6],[35.0,39.0]],hi=i=>i>1;
    wall(C,'brick',0,c,0,top,d,DBRICK,{holes:[...sb.map(([a,b])=>[a,b,.12,3.6]),...sb.map(([a,b],i)=>hi(i)?[a+.2,b-.2,4.9,8.0]:[a+.4,b-.4,6.0,8.6])],ledges:[4.4,10.7],seed:420});
    sb.forEach(([a,b],i)=>{const shut=i>3;glazing(C,a,b,.12,3.6,d-.22,4,[.74],BLACK,shut?{tint:[.32,.33,.34]}:{kind:'dining'});C.bar((a+b)/2,4.02,d+.8,b-a+.5,.2,1.7,0x24282a,'metal');if(!hi(i)){glazing(C,a+.4,b-.4,6.0,8.6,d-.22,3,3,BLACK,{tint:[.42,.45,.47],sill:0x5a4c4a});return;}
      // Upstairs deck with a rail under big black sloped awnings.
      glazing(C,a+.2,b-.2,4.9,8.0,d-.22,3,[.7],BLACK,{tint:[.42,.45,.47]});awning(C,a-.5,b+.5,10.2,7.7,d,2.1,0x191b1c,.05);C.bar((a+b)/2,4.72,d+1.0,b-a+1.6,.16,2.0,0x2b2e30,'metal');for(let s=a-.7;s<b+.75;s+=.45)C.bar(s,5.3,d+1.95,.03,1.0,.03,0x1b1e20,'metal');for(const y of [5.05,5.82])C.bar((a+b)/2,y,d+1.95,b-a+1.6,.06,.06,0x1b1e20,'metal');
      for(const s of [a,b])C.bar(s,10.05,d+.5,.05,.05,1.0,0x2a2d2f,'metal');C.bar((a+b)/2,10.0,d+.98,.22,.12,.2,0xffe7bd,'glow');});
    blade(C,"MCFADDEN'S",13.7,7.4,4.9,{bg:'#0f2a1c',fg:'#f0e3b0'});
    C.bar(c/2,top+.05,d+.1,c+.3,.24,.6,0x7f776c);side(C,'brick',c,0,top,d,-12,DBRICK,1);
    // South end wall toward the court entrance.
    {const e=C.at(c,0,d),w=C.at(c,0,-11.7),Z=front([w[0],w[2]],[e[0],e[2]],1),z=Z.len;for(const [a,b] of [[1.4,4.6],[6.6,10.4]]){glazing(Z,a,b,.15,3.5,.05,4,[.72],BLACK,{kind:'dining'});Z.bar((a+b)/2,3.95,.8,b-a+.5,.2,1.6,0x24282a,'metal');Z.bar((a+b)/2,7.1,.06,b-a,2.9,.1,0x1d1f20);glazing(Z,a+.1,b-.1,5.8,8.4,.13,3,2,BLACK,{tint:[.42,.45,.47]});awning(Z,a-.1,b+.1,9.4,7.6,.1,1.4,0x191b1c);}for(const y of [4.75,9.8])Z.bar(z/2,y,.04,z,.2,.08,0x3a2c2a);}
    {const q=C.at(37.0,0,d+1.67);lettering('KC LIVE!',q[0],4.42,q[2],3.8,.62,yawOf(C),{bg:'#17191b',fg:'#f3f3ee',font:'Arial',lit:.45});}
  }

  // ---- No Other Pub corner: black steel and glass box under the video board. ----
  function pub(){
    cull(/^HD Building 1084359213 - (canopy|soffit|rod|stone)$/,(x,y,z)=>x>-22&&z>122);
    const F=front([-17.8,132.9],[-18.2,147.1],-1),L=F.len,D=2.35;
    const grid=(G,n,len)=>{for(const [l,h,k] of [[.2,3.7,'dining'],[4.6,7.2,'glass'],[7.35,10.2,'glass']]){glazing(G,0,len,l,h,D,n,[k==='dining'?.72:.5],0x15181a,{kind:k,bar:.09,tint:k==='dining'?[1,1,1]:[.40,.46,.50]});}G.bar(len/2,4.15,D+.05,len+.1,.85,.24,0x15181a,'metal');G.bar(len/2,10.45,D+.05,len+.2,.42,.3,0x15181a,'metal');for(let i=0;i<=n/3;i++)G.bar(Math.min(len,i*len/(n/3)),5.2,D+.06,.26,10.4,.24,0x15181a,'metal');};
    grid(F,9,L);
    for(const [s,q] of [[0,-1],[L,1]]){const a=F.at(s,0,D),b=F.at(s,0,-3.5),H=q<0?front([b[0],b[2]],[a[0],a[2]],-1):front([a[0],a[2]],[b[0],b[2]],-1),k=H.len;
      for(const [l,h] of [[.2,3.7],[4.6,7.2],[7.35,10.2]])glazing(H,0,k,l,h,0,4,[.5],0x15181a,{kind:l<1?'dining':'glass',bar:.09,tint:l<1?[1,1,1]:[.40,.46,.50]});H.bar(k/2,4.15,.05,k,.85,.24,0x15181a,'metal');H.bar(k/2,10.45,.05,k,.42,.3,0x15181a,'metal');
      wall(H,'white',0,k,10.7,18.2,0,[.62,.66,.67],{ledges:[],seed:1});for(let i=0;i<=4;i++)H.bar(k*i/4,14.4,.05,.14,7.6,.12,0x15181a,'metal');for(const y of [10.7,14.4,18.2])H.bar(k/2,y,.05,k,.16,.12,0x15181a,'metal');}
    quad('conc',[F.at(0,18.25,D),F.at(L,18.25,D),F.at(L,18.25,-3.5),F.at(0,18.25,-3.5)],[0,1,0],[[0,0],[3,0],[3,1],[0,1]],Array(4).fill([.3,.3,.3]));
    // Video board. Abstract picture, no advertiser.
    const map=canvas(1024,576,(g,W,H)=>{const r=seeded(808),b=g.createLinearGradient(0,0,W,H);b.addColorStop(0,'#1a2f78');b.addColorStop(.45,'#7a2f8f');b.addColorStop(1,'#f0654a');g.fillStyle=b;g.fillRect(0,0,W,H);
      for(let i=0;i<34;i++){g.fillStyle=`rgba(255,${190+r()*60|0},${120+r()*120|0},${.05+r()*.13})`;g.beginPath();g.arc(r()*W,H*(.2+r()*.9),30+r()*150,0,7);g.fill();}
      g.fillStyle='rgba(12,14,34,.75)';for(let x=0;x<W;x+=26){const h=60+90*Math.abs(Math.sin(x*.021))+r()*46;g.fillRect(x,H-h,22,h);}
      g.fillStyle='#ffffff';g.textAlign='center';g.font='700 118px Arial';g.fillText('DOWNTOWN KC',W/2,250,W-120);});
    const mt=new T.MeshStandardMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.8+.35*night,roughness:.5});radial(mt,'fixture');
    const p=F.at(L/2,0,D+.32),o=new T.Mesh(new T.PlaneGeometry(L-.3,7.4),mt);o.position.set(p[0],14.5,p[2]);o.rotation.y=yawOf(F);o.name='Cross blocks • video board';owner.add(o);
    F.bar(L/2,14.5,D+.12,L+.1,7.8,.3,0x141618);
    letters('NO OTHER PUB',F,L/2,4.16,D+.22,7.2,.78,'#f4f5f3',.5);
    // Brick corner toward 14th, with the large grid window and dark pub base.
    const C=front([-14.8,147.3],[-15.55,162.0],-1),M=C.len,d=.35;
    wall(C,'brick',0,M,0,9.4,d,RED,{holes:[[8.4,13.2,5.0,8.4],[1.6,5.6,.9,3.4],[7.4,12.4,.6,3.5]],ledges:[4.3],seed:470});
    glazing(C,8.4,13.2,5.0,8.4,d-.24,5,4,0x24282a,{tint:[.7,.74,.75],sill:0xa9694f});glazing(C,1.6,5.6,.9,3.4,d-.24,5,[.72],0x24282a,{kind:'dining'});glazing(C,7.4,12.4,.6,3.5,d-.24,6,[.72],0x3a1d1b,{kind:'dining'});
    C.bar(9.9,3.95,d+.2,6.2,.6,.5,0x4d2320);C.bar(9.9,4.35,d+.3,6.5,.12,.7,0x7a3a35);
    wall(C,'panel',0,M,9.4,11.2,d-.1,[.62,.64,.62],{ledges:[],seed:4,scale:3.6});C.bar(M/2,11.25,d,M+.3,.2,.6,0x8c9190,'metal');
    side(C,'brick',0,0,11.2,d,-3.3,RED,-1);side(C,'brick',M,0,11.2,d,-.6,RED,1);
    // Short angled return beside the court entrance.
    const A=front([-19.2,124.4],[-14.4,127.4],-1);wall(A,'brick',0,A.len,0,9.6,.25,DBRICK,{holes:[[1.2,4.4,.15,3.4]],ledges:[9],seed:490});glazing(A,1.2,4.4,.15,3.4,0,4,[.74],BLACK,{kind:'dining'});
    const A2=front([-14.4,127.4],[-17.4,133.0],-1);wall(A2,'brick',0,A2.len,0,9.6,.25,DBRICK,{holes:[[1.4,4.8,.15,3.4]],ledges:[9],seed:500});glazing(A2,1.4,4.8,.15,3.4,0,4,[.74],BLACK,{kind:'dining'});
  }

  // ---- Rally House and the ribbed metal wall. 207954181141556, 265741775282576, 187451279905031. ----
  function rally(){
    const F=front([-17.0,183.4],[-19.25,219.4],-1),L=F.len,d=.55,g=11.6;
    // Glass corner in a black frame, taller than the metal wall.
    for(const [l,h,k,t] of [[.25,3.6,'shop',[1,1,1]],[3.9,7.1,'shop',[.9,.9,.9]]])glazing(F,0,g,l,h,d,8,[.5],0x14171a,{kind:k,bar:.08,tint:t});
    const lid=(G,s0,s1,o)=>{for(const [a,b] of steps(s0,s1,2.9)){const c=[.70,.73,.73];quad('white',[G.at(a+.1,7.6,o),G.at(b-.1,7.6,o),G.at(b-.1,10.6,o),G.at(a+.1,10.6,o)],[G.n[0],0,G.n[1]],[[0,0],[1,0],[1,1],[0,1]],[c,c,c,c]);G.bar(a,5.4,o+.05,.2,10.8,.22,0x14171a,'metal');}G.bar(s1,5.4,o+.05,.2,10.8,.22,0x14171a,'metal');for(const y of [3.75,7.35,10.75])G.bar((s0+s1)/2,y,o+.05,s1-s0+.2,.28,.24,0x14171a,'metal');};
    lid(F,0,g,d);
    const N=front([-28.6,183.0],[-16.45,183.75],-1);
    for(const [a,b] of steps(0,N.len,2.9)){const c=[.70,.73,.73];quad('white',[N.at(a+.1,9.1,.5),N.at(b-.1,9.1,.5),N.at(b-.1,10.6,.5),N.at(a+.1,10.6,.5)],[N.n[0],0,N.n[1]],[[0,0],[1,0],[1,1],[0,1]],[c,c,c,c]);N.bar(b,9.8,.55,.2,2.0,.22,0x14171a,'metal');}
    for(const y of [8.95,10.75])N.bar(N.len/2,y,.55,N.len+.2,.26,.24,0x14171a,'metal');
    {const q=F.at(g,7.2,d),w=F.at(g,7.2,-8);quad('white',[[q[0],7.5,q[2]],[w[0],7.5,w[2]],[w[0],10.7,w[2]],[q[0],10.7,q[2]]],[F.u[0],0,F.u[1]],[[0,0],[1,0],[1,1],[0,1]],Array(4).fill([.6,.63,.64]));}
    quad('conc',[F.at(0,10.8,d),F.at(g,10.8,d),F.at(g,10.8,-11),F.at(0,10.8,-11)],[0,1,0],[[0,0],[3,0],[3,3],[0,3]],Array(4).fill([.35,.36,.36]));
    // Brick base with tall windows, ribbed slate metal above, blank wall and doors to the south.
    const w=[[12.6,14.8],[15.8,18.0],[19.0,21.2],[22.2,24.4]],e=25.4;
    wall(F,'brick',g+.2,e,0,3.7,.45,[1,.86,.74],{holes:w.map(([a,b])=>[a,b,.35,3.25]),ledges:[],seed:520});for(const [a,b] of w)glazing(F,a,b,.35,3.25,.2,3,[.72],0x14171a,{kind:'shop'});
    wall(F,'rib',g+.2,e,3.7,8.6,.5,SLATE,{holes:w.map(([a,b])=>[a+.1,b-.1,5.3,6.9]),ledges:[],scale:1.7});for(const [a,b] of w)glazing(F,a+.1,b-.1,5.3,6.9,.26,3,1,0x14171a,{tint:[.45,.5,.52]});
    wall(F,'rib',e,L,0,8.6,.5,SLATE,{holes:[[27.0,29.4,.05,2.9],[31.4,33.2,.05,2.7]],ledges:[],scale:1.7});F.bar(28.2,1.47,.28,2.4,2.85,.06,0x7d8587,'metal');F.bar(28.2,1.47,.32,.04,2.85,.03,0x4a5052,'metal');F.bar(32.3,1.37,.2,1.8,2.65,.06,0x15181a);
    F.bar((g+L)/2,8.68,.45,L-g+.1,.18,.7,0x596164,'metal');
    F.bar(18.4,4.35,1.05,13.6,.12,1.1,0x727b7d,'metal');for(let s=11.9;s<25.3;s+=.9)F.bar(s,4.9,1.55,.05,1.0,.05,0x8d9698,'metal');for(const y of [4.65,4.95,5.4])F.bar(18.6,y,1.55,13.3,.05,.05,0x8d9698,'metal');
    for(const [a,b] of w){awning(F,a-.15,b+.15,8.1,6.5,.5,.8,0x121415,.05);F.bar(a-.45,2.6,.7,.16,.4,.16,0xffdca0,'glow');}
    letters('RALLY HOUSE',F,15.6,8.95,1.0,7.4,1.45,'#ff2c22',.9);for(const y of [8.35,9.5])F.bar(15.6,y,.85,7.4,.06,.2,0x3a3f41,'metal');
    for(const q of [1,-1]){const x=F.at(12.0+q*.13,0,d+.9);lettering('RALLY',x[0],5.4,x[2],1.0,4.2,F.yaw+q*Math.PI/2,{vertical:true,bg:'#3a100e',fg:'#ff7a4a',font:'Arial',lit:.9});}{const x=F.at(12.0,0,d+.9);box(x[0],5.4,x[2],.22,4.4,1.15,0xb9281f,F.yaw);}
    // Corner mast with a concrete foot, open lattice head and green light strips.
    const px=-14.6,pz=182.6;box(px,1.4,pz,.75,2.8,.75,0xa9a8a2);box(px,6.6,pz,.62,7.8,.62,0x3a4668);for(const [a,b] of [[.33,0],[-.33,0],[0,.33],[0,-.33]])box(px+a,6.8,pz+b,a?.03:.12,6.6,a?.12:.03,0x55ff7a,0,'lampg');
    for(const [a,b] of [[-.3,-.3],[.3,-.3],[.3,.3],[-.3,.3]])box(px+a,12.4,pz+b,.07,4.2,.07,0xb9bec0,0,'metal');for(let y=10.6;y<14.6;y+=.55)box(px,y,pz,.62,.05,.62,0xb0b5b7,(y*10|0)%2*.78,'metal');for(let i=0;i<4;i++)box(px+.35,11+i*.8,pz,.34,.45,.4,0x2a2d30,0,'metal');
    // Two Light base on Grand: coursed pale stone, stacked gray windows, garage portal.
    cull(/^HD Two Light - /,(x,y,z)=>x>-21.2&&z>217.5&&z<240.4&&y<23.6);cull(/^Two Light - seven-level parking podium$/,(x,y,z)=>x>-21&&z<240&&y<23.5);
    const T2=front([-18.62,219.7],[-19.72,239.7],-1),tl=T2.len,ST=[.86,.80,.70],tw=[[1.3,5.0],[7.0,10.2],[11.6,14.8],[16.2,19.0]],up=[[5.9,9.0],[9.5,13.6],[14.2,18.3],[18.9,22.4]];
    wall(T2,'stone',0,tl,0,23.8,.3,ST,{holes:[...tw.flatMap(([a,b])=>up.map(([l,h])=>[a,b,l,h])),[1.3,4.6,.1,3.9],[6.2,13.6,.08,3.3],[14.4,15.5,.08,2.7],[16.4,18.8,.6,3.9]],ledges:[23.4],seed:9,scale:2.4,reveal:.32});
    for(const [a,b] of tw)for(const [l,h] of up)glazing(T2,a,b,l,h,-.0,3,[.72],0x8b9093,{tint:[.36,.37,.37],bar:.08,sill:0xc9c6bd});
    glazing(T2,1.3,4.6,.1,3.9,0,3,[.62],0x9fa5a7,{kind:'glass',tint:[.35,.37,.38],bar:.09});glazing(T2,14.4,15.5,.08,2.7,0,1,1,0xb9bdbd,{tint:[.6,.65,.66]});glazing(T2,16.4,18.8,.6,3.9,0,2,2,0x8b9093,{kind:'shop'});
    quad('deck',[T2.at(6.2,.08,-4),T2.at(13.6,.08,-4),T2.at(13.6,3.3,-4),T2.at(6.2,3.3,-4)],[T2.n[0],0,T2.n[1]],[[0,0],[.5,0],[.5,1],[0,1]],Array(4).fill([.8,.8,.8]));quad('conc',[T2.at(6.2,.08,0),T2.at(13.6,.08,0),T2.at(13.6,.08,-4),T2.at(6.2,.08,-4)],[0,1,0],[[0,0],[2,0],[2,1],[0,1]],Array(4).fill([.24,.23,.22]));quad('conc',[T2.at(6.2,3.3,0),T2.at(13.6,3.3,0),T2.at(13.6,3.3,-4),T2.at(6.2,3.3,-4)],[0,-1,0],[[0,0],[2,0],[2,1],[0,1]],Array(4).fill([.3,.29,.27]));
    T2.bar(9.9,3.86,.42,8.2,.95,.26,0x9da0a0);letters('EXIT',T2,7.4,3.86,.57,1.5,.5,'#1c1f21',.02);letters('ENTER',T2,12.4,3.86,.57,1.9,.5,'#1c1f21',.02);T2.bar(9.9,3.2,.2,7.2,.1,.1,0xf2c14e);
    T2.bar(tl/2,23.7,.4,tl+.2,.4,.7,0xd6d0c1);side(T2,'stone',0,8.6,23.8,.3,-2.4,ST,-1);side(T2,'stone',tl,0,23.8,.3,-2.6,ST,1);
    const q=T2.at(5.95,0,1.6);const disc=new T.MeshStandardMaterial({map:canvas(256,256,(g,s)=>{g.fillStyle='#c8cccd';g.fillRect(0,0,s,s);g.fillStyle='#1f63c0';g.beginPath();g.arc(128,128,122,0,7);g.fill();g.fillStyle='#fff';g.font='700 190px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('P',130,138);}),roughness:.4,emissive:0xffffff,emissiveIntensity:.08+.6*night});disc.emissiveMap=disc.map;radial(disc,'fixture');
    for(const f of [1,-1]){const o=new T.Mesh(new T.CircleGeometry(1.15,36),disc),x=T2.at(5.95+f*.13,0,1.6);o.position.set(x[0],7.2,x[2]);o.rotation.y=T2.yaw+f*Math.PI/2;o.name='Cross blocks • parking disc';owner.add(o);}
    const cy=new T.Mesh(new T.CylinderGeometry(1.17,1.17,.24,36,1,true).rotateX(Math.PI/2).rotateY(T2.yaw+Math.PI/2),K.steel);cy.position.set(q[0],7.2,q[2]);cy.name='Cross blocks • parking disc rim';owner.add(cy);T2.bar(5.95,7.2,.5,.14,.14,1.2,0x2c3032,'metal');
  }

  // ---- College Basketball Experience. 481627873176381, 494304065054752, 474104443824335. ----
  function hoops(){
    const re=/^National Collegiate Basketball Hall of Fame/;cull(re,(x,y,z)=>y<11.9);
    const N=front([22.6,29.9],[95.2,34.0],-1),W=front([21.3,54.1],[22.6,29.9],-1),Q=front([51.8,61.4],[21.3,54.1],-1),top=13.2,low=4.1;
    const rows=[6.4,8.7,11.0];
    wall(N,'panel',0,N.len,low,top,.1,DARK,{ledges:[],scale:6.4,seed:2});wall(Q,'panel',0,Q.len,low,top,.1,DARK,{ledges:[],scale:6.4,seed:8});
    for(const F of [N,Q]){for(const y of rows)F.bar(F.len/2,y,.12,F.len,.035,.03,0x2b2d2c);F.bar(F.len/2,top+.06,.1,F.len+.2,.16,.5,0x4b4d4b,'metal');}
    // West end: deep frame around horizontal slats.
    const w=W.len;wall(W,'panel',0,w,low,top,.1,DARK,{holes:[[1.6,w-1.6,low+.9,top-1.1]],ledges:[],scale:6.4,seed:5,reveal:1.5});
    quad('panel',[W.at(1.6,low+.9,-1.38),W.at(w-1.6,low+.9,-1.38),W.at(w-1.6,top-1.1,-1.38),W.at(1.6,top-1.1,-1.38)],[W.n[0],0,W.n[1]],[[0,0],[1,0],[1,1],[0,1]],Array(4).fill([.42,.47,.48]));
    for(let y=low+1.05;y<top-1.15;y+=.27)W.bar(w/2,y,-1.1,w-3.4,.13,.14,0x8a9496,'metal');W.bar(w/2,top+.06,.1,w+.2,.16,.5,0x4b4d4b,'metal');
    // Recessed glass ground floor under a pale soffit.
    for(const [F,n] of [[N,30],[W,10],[Q,12]]){glazing(F,1.5,F.len-1.5,.2,low-.25,-2.6,n,[.72],0x2a2e30,{kind:'dining',tint:[.7,.78,.85]});quad('conc',[F.at(0,low,.1),F.at(F.len,low,.1),F.at(F.len,low,-2.7),F.at(0,low,-2.7)],[0,-1,0],[[0,0],[8,0],[8,1],[0,1]],Array(4).fill([.55,.55,.53]));
      for(let s=3;s<F.len-1;s+=7.2)F.bar(s,low/2,-1.1,.42,low,.42,0x55575a);for(let s=5;s<F.len-3;s+=5)F.bar(s,low-.06,-1,.3,.06,.3,0xfff0cf,'glow');}
    for(const [F,s,l] of [[N,21.5,29],[Q,15,24]]){const map=canvas(2048,128,(g,W2,H)=>{g.clearRect(0,0,W2,H);g.font='700 92px Arial';g.fillStyle='#e9ecec';g.textAlign='center';g.textBaseline='middle';g.fillText('THE COLLEGE BASKETBALL EXPERIENCE',W2/2,H/2+4,W2-20);});
      const m=new T.MeshStandardMaterial({map,alphaTest:.4,roughness:.35,metalness:.4,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.12+.7*night});radial(m,'fixture');const p=F.at(s,0,.2),o=new T.Mesh(new T.PlaneGeometry(l,l/16),m);o.position.set(p[0],11.6,p[2]);o.rotation.y=yawOf(F);o.name='Cross blocks • College Basketball Experience';owner.add(o);}
    // Red banner panel facing the plaza. The player portrait is not reproduced.
    Q.bar(24.6,7.6,.16,5.4,6.2,.08,0xb8392f);Q.bar(24.6,7.6,.21,4.7,.12,.04,0xe9e4da);{const p=Q.at(24.6,0,.24);lettering('KANSAS CITY',p[0],6.6,p[2],4.6,.8,yawOf(Q),{bg:'#b8392f',fg:'#f4efe6',font:'Arial',lit:.1});}
  }

  // ---- Grand Lobby between the basketball hall and the arena: gray panels over glass. 474104443824335. ----
  function lobby(){
    cull(/^Building 118650974$/,(x,y,z)=>y<5.95&&x<83);
    const F=front([48.5,62.6],[50.3,92.8],1),L=F.len;
    glazing(F,.3,L-.3,.15,3.5,.2,16,[.72],0x2a2e30,{kind:'dining',tint:[.75,.82,.88]});wall(F,'panel',0,L,3.6,7.6,.3,DARK,{ledges:[],scale:6.4,seed:12});F.bar(L/2,3.7,1.4,L,.22,2.6,0x5a5d5e,'metal');F.bar(L/2,7.65,.2,L+.2,.16,.6,0x4b4d4b,'metal');
    for(let s=2;s<L;s+=5.4)F.bar(s,1.8,2.4,.3,3.6,.3,0x55585a,'metal');for(let s=3;s<L;s+=3)F.bar(s,3.56,1.4,.24,.05,.24,0xfff0cf,'glow');
    quad('conc',[F.at(0,7.6,.2),F.at(L,7.6,.2),F.at(L,7.6,-30),F.at(0,7.6,-30)],[0,1,0],[[0,0],[6,0],[6,6],[0,6]],Array(4).fill([.4,.4,.39]));
    // Flagpoles on the plaza.
    for(const [z,c] of [[79,0xc8ccd0],[82.6,0xb8392f],[86.2,0x27408b]]){const x=38.5;box(x,5.4,z,.12,10.6,.12,0xc9cdcf,0,'metal');box(x+.03,9.2,z+.55,.03,1.9,.95,c,.12);}
  }

  // ---- Arena edge: planted concrete wall, grasses, guard booth and service wall. ----
  // 474104443824335, 835704223695903, 207954181141556, 265741775282576.
  function arenaEdge(){
    const k=K.kit(),M=new T.Object3D(),G=[],r=seeded(71);
    const run=(a,b,h,depth)=>{const F=front(a,b,-1);wall(F,'conc',0,F.len,0,h,.1,[.60,.585,.54],{ledges:[h],seed:a[1],scale:3.2});F.bar(F.len/2,h+.03,-.05,F.len+.1,.1,.42,0xa09c91);side(F,'conc',0,0,h,.1,-.25,[.55,.54,.5],-1);side(F,'conc',F.len,0,h,.1,-.25,[.55,.54,.5],1);
      quad('conc',[F.at(0,h-.12,-.1),F.at(F.len,h-.12,-.1),F.at(F.len,h-.02,-depth),F.at(0,h-.02,-depth)],[0,1,0],[[0,0],[4,0],[4,1],[0,1]],Array(4).fill([.17,.14,.10]));
      for(let s=.4;s<F.len;s+=options.low?1.3:.5)for(const q of options.low?[.8]:[.55,1.3,2.1,2.9])if(q<depth){const p=F.at(s+(r()-.5)*.5,h,-q-(r()-.5)*.4);G.push([p[0],h-.12,p[2],r()*6.28,.42+r()*.34]);}};
    // The planter faces the street, so its normal points west.
    run([13.4,176.5],[14.6,163.5],.95,3.4);run([14.6,163.5],[16.6,137.5],.95,3.4);run([16.6,137.5],[21.5,130.5],.95,2.6);run([11.2,203],[13.2,181],.95,4.2);
    const blade=canvas(128,256,(g,W,H)=>{const q=seeded(5);g.clearRect(0,0,W,H);for(let i=0;i<190;i++){const x=W/2+(q()-.5)*60,e=W/2+(q()-.5)*W*1.05,y=20+q()*120;g.strokeStyle=['#a08a62','#8c7650','#b5a27a','#6f6440','#857a52'][q()*5|0];g.lineWidth=.8+q()*1.1;g.beginPath();g.moveTo(x,H);g.quadraticCurveTo((x+e)/2+(q()-.5)*14,H*.5,e,y);g.stroke();}});
    blade.wrapS=blade.wrapT=T.ClampToEdgeWrapping;const gm=new T.MeshStandardMaterial({map:blade,alphaTest:.35,roughness:1});radial(gm,'fixture');
    const card=new T.BufferGeometry();{const v=[],n=[],u=[];for(let i=0;i<3;i++){const a=i*Math.PI/3,c=Math.cos(a)*.62,s=Math.sin(a)*.62;for(const [x,y] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1],[1,0],[-1,0],[1,1],[1,1],[-1,0],[-1,1]]){v.push(x*c,y*1.2,x*s);n.push(0,1,0);u.push((x+1)/2,y);}}card.setAttribute('position',new T.Float32BufferAttribute(v,3));card.setAttribute('normal',new T.Float32BufferAttribute(n,3));card.setAttribute('uv',new T.Float32BufferAttribute(u,2));}
    const o=new T.InstancedMesh(card,gm,G.length);G.forEach(([x,y,z,a,s],i)=>{M.position.set(x,y,z);M.rotation.set(0,a,0);M.scale.setScalar(s);M.updateMatrix();o.setMatrixAt(i,M.matrix);});o.name='Cross blocks • arena grasses';o.receiveShadow=true;owner.add(o);
    // Round LED discs on tall masts. Rays from 265741775282576 and 472455657369648.
    {const map=canvas(256,256,(g,s)=>{const b=g.createLinearGradient(0,s,s,0);b.addColorStop(0,'#3a5fc4');b.addColorStop(.5,'#a457b5');b.addColorStop(1,'#e8745c');g.fillStyle=b;g.fillRect(0,0,s,s);g.strokeStyle='rgba(20,20,26,.45)';g.lineWidth=1.5;for(let i=0;i<s;i+=8){g.beginPath();g.moveTo(i,0);g.lineTo(i,s);g.stroke();}});
      const m=new T.MeshStandardMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.35+.8*night,roughness:.5});radial(m,'fixture');
      for(const [x,z] of [[17.6,221.5],[25.4,190]]){box(x,3.4,z,.34,6.9,.34,0x24282a,0,'metal');const a=.35,cx=Math.sin(-Math.PI/2+a),cz=Math.cos(-Math.PI/2+a);
        for(const f of [1,-1]){const o=new T.Mesh(new T.CircleGeometry(1.35,40),m);o.position.set(x+cx*.2*f,8.2,z+cz*.2*f);o.rotation.y=-Math.PI/2+a+(f>0?0:Math.PI);o.name='Cross blocks • LED disc';owner.add(o);}
        const rim=new T.Mesh(new T.CylinderGeometry(1.45,1.45,.38,40,1,true).rotateX(Math.PI/2).rotateY(-Math.PI/2+a),K.steel);rim.position.set(x,8.2,z);rim.name='Cross blocks • LED disc rim';owner.add(rim);}}
    // Guard booth.
    {const x=13.6,z=228.2;box(x,1.35,z,3.0,2.5,2.2,0xb9b1a0,.05);box(x,2.72,z,3.4,.2,2.6,0x8f897c,.05);for(const [a,b,w,d] of [[-1.52,0,.04,1.3],[0,1.12,1.5,.04],[0,-1.12,1.5,.04]])box(x+a,1.75,z+b,w,.95,d,0x39474e,.05,'metal');}
    // Tall coursed wall south of the service drive, and the fenced tree beside it.
    const W=front([12.2,238.4],[38,243.2],-1),W2=front([12.2,238.4],[38,243.2],1);for(const F of [W,W2]){wall(F,'conc',0,F.len,0,3.4,.18,[.50,.49,.465],{ledges:[3.4],seed:61,scale:3});for(let y=.42;y<3.3;y+=.42)F.bar(F.len/2,y,.19,F.len,.035,.03,0x5d5c57);}W.bar(W.len/2,3.44,0,W.len+.2,.12,.5,0x8b897f);
    for(const [a,b,w,d] of [[-1.7,0,.05,3.4],[1.7,0,.05,3.4],[0,-1.7,3.4,.05],[0,1.7,3.4,.05]])for(const y of [.42,.85])box(13.2+a,y,244.5+b,w,.05,d,0x17191a,0,'metal');for(let i=0;i<40;i++){const e=i%10*.378-1.7,q=i/10|0;box(13.2+(q<2?e:(q-2.5)*3.4),.62,244.5+(q<2?(q-.5)*3.4:e),.025,.62,.025,0x17191a,0,'metal');}
    // Bollards with ring handles along the plaza curb.
    for(let z=35;z<92;z+=3.05){const x=curbE(z)+1.05;box(x,.62,z,.2,.82,.2,0x9a968c);box(x,1.05,z,.26,.1,.26,0x7f7c74);}
  }
  markings();signals();wayfinding();garage();bonfils();live();pub();rally();hoops();lobby();arenaEdge();
}
