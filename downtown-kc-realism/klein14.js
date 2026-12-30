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
import {cellKey} from './cells.js';
const Q=new URLSearchParams(location.search);
// Metres from the front: bring the full pictures in, let them go, and how many walls may be full at the same time (nearest first).
const REACH=options.mobile?{in:28,out:36,max:10}:{in:60,out:75,max:44};
export const klein={on:Q.get('klein')!=='off',list:[],materials:0,split:0,stats:{loads:0,drops:0,full:0,far:0,packed:0,shared:0},update(){}};
const dress=(t,name,aniso)=>{t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=aniso;t.name=name;return t;};
const plain=(t,name)=>{t.colorSpace=T.NoColorSpace;t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.premultiplyAlpha=false;t.name=name;return t;};
const keyOf=(o,m)=>o.name+'|'+m.name+'|'+(m.metalness>.8?'mirror':m.transparent?'clear':'solid');
// Everything the shader reads from these pictures goes through here, so they can be changed while the game runs.
export function kleinNode(b,which,node){b.nodes[which].push(node);return node;}
function show(b,which,t){const old=b[which];b[which]=t;for(const n of b.nodes[which])n.value=t;if(which==='view'&&b.pane)b.pane.ready.value=t.isDataTexture?0:1;return old;}
const dot=(...c)=>{const t=new T.DataTexture(new Uint8Array(c),1,1);t.needsUpdate=true;return t;};
let none=null; // before a wall's far copy has arrived: a guide that covers nothing, so the wall shows the game's own surface
const image=async(url)=>{const b=await fetch(url).then(r=>{if(!r.ok)throw Error(r.status+' '+url);return r.blob();}),t=new T.Texture(await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'}));t.needsUpdate=true;return t;};
// One picture on the graphics chip however many walls use it: neighbours that share a view of the street name the same file.
const held=new Map();
async function hold(key,make){let h=held.get(key);if(h){h.n++;klein.stats.shared++;return h.t;}h={n:1,t:make()};held.set(key,h);try{return await h.t;}catch(e){held.delete(key);throw e;}}
function letGo(key){const h=held.get(key);if(!h||--h.n)return;held.delete(key);h.t.then(t=>{t.dispose();t.source?.data?.close?.();if(t.mipmaps)t.mipmaps=[];}).catch(()=>{});}
let squeeze=null;
async function settle(renderer,t){ // on the graphics chip at a quarter of the size where it can be, before anything draws with it
  if(!renderer)return;renderer.initTexture(t);
  if(!options.mobile&&options.gpu&&!t.isCompressedTexture&&Q.get('kleinpack')!=='off')try{squeeze??=(await import('./squeeze.js')).squeezer(renderer)||0;if(squeeze){await squeeze({traverse:f=>f({material:{map:t}})},{min:36});klein.stats.packed++;}}catch(e){console.warn('Klein picture kept unpacked:',e);}
  await new Promise(r=>{let done=0;const go=()=>{if(!done++)r();};requestAnimationFrame(go);setTimeout(go,60);});
}
export async function klein14(city,renderer,spot){
  if(!klein.on||!options.gpu||options.low)return;none=[dot(255,0,0,255),dot(128,128,128,255)];
  const only=Q.get('klein'),dir='./assets/klein/',get=f=>fetch(dir+f).then(r=>r.ok?r.json():null).catch(()=>null);
  // One index for the whole city: the numbers of every wall. Without it, one file a wall as before.
  let all=await get('city.json');if(!all){const names=await get('buildings.json')||[];all=Object.fromEntries(await Promise.all(names.map(async n=>[n,await get(n+'/building.json')])));}
  for(const [id,box] of Object.entries(all))if(box&&(!only||only==='on'||only.split(',').includes(id)))try{
    const b={id,box,guide:none[0],map:none[1],view:box.reflect?none[1]:null,far:null,full:false,busy:false,nodes:{map:[],view:[],guide:[]},lift:box.reflect?.lift?.[options.time]??1,dir:dir+id+'/',sky:dir+(box.reflect?.from||id)+'/reflect-'+options.time,a:options.mobile?4:8};
    klein.list.push(b);claim(city,b,klein.list.length);
  }catch(e){console.warn('Klein projection unavailable:',id,e);}
  if(Q.get('reuse')==='on')await reuse(city).catch(e=>console.warn('Shared materials unavailable:',e));
  if(spot)await Promise.all(near(spot,REACH.in).slice(0,REACH.max).map(b=>distant(b,null).then(()=>bring(b,null)).catch(e=>console.warn('Klein pictures not loaded',b.id,e))));
  let later=0;klein.next=0;
  klein.update=(p,ms)=>{
    if(ms<klein.next)return;klein.next=ms+300;const L=klein.list.map(b=>[reach(b,p),b]).sort((x,y)=>x[0]-y[0]);
    for(let i=0;i<L.length;i++){const [d,b]=L[i];if(b.busy)continue;if(b.full&&(d>REACH.out||i>=REACH.max+3))drop(b);else if(!b.full&&d<REACH.in&&i<REACH.max)again(b,renderer);}
    if(later<3)for(const [,b] of L)if(!b.far&&!b.busy){later++;b.busy=true;distant(b,renderer).catch(()=>{b.far={};}).finally(()=>{later--;b.busy=false;});if(later>=3)break;} // small copies of everything else, nearest first
  };
}
// Shared Klein materials for walls that have no picture of their own (?reuse=on, off until it has been looked at).
const TILES=[['brick',/brick/i,'b14-brick.jpg',2,.0667],['stone',/stone|terra|limestone|granite|cornice|ashlar|cream/i,'b14-stone.jpg',2.4,0],['wall',/concrete|garage|deck|slab|precast|Building|Street|Boulevard|Avenue|Lofts|Apartments|Hotel|12th|Oak|Midland/i,'b14-wall.jpg',2.4,0]];
const NOT=/tree|leaf|leaves|plant|flower|hedge|shrub|evergreen|boxwood|vinca|ground|paving|sidewalk|curb|asphalt|street( life|light)|road|lamp|light|sign|car|traffic|tram|streetcar|guest|sky|glass|pane|mirror|rail|roof|canopy|awning|cloth|marking|zebra|platform|signal|signals|hydrant|bench|14th benchmark/i;
async function reuse(city){
  const T_=[];for(const [name,test,file,metres,row] of TILES){const t=await new T.TextureLoader().loadAsync('./assets/textures/'+file);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.name='shared '+name;const c=new OffscreenCanvas(16,16),g=c.getContext('2d');g.drawImage(t.image,0,0,16,16);const d=g.getImageData(0,0,16,16).data,mean=[0,0,0];for(let i=0;i<d.length;i+=4)for(let j=0;j<3;j++)mean[j]+=(d[i+j]/255)**2.2/256;T_.push([test,{name,tile:t,metres,row,mean}]);}
  klein.shared=0;city.traverse(o=>{if(!o.isMesh||NOT.test(o.name))return;for(const m of [].concat(o.material)){if(!m.isMeshStandardMaterial||m.transparent||m.metalness>.5||m.userData.klein||m.userData.b14||m.userData.reuse||m.map&&!/heritage|brick-color|concrete-color|terra-color/.test(m.map.image?.src||''))continue;const t=T_.find(t=>t[0].test(o.name+" "+m.name));if(t){m.userData.reuse=t[1];klein.shared++;}}});
}
const near=(p,r)=>klein.list.map(b=>[reach(b,p),b]).filter(q=>q[0]<r).sort((x,y)=>x[0]-y[0]).map(q=>q[1]);
// Metres from a point to the painted part of a building.
export function reach(b,p){const [U,V]=b.box.frame,e=b.box.main,u=p.x*U[0]+p.z*U[1]+U[2],v=p.x*V[0]+p.z*V[1]+V[2],deep=Math.max(e.v1,...b.box.side.map(q=>q.v1));return Math.hypot(Math.max(e.u0-u,0,u-e.u1),Math.max(e.v0-v,0,v-deep));}
// The far copy: an eighth of the size, stays for the visit. It already has more detail than the screen shows from outside the reach.
async function distant(b,renderer){
  if(b.far)return;const [m,g,v]=await Promise.all([image(b.dir+'paint-small.webp'),image(b.dir+'guide-small.png').catch(()=>image(b.dir+'guide.png')),b.view?hold(b.sky+'-small',()=>image(b.sky+'-small.webp')).catch(()=>null):null]);
  dress(m,'Klein '+b.id+' small',b.a);plain(g,'Klein guide '+b.id+' small');if(v)dress(v,'Klein reflections '+b.id+' small',1);
  if(renderer)for(const t of [m,g])await settle(renderer,t);b.far={map:m,guide:g,view:v};klein.stats.far++;if(!b.full)for(const k of ['map','guide','view'])if(b.far[k])show(b,k,b.far[k]);
}
async function bring(b,renderer){
  const [m,g,v]=await Promise.all([picture(b.dir+'paint.webp',true),image(b.dir+'guide.png'),b.view?hold(b.sky,()=>picture(b.sky+'.webp',true)):null]);
  dress(m,'Klein '+b.id,b.a);plain(g,'Klein guide '+b.id);if(v)dress(v,'Klein reflections '+b.id,1);
  for(const [k,t] of [['guide',g],['map',m],['view',v]])if(t){if(k!=='guide')await settle(renderer,t);show(b,k,t);}
  b.full=true;klein.stats.loads++;klein.stats.full++;
}
async function again(b,renderer){b.busy=true;try{if(!b.far)await distant(b,renderer);await openPack(renderer,!!b.box.ktx||Q.get('kleinktx')==='on');await bring(b,renderer);}catch(e){console.warn('Klein pictures not loaded',b.id,e);}if(!klein.list.some(q=>q.busy&&q!==b))closePack();b.busy=false;}
function drop(b){if(!b.far?.map)return;for(const k of ['map','guide']){const t=show(b,k,b.far[k]);if(t!==b.far[k]){t.dispose();t.source?.data?.close?.();if(t.mipmaps)t.mipmaps=[];}}if(b.far.view){show(b,'view',b.far.view);letGo(b.sky);}b.full=false;klein.stats.drops++;klein.stats.full--;}
// Marks every surface that belongs to this building. Buildings share parts (window frames, panes, storefront pieces drawn as copies of one
// shape). A part already painted as another building's is divided: this building's pieces become an object of their own.
function claim(city,b,n){
  const parts=new Set(b.box.parts),panes=new Set(b.box.glass),found=[];
  city.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material)){if(!m.isMeshStandardMaterial)continue;const k=keyOf(o,m),g=panes.has(k);if(g?b.view:parts.has(k)){found.push([o,m,g]);break;}}});
  const mark=(m,g,k)=>{m.userData.klein=n;m.userData.kleinKey=k;if(g)m.userData.kleinGlass=1;klein.materials++;};
  for(const [o,m,g] of found){
    if(m.userData.klein===n)continue;
    const k=keyOf(o,m);if(!m.userData.klein){mark(m,g,k);continue;}
    if(Array.isArray(o.material))continue;
    const c=b.box.claim>1?cut(o,b):divide(o,b);if(!c)continue;
    const u=m.userData;m.userData={};c.material=m.clone();m.userData=u;c.material.userData={...u};delete c.material.userData.kleinGlass;mark(c.material,g,k);klein.split++;
  }
}
const copy=m=>{const u=m.userData;m.userData={};const c=m.clone();m.userData=u;c.userData={...u};return c;};
// Newer buildings: as divide, but a long piece that runs past the end of the building is cut there, and a part that is this building's alone counts too.
function cut(o,b){
  const [U,V]=b.box.frame,e=b.box.main,w=b.box.side.filter(q=>q.wall),deep=Math.max(e.v1,...w.map(q=>q.v1)),W=o.updateWorldMatrix(true,false)||o.matrixWorld,A=e.u0-.02,Z=e.u1+.02,p=new T.Vector3(),M=new T.Matrix4();
  const lo=e.u0-.4+Math.min(0,...w.map(q=>q.at+q.lean*(q.v1-q.v0)-e.u0||0)),hi=e.u1+.4+Math.max(0,...w.map(q=>q.at+q.lean*(q.v1-q.v0)-e.u1||0));
  const at=p=>[p.x*U[0]+p.z*U[1]+U[2],p.x*V[0]+p.z*V[1]+V[2]],here=(u,v)=>u>lo&&u<hi&&v>e.v0-3.7&&v<deep+.6,over=(a,z,v)=>v>e.v0-3.7&&v<deep+.6&&(a<A-.4&&z>A+.4||a<Z-.4&&z>Z+.4);
  const like=(g,m)=>{const c=new T.Mesh(g,m);c.name=o.name;c.position.copy(o.position);c.quaternion.copy(o.quaternion);c.scale.copy(o.scale);c.matrixAutoUpdate=o.matrixAutoUpdate;c.matrix.copy(o.matrix);c.castShadow=o.castShadow;c.receiveShadow=o.receiveShadow;c.renderOrder=o.renderOrder;c.layers.mask=o.layers.mask;c.frustumCulled=o.frustumCulled;c.visible=o.visible;c.userData={...o.userData};delete c.userData.cellKey;c.userData.cut=o.userData.cut=1;o.parent.add(c);c.updateMatrixWorld(true);return c;};
  if(o.isInstancedMesh){
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const x=o.geometry.boundingBox,long=[];
    if(!Object.values(o.geometry.attributes).some(a=>a.isInstancedBufferAttribute))for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);M.premultiply(W);let a=1e9,z=-1e9,v=0;for(let k=0;k<8;k++){const q=at(p.set(k&1?x.max.x:x.min.x,k&2?x.max.y:x.min.y,k&4?x.max.z:x.min.z).applyMatrix4(M));a=Math.min(a,q[0]);z=Math.max(z,q[0]);v+=q[1]/8;}if(over(a,z,v))long.push(i);}
    if(long.length){ // long copies become plain triangles that can be cut
      const s=o.geometry.index?o.geometry.toNonIndexed():o.geometry,n=s.attributes.position.count,g=new T.BufferGeometry(),K=new T.Matrix3(),c=new T.Color(),q=new T.Vector3();
      for(const k of ['position','normal','uv']){const a=s.attributes[k];if(!a)continue;const r=new Float32Array(n*long.length*a.itemSize);long.forEach((i,j)=>{o.getMatrixAt(i,M);K.getNormalMatrix(M);for(let h=0;h<n;h++){if(k==='uv'){r[(j*n+h)*2]=a.getX(h);r[(j*n+h)*2+1]=a.getY(h);}else{q.fromBufferAttribute(a,h);k==='position'?q.applyMatrix4(M):q.applyMatrix3(K).normalize();q.toArray(r,(j*n+h)*3);}}});g.setAttribute(k,new T.BufferAttribute(r,a.itemSize));}
      const m=copy(o.material);if(o.instanceColor){const r=new Float32Array(n*long.length*3);long.forEach((i,j)=>{o.getColorAt(i,c);for(let h=0;h<n;h++)c.toArray(r,(j*n+h)*3);});g.setAttribute('color',new T.BufferAttribute(r,3));m.vertexColors=true;}
      const rest=[];for(let i=0;i<o.count;i++)if(!long.includes(i))rest.push(i);
      rest.forEach((i,k)=>{o.getMatrixAt(i,M);o.setMatrixAt(k,M);if(o.instanceColor){o.getColorAt(i,c);o.setColorAt(k,c);}});o.count=rest.length;o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;
      const whole=like(g,m),mine=cut(whole,b);if(mine){const y=copy(mine.material);delete y.userData.kleinGlass;y.userData.klein=klein.list.indexOf(b)+1;mine.material=y;}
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
  if(!o.userData.cellKey)o.userData.cellKey=cellKey(o,T);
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
  c.name=o.name;c.position.copy(o.position);c.quaternion.copy(o.quaternion);c.scale.copy(o.scale);c.matrixAutoUpdate=o.matrixAutoUpdate;c.matrix.copy(o.matrix);c.castShadow=o.castShadow;c.receiveShadow=o.receiveShadow;c.renderOrder=o.renderOrder;c.layers.mask=o.layers.mask;c.frustumCulled=o.frustumCulled;c.visible=o.visible;c.userData={...o.userData};
  o.parent.add(c);c.updateMatrixWorld(true);return c;
}
function box(g,l,P){const B=g.boundingBox=new T.Box3(),v=new T.Vector3();for(const i of l)B.expandByPoint(v.fromBufferAttribute(P,i));}
