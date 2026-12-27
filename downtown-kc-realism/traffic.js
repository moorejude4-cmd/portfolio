// Phase 23. Road network, signal timing and driving rules. Plain data and math, no graphics,
// so tools/review can run it in Node. Coordinates are the unrotated city grid (x east, z south).
// Directions and lanes: 12th is one-way east with a bus lane, 13th and Truman's north drive are
// one-way west, the rest run both ways. Sources are listed in PHASE_23.md.
import {lane as grand} from './grand-street.js';
import {oak,n13,nTr} from './oak-street.js';
import {N as north12,mcW,mcE} from './twelfth-street.js';

const knots=(...p)=>t=>{let i=1;while(i<p.length-1&&t>p[i][0])i++;const [a,b]=p[i-1],[c,d]=p[i];return b+(d-b)*(t-a)/(c-a);};
const shift=(f,d)=>t=>f(t)+(typeof d==='number'?d:d(t));

// Center lines, read from the painted markings and the surveyed track.
export const mainSB=knots([-290,-175.57],[-136,-184.04],[-109,-185.62],[-84,-186.45],[-64,-187.2],[-48,-188.12],[-31,-189.12],[-14,-190.24],[6,-191.14],[23,-191.51],[93,-195.62],[141,-198.54],[168,-199.96],[228,-203.16],[256,-205.3],[264,-205.91],[305,-209.12],[333,-210.79],[522,-221.92]);
const surveyNB=knots([-290,-169.35],[-136,-177.82],[-102,-179.76],[-81.7,-180.25],[-52.3,-179.81],[-10.4,-181.62],[18.7,-184.03],[86.7,-187.95],[155.5,-191.9],[189,-193.74],[248.8,-198],[264.7,-199.01],[305.6,-202.04],[336.7,-204.13],[522,-213.92]);
// The surveyed northbound track runs within a metre of the mapped curb from 13th to Truman, too close
// for a 2.65 m car. Photos show it about 1.7 m off the curb, so ease it west there.
export const easeNB=knots([-40,0],[-16,.3],[2,.85],[20,.88],[104,.95],[150,1.05],[178,1.05],[192,.9],[200,.68],[208,.48],[216,.28],[226,0],[240,0]);
const ease=z=>z<-40||z>226?0:easeNB(z);
export const mainNB=z=>surveyNB(z)-ease(z);
export const trackShift=ease;
// Streetcar platforms on Main, by the middle of a stopped car. 209942724271811, 3924399834280052,
// 178531627478963 and 487703992472105 show each name pylon and shelter.
export const PLATFORMS=[{id:'metroS',name:'Metro Center',lane:'mainS',z:-112.6,side:-1},{id:'metroN',name:'Metro Center',lane:'mainN',z:-163,side:1},{id:'plS',name:'Power & Light',lane:'mainS',z:213.4,side:-1},{id:'plN',name:'Power & Light',lane:'mainN',z:201.2,side:1}];
export const walnut=knots([-290,-75.6],[-145,-83.75],[-110,-85.7],[-95,-86.7],[-55,-89.3],[-45,-90],[-5,-92.7],[27,-94.4],[48,-96],[95,-98.6],[148,-101.8],[198,-104.7],[240,-107.3],[275,-110.5],[297,-111.7],[320,-112.9],[345,-113],[440,-119]);
const balt=knots([-140,-277.6],[-128,-278.3],[-104,-279.6],[-80,-280.7],[-56,-282],[-32,-283],[-8,-284.4],[28,-286.2],[52,-287.2],[76,-288.4],[100,-290.2],[124,-291.4],[148,-292.8],[172,-294.8],[196,-296.4],[220,-298.3],[232,-299.3],[256,-301.7],[280,-302.8],[304,-304.6],[328,-305.3],[440,-311]);
const mcgee=z=>(mcW(z)+mcE(z))/2;
const t12=u=>x=>x<-190?-145.4+.022*(x+275)+(u-1.6)*1.15:north12(x)+u;
const t13=(w,e,o)=>x=>x<-98?11+.055*(x+140)+w:x<-86?t13(w,e,o)(-98.01)+(t13(w,e,o)(-86)-t13(w,e,o)(-98.01))*(x+98)/12:x<0?20.5+.056*(x+5)+e:x<14?t13(w,e,o)(-.01)+(t13(w,e,o)(14)-t13(w,e,o)(-.01))*x/14:20.5+.056*(x+5)+o;
const t14=knots([-330,153.2],[-306,154.7],[-284,156.5],[-230,159.9],[-212,161],[-185,162.4],[-130,165],[-115,165.8],[-90,167.6],[-30,170.9],[-10,172]);
const truN=knots([-300,249],[-270,250.6],[-215,254.6],[-165,257.4],[-90,261.7],[-60,263.3],[-20,266.1],[20,268.6],[89,273.2],[180,278.7],[330,287.7]);
const truS=knots([-306,309.5],[-260,317],[-212,324],[-197,326],[-119,330.4],[-60,333.5],[-10,335.6],[42,339],[120,342.6],[200,346],[330,350]);
// Grand narrows to four plain lanes south of Truman.
const grandAt=(u,s)=>z=>z<252?grand(u,z):z>300?knots([300,0],[350,-1.6],[440,-7])(z)+s:grand(u,252)+(s-grand(u,252))*(z-252)/48;

