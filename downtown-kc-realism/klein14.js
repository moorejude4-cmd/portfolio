// FLUX.2 Klein views of the running game, projected back onto the real building they show. Made by tools/klein (one command per building).
// Paint: one sheet per building. The front is laid out along the street and height. Anything standing well in front of it, and every
// large side face, has a patch of its own, so each surface shows only what the cameras saw there.
// Guide: a small second picture. How deep the surface sits, how much more of the scene's own light it returns, and a slight tilt per pane.
// Light is a share of whatever light the game has at that moment, so it follows the time of day. It never glows by itself.
// Glass keeps moving reflections: Klein repainted what the panes look at, and the game mirrors it from wherever the camera is.
// ?klein=off shows the building without any of it.
// Pictures come and go with the distance: full size within reach, an eighth of the size for everything else.
import * as T from './vendor/three.module.js';
import {options} from './options.js';
import {picture,openPack,closePack} from './pack14.js';
import {makeStore,rowOf} from './klein-store.js';
import {knit,remember,stats as knitting} from './klein-knit.js';
import {REACH as REACHES,choose,evict,layers,half,farSize} from './klein-stream.js';
const Q=new URLSearchParams(location.search);
const REACH=options.mobile?REACHES.phone:REACHES.desktop;
export const klein={on:Q.get('klein')!=='off'||+Q.get('kleinspare')>0,list:[],store:null,materials:0,split:0,stats:{loads:0,drops:0,full:0,far:0,waiting:0,shared:0},update(){}};
const keyOf=(o,m)=>o.name+'|'+m.name+'|'+(m.metalness>.8?'mirror':m.transparent?'clear':'solid');
const image=async url=>createImageBitmap(await fetch(url).then(r=>{if(!r.ok)throw Error(r.status+' '+url);return r.blob();}),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
const breathe=()=>new Promise(r=>{let done=0;const go=()=>{if(!done++)r();};requestAnimationFrame(go);setTimeout(go,60);});
// One copy of a picture however many walls use it: neighbours that share a view of the street name the same file. Holds the place in the array.
const held=new Map();
async function hold(key,make){let h=held.get(key);if(h){h.n++;klein.stats.shared++;return h.p;}h={n:1,p:make()};held.set(key,h);let r=null;try{r=await h.p;}finally{if(!r)held.delete(key);}return r;}
function letGo(key){const h=held.get(key);if(!h||--h.n)return;held.delete(key);h.p.then(r=>r?.free());}
async function load(url,pad,size=2,last=false){ // into the shared array, whole (2) or half (1). last: far copies lie together, out of the way. Phones take the file that is already packed for their chip
  const S=klein.store;if(S.block&&options.mobile){let t=await picture(url,true),cut=size===1?1:0;if(!t.isCompressedTexture){t.dispose();t.image?.close?.();if(!url.endsWith('-small.webp'))throw Error('no packed copy of '+url);t=await picture(url.replace('-small',''),true);cut+=3;if(!t.isCompressedTexture)throw Error('no packed copy of '+url);} // walls packed before the far copies had files of their own: the full file holds an eighth too
    if(cut&&t.mipmaps.length>cut){t.mipmaps=t.mipmaps.slice(cut);t.image={width:t.mipmaps[0].width,height:t.mipmaps[0].height};}const r=await S.putPaint(t,0,last);t.dispose();return r;}
  let im=await image(url);if(size===1){const n=await createImageBitmap(im,{resizeWidth:half(im.width),resizeHeight:half(im.height),resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'});im.close();im=n;}
  const r=await S.putPaint(im,pad,last);im.close();return r;
}
const GPU={[T.RGBA_ASTC_4x4_Format]:'astc-4x4-unorm-srgb',[T.RGB_ETC2_Format]:'etc2-rgb8unorm-srgb',[T.RGBA_ETC2_EAC_Format]:'etc2-rgba8unorm-srgb',[T.RGBA_BPTC_Format]:'bc7-rgba-unorm-srgb'};
export async function klein14(city,renderer,spot){
  klein.renderer=renderer;
  if(!klein.on||!options.gpu||options.low)return;
  const only=Q.get('klein'),dir='./assets/klein/',get=f=>fetch(dir+f).then(r=>r.ok?r.json():null).catch(()=>null);
  // One index for the whole city: the numbers of every wall. Without it, one file a wall as before.
  let all=await get('city.json');if(!all){const names=await get('buildings.json')||[];all=Object.fromEntries(await Promise.all(names.map(async n=>[n,await get(n+'/building.json')])));}
  for(const [id,box] of Object.entries(all))if(box&&(!only||only==='on'||only.split(',').includes(id)))klein.list.push({id,box,dir:dir+id+'/',sky:dir+(box.reflect?.from||id)+'/reflect-'+options.time,far:null,near:null,full:false,busy:false});
  const spare=+Q.get('kleinspare')||0;if(!klein.list.length&&!spare)return; // rows for walls that arrive while the game is open: tools/klein
  let phone=null;if(options.mobile&&klein.list.length){const t=await picture(klein.list[0].dir+'paint.webp',true).catch(()=>null);phone=t?.isCompressedTexture&&GPU[t.format]||null;t?.dispose();}
  const L=klein.list;for(const b of L)b.tier=0;
  klein.dots=()=>{const c=klein.camera,h=renderer.domElement.height||innerHeight;return spare?1e6:h/2/Math.tan((c?.fov||67)*Math.PI/360);}; // pixels a metre, one metre away. Never less than what is drawn. Photographs for new paint (kleinspare) always show the whole picture
  klein.store=await makeStore(renderer,{walls:L.length+spare,tones:L.reduce((n,b)=>n+b.box.parts.length+b.box.glass.length,0)+spare*80,paintLayers:Math.min(+Q.get('kleinlayers')||99,layers(L,REACH,reach,klein.dots(),spare)),guideLayers:Math.ceil(((spare+Math.min(L.length,REACH.max))*2700/.7+L.length*760)/16384)+1,pack:Q.get('kleinpack')!=='off',phone});
  klein.store.moved=m=>{for(const b of L){const s=b.near||b.far;if(s&&(m.has(s.paint?.slot)||m.has(s.view?.slot)))point(b,s);}}; // the picture lies somewhere else in the array now
  const o=await makeIndex(city);L.forEach((b,i)=>{b.n=i+1;const r=rowOf(b,options.time,(id,n)=>console.warn('Klein: more patches than a row holds',id,n));klein.store.write(b.n,0,...r);try{claim(o,b);}catch(e){console.warn('Klein projection unavailable:',b.id,e);}});
  klein.pieces=join(city);klein.materials=variants.size;
  if(Q.get('reuse')==='on')await reuse(city).catch(e=>console.warn('Shared materials unavailable:',e));
  if(spot){klein.at={x:spot.x,z:spot.z};for(const [b,t] of choose(order(spot),REACH,klein.dots(),0,REACH.max).load)await distant(b).then(()=>bring(b,t)).catch(e=>console.warn('Klein pictures not loaded',b.id,e));}
  let later=0;klein.next=0;klein.now=0;
  klein.update=(p,ms)=>{
    if(ms<klein.next)return;klein.next=ms+300;klein.now=ms;klein.at={x:p.x,z:p.z};if(!klein.from||Math.hypot(p.x-klein.from.x,p.z-klein.from.z)>12){klein.from=klein.at;for(const b of klein.list){if(b.times)b.wait=0;b.times=b.left=0;}}const L=order(p),{drop:off,load:want,on}=choose(L,REACH,klein.dots(),ms);
    for(const b of off)drop(b);for(const [b,t] of want)again(b,t,ms); // first make room, then fill it
    if(later<3&&!on)for(const [d,b] of L)if((!b.far||REACH.tiny&&b.far.eighth!==farSize(b.box,d,REACH,klein.dots(),b.far.eighth))&&!b.busy&&!(b.farWait>ms)){later++;b.busy=true;distant(b).then(ok=>{if(!ok)b.farWait=ms+20000;}).catch(e=>{b.farWait=ms+20000;console.warn('Klein far copy not loaded',b.id,e);}).finally(()=>{later--;b.busy=false;if(!klein.list.some(q=>q.busy))closePack();});if(later>=3)break;} // small copies of everything else, nearest first
  };
}
const order=p=>klein.list.map(b=>[reach(b,p),b]).sort((x,y)=>x[0]-y[0]),near=(p,r)=>order(p).filter(q=>q[0]<r).map(q=>q[1]);
// Metres from a point to the painted part of a building.
export function reach(b,p){const [U,V]=b.box.frame,e=b.box.main,u=p.x*U[0]+p.z*U[1]+U[2],v=p.x*V[0]+p.z*V[1]+V[2],deep=Math.max(e.v1,...b.box.side.map(q=>q.v1));return Math.hypot(Math.max(e.u0-u,0,u-e.u1),Math.max(e.v0-v,0,v-deep));}
// Tells the shader where a wall's pictures are now. One small write, everything changes at once.
function point(b,s){const S=klein.store,i=b.n,no=[0,0,1,1];S.write(i,7,...(s?.paint?.rect||no),...(s?.guide?.rect||no),...(s?.view?.rect||no),s?.paint?.layer??0,s?.paint&&s?.guide?s.guide.layer:-1,s?.view?s.view.layer:-1);}
const undo=s=>{if(!s)return;s.paint?.free();s.guide?.free();if(s.view)letGo(s.key);};
// All of a wall's pictures or none: without room for one of them the others go back.
async function fetchSet(b,size,far=8){
  const S=klein.store,small=!size,x=small?'-small':'',key=b.sky+x,s={key},pad=small?8:16,[w,h]=b.box.size,k=small?far:size===1?2:1;
  if(!S.fits([[w/k,h/k,pad],...(b.box.reflect&&!held.has(key)?[small?[160,160,8]:[1280,1280,16]]:[])]))return null;
  const jobs=[load(b.dir+'paint'+x+'.webp',pad,small?far===16?1:2:size,small).then(r=>{s.paint=r;}),(small?image(b.dir+'guide-small.png').catch(()=>image(b.dir+'guide.png')):image(b.dir+'guide.png')).then(im=>{s.guide=S.putGuide(im);im.close();}),b.box.reflect?hold(key,()=>load(b.sky+x+'.webp',small?8:16,2,small)).then(r=>{s.view=r;}):null];
  const bad=(await Promise.allSettled(jobs)).find(r=>r.status==='rejected');if(bad||!s.paint||!s.guide||b.box.reflect&&!s.view){undo(s);if(bad)throw bad.reason;return null;}return s;
}
// The far copy: an eighth of the size, stays for the visit. It already has more detail than the screen shows from outside the reach.
async function distant(b,far=farSize(b.box,klein.at?reach(b,klein.at):0,REACH,klein.dots(),b.far?.eighth)){if(b.far?.eighth===far)return true;if(options.mobile)await openPack(klein.renderer);let s=await fetchSet(b,0,far);if(!s&&far===8&&!b.far){far=16;s=await fetchSet(b,0,far);}if(!s)return !!b.far;s.eighth=far;const old=b.far;b.far=s;if(old)undo(old);else klein.stats.far++;if(!b.full)point(b,s);return true;}
// A wall that had to make room stays away for a while, longer every time, until the walker has moved on. Otherwise two walls would take turns forever.
function later_(b){b.times=(b.times||0)+1;b.wait=klein.now+(b.times<4?0:3000*2**Math.min(b.times-3,5));b.left=reach(b,klein.at);}
async function bring(b,size=2){
  const s=await fetchSet(b,size);if(!s){klein.stats.waiting++;const p=klein.at;if(p){const l=order(p),e=evict(l,b,reach(b,p),klein.dots());if(e){if(e[1])await swap(e[0],1);else{drop(e[0]);later_(e[0]);}}}return false;}
  const old=b.near;if(!old)klein.stats.full++;b.near=s;b.tier=size;b.full=true;point(b,s);undo(old);klein.stats.loads++;return true;}
async function swap(b,size){b.busy=true;try{const s=await fetchSet(b,size);if(s){const old=b.near;b.near=s;b.tier=size;point(b,s);undo(old);}else drop(b);}catch(e){drop(b);}b.busy=false;}
async function again(b,size,ms){b.busy=true;try{if(options.mobile)await openPack(klein.renderer);if(!b.far)await distant(b);await breathe();if(!await bring(b,size)&&!(size===2&&!b.tier&&await bring(b,1)))b.wait=Math.max(b.wait||0,ms+1500);}catch(e){console.warn('Klein pictures not loaded',b.id,e);b.wait=ms+20000;}b.busy=false;if(!klein.list.some(q=>q.busy))closePack();}
function drop(b){if(!b.near)return;const s=b.near;point(b,b.far);b.near=null;b.full=false;b.tier=0;undo(s);klein.stats.drops++;klein.stats.full--;}
// A new version of one wall, or a new wall's pictures, in the running game. Nothing is compiled again: other numbers, other pictures, same shader.
export async function renew(id,box,files){
  const b=klein.list.find(q=>q.id===id);if(!b)return false;b.box=box;const old=[b.near,b.far];b.near=b.far=null;b.full=false;b.tier=0;held.delete(b.sky);held.delete(b.sky+'-small');if(files)b.dir=files;klein.store.write(b.n,0,...rowOf(b,options.time));tonesOf(b);const ok=await bring(b);undo(old[0]);undo(old[1]);return ok;
}
// Shared Klein materials for walls that have no picture of their own (?reuse=on, off until it has been looked at).
const TILES=[['brick',/brick/i,'b14-brick.jpg',2,.0667],['stone',/stone|terra|limestone|granite|cornice|ashlar|cream/i,'b14-stone.jpg',2.4,0],['wall',/concrete|garage|deck|slab|precast|Building|Street|Boulevard|Avenue|Lofts|Apartments|Hotel|12th|Oak|Midland/i,'b14-wall.jpg',2.4,0]];
const NOT=/tree|leaf|leaves|plant|flower|hedge|shrub|evergreen|boxwood|vinca|ground|paving|sidewalk|curb|asphalt|street( life|light)|road|lamp|light|sign|car|traffic|tram|streetcar|guest|sky|glass|pane|mirror|rail|roof|canopy|awning|cloth|marking|zebra|platform|signal|signals|hydrant|bench|14th benchmark/i;
async function reuse(city){
  const T_=[];for(const [name,test,file,metres,row] of TILES){const t=await new T.TextureLoader().loadAsync('./assets/textures/'+file);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.name='shared '+name;const c=new OffscreenCanvas(16,16),g=c.getContext('2d');g.drawImage(t.image,0,0,16,16);const d=g.getImageData(0,0,16,16).data,mean=[0,0,0];for(let i=0;i<d.length;i+=4)for(let j=0;j<3;j++)mean[j]+=(d[i+j]/255)**2.2/256;T_.push([test,{name,tile:t,metres,row,mean}]);}
  klein.shared=0;city.traverse(o=>{if(!o.isMesh||NOT.test(o.name))return;for(const m of [].concat(o.material)){if(!m.isMeshStandardMaterial||m.transparent||m.metalness>.5||m.userData.klein||m.userData.b14||m.userData.reuse||m.map&&!/heritage|brick-color|concrete-color|terra-color/.test(m.map.image?.src||''))continue;const t=T_.find(t=>t[0].test(o.name+" "+m.name));if(t){m.userData.reuse=t[1];klein.shared++;}}});
}
// All pieces of an object in one object again, see klein-knit.js
export function join(city){const t=performance.now();knit(city,{own:o=>o.userData.kw>0?[o.userData.kw,o.userData.kt||0]:null,same:m=>(plainOf.get(m)||m).uuid+(m.userData.kleinGlass?'g':m.userData.klein?'p':'')+(m.vertexColors?'c':'')});return {...knitting,ms:Math.round(performance.now()-t)};}
// Marks every surface that belongs to a wall: which row of the table it reads. Buildings share parts (window frames, panes, storefront pieces drawn as copies of one
// shape). A part that is already another wall's is divided, and this wall's pieces become an object of their own. Materials are never copied for a wall:
// each has one painted version for the whole city.
const variants=new Map(),plainOf=new Map();
function painted(m,glass){const base=plainOf.get(m)||m,k=base.uuid+(glass?'|g':'');let v=variants.get(k);if(!v){v=copy(base);v.userData.klein=1;delete v.userData.kleinGlass;if(glass)v.userData.kleinGlass=1;variants.set(k,v);plainOf.set(v,base);}return v;}
// Every kind of surface of a wall has a place in the table for its colour correction, whether it has one or not
let toneNext=1;function tonesOf(b){const k=[...new Set([...b.box.parts,...b.box.glass])];if(!b.tones||k.some(q=>!b.tones.has(q))){b.tones=new Map(k.map(q=>[q,toneNext++]));}for(const [q,i] of b.tones){const t=b.box.tone?.[q];klein.store.tone(i,t?[...t,1]:[1,1,1,0]);}}
const toneOf=(b,o)=>{for(const m of [].concat(o.material)){const t=b.tones.get(keyOf(o,m));if(t)return t;}return 0;};
async function makeIndex(city){const keys=new Map(),mats=new Map(),put=(M,k,o)=>{let l=M.get(k);l?l.push(o):M.set(k,[o]);},I=klein.index={add(o){for(const m of [].concat(o.material))if(m.isMeshStandardMaterial){put(keys,keyOf(o,m),o);put(mats,plainOf.get(m)||m,o);}},of(b){const s=new Set();for(const k of [...b.box.parts,...b.box.glass])for(const o of keys.get(k)||[])s.add(o);return s;},keys,mats};city.traverse(o=>{if(o.isMesh)I.add(o);});return I;}
function claim(I,b){
  tonesOf(b);
  const n=b.n,found=[];for(const [list,g] of [[b.box.parts,false],[b.box.glass,true]])if(!g||b.box.reflect)for(const k of new Set(list))for(const o of I.keys.get(k)||[])found.push([o,k,g]);
  const wear=(o,k,g)=>{const swap=m=>m.isMeshStandardMaterial&&keyOf(o,m)===k?painted(m,g):m;o.material=Array.isArray(o.material)?o.material.map(swap):swap(o.material);o.userData.kw=n;o.userData.kt=b.tones.get(k)||0;};
  for(const [o,k,g] of found){
    if([].concat(o.material).some(m=>m.userData.weatherSurface==='road'&&keyOf(o,m)===k))continue; // the street is no wall, whatever its name
    if(o.userData.kw===n)continue;
    if(!o.userData.kw){const m=[].concat(o.material).find(m=>m.isMeshStandardMaterial&&keyOf(o,m)===k);for(const q of I.mats.get(plainOf.get(m)||m)||[])if(!q.userData.kw&&[].concat(q.material).includes(m)){const j=keyOf(q,m);wear(q,j,g);}wear(o,k,g);continue;} // things made of the same material in one place are one surface
    if(Array.isArray(o.material))continue;
    if(o.userData.indoor)continue; // its copies come and go with the walker, whoever has it keeps it whole
    const c=b.box.claim>1?cut(o,b):divide(o,b);if(!c)continue;if(c!==o)klein.split++;wear(c,k,g);
  }
}
const copy=m=>{const u=m.userData;m.userData={};const c=m.clone();m.userData=u;c.userData={...u};return c;};
const shades=new Map();function coloured(m){const b=plainOf.get(m)||m;let v=shades.get(m);if(!v){v=copy(m);v.vertexColors=true;shades.set(m,v);if(m.userData.klein){const c=copy(b);c.vertexColors=true;plainOf.set(v,c);variants.set(c.uuid+(m.userData.kleinGlass?'|g':''),v);}}return v;}
// Newer buildings: as divide, but a long piece that runs past the end of the building is cut there, and a part that is this building's alone counts too.
function cut(o,b){
  const root=remember(o),[U,V]=b.box.frame,e=b.box.main,w=b.box.side.filter(q=>q.wall),deep=Math.max(e.v1,...w.map(q=>q.v1)),W=o.updateWorldMatrix(true,false)||o.matrixWorld,A=e.u0-.02,Z=e.u1+.02,p=new T.Vector3(),M=new T.Matrix4();
  const lo=e.u0-.4+Math.min(0,...w.map(q=>q.at+q.lean*(q.v1-q.v0)-e.u0||0)),hi=e.u1+.4+Math.max(0,...w.map(q=>q.at+q.lean*(q.v1-q.v0)-e.u1||0));
  const at=p=>[p.x*U[0]+p.z*U[1]+U[2],p.x*V[0]+p.z*V[1]+V[2]],here=(u,v)=>u>lo&&u<hi&&v>e.v0-3.7&&v<deep+.6,over=(a,z,v)=>v>e.v0-3.7&&v<deep+.6&&(a<A-.4&&z>A+.4||a<Z-.4&&z>Z+.4);
  const like=(g,m)=>{const c=new T.Mesh(g,m);c.name=o.name;c.position.copy(o.position);c.quaternion.copy(o.quaternion);c.scale.copy(o.scale);c.matrixAutoUpdate=o.matrixAutoUpdate;c.matrix.copy(o.matrix);c.castShadow=o.castShadow;c.receiveShadow=o.receiveShadow;c.renderOrder=o.renderOrder;c.layers.mask=o.layers.mask;c.frustumCulled=o.frustumCulled;c.visible=o.visible;c.userData={...o.userData,root};c.userData.cut=o.userData.cut=1;o.parent.add(c);c.updateMatrixWorld(true);klein.index.add(c);return c;};
  if(o.isInstancedMesh){
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const x=o.geometry.boundingBox,long=[];
    if(!Object.values(o.geometry.attributes).some(a=>a.isInstancedBufferAttribute))for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);M.premultiply(W);let a=1e9,z=-1e9,v=0;for(let k=0;k<8;k++){const q=at(p.set(k&1?x.max.x:x.min.x,k&2?x.max.y:x.min.y,k&4?x.max.z:x.min.z).applyMatrix4(M));a=Math.min(a,q[0]);z=Math.max(z,q[0]);v+=q[1]/8;}if(over(a,z,v))long.push(i);}
    if(long.length){ // long copies become plain triangles that can be cut
      const s=o.geometry.index?o.geometry.toNonIndexed():o.geometry,n=s.attributes.position.count,g=new T.BufferGeometry(),K=new T.Matrix3(),c=new T.Color(),q=new T.Vector3();
      for(const k of ['position','normal','uv']){const a=s.attributes[k];if(!a)continue;const r=new Float32Array(n*long.length*a.itemSize);long.forEach((i,j)=>{o.getMatrixAt(i,M);K.getNormalMatrix(M);for(let h=0;h<n;h++){if(k==='uv'){r[(j*n+h)*2]=a.getX(h);r[(j*n+h)*2+1]=a.getY(h);}else{q.fromBufferAttribute(a,h);k==='position'?q.applyMatrix4(M):q.applyMatrix3(K).normalize();q.toArray(r,(j*n+h)*3);}}});g.setAttribute(k,new T.BufferAttribute(r,a.itemSize));}
      const m=o.instanceColor?coloured(o.material):o.material;if(o.instanceColor){const r=new Float32Array(n*long.length*3);long.forEach((i,j)=>{o.getColorAt(i,c);for(let h=0;h<n;h++)c.toArray(r,(j*n+h)*3);});g.setAttribute('color',new T.BufferAttribute(r,3));}
      const rest=[];for(let i=0;i<o.count;i++)if(!long.includes(i))rest.push(i);
      rest.forEach((i,k)=>{o.getMatrixAt(i,M);o.setMatrixAt(k,M);if(o.instanceColor){o.getColorAt(i,c);o.setColorAt(k,c);}});o.count=rest.length;o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;
      const whole=like(g,m);const mine=cut(whole,b);if(mine){mine.userData.kw=b.n;const t=toneOf(b,mine);mine.userData.kt=t;}
      if(!o.count){o.visible=false;return null;}
    }
    let any=false,all=true;const mid=x.getCenter(new T.Vector3());for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);p.copy(mid).applyMatrix4(M).applyMatrix4(W);here(...at(p))?any=true:all=false;}
    return any?all?o:divide(o,b):null;
  }
  const G=o.geometry,P=G.attributes.position,ix=G.index,N=(ix?ix.count:P.count)/3|0,yes=[],rest=[],stay=[],id=k=>ix?ix.getX(k):k;if(G.groups.length>1)return null;
  for(let i=0;i<N;i++){
    const t=[id(i*3),id(i*3+1),id(i*3+2)],q=t.map(k=>at(p.fromBufferAttribute(P,k).applyMatrix4(W))),us=q.map(r=>r[0]),v=(q[0][1]+q[1][1]+q[2][1])/3,flat=Math.max(...us)-Math.min(...us)<.03;
    if(flat&&(Math.abs(us[0]-e.u0)<.15||Math.abs(us[0]-e.u1)<.15)&&!b.box.side.some(r=>Math.abs(r.at-us[0])<.3)){stay.push(...t);continue;} // the face around the corner belongs to the front on that side
    if(!over(Math.min(...us),Math.max(...us),v)){if(here((us[0]+us[1]+us[2])/3,v))yes.push([t,1,0,0],[t,0,1,0],[t,0,0,1]);else stay.push(...t);continue;}
    let poly=[[1,0,0],[0,1,0],[0,0,1]];const u=r=>r[0]*us[0]+r[1]*us[1]+r[2]*us[2],out=(l,a)=>{for(let k=2;k<l.length;k++)for(const r of [l[0],l[k-1],l[k]])a.push([t,...r]);};
    for(const [c,s] of [[A,1],[Z,-1]]){const I=[],O=[];poly.forEach((r,k)=>{const n=poly[(k+1)%poly.length],d=(u(r)-c)*s,f=(u(n)-c)*s;(d>=0?I:O).push(r);if(d>=0!==f>=0){const h=d/(d-f),x=r.map((a,j)=>a+(n[j]-a)*h);I.push(x);O.push(x);}});out(O,rest);poly=I;if(poly.length<3)break;}
    out(poly,yes);
  }
  if(!yes.length)return null;if(!stay.length&&!rest.length)return o;
  const make=l=>{const g=new T.BufferGeometry();for(const [k,a] of Object.entries(G.attributes)){const s=a.itemSize,r=new Float32Array(l.length*s);l.forEach(([t,x,y,z],i)=>{for(let j=0;j<s;j++)r[i*s+j]=(x?a.getComponent(t[0],j)*x:0)+(y?a.getComponent(t[1],j)*y:0)+(z?a.getComponent(t[2],j)*z:0);});g.setAttribute(k,new T.BufferAttribute(r,s));}g.computeBoundingBox();g.computeBoundingSphere();return g;};
  const c=like(make(yes),o.material);if(rest.length)like(make(rest),o.material);
  if(stay.length){const g=new T.BufferGeometry();for(const [k,a] of Object.entries(G.attributes))g.setAttribute(k,a);g.setIndex(stay);g.boundingBox=G.boundingBox;g.boundingSphere=G.boundingSphere;o.geometry=g;}else o.visible=false;
  return c;
}
function divide(o,b){ // pieces of o inside this building's box, as a second object that shares all its data
  const [U,V]=b.box.frame,e=b.box.main,w=b.box.side.filter(q=>q.wall),deep=Math.max(e.v1,...w.map(q=>q.v1)),p=new T.Vector3(),M=new T.Matrix4(),W=o.updateWorldMatrix(true,false)||o.matrixWorld;
  const lo=e.u0-.4+Math.min(0,...w.map(q=>q.at+q.lean*(q.v1-q.v0)-e.u0||0)),hi=e.u1+.4+Math.max(0,...w.map(q=>q.at+q.lean*(q.v1-q.v0)-e.u1||0));
  const mine=()=>{const u=p.x*U[0]+p.z*U[1]+U[2],v=p.x*V[0]+p.z*V[1]+V[2];return u>lo&&u<hi&&v>e.v0-3.7&&v<deep+.6;};
  const P=o.geometry.attributes.position,ix=o.geometry.index;let c;
  const root=remember(o);
  if(o.isInstancedMesh){
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const mid=o.geometry.boundingBox.getCenter(new T.Vector3()),yes=[],no=[];
    for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);p.copy(mid).applyMatrix4(M).applyMatrix4(W);(mine()?yes:no).push(i);}
    if(!yes.length)return null;if(!no.length)return null;
    const own=Object.entries(o.geometry.attributes).filter(([,a])=>a.isInstancedBufferAttribute);
    const pick=(a,l)=>{const r=new a.array.constructor(l.length*a.itemSize);l.forEach((i,k)=>{for(let j=0;j<a.itemSize;j++)r[k*a.itemSize+j]=a.array[i*a.itemSize+j];});return new T.InstancedBufferAttribute(r,a.itemSize,a.normalized);};
    const geo=l=>{if(!own.length)return o.geometry;const g=new T.BufferGeometry();g.index=o.geometry.index;for(const [k,a] of Object.entries(o.geometry.attributes))g.setAttribute(k,a.isInstancedBufferAttribute?pick(a,l):a);g.boundingBox=o.geometry.boundingBox;g.boundingSphere=o.geometry.boundingSphere;return g;};
    c=new T.InstancedMesh(geo(yes),o.material,yes.length);c.instanceMatrix=pick(o.instanceMatrix,yes);if(o.instanceColor)c.instanceColor=pick(o.instanceColor,yes);
    const g=geo(no),im=pick(o.instanceMatrix,no),ic=o.instanceColor&&pick(o.instanceColor,no);o.geometry=g;o.instanceMatrix=im;if(ic)o.instanceColor=ic;o.count=no.length;for(const q of [o,c]){q.boundingBox=q.boundingSphere=null;q.computeBoundingBox();q.computeBoundingSphere();}
  }else{
    const N=(ix?ix.count:P.count)/3|0,yes=[],no=[],q=new T.Vector3(),at=k=>ix?ix.getX(k):k;
    for(let i=0;i<N;i++){p.set(0,0,0);for(let j=0;j<3;j++)p.add(q.fromBufferAttribute(P,at(i*3+j)));p.multiplyScalar(1/3).applyMatrix4(W);const l=mine()?yes:no;for(let j=0;j<3;j++)l.push(at(i*3+j));}
    if(!yes.length||!no.length||o.geometry.groups.length>1)return null;
    const geo=l=>{const g=new T.BufferGeometry();for(const [k,a] of Object.entries(o.geometry.attributes))g.setAttribute(k,a);g.setIndex(l);g.computeBoundingBox=function(){box(this,l,P);};g.computeBoundingBox();g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());return g;};
    c=new T.Mesh(geo(yes),o.material);o.geometry=geo(no);
  }
  c.name=o.name;c.position.copy(o.position);c.quaternion.copy(o.quaternion);c.scale.copy(o.scale);c.matrixAutoUpdate=o.matrixAutoUpdate;c.matrix.copy(o.matrix);c.castShadow=o.castShadow;c.receiveShadow=o.receiveShadow;c.renderOrder=o.renderOrder;c.layers.mask=o.layers.mask;c.frustumCulled=o.frustumCulled;c.visible=o.visible;c.userData={...o.userData,root};
  o.parent.add(c);c.updateMatrixWorld(true);klein.index.add(c);return c;
}
function box(g,l,P){const B=g.boundingBox=new T.Box3(),v=new T.Vector3();for(const i of l)B.expandByPoint(v.fromBufferAttribute(P,i));}
