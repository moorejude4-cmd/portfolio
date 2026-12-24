// Phase 25. Both sides of Main from 14th to Truman: the Mainstreet Theater wing and the
// yellow brick corner building. Measured from 589516192024364, 195069639119214, 325269485833225,
// 470261554065664, 1209723392790411, 253361733200413, 475022080274838 and 1109030849589092.
// Survey grid before geo-frame alignment. Evidence and limits are in PHASE_25.md.
import * as T from './vendor/three.module.js';
import {radial,eastDetail} from './hybrid.js';
import {look} from './hours.js';
import {options} from './options.js';
import {seeded} from './district-materials.js';
import {streetLamps} from './oak.js';
import {mainNB,mainSB} from './traffic.js';

const wx=z=>-208.6-(z-174)*3.1/54,ex=z=>-185.5-(z-177)*1.9/33.1;
export const southMain=(x,z)=>x>-216&&x<-186&&z>172&&z<247;
// Wall lines: start, end, how far the new face stands out. Left to right as seen from outside.
const WEST=[[-211.7,228],[wx(184.7),184.7]],DW=.36,TOWER=[[wx(184.7),184.7],[-208.5,174.6]],DT=.5;
const NORTH=[[-222.6,167.95],[-252.9,165.75]],DN=.42,SOUTH=[[-251.4,225.9],[-211.7,228]],DS=.16;
const BACK=[[-252.7,165.8],[-253.7,184.1],[-250.1,184.3],[-251.8,212.8],[-250.5,212.8],[-251.4,225.9]];
const EASTW=[[-185.5,177],[-187.4,210.1]],DE=.4,EASTN=[[-171.75,177.75],[-185.5,177]];
const TN=[[-164.2,176.1],[-171.65,175.6]],TW=[[-171.65,175.6],[-171.78,181]],TE=[[-164.45,181],[-164.2,176.1]],TS=[[-171.78,181],[-164.45,181]];
const BEDW=[[ex(186.5)-2.45,186.5],[ex(193.4)-2.45,193.4],[ex(196)-2.45,196],[ex(203.4)-2.45,203.4]],BEDN=[[-173.4,174.15],[-183.2,173.55]];
const POTS=[[-206.1,175.6,'tall'],[-205.75,177.5,'bowl'],[-206.0,179.2,'bowl'],[-208.5,229.4,'tall'],[-208.2,231.0,'bowl'],[-191.5,217.2,'tall'],[-191.7,219.0,'bowl']];
export const southSolids=[
  [...WEST[0],...WEST[1],1,DW,5],[...TOWER[0],...TOWER[1],1,DT,5],[...EASTW[0],...EASTW[1],1,DE,5],[...EASTN[0],...EASTN[1],1,DE,5],
  [...TN[0],...TN[1],1,.12,5],[...TW[0],-171.75,177.6,1,.12,5],[...BEDW[0],...BEDW[1],1,.34,.55],[...BEDW[2],...BEDW[3],1,.34,.55],[...BEDN[0],...BEDN[1],1,.34,.55],
  ...POTS.map(([x,z,k])=>[x+.45,z-.42,x+.45,z+.42,1,.9,k==='tall'?1.2:.6])
];