export {balt,truN};
const L=(id,street,dir,at,from,to,o={})=>({id,street,dir,at,from,to,...o});
export const LANES=[
  L('mainS','main','S',mainSB,-288,500,{rate:9}),L('mainN','main','N',mainNB,500,-288,{rate:9}),
  L('walS','walnut','S',shift(walnut,knots([-300,-2.3],[0,-2.3],[27,-1.35],[250,-1.3],[275,-1.45],[440,-1.3])),-288,430,{rate:4}),
  L('walN','walnut','N',shift(walnut,knots([-300,2.3],[0,2.3],[27,1.95],[250,1.95],[275,1.8],[440,1.8])),430,-288,{rate:4}),
  L('grdS','grand','S',grandAt(6.8,-10.8),-288,430,{rate:8}),L('grdN','grand','N',grandAt(13.9,-3.7),430,-288,{rate:8}),
  L('mcgS','mcgee','S',shift(mcgee,-1.6),-288,17,{rate:2}),L('mcgN','mcgee','N',shift(mcgee,1.6),14,-288),
  L('oakS1','oak','S',z=>oak(knots([28,6.65],[52,5.9])(Math.max(28,Math.min(52,z))),z),-288,440,{rate:4}),
  L('oakN','oak','N',z=>oak(knots([28,15.85],[52,13.35])(Math.max(28,Math.min(52,z))),z),440,-288,{rate:7}),
  L('balS','balt','S',shift(balt,-1.4),-131,430),L('balN','balt','N',shift(balt,1.45),430,-131,{rate:3}),
  L('12a','12','E',t12(1.6),-294,330,{rate:5}),L('12b','12','E',t12(4.9),-294,330,{rate:6}),L('12bus','12','E',t12(8.3),-294,330,{bus:true,rate:.9}),
  L('13n','13','W',t13(-.62,-.7,-3.1),330,-328,{rate:5}),L('13s','13','W',t13(2.05,2.9,.25),330,-328,{rate:5}),
  L('14E','14','E',shift(t14,knots([-330,1.25],[-215,1.25],[-180,1.5],[-10,1.45])),-328,-17.6,{rate:3}),
  L('14W','14','W',shift(t14,knots([-330,-1.25],[-215,-1.25],[-180,-1.7],[-100,-1.9],[-10,-2.1])),-13,-328),
  L('trN1','trumanN','W',shift(truN,-3),330,-289.5,{rate:4}),L('trN2','trumanN','W',shift(truN,3),330,-289.5,{rate:4}),
  L('trS1','trumanS','E',shift(truS,-3),-297,326),L('trS2','trumanS','E',shift(truS,3),-297,326),
];

