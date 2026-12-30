// The loader's decisions and the packing of the picture array, for a walk through the whole city. The real allocator, the real distances and sizes; no graphics card, no pictures: a simulation.
// node streamtest.mjs CITY.json [phone] [height=1440] [layers=N]
import fs from 'fs';import {Room} from '../../klein-store.js';
import {REACH,choose,evict,layers as plan,cells,half,sharp,farSize} from '../../klein-stream.js';
const city=JSON.parse(fs.readFileSync(process.argv[2])),phone=process.argv.includes('phone'),num=k=>+(process.argv.find(a=>a.startsWith(k+'='))||'').split('=')[1]||0;
const R=REACH[phone?'phone':'desktop'],H=num('height')||(phone?1266:1440),dots=H/2/Math.tan(67*Math.PI/360);
const L=Object.entries(city).map(([id,box])=>({id,box,sky:box.reflect&&(box.reflect.from||id),tier:0})),C=(w,h,p=16)=>[Math.ceil((w+2*p)/64),Math.ceil((h+2*p)/64)];
const reach=(b,p)=>{const [U,V]=b.box.frame,e=b.box.main,u=p.x*U[0]+p.z*U[1]+U[2],v=p.x*V[0]+p.z*V[1]+V[2],deep=Math.max(e.v1,...b.box.side.map(q=>q.v1));return Math.hypot(Math.max(e.u0-u,0,u-e.u1),Math.max(e.v0-v,0,v-deep));};
const spot=b=>{const [U,V]=b.box.frame,e=b.box.main,u=(e.u0+e.u1)/2-U[2],v=e.v0-8-V[2];return {x:u*U[0]+v*V[0],z:u*U[1]+v*V[1]};};
const order=p=>L.map(b=>[reach(b,p),b]).sort((x,y)=>x[0]-y[0]);
const layers=num('layers')||plan(L,R,reach,dots),room=new Room(64,layers),held=new Map(),st={loads:0,drops:0,refused:0,shrunk:0,peak:0,full:0};
function sky(b,x,q,last){const k=b.sky+x;let h=held.get(k);if(h){h.n++;return true;}const s=room.take(...q,last);if(!s)return false;held.set(k,{n:1,s});return true;}const gone=(b,x)=>{const h=held.get(b.sky+x);if(!--h.n){room.give(h.s);held.delete(b.sky+x);}};
let far=0,swaps=0;const farCells=(b,k)=>k===16?C(half(b.box.size[0]/8),half(b.box.size[1]/8),8):C(b.box.size[0]/8,b.box.size[1]/8,8);
function distant(b,d){const k=farSize(b.box,d,R,dots,b.k);if(b.k===k)return;const s=room.take(...farCells(b,k),true);if(!s)return;if(b.f){room.give(b.f);swaps++;}else{if(b.sky&&!sky(b,'-small',[3,3],true)){room.give(s);return;}far++;}b.f=s;b.k=k;}
function put(b,t){const [w,h]=b.box.size,q=t===2?C(w,h):C(half(w),half(h));if(!room.fits([q,...(b.sky&&!held.has(b.sky)?[[21,21]]:[])],()=>{}))return false;const s=room.take(...q);if(!s)return false;if(b.sky&&!sky(b,'',[21,21])){room.give(s);return false;}if(b.s){room.give(b.s);if(b.sky)gone(b,'');}else st.full++;b.s=s;b.tier=t;st.loads++;return true;}
function drop(b){room.give(b.s);b.s=null;b.tier=0;if(b.sky)gone(b,'');st.drops++;st.full--;}
// a walk past every wall: always on to the nearest one not yet visited, 4 m a step, then 200 jumps to anywhere
let p=spot(L[0]);const left=new Set(L),path=[p];while(left.size){let q=null,d=1e9;for(const b of left){const s=spot(b),e=Math.hypot(s.x-p.x,s.z-p.z);if(e<d){d=e;q=b;}}left.delete(q);const s=spot(q);for(let i=1;i<=Math.ceil(d/4);i++)path.push({x:p.x+(s.x-p.x)*Math.min(1,i*4/d),z:p.z+(s.z-p.z)*Math.min(1,i*4/d)});p=s;}
let r=7;const rnd=()=>(r=r*16807%2147483647)/2147483647;for(let i=0;i<200;i++)path.push(spot(L[Math.floor(rnd()*L.length)]));
const later=b=>{b.times=(b.times||0)+1;b.wait=ms+(b.times<4?0:3000*2**Math.min(b.times-3,5));b.left=reach(b,at);};let at=null,from=null,still=0;let ms=0,short=0,close=0,worst=1e9,blur=0;for(const p of path){at=p;if(!from||Math.hypot(p.x-from.x,p.z-from.z)>12){from=p;for(const b of L){if(b.times)b.wait=0;b.times=b.left=0;}}
  for(let go=0;go<12;go++){ms+=300;const l=order(p),q=choose(l,R,dots,ms);let did=0;for(const b of q.drop){drop(b);did++;}
    for(const [b,t] of q.load){if(put(b,t)||t===2&&!b.tier&&put(b,1)){did++;continue;}st.refused++;b.wait=ms+1500;const e=evict(l,b,reach(b,p),dots);if(e){did++;if(e[1]){if(put(e[0],1))st.shrunk++;else drop(e[0]);}else{drop(e[0]);later(e[0]);}}}for(const [d,b] of l)distant(b,d);if(!did&&go>5)break;}
  const l=order(p).filter(q=>q[0]<R.in).slice(0,R.max),m=l.filter(q=>!q[1].tier),z=l.filter(q=>q[1].tier<2&&q[0]<sharp(q[1].box,dots)-4);if(m.length){short++;worst=Math.min(worst,m[0][0]);if(m[0][0]<20)close++;}if(z.length)blur++;st.peak=Math.max(st.peak,st.full);}
{const p=path.at(-1),n0=st.loads;for(let go=0;go<400;go++){ms+=1000;const l=order(p),q=choose(l,R,dots,ms);for(const b of q.drop)drop(b);for(const [b,s] of q.load){if(put(b,s)||s===2&&!b.tier&&put(b,1))continue;b.wait=ms+1500;const e=evict(l,b,reach(b,p),dots);if(e){if(!(e[1]&&put(e[0],1))){drop(e[0]);later(e[0]);}}}}still=st.loads-n0;} // 400 s on one spot: how much is loaded again and again
const sh=L.map(b=>sharp(b.box,dots)).sort((a,b)=>a-b);
console.log(JSON.stringify({kind:'simulation',device:phone?'phone':'desktop',screenHeight:H,wholeWithinMetres:+sh[L.length>>1].toFixed(1),walls:L.length,farCopies:far,farResized:swaps,places:path.length,layers,paintMB:+(layers*16*1.332).toFixed(0),peakWallsInReach:st.peak,loads:st.loads,drops:st.drops,refused:st.refused,shrunk:st.shrunk,placesWithAWallStillWaiting:short,nearestWaitingMetres:short?+worst.toFixed(1):null,placesWhereAWallIsSofterThanTheScreen:blur,loadsWhileStanding400s:still,moved:room.moved,peakUse:+(room.peak/4096/layers).toFixed(2),endUse:+(room.used/4096/layers).toFixed(3)}));