export function buildMainSouth(K){
  const {box,quad,front,wall,side,glazing,awning,lettering,cull,extra,canvas,owner}=K,night=look.dusk,low=options.low;
  const S=o=>new T.MeshStandardMaterial(o),yawOf=F=>Math.atan2(F.n[0],F.n[1]);
  const STONE=[.67,.69,.69],ASH=[.74,.745,.73],GRAN=[.40,.42,.43],YEL=[1.24,1.21,1.14],ORG=[1,1,1];
  const PALE=0xb2b5b2,PALE2=0xc1c4bf,JOINT=0x8f918e,GREEN=0x4a5f55,STEEL=0x17191b,IRON=0x4a5154,DARK=0x24272a;

  // ---- Clear the old shells ----
  const rotunda=(x,z)=>Math.hypot(x+214.8,z-171.96)<9.2;
  cull(/^1400 Main Street$/,(x,y,z)=>y<13.9&&!rotunda(x,z)||y>14.3); // y>14.3: an older dome stood beside the real one
  cull(/^HD 1400 Main Street - (terra|frieze|goc)$/,(x,y,z)=>!rotunda(x,z)&&(z>177||x<-222.4));
  cull(/^Building 186583315$/,(x,y,z)=>y<9.95&&(x<-184.2||x<-163.9&&z<181.2));
  cull(/^HD Building 186583315 - (canopy|soffit|rod|stone)$/,(x,y,z)=>x<-163.9);

  // ---- Materials ----
  const bond=(seed,mortar,lo,span)=>canvas(512,512,(g,s)=>{const r=seeded(seed);g.fillStyle=mortar;g.fillRect(0,0,s,s);
    for(let y=0;y<32;y++)for(let x=-1;x<9;x++){const v=r(),k=.9+.13*r();g.fillStyle=`rgb(${lo.map((c,i)=>Math.min(255,(c+v*span[i])*k)|0)})`;g.fillRect(x*64+(y%2)*32+1,y*16+1,62,14);}});
  extra.gold=S({map:bond(2551,'#cbbd97',[228,203,143],[16,15,16]),roughness:.93});
  extra.rust=S({map:bond(2552,'#96705a',[158,86,61],[19,13,11]),roughness:.94});
  const road=canvas(512,512,(g,s)=>{const r=seeded(2553);g.fillStyle='#4a4b4c';g.fillRect(0,0,s,s);for(let i=0;i<5200;i++){const v=48+r()*62|0;g.fillStyle=`rgba(${v},${v},${v},.55)`;g.fillRect(r()*s,r()*s,1+r()*2.4,1+r()*2.4);}
    for(let i=0;i<7;i++){g.strokeStyle='rgba(28,28,29,.7)';g.lineWidth=2;g.beginPath();let x=r()*s,y=r()*s;g.moveTo(x,y);for(let k=0;k<18;k++){x+=r()*40-16;y+=r()*40-16;g.lineTo(x,y);}g.stroke();}});
  extra.lot=S({map:road,roughness:.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});extra.lot.userData.ground=true;
  const slab=canvas(512,512,(g,s)=>{const r=seeded(2554);g.fillStyle='#d8d6d2';g.fillRect(0,0,s,s);for(let i=0;i<2600;i++){g.fillStyle=`rgba(${r()<.5?'50,46,44':'250,246,240'},${r()*.08})`;g.fillRect(r()*s,r()*s,1+r()*16,1+r()*16);}g.strokeStyle='rgba(40,36,34,.55)';g.lineWidth=3;g.strokeRect(0,0,s,s);});
  extra.slab=S({map:slab,roughness:.9,polygonOffset:true,polygonOffsetFactor:-.08,polygonOffsetUnits:-.6});extra.slab.userData.ground=true;
  extra.core=S({map:slab,roughness:.9,polygonOffset:true,polygonOffsetFactor:-1.15,polygonOffsetUnits:-1.5});extra.core.userData.ground=true;
  // Unlit glass: the theater is empty.
  extra.dull=S({color:0x92a0a6,metalness:.86,roughness:.085,envMapIntensity:1.18});

  theater();corner();tower();yard();street();

  // Shared bits.
  function band(F,s0,s1,y,h,out,c,d){F.bar((s0+s1)/2,y,d+out/2,s1-s0,h,out,c);}
  function blank(F,s,y,d,w,h,c=0x8b8a82){F.bar(s,y,d+.05,w,h,.1,0x26292a,'metal');F.bar(s,y,d+.108,w-.2,h-.24,.02,c);}

  function theater(){
    const W=front(...WEST,1),L=W.len,p=(L-.7)/10,open=(i)=>.4+i*p; // ten equal bays, south to north
    const ww=p*.74,holes=[],bays=Array.from({length:10},(_,i)=>open(i)+p/2);
    bays.forEach((c,i)=>{const a=c-ww/2,b=c+ww/2;holes.push([a,b,6.86,10.4]);if(i&&i<9)holes.push([a,b,1.05,5.42]);else holes.push([c-1.2,c+1.2,.2,3.5]);});
    // Granite base, then pale stone. The granite stops at the door openings.
    wall(W,'stone',0,L,.2,1.05,DW+.05,GRAN,{holes:holes.filter(h=>h[2]<1).map(h=>[h[0],h[1],.2,1.05]),ledges:[1.05],seed:4,reveal:.45});
    wall(W,'stone',0,L,1.05,14.1,DW,STONE,{holes:holes.map(h=>[h[0],h[1],Math.max(1.05,h[2]),h[3]]),ledges:[6.4,13.2],seed:9,reveal:.34});
    bays.forEach((c,i)=>{const a=c-ww/2,b=c+ww/2;
      if(i&&i<9){
        // Shop window, green spandrel, four small lights above.
        glazing(W,a,b,1.05,3.55,DW-.31,2,[1],GREEN,{kind:'dull',tint:[.62,.68,.66],bar:.07,sill:0x7b7f80});
        W.bar(c,3.76,DW-.24,ww,.42,.12,GREEN);W.bar(c,3.96,DW-.17,ww,.06,.1,0x5f756b);
        glazing(W,a,b,3.98,5.42,DW-.3,4,1,GREEN,{kind:'dull',tint:[.72,.76,.74],bar:.06});
        W.bar(a+.17,2.2,DW-.12,.3,2.7,.2,0x2b3330); // dark return on the south jamb
      }else{
        const o=i?1:-1;W.bar(c,1.85,-.02,2.4,3.3,.06,0x3a3f3e);
        W.bar(c+o*.5,1.42,.06,1.15,2.4,.08,GREEN,'metal');W.bar(c+o*.5,2.78,.06,1.15,.24,.08,0x39473f);W.bar(c+o*.12,1.25,.13,.04,.5,.05,0xaab0ae,'metal');
        // Fluted stone panel over the door.
        W.bar(c,4.45,DW+.02,ww+.1,1.72,.04,PALE2);for(let k=0;k<8;k++)W.bar(c-ww*.43+k*ww*.123,4.45,DW+.05,.05,1.15,.03,JOINT);for(const y of [3.8,5.1])W.bar(c,y,DW+.05,ww-.1,.05,.04,JOINT);
      }
      // Upper window: three tall double-hung units in green frames.
      glazing(W,a,b,6.86,10.4,DW-.3,3,[.52],GREEN,{kind:'dull',tint:[.60,.66,.64],bar:.15});
      W.bar(c,6.79,DW+.06,ww+.3,.14,.2,PALE2);W.bar(c,10.47,DW+.03,ww+.22,.12,.1,PALE2);
      // Panel with a small shield.
      for(const [x,y,w,h] of [[c,10.85,ww-.1,.06],[c,12.2,ww-.1,.06],[a+.05,11.52,.06,1.35],[b-.05,11.52,.06,1.35]])W.bar(x,y,DW+.02,w,h,.05,JOINT);
      W.bar(c,11.58,DW+.05,.42,.72,.1,PALE);W.bar(c,11.58,DW+.1,.24,.5,.06,PALE2);
    });
    // Paired pilaster lines between bays.
    for(let i=0;i<=10;i++){const s=i?i===10?L-.38:open(i):.38,w=i%10?p*.17:.5;W.bar(s,9.4,DW+.05,w,5.75,.1,PALE);W.bar(s,9.4,DW+.09,w*.55,5.45,.06,PALE2);W.bar(s,3.45,DW+.03,w,4.4,.06,PALE);W.bar(s,.63,DW+.08,w+.1,.84,.1,0x70787b);}
    // Belt course over the shops, then architrave, dentils and cornice.
    band(W,0,L,5.72,.16,.10,PALE,DW);band(W,0,L,6.02,.18,.16,PALE,DW);band(W,-.1,L,6.42,.2,.34,PALE2,DW);band(W,0,L,6.26,.12,.22,0xa3a5a1,DW);
    band(W,0,L,12.5,.18,.12,PALE,DW);band(W,0,L,12.95,.14,.2,PALE,DW);for(let s=.25;s<L;s+=low?1.2:.42)W.bar(s,13.16,DW+.2,.2,.2,.2,0xb5b7b3);
    band(W,-.15,L,13.42,.22,.55,PALE2,DW);band(W,-.2,L,13.62,.16,.72,PALE2,DW);band(W,0,L,14.05,.72,.2,PALE,DW-.12);band(W,-.05,L,14.45,.12,.34,PALE2,DW-.16);
    side(W,'stone',0,.2,14.4,DW,-.7,STONE,-1);

    // The taller stone face beside the corner drum. Blank poster cases: the theater is empty in 2026.
    const E=front(...TOWER,1),e=E.len;
    wall(E,'stone',0,e,.2,1.35,DT+.04,GRAN,{holes:[[3.1,4.4,.2,1.35]],ledges:[1.35],seed:21});
    wall(E,'stone',0,e,1.35,14.2,DT,ASH,{holes:[[3.1,4.4,1.35,3.05],[3.05,4.45,7.0,9.5],[3.05,4.45,10.4,12.9]],ledges:[6.4,13.6],seed:23});
    E.bar(3.75,1.6,.06,1.3,2.9,.08,GREEN,'metal');for(const [y,h] of [[7,2.5],[10.4,2.5]])glazing(E,3.05,4.45,y,y+h,DT-.24,1,[.5],GREEN,{kind:'dull',tint:[.55,.6,.58],bar:.1,sill:PALE2});
    for(let y=1.95;y<13.4;y+=.62)if(Math.abs(y-6.3)>.4)for(const [a,b] of y<3.05||y>7&&y<9.5||y>10.4&&y<12.9?[[0,3],[4.5,e]]:[[0,e]])E.bar((a+b)/2,y,DT+.004,b-a,.045,.02,JOINT);
    for(const s of [1.15,6.3]){blank(E,s,2.75,DT,1.12,2.9);}
    band(E,0,e,5.75,.16,.1,PALE,DT);band(E,0,e,6.42,.24,.36,PALE2,DT);band(E,0,e,13.5,.4,.5,PALE2,DT);side(E,'stone',0,14,14.5,DT,-.5,ASH,-1);

    // 14th Street side, west of the drum. 2867848696798469 and 177422830928975.
    const N=front(...NORTH,1),n=N.len,up=[[2.5,5.5],[8.6,11.6],[14.7,17.7]],ground=[[1.9,6.1],[8,12.2],[14.1,18.3]];
    wall(N,'stone',0,n,.2,1.2,DN+.04,GRAN,{holes:ground.map(([a,b])=>[a,b,.2,1.2]),ledges:[1.2],seed:31});
    wall(N,'stone',0,n,1.2,14.1,DN,STONE,{holes:[...ground.map(([a,b])=>[a,b,1.2,4.1]),...up.map(([a,b])=>[a,b,6.9,10.4]),[23.6,24.9,7.2,11]],ledges:[6.4,13.2],seed:33,reveal:.4});
    for(const [a,b] of ground){N.bar((a+b)/2,2.1,.0,b-a,4,.06,0x23282a);glazing(N,a+.2,b-.2,.3,3.7,.06,4,[.7],0x2c3634,{kind:'dull',tint:[.42,.46,.46]});}
    for(const [a,b] of up){glazing(N,a,b,6.9,10.4,DN-.32,3,[.52],GREEN,{kind:'dull',tint:[.6,.66,.64],bar:.13});N.bar((a+b)/2,6.82,DN+.06,b-a+.3,.14,.2,PALE2);N.bar((a+b)/2,10.5,DN+.03,b-a+.2,.12,.1,PALE2);}
    N.bar(24.25,9.1,DN-.36,1.3,3.8,.05,0x8a8d88);N.bar(24.25,7.05,DN+.12,1.6,.3,.42,PALE2);N.bar(24.25,8.1,DN-.12,.42,1.6,.3,PALE2);
    for(let y=1.8;y<6;y+=.62){let a=0;for(const [l,r] of [...ground.map(g=>y<4.1?g:[0,0]),[n,n]]){if(r>l||l===n){if(l-a>.1)N.bar((a+l)/2,y,DN+.004,l-a,.05,.02,JOINT);a=r;}}}
    band(N,0,n,5.75,.16,.1,PALE,DN);band(N,0,n,6.42,.22,.34,PALE2,DN);band(N,0,n,12.5,.18,.12,PALE,DN);band(N,0,n,13.42,.22,.55,PALE2,DN);band(N,-.1,n+.1,13.62,.16,.7,PALE2,DN);band(N,0,n,14.05,.72,.2,PALE,DN-.12);
    side(N,'stone',n,.2,14.3,DN,-.6,STONE,1);

    // Plain orange brick south and west. The lot beside it is still parking.
    const Q=front(...SOUTH,1);const cut=Q.len-11,TALL=26.3;wall(Q,'rust',cut,Q.len,.2,14.2,DS,ORG,{ledges:[14.2],seed:41});band(Q,cut,Q.len+.1,14.3,.2,.34,0xb8b2a4,DS-.12);
    // The auditorium is a second, much taller block, 11 m back from Main, as in the architect's photo of the corner.
    wall(Q,'rust',0,cut,.2,TALL,DS+.06,ORG,{ledges:[TALL],seed:43,step:1.6});band(Q,-.1,cut+.1,TALL+.1,.2,.36,0xa99f8e,DS-.1);
    wall(Q,'gold',cut-1.25,cut,14.5,TALL-.9,DS+.12,[.92,.86,.74],{ledges:[TALL-.9],seed:44});
    const tq=front(Q.at(cut,0,DS+.06).filter((_,i)=>i!==1),[Q.at(cut,0,0)[0]-.0+1.6,187.2],1),tn=front([tq.at(tq.len,0,0)[0],187.2],[-251.9,185.6],1),tw=front([-251.9,185.6],Q.at(0,0,DS+.06).filter((_,i)=>i!==1),1);
    for(const [A,y] of [[tq,14.2],[tn,14.2],[tw,14.2]]){wall(A,'rust',0,A.len,y,TALL,.02,ORG,{ledges:[TALL],seed:46,step:2.2});band(A,0,A.len,TALL+.1,.2,.34,0xa99f8e,-.1);}
    quad('panel',[Q.at(0,TALL,0),Q.at(cut,TALL,0),tq.at(tq.len,TALL,0),[-251.9,TALL,185.6]],[0,1,0],[[0,0],[9,0],[9,13],[0,13]],Array(4).fill([.42,.42,.41]));
    // Small stair house on the roof with a pale hipped top.
    {const h=front(Q.at(11,0,-3).filter((_,i)=>i!==1),Q.at(18.5,0,-3).filter((_,i)=>i!==1),1);wall(h,'rust',0,h.len,TALL,TALL+2.1,0,ORG,{ledges:[],seed:48,step:2});side(h,'rust',0,TALL,TALL+2.1,0,-5,ORG,-1);side(h,'rust',h.len,TALL,TALL+2.1,0,-5,ORG,1);h.bar(h.len/2,TALL+2.2,-2.5,h.len+.6,.24,5.6,0xc9ccd0);h.bar(h.len/2,TALL+2.5,-2.5,h.len*.6,.4,3,0xb7bbc0);}
    // Patched masonry and old doors along the foot of the wall.
    for(const [s,w,h] of [[5.6,1.6,1.5],[27.4,1.5,1.0],[30.2,4.6,.8],[36.2,3.4,.7]])Q.bar(s,.2+h/2,DS+.075,w,h,.03,0xcfcac2);
    for(const [s,c] of [[3.6,0xa56a58],[8.4,0xb98d80]]){Q.bar(s,1.45,DS+.08,1.15,2.5,.06,c);Q.bar(s,2.75,DS+.09,1.3,.12,.08,0x8c5a48);}
    for(const s of [5,14.5,24,33.5]){Q.bar(s,6.9,DS+.14,.42,.3,.26,DARK);Q.bar(s,6.72,DS+.16,.3,.05,.2,0xffe2b0,'glow');}
    for(const s of [9.6,19.2,29.1])Q.bar(s,1.9,DS+.02,.42,.6,.03,0xe9e7e0);
    for(let i=1;i<BACK.length;i++){const B=front(BACK[i-1],BACK[i],1);wall(B,'stone',0,B.len,.2,4.7,.14,[.74,.72,.67],{ledges:[4.7],seed:50+i});wall(B,'rust',0,B.len,4.7,14.2,.12,ORG,{ledges:[14.2],seed:60+i,step:2});band(B,0,B.len,14.3,.2,.3,0xb8b2a4,0);}
  }

  function corner(){
    // Yellow brick, seven bays on Main and three on 14th.
    const E=front(...EASTW,1),N=front(...EASTN,1),p=3.4,w=2.2,top=10.75,bay=Array.from({length:7},(_,i)=>[1.6+i*p,1.6+i*p+w]),nb=[[1.15,3.95],[4.95,7.75],[8.75,11.55]];
    const holes=(b,ground)=>b.flatMap(([a,c],i)=>[[a,c,5.95,9],[a,c,4.5,5.35],...(ground?[[a-.08,c+.08,.2,2.85]]:[])]);
    const alc=[27.6,31.9];
    wall(E,'gold',-DE,E.len,.2,top,DE,YEL,{holes:[...holes(bay,true),[25.3,26.3,.2,2.4],[...alc,.2,5.75]],ledges:[top],seed:71,reveal:.3,scale:2.6});
    wall(N,'gold',0,N.len+DE,.2,top,DE,YEL,{holes:[...holes(nb,false),[.9,10.9,.2,3.35],[11.9,12.9,.2,2.6]],ledges:[top],seed:77,reveal:.3,scale:2.6});
    for(const F of [E,N]){F.bar(F.len/2,top+.08,DE-.1,F.len+.1,.16,.44,0x9a9a94);F.bar(F.len/2,top-.4,DE-.42,F.len,.8,.05,0x8f887a);}
    for(const [F,b] of [[E,bay],[N,nb]])for(const [i,[a,c]] of b.entries()){
      glazing(F,a,c,5.95,9,DE-.26,2,4,STEEL,{tint:[.62,.68,.7],bar:.07});glazing(F,a,c,4.5,5.35,DE-.24,2,1,STEEL,{tint:[.55,.58,.6],bar:.07});
      F.bar((a+c)/2,4.42,DE+.05,c-a+.2,.12,.12,0xcdbd97);
      // Steep black awnings with a gray valance.
      awning(F,a-.45,c+.45,10.15,8.75,DE,1.25,0x1f1d1f,.12);F.bar((a+c)/2,8.5,DE+1.26,c-a+.5,.3,.03,0x8f9190);
    }
    // Folding wood and glass doors, one dark return each, wall lamps on the piers.
    for(const [i,[a,c]] of bay.entries()){
      E.bar((a+c)/2,1.5,.02,c-a+.2,2.75,.05,0x2a1f1a);
      for(let k=0;k<4;k++){const s=a+(c-a)*(k+.5)/4;E.bar(s,1.5,.10,(c-a)/4-.05,2.6,.08,0x4d3024);}
      glazing(E,a+.06,c-.06,1.15,2.62,.15,4,1,0x3a251c,{tint:[.45,.42,.4],bar:.05});
      E.bar(c+.6,2.25,DE+.09,.16,.42,.16,0x2b2724);E.bar(c+.6,2.08,DE+.09,.1,.08,.12,0xffd9a0,'glow');
    }
    E.bar(25.8,1.3,.1,.94,2.2,.08,0xa85a38);E.bar(26.1,1.25,.16,.05,.3,.05,0xb9b6ae,'metal');
    // Canopy over the shops on Main: sloped dark cloth with a deep front edge.
    awning(E,.5,24.6,4.42,3.6,DE,1.35,0x3a3a38,.28);
    // Balconies.
    const balcony=(F,a,b,green)=>{F.bar((a+b)/2,5.78,DE+.42,b-a,.12,.86,IRON,'metal');F.bar((a+b)/2,5.62,DE+.8,b-a,.2,.07,IRON,'metal');F.bar((a+b)/2,6.82,DE+.8,b-a,.07,.07,IRON,'metal');F.bar((a+b)/2,6.0,DE+.8,b-a,.05,.05,IRON,'metal');
      for(let s=a;s<=b+.01;s+=low?.5:.21)F.bar(s,6.4,DE+.8,.03,.84,.03,IRON,'metal');for(const s of [a,b]){F.bar(s,6.82,DE+.4,.06,.07,.8,IRON,'metal');for(let k=.1;k<.8;k+=.2)F.bar(s,6.4,DE+k,.03,.84,.03,IRON,'metal');}
      if(green)hedge.push([F,a+.1,b-.1,DE+.78,6.78,.24]);};
    const hedge=[];for(const [a,c] of bay)balcony(E,a-.42,c+.42);E.bar(12.9,5.78,DE+.2,25.2,.12,.4,IRON,'metal');for(const [a,c] of nb)balcony(N,a-.32,c+.32,true);
    // 14th Street ground floor: dark glass under a flat steel canopy.
    N.bar(5.9,1.75,.0,10,3.2,.05,0x17140f);glazing(N,.95,10.85,.55,3.3,.16,7,[.75],0x2a2c2d,{tint:[.46,.45,.42],bar:.09});N.bar(5.9,.38,.2,10,.36,.18,0x3c3a37);
    N.bar(12.4,1.4,.1,.94,2.4,.08,0x2b2320);
    N.bar(6,4.05,DE+1.15,12,.12,2.3,0x35383a,'metal');N.bar(6,4.08,DE+2.32,12.1,.3,.07,0x9da2a5,'metal');N.bar(6,3.86,DE+2.27,12,.14,.06,0x54382b);
    for(let s=.8;s<12;s+=2.2)N.bar(s,3.97,DE+1.2,.14,.03,.14,0xffdca6,'glow');
    // Gas meters in the alcove.
    E.bar((alc[0]+alc[1])/2,2.95,.03,alc[1]-alc[0],5.6,.05,0xd9c48f);
    const pipe=0x7f8688,A=alc[0];for(const [s,y,w2,h] of [[A+.9,2.4,.09,1.9],[A+1.25,3.3,.09,2.4],[A+1.55,3.4,.09,2.5],[A+1.95,3.5,.09,2.6],[A+2.3,3.5,.09,2.7],[A+2.6,3.6,.09,2.6],[A+3.0,1.7,.09,1.4],[A+1.9,1.35,2.6,.1],[A+2.1,2.35,2,.1],[A+1.9,.72,2.5,.12],[A+1.6,2.1,1.2,.08]])E.bar(s,y,.17,w2,h,.1,pipe,'metal');
    for(let k=0;k<6;k++){E.bar(A+.85+k*.42,1.02,.24,.27,.36,.24,0x9aa1a2,'metal');E.bar(A+.85+k*.42,1.02,.37,.16,.16,.03,0x5b6163,'metal');}
    // Signs, plain lettering.
    const y=yawOf(E),at=(F,s,h,d)=>F.at(s,h,d),sign=(t,F,s,h,d,w2,h2,yaw,o)=>{const q=at(F,s,h,d);lettering(t,q[0],q[1],q[2],w2,h2,yaw,o);};
    E.bar(12.6,4.78,DE+.98,2.8,.84,.1,0x26282a,'metal');sign('BRGR',E,12.6,4.78,DE+1.04,2.76,.8,y,{bg:'#1d1c1d',fg:'#f4f1ea',font:'Arial',lit:.3});
    sign('KITCHEN + BAR',E,12.6,3.5,DE+1.4,3.2,.24,y,{bg:'#3a3a38',fg:'#e8e5dc',font:'Arial',lit:.12});
    sign('BRGR KITCHEN + BAR',N,3.4,4.08,DE+2.37,3.8,.27,yawOf(N),{bg:'#4a3026',fg:'#efe9dc',font:'Arial',lit:.25});
    for(const f of [0,1]){const o=f?.09:-.09,yw=y+(f?Math.PI/2:-Math.PI/2);
      plate('BRGR',at(E,26.95+o,4.95,DE+.62),.72,2.7,yw,'#1d1c1d','#f6f2ea',.25,['#5a2028','#2a2224']);
      plate('KITCHEN + BAR',at(E,26.95+o,4.95,DE+1.32),.42,2.7,yw,'#1d1c1d','#f6f2ea',.25);
      plate('KILL DEVIL',at(E,1.0+o*1.6,9.55,DE+.98),1.12,5.3,yw,'#1a1416','#ff5340',.75,[]);
      plate('CLUB',at(E,1.0+o*1.6,6.62,DE+.98),1.0,.42,yw,'#1a1416','#f3efe8',.35,null);}
    E.bar(26.95,4.95,DE+.9,.16,2.76,1.34,0x232021,'metal');for(const h of [3.8,6.1])E.bar(26.95,h,DE+.15,.08,.08,.4,STEEL,'metal');
    E.bar(1.0,9.35,DE+.98,.27,6.1,1.2,0x1b1416,'metal');E.bar(1.0,12.45,DE+.98,.27,.3,.8,0x1b1416,'metal');for(const h of [7,9.5,11.6])E.bar(1.0,h,DE+.2,.1,.1,.5,STEEL,'metal');
    // Low patio walls with a clipped hedge.
    for(const [a,b] of [[BEDW[0],BEDW[1]],[BEDW[2],BEDW[3]],BEDN]){const B=front(a,b,1);B.bar(B.len/2,.44,.17,B.len,.46,.34,0xa3a19b);hedge.push([B,.1,B.len-.1,.17,.72,.2]);}
    greens(hedge);
  }

  function greens(list){
    const k=K.kit(),r=seeded(2560),P=[];for(const [F,a,b,d,y,q] of list)for(let s=a;s<b;s+=low?.4:.17)P.push([F.at(s+(r()-.5)*.1,y+(r()-.5)*.12,d+(r()-.5)*q),.5+.32*r(),[0x5f7f3c,0x6d8f45,0x4f6d35][r()*3|0]]);
    const o=new T.InstancedMesh(k.leafy||k.tuft,k.leafMat||k.bloomMat,P.length),M=new T.Object3D(),c=new T.Color();
    P.forEach(([p,s,t],i)=>{M.position.set(...p);M.rotation.y=r()*6.28;M.scale.setScalar(s);M.updateMatrix();o.setMatrixAt(i,M.matrix);o.setColorAt(i,c.set(t));});
    o.name='Main south • hedges';o.castShadow=o.receiveShadow=true;owner.add(o);eastDetail.push({o,box:[-160,55,-62,150],r:120});
  }
  // Blade signs. stack: letters one above another, with panel colors if given. null: level text. Otherwise turned.
  function plate(text,q,w,h,yaw,bg,fg,lit,stack){
    const W=stack===null?512:stack?256:128,H=stack===null?216:1024;
    const map=canvas(W,H,(g)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
      if(stack===null){g.font='700 120px Arial';g.fillText(text,W/2,H/2+6,W-40);return;}
      if(!stack){g.translate(W/2,H/2);g.rotate(-Math.PI/2);g.font='700 92px Arial';g.fillText(text,0,4,H-70);return;}
      const n=text.length,p=H/n;[...text].forEach((c,i)=>{if(stack.length){g.fillStyle=stack[i%2];g.fillRect(6,p*i+8,W-12,p-16);g.fillStyle=fg;}g.font=`700 ${Math.min(p*.86,190)|0}px Arial`;g.fillText(c,W/2,p*(i+.54));});});
    const m=S({map,roughness:.6,emissive:0xffffff,emissiveMap:map,emissiveIntensity:lit+look.dusk*.7});radial(m,'fixture');const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(...q);o.rotation.y=yaw;o.name='Main south • '+text;owner.add(o);
  }

  function tower(){
    // Glass stair tower on 14th, black steel with pale window frames. 1109030849589092.
    const L=[[.35,4.85],[5.15,7.55],[7.85,10.25],[10.55,13.1]],G={tint:[.66,.72,.74],bar:.05};
    for(const [P,n] of [[TN,9],[TW,2],[TE,5],[TS,8]]){const F=front(...P,1),l=F.len,up=P===TS;
      F.bar(l/2,6.7,-.06,l,13,.06,0x15181a);
      for(const [a,b] of L){if(up&&b<10.5)continue;const c=P===TW&&a<10?Math.min(l,2.1):l;glazing(F,.12,c-.12,a,b,.02,P===TW&&c<l?2:n,P===TN?1:[1],0x9ba2a5,G);}
      for(const y of [5,7.7,10.4,13.2])if(!up||y>10)F.bar(l/2,y,.05,l+.1,.3,.16,0x17191b,'metal');
      for(const s of [0,l])F.bar(s,6.75,.04,.24,13.1,.24,0x17191b,'metal');}
    quad('panel',[TN[0],TN[1],TS[0],TS[1]].map(([x,z])=>[x,13.3,z]),[0,1,0],[[0,0],[3,0],[3,2],[0,2]],Array(4).fill([.5,.5,.5]));
    const F=front(...TN,1);F.bar(4.6,3.35,.8,3.4,.22,1.5,0x1b1d1f,'metal');F.bar(4.6,1.5,.08,1.9,2.6,.06,0x101214);
  }

  function yard(){
    // Parking lot behind the theater.
    const c=[[-250.4,226.6],[-214.6,228.5],[-215.6,243],[-250.8,241.2]],P=c.map(([x,z])=>[x,.232,z]);
    quad('lot',P,[0,1,0],c.map(([x,z])=>[x/5,z/5]),Array(4).fill([1,1,1]));
    const at=(x,o)=>[x,.236,228.1+(x+211.7)*.053+o];
    for(let i=0;i<13;i++){const x=-216.7-i*2.8;quad('mark',[at(x,1.2),at(x+.11,1.2),at(x+.11,6.3),at(x,6.3)],[0,1,0],[[0,0],[1,0],[1,1],[0,1]],Array(4).fill([.8,.8,.77]));}
  }

  function street(){
    // Black lamps on the old lamp bases, so nothing new blocks the walk.
    const w=[[-206.2,186,'small'],[-207.3,206.5,'tall'],[-205.9,226.7,'tall'],[-209.5,231.8,'small'],[-211,244.4,'tall']],e=[[-189.9,181.6,'tall'],[-190.1,196.9,'small'],[-192.2,220.1,'small'],[-193.1,236.2,'tall'],[-193.2,246.1,'small']];
    const list=k=>[...w.filter(q=>q[2]===k).map(([x,z])=>[x,z,.057]),...e.filter(q=>q[2]===k).map(([x,z])=>[x,z,Math.PI+.057])];
    for(const k of ['tall','small'])streetLamps(owner,'Main south • '+k+' lamps',k,list(k),{box:[-160,55,-62,150],r:260});
    // Dark district banners on the tall poles.
    const map=canvas(256,512,(g,W,H)=>{g.fillStyle='#2c1b21';g.fillRect(0,0,W,H);g.fillStyle='#e6dfd6';g.textAlign='center';g.font='700 50px Arial';g.fillText('POWER',W/2,232);g.fillText('& LIGHT',W/2,288);g.fillRect(70,170,116,3);g.fillRect(70,316,116,3);});
    const m=S({map,roughness:.85,side:T.DoubleSide});radial(m,'fixture');
    for(const [x,z,k] of [...w,...e]){if(k!=='tall')continue;const s=x<-200?1:-1,o=new T.Mesh(new T.PlaneGeometry(.78,1.9),m);o.position.set(x+s*.56,4.35,z);o.rotation.y=.057;o.name='Main south • banner';owner.add(o);box(x+s*.5,5.32,z,.95,.05,.05,STEEL,.057,'metal');box(x+s*.5,3.38,z,.95,.05,.05,STEEL,.057,'metal');}
    // Round concrete pots.
    const shell={tall:[[.42,0],[.62,1.05],[.66,1.12],[.56,1.12],[.5,.9]],bowl:[[.3,0],[.62,.5],[.68,.58],[.58,.58],[.5,.44]]},conc=S({color:0x7d8082,roughness:.9,side:T.DoubleSide}),soil=S({color:0x2c2620,roughness:1});radial(conc,'fixture');radial(soil,'fixture');
    const k=K.kit(),r=seeded(2570),leaf=[],M=new T.Object3D();
    for(const [x,z,t] of POTS){const o=new T.Mesh(new T.LatheGeometry(shell[t].map(([a,b])=>new T.Vector2(a,b)),20),conc);o.position.set(x,.22,z);o.name='Main south • pots';o.castShadow=o.receiveShadow=true;owner.add(o);const h=t==='tall'?1.2:.72,q=new T.Mesh(new T.CircleGeometry(.52,16).rotateX(-Math.PI/2),soil);q.position.set(x,h,z);q.name='Main south • pots';owner.add(q);
      // A clipped evergreen in the tall pots, low plants in the bowls.
      const n=t==='tall'?(low?30:90):(low?8:18);for(let i=0;i<n;i++){const f=i/n,a=i*2.4,R=t==='tall'?.42*(1-f)+.04:.34*Math.sqrt(f);leaf.push([[x+Math.cos(a)*R,t==='tall'?h+.1+f*1.75:h+.06,z+Math.sin(a)*R],t==='tall'?.42+.2*r():.6+.3*r(),t==='tall'?0x33502f:[0x8f9a4d,0x7b8f45,0xa06a4a][r()*3|0]]);}}
    const o=new T.InstancedMesh(k.leafy||k.tuft,k.leafMat||k.bloomMat,leaf.length),c=new T.Color();leaf.forEach(([p,s,t],i)=>{M.position.set(...p);M.rotation.y=r()*6.28;M.scale.setScalar(s);M.updateMatrix();o.setMatrixAt(i,M.matrix);o.setColorAt(i,c.set(t));});o.name='Main south • pot plants';o.castShadow=true;owner.add(o);eastDetail.push({o,box:[-160,55,-62,150],r:120});
    // Chase is in the tower base at 1467 Main.
    lettering('Chase Bank',-188.95,4.62,222.6,3.6,.62,-Math.PI/2-.057,{bg:'#1f2427',fg:'#f2f4f5',font:'Arial',lit:.3});
    // The middle of 14th and Main is gray concrete inside red crossings, 253361733200413 and 1109030849589092.
    quad('core',[[-203.5,.0755,156.7],[-188.2,.0755,157.5],[-188.2,.0755,165.7],[-203.5,.0755,165.9]],[0,1,0],[[0,0],[5,0],[5,3],[0,3]],Array(4).fill([.20,.20,.195]));
    // Red concrete crossing at Truman.
    const Z=(x,o)=>247.0+(x+201)*.055+o,A=-208.4,B=-194.2;quad('slab',[[A,.0672,Z(A,.3)],[B,.0672,Z(B,.3)],[B,.0672,Z(B,3.4)],[A,.0672,Z(A,3.4)]],[0,1,0],[[0,0],[5,0],[5,1],[0,1]],Array(4).fill([.30,.125,.11]));
    // The same on Truman's south side, 143091954461073. It replaces a white ladder.
    cull(/^Lane dividers$/,(x,y,z)=>x>-210.5&&x<-191&&z>259.2&&z<264.6);
    {const Y=(x,o)=>260.4+(x+201)*.055+o,a=-208.9,b=-194.7,red=[.28,.135,.115],line=[.8,.8,.77],q=(k,o0,o1,y,c)=>quad(k,[[a,y,Y(a,o0)],[b,y,Y(b,o0)],[b,y,Y(b,o1)],[a,y,Y(a,o1)]],[0,1,0],[[0,0],[5,0],[5,1],[0,1]],Array(4).fill(c));
      // Walnut and Truman: gray concrete inside smooth red concrete crossings. 836163956986607, 196753368935236.
      const band=v=>quad('slab',v.map(([x,z])=>[x,.0650,z]),[0,1,0],[[0,0],[5,0],[5,1],[0,1]],Array(4).fill(red));
      band([[-118.3,251.35],[-96.35,252.55],[-96.2,254.98],[-118.0,253.55]]);band([[-99.42,254.75],[-96.2,254.98],[-97.0,268.26],[-100.19,268.1]]);band([[-118.0,253.55],[-114.67,253.75],[-115.67,267.01],[-118.59,266.86]]);
      q('slab',0,3.1,.0672,red);q('mark',-.32,-.02,.0675,line);q('mark',3.12,3.42,.0675,line);}
  }
}