// Stop lines (N, S, W, E sides) and curb lines [west, east, north, south] at each junction center.
export const JUNCTIONS=[
  {id:'B12',ns:'balt',ew:'12',S:-131,W:-284.5,E:-270.5,curb:[-281,-274.3,-147.5,-135.5],post:true,split:.4,offset:11},
  {id:'M12',ns:'main',ew:'12',N:-149.5,S:-129,W:-192,E:-167,curb:[-186.4,-174.2,-144,-133.7],offset:0},
  {id:'W12',ns:'walnut',ew:'12',N:-143.8,S:-123.6,W:-95.3,E:-72.6,curb:[-88,-77.8,-138.9,-128.8],offset:37},
  {id:'G12',ns:'grand',ew:'12',N:-138.8,S:-118.4,W:-.4,E:30.2,curb:[5.7,25.4,-133.6,-123.5],offset:21},
  {id:'C12',ns:'mcgee',ew:'12',N:-133,S:-113.2,W:107.1,E:126.6,curb:[114.7,121.8,-128.2,-118.1],split:.36,offset:58},
  {id:'O12',ns:'oak',ew:'12',N:-127.6,S:-107.4,W:204.9,E:240.6,curb:[212.1,234.6,-122.5,-112.4],offset:9},
  {id:'B13',ns:'balt',ew:'13',N:-6,S:15.4,W:-294.5,E:-275.8,curb:[-288.2,-281.8,.6,9.8],post:true,split:.42,offset:44},
  {id:'M13',ns:'main',ew:'13',N:.4,S:19.6,W:-198.6,E:-176.9,curb:[-194.4,-181.6,6.2,15.2],offset:6},
  {id:'W13',ns:'walnut',ew:'13',N:4.7,S:26.3,W:-106.4,E:-80.9,curb:[-95.6,-86.4,12.2,20.6],offset:70},
  {id:'G13',ns:'grand',ew:'13',N:9.8,S:34,W:-13,E:23.4,curb:[-2.9,17.3,17.4,26.7],offset:30},
  {id:'C13',ns:'mcgee',ew:'13',N:16.8,S:14,W:103.6,E:118.4,curb:[106,113,22.4,33],rule:'minor',minor:'mcgee'},
  {id:'O13',ns:'oak',ew:'13',N:19.6,S:45,W:197.2,E:232.6,curb:[203.6,226.1,27.5,38.2],offset:52},
  {id:'B14',ns:'balt',ew:'14',N:150.6,S:166.6,W:-308,E:-284.6,curb:[-297,-290.6,153.4,159.6],post:true,offset:18},
  {id:'M14',ns:'main',ew:'14',N:151.6,S:171.4,W:-211,E:-185.2,curb:[-202.6,-191.9,157.4,167.2],offset:15},
  {id:'W14',ns:'walnut',ew:'14',N:157.2,S:176,W:-112.8,E:-91.6,rule:'stop'},
  {id:'G14',ns:'grand',ew:'14',N:161.7,S:183.2,W:-17.6,curb:[-11.3,9,167.6,177.4],split:.62,offset:41},
  {id:'BT',ns:'balt',ew:'trumanN',N:238.8,S:258.8,E:-289.5,curb:[-304.6,-298.6,243,256.5],offset:26},
  {id:'MT',ns:'main',ew:'trumanN',N:244.6,S:266.4,W:-216,E:-190.8,curb:[-208.6,-195.6,249.2,262],offset:33},
  {id:'WT',ns:'walnut',ew:'trumanN',N:250,S:272.5,W:-120.4,E:-95.4,curb:[-112.6,-103.2,254.4,267.3],offset:63},
  {id:'GT',ns:'grand',ew:'trumanN',N:253.1,S:278,W:-23.6,E:9.4,curb:[-16.8,1.6,260.2,273.2],offset:12},
  {id:'OT',ns:'oak',ew:'trumanN',N:265.7,S:293,W:183.3,E:218.4,curb:[189.6,212.1,273.3,286.7],offset:74},
  {id:'BS',ns:'balt',ew:'trumanS',N:302.6,S:328.2,E:-297,curb:[-308.6,-301.8,304.6,321.6],offset:40},
  {id:'MS',ns:'main',ew:'trumanS',N:310.7,S:336.5,W:-221.4,E:-193.6,curb:[-212.4,-199.2,317.8,331.4],offset:47},
  {id:'WS',ns:'walnut',ew:'trumanS',N:320.6,S:342.2,W:-124.4,E:-100,curb:[-116.4,-106.6,323.6,337.4],offset:4},
  {id:'GS',ns:'grand',ew:'trumanS',N:322.2,S:348.2,W:-27.6,E:6.6,curb:[-16.4,-1.9,328.4,342.6],offset:28},
  {id:'OS',ns:'oak',ew:'trumanS',N:334.6,S:358.4,W:176.4,E:212.6,curb:[185.6,208.1,339,352.6],offset:56},
];

// ---- Signals. KCMO timing policy: walk comes up by itself, starts four seconds before the green,
// and its countdown runs out as the yellow begins. Green lengths follow KCTV5's December 2026 counts. ----
export const CYCLE=88,LEAD=4,YELLOW=3.6,CLEAR=1.6;
const byId=new Map(JUNCTIONS.map(j=>[j.id,j]));
export function phase(id,axis,time){
  const j=byId.get(id),green=CYCLE-2*(LEAD+YELLOW+CLEAR),g0=green*(j.split||.55),a=LEAD+g0+YELLOW+CLEAR;
  let t=(time+(j.offset||0))%CYCLE,g=g0;if(axis==='EW'){t=(t-a+CYCLE)%CYCLE;g=green-g0;}
  const end=LEAD+g,count=Math.min(18,g-8);
  return {car:t>=LEAD&&t<end?'g':t>=end&&t<end+YELLOW?'y':'r',walk:t<end-count?'walk':t<end?'count':'stop',left:t<end?Math.ceil(end-t):0};
}

// ---- Paths ----
const axisOf=d=>d==='N'||d==='S'?'NS':'EW',sign=d=>d==='S'||d==='E'?1:-1;
const RIGHT={N:'E',E:'S',S:'W',W:'N'},LEFT={N:'W',W:'S',S:'E',E:'N'};
const spot=(l,t)=>axisOf(l.dir)==='NS'?[l.at(t),t]:[t,l.at(t)];
function polyline(pts){
  const s=[0];let r=1e9;for(let i=1;i<pts.length;i++)s.push(s[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  for(let i=2;i<pts.length-2;i++){const [a,b,c]=[pts[i-2],pts[i],pts[i+2]],A=Math.hypot(b[0]-a[0],b[1]-a[1]),B=Math.hypot(c[0]-b[0],c[1]-b[1]),C=Math.hypot(c[0]-a[0],c[1]-a[1]),k=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))*2;if(k>1e-6)r=Math.min(r,A*B*C/k);}
  return {pts,s,len:s.at(-1),radius:r};
}
export function pointOn(e,s){
  const S=e.s;let lo=0,hi=S.length-1;while(hi-lo>1){const m=lo+hi>>1;if(S[m]<=s)lo=m;else hi=m;}
  const a=e.pts[lo],b=e.pts[hi],k=(s-S[lo])/((S[hi]-S[lo])||1);return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
}
const tangent=(l,t)=>{const a=spot(l,t-.6*sign(l.dir)),b=spot(l,t+.6*sign(l.dir)),d=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/d,(b[1]-a[1])/d];};
export function buildNetwork(){
  const edges=[],joints=JUNCTIONS.map(j=>({...j,held:[],queue:[]})),incoming=new Map(),outgoing=new Map();
  const add=e=>{e.i=edges.length;e.cars=[];edges.push(e);return e;};
  for(const l of LANES){
    const d=sign(l.dir),ns=axisOf(l.dir)==='NS',mine=joints.filter(j=>(ns?j.ns:j.ew)===l.street);
    const [inn,out]={S:['N','S'],N:['S','N'],E:['W','E'],W:['E','W']}[l.dir];
    let at=l.from,stops=mine.filter(j=>j[inn]!==undefined&&(j[inn]-l.from)*d>-1&&(l.to-j[inn])*d>-1).sort((a,b)=>(a[inn]-b[inn])*d);
    // A street that begins at a junction starts on its far side.
    const first=mine.find(j=>j[out]!==undefined&&Math.abs(j[out]-l.from)<6&&!stops.includes(j));
    const segment=(a,b,j,from)=>{const n=Math.max(2,Math.ceil(Math.abs(b-a)/2)),pts=[];for(let i=0;i<=n;i++)pts.push(spot(l,a+(b-a)*i/n));
      for(let k=0;k<3;k++)for(let i=1;i<n;i++)pts[i]=[(pts[i-1][0]+2*pts[i][0]+pts[i+1][0])/4,(pts[i-1][1]+2*pts[i][1]+pts[i+1][1])/4];
      const e=add({...polyline(pts),kind:'lane',lane:l,joint:j,next:[],a,b});
      if(j)(incoming.get(j.id)||incoming.set(j.id,[]).get(j.id)).push(e);
      if(from)(outgoing.get(from.id)||outgoing.set(from.id,[]).get(from.id)).push(e);
      if(!from){e.source=l.rate||0;}return e;};
    let from=first;
    for(const j of stops){if((j[inn]-at)*d>4)segment(at,j[inn],j,from);from=j;at=j[out]===undefined?undefined:j[out];if(at===undefined)break;}
    if(at!==undefined&&(l.to-at)*d>4)segment(at,l.to,null,from);
  }
  for(const j of joints){
    const I=incoming.get(j.id)||[],O=outgoing.get(j.id)||[];j.links=[];
    // Lanes of one approach, ordered from the driver's left to right.
    const order=(list,dir)=>list.filter(e=>e.lane.dir===dir&&!e.lane.bus).sort((a,b)=>{const k={S:-1,N:1,E:1,W:-1}[dir];return k*(a.lane.at(a.a)-b.lane.at(b.a));});
    const link=(a,b,turn)=>{
      const p=a.pts.at(-1),q=b.pts[0],u=tangent(a.lane,a.b),v=tangent(b.lane,b.a),D=Math.hypot(q[0]-p[0],q[1]-p[1]);
      let k1=D*.36,k2=k1;if(turn){const c=u[0]*v[1]-u[1]*v[0],w=[q[0]-p[0],q[1]-p[1]];k1=Math.max(2,(w[0]*v[1]-w[1]*v[0])/c*.72);k2=Math.max(2,(u[0]*w[1]-u[1]*w[0])/c*.72);}
      const pts=[];for(let i=0;i<=22;i++){const t=i/22,m=1-t;pts.push([0,1].map(k=>m*m*m*p[k]+3*m*m*t*(p[k]+u[k]*k1)+3*m*t*t*(q[k]-v[k]*k2)+t*t*t*q[k]));}
      const e=add({...polyline(pts),kind:'link',from:a,to:b,joint:j,turn,axis:axisOf(a.lane.dir)});e.limit=turn?Math.max(3.4,Math.min(7,Math.sqrt(2.1*e.radius))):20;a.next.push(e);j.links.push(e);};
    for(const dir of 'NESW'){
      const L=order(I,dir),on=e=>O.find(o=>o.lane===e.lane);
      for(const a of I.filter(e=>e.lane.dir===dir))if(on(a))link(a,on(a),0);
      if(!L.length)continue;
      const r=order(O,RIGHT[dir]),l=order(O,LEFT[dir]);
      if(r.length)link(L.at(-1),r.at(-1),1);if(l.length)link(L[0],l[0],-1);
    }
    // Two movements conflict when their sampled paths come within a car's width.
    for(const a of j.links){a.conflict=new Set();for(const b of j.links){if(a===b||a.from===b.from)continue;
      if(a.pts.some(p=>b.pts.some(q=>(p[0]-q[0])**2+(p[1]-q[1])**2<5.8)))a.conflict.add(b);}}
  }
  // Drop turns that end up nowhere useful, then keep every lane with a way out.
  return {edges,joints,sources:edges.filter(e=>e.source)};
}

// ---- Vehicles ----
// Mix by body style from Missouri registrations: cars 29.6%, utility vehicles 36.4%, pickups 25.4%,
// vans 6.3% (Alliance for Automotive Innovation, Missouri page). The split inside each group is my estimate.
const MIX={sedan:.22,hatchback:.076,suv:.22,bigsuv:.144,pickup:.254,van:.043,cargo:.02};
export const KINDS={sedan:{len:4.90,wide:1.84,base:2.83},hatchback:{len:4.32,wide:1.79,base:2.64},suv:{len:4.62,wide:1.87,base:2.69},bigsuv:{len:5.15,wide:2.02,base:3.05},pickup:{len:5.90,wide:2.03,base:3.69},van:{len:5.17,wide:2.0,base:3.09},cargo:{len:5.98,wide:2.06,base:3.75},bus:{len:12.3,wide:2.6,base:7.0},tram:{len:23.67,wide:2.65,base:14}};
const PAINT=[[.93,.93,.92,24],[.09,.09,.10,21],[.42,.43,.45,18],[.66,.67,.69,13],[.10,.19,.36,9],[.52,.07,.07,8],[.20,.23,.26,4],[.36,.31,.25,2],[.13,.24,.17,1]];
// Real service is every 10 to 15 minutes. The game runs one each way about every four.
const TRAM_GAP=230;
export function createTraffic({density=1,seed=7,max=110,trams=true}={}){
  const net=buildNetwork(),cars=[],free=[];let time=0,uid=0,s=seed,player=null;const tramLanes=net.edges.filter(e=>e.kind==='lane'&&e.source&&(e.lane.id==='mainS'||e.lane.id==='mainN')),due=[20,20+TRAM_GAP*.45];
  const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
  const pick=(list,w)=>{let t=0;for(const e of list)t+=w(e);t*=rnd();for(const e of list){t-=w(e);if(t<=0)return e;}return list.at(-1);};
  const share=(c,e)=>c.kind==='bus'||c.kind==='tram'?(e.turn?0:1):e.turn?(e.turn>0?.17:.13)*(e.to.lane.street==='mcgee'||e.to.lane.street==='14'?.6:1):1;
  const choose=c=>{const n=c.edge.next.filter(e=>c.kind!=='bus'&&c.kind!=='tram'||!e.turn);c.link=n.length?pick(n,e=>share(c,e)+1e-6):null;};
  function spawn(e,tram){
    const bus=e.lane.bus,kind=tram?'tram':bus?'bus':pick(Object.keys(MIX),k=>MIX[k]),k=KINDS[kind],at=k.len/2;
    const last=[...e.cars.map(c=>c.s-c.k.len/2),...e.next.flatMap(n=>n.cars.map(c=>e.len+c.s-c.k.len/2))].reduce((m,v)=>Math.min(m,v),1e9);if(last<at+k.len/2+7)return false;
    const c={id:uid++,kind,k,edge:e,prev:null,s:at,v:Math.min(9.5,Math.max(1,(last-k.len)*.5)),a:0,color:kind==='cargo'?[.93,.93,.92]:pick(PAINT,p=>p[3]).slice(0,3),cruise:tram?9.2:10.4*(.9+.18*rnd()),wait:0,gap:1.7+rnd()*1.1,head:1.15+rnd()*.5,granted:null,turned:0,brake:false,dwell:0,spin:0};
    if(tram){c.stops=PLATFORMS.filter(p=>p.lane===e.lane.id).map(p=>({...p,left:15+rnd()*9})).sort((p,q)=>(p.z-q.z)*(e.lane.dir==='S'?1:-1));c.dir=e.lane.id;}
    choose(c);e.cars.push(c);cars.push(c);return true;
  }
  const drop=(list,c)=>{const i=list.indexOf(c);if(i>=0)list.splice(i,1);};
  // Position a given distance ahead of the car's center along its route.
  function along(c,d){
    let s=c.s+d,e=c.edge;
    if(s<0&&c.prev){s+=c.prev.len;if(s<0&&c.prev2)return pointOn(c.prev2,Math.max(0,c.prev2.len+s));return pointOn(c.prev,Math.max(0,s));}
    if(s>e.len){let n=e.kind==='link'?e.to:c.link;if(n){s-=e.len;if(s>n.len&&n.kind==='link'){s-=n.len;n=n.to;}return pointOn(n,Math.min(n.len,s));}}
    return pointOn(e,Math.max(0,Math.min(e.len,s)));
  }
  function pose(c){const h=c.k.base/2,f=along(c,h),b=along(c,-h);return [(f[0]+b[0])/2,(f[1]+b[1])/2,Math.atan2(-(f[1]-b[1]),f[0]-b[0])];}
  // Distance to the nearest thing ahead and its speed.
  function ahead(c){
    let gap=1e9,v=0;const half=c.k.len/2,look=(o,d)=>{const g=d-half-o.k.len/2;if(g<gap){gap=g;v=o.v;}};
    const e=c.edge;for(const o of e.cars)if(o!==c&&(o.s>c.s||o.s===c.s&&o.id<c.id))look(o,o.s-c.s);
    let base=e.len-c.s,n=e.kind==='link'?e.to:c.link;
    if(e.kind==='link')for(const q of e.from.next)if(q!==e)for(const o of q.cars)if(o.s>c.s&&o.s<c.s+half+o.k.len/2+3&&o.s-o.k.len/2<10.5)look(o,o.s-c.s);
    if(e.kind==='lane')for(const q of e.next)if(q!==n)for(const o of q.cars)if(o.s-o.k.len/2<9)look(o,base+o.s);
    for(let hop=0;n&&base<60&&hop<3;hop++){let m=null;for(const o of n.cars)if(o!==c&&(!m||o.s<m.s))m=o;if(m){look(m,base+m.s);break;}
      // The tail of something longer that has moved on to the next edge.
      base+=n.len;n=n.kind==='link'?n.to:null;}
    if(player){for(let d=half;d<half+16;d+=.8){const p=along(c,d);if(Math.hypot(p[0]-player[0],p[1]-player[1])<c.k.wide/2+.75){const g=d-half-1.3;if(g<gap){gap=g;v=0;c.held=true;}break;}}}
    return [gap,v];
  }
  const room=(c,l)=>{let near=1e9;for(const o of l.to.cars)near=Math.min(near,o.s-o.k.len/2);
    // Cars already inside and heading for the same lane need space too.
    for(const q of l.joint.links)if(q.to===l.to)for(const o of q.cars)if(o!==c&&!(q.from===l.from))near-=o.k.len+3;
    if(near>1e8)return true;const inside=l.cars.reduce((t,o)=>t+o.k.len+2.5,0);return near-inside>c.k.len+2||l.to.cars.some(o=>o.s<16&&o.v>4);};
  const oncoming=(l,horizon)=>l.joint.links.some(q=>l.conflict.has(q)&&!(q.turn<0)&&q.from.cars.some(o=>o.link===q&&(q.from.len-o.s)/Math.max(o.v,2.5)<horizon&&(o.v>1.2||o.granted===q)));
  function permit(c,dist){
    const l=c.link,j=l.joint;if(c.granted===l)return true;
    // Only the first car in a lane may claim the junction; one behind a waiting car would block it for good.
    if(c.edge.cars.some(o=>o!==c&&o.s>c.s&&o.granted!==o.link))return false;
    const reach=Math.max(7,c.v*c.v/4.4+4);if(dist>reach)return j.rule?j.rule==='minor'&&c.edge.lane.street!==j.minor:phase(j.id,l.axis,time).car==='g';
    const clear=()=>!j.held.some(o=>l.conflict.has(o.link||o.edge)||l.conflict.has(o.pass))&&room(c,l);
    const grant=()=>{c.granted=l;c.pass=l;j.held.push(c);return true;};
    if(!j.rule){
      const p=phase(j.id,l.axis,time).car;
      if(p==='r')return false;
      if(p==='y'&&!(l.turn<0&&c.wait>2.5&&dist<3)&&dist>c.v*c.v/7)return false;
      if(!clear())return false;
      if(l.turn<0&&p==='g'&&oncoming(l,5.2))return false;
      return grant();
    }
    if(j.rule==='minor'&&c.edge.lane.street!==j.minor)return clear()&&grant();
    // Stop sign: come to rest first, then go in order of arrival.
    if(dist<2.4&&c.v<.25&&c.stopped===undefined){c.stopped=time;j.queue.push(c);}
    if(c.stopped===undefined||time-c.stopped<1.1)return false;
    if(j.rule==='stop'&&j.queue.some(o=>o!==c&&o.stopped<c.stopped&&l.conflict.has(o.link)&&room(o,o.link)))return false;
    if(j.rule==='minor'&&oncoming(l,5.5))return false;
    if(!clear())return false;drop(j.queue,c);return grant();
  }
  function step(dt){
    time+=dt;
    tramLanes.forEach((e,i)=>{if(trams&&time>due[i]&&spawn(e,true))due[i]=time+TRAM_GAP*(.9+.2*rnd());});
    for(const e of net.sources)if(cars.length<max&&rnd()<e.source*density*dt/60)spawn(e);
    for(const c of cars){
      c.held=false;let [gap,vl]=ahead(c),limit=c.cruise;const e=c.edge,half=c.k.len/2,left=e.len-c.s;
      if(e.kind==='link')limit=Math.min(limit,e.limit);
      else if(c.link){
        const dist=left-half;if(!permit(c,dist)){if(dist<gap){gap=Math.max(.02,dist+c.gap-.5);vl=0;}}
        limit=Math.min(limit,Math.sqrt(c.link.limit**2+3.2*Math.max(0,left)));
      }
      // Streetcars stop at each platform, then ring the bell and pull out.
      if(c.stops?.length&&e.kind==='lane'){const p=c.stops[0],z=pointOn(e,c.s)[1],d=(p.z-z)*(e.lane.dir==='S'?1:-1);
        if(d<-3)c.stops.shift();else if(d<70){if(d<.5&&c.v<.15){c.dwell+=dt;c.open=c.dwell>1.2&&p.left-c.dwell>2.5;if(c.dwell>p.left){c.stops.shift();c.dwell=0;c.open=false;c.ding=(c.ding||0)+1;}}const g=Math.max(.02,d+c.gap-.12);if(p===c.stops[0]&&g<gap){gap=g;vl=0;}}}
      // Buses serve the stop on 12th east of Grand.
      if(c.kind==='bus'&&!c.served&&e.lane?.bus){const x=pointOn(e,c.s)[0],d=62-x;if(d>-1&&d<60&&d<gap+half){if(d<1.2&&c.v<.3){c.dwell+=dt;if(c.dwell>16)c.served=true;}const g=d+c.gap;if(g<gap){gap=Math.max(.02,g);vl=0;}}}
      const want=c.gap+Math.max(0,c.v*c.head+c.v*(c.v-vl)/(2*Math.sqrt(1.7*2.4))),g=Math.max(gap,.05),A=c.kind==='tram'?.95:c.kind==='bus'?1.05:1.75;
      let a=A*(1-(c.v/limit)**4-(gap<1e8?(want/g)**2:0));a=Math.max(-7,Math.min(A,a));if(c.v<.05&&a<0)a=0;
      c.v=Math.max(0,Math.min(c.v+a*dt,c.cruise*1.05));if(gap<.06&&c.v<1)c.v=0;c.a+=(a-c.a)*Math.min(1,dt*6);
      // A streetcar held by someone on the track rings again every few seconds.
      if(c.kind==='tram'&&c.held&&time-(c.rang||-9)>4){c.rang=time;c.ding=(c.ding||0)+1;}
      c.brake=c.a<-.55||c.v<.35;c.wait=c.v<.35?c.wait+dt:0;
    }
    for(let i=cars.length-1;i>=0;i--){
      const c=cars[i],d=c.v*dt;c.s+=d;c.spin+=d/.34;
      if(c.edge.kind==='lane'&&c.s>c.edge.len-c.k.len/2+.0&&c.link&&c.granted!==c.link){c.s=Math.min(c.s,c.edge.len-c.k.len/2);c.v=0;}
      while(c.s>c.edge.len){
        const e=c.edge,n=e.kind==='link'?e.to:c.link;drop(e.cars,c);
        if(!n){release(c);cars.splice(i,1);break;}
        c.s-=e.len;c.prev2=c.prev;c.prev=e;c.edge=n;n.cars.push(c);if(n.kind==='link'){c.stopped=undefined;}else{c.granted=null;choose(c);}
      }
      if(c.pass&&c.edge.kind==='lane'&&c.edge!==c.pass.from&&c.s>c.k.len/2+.6)release(c);
    }
  }
  function release(c){if(c.pass){drop(c.pass.joint.held,c);c.pass=null;}}
  return {net,cars,step,pose,along,get time(){return time;},set time(v){time=v;},setPlayer(p){player=p;}};
}
