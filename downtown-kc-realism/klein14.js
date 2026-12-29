// FLUX.2 Klein views of the running game, projected back onto the real building they show. Made by tools/klein (one command per building).
// Paint: one sheet per building. The front is laid out along the street and height. Anything standing well in front of it, and every
// large side face, has a patch of its own, so each surface shows only what the cameras saw there.
// Guide: a small second picture. How deep the surface sits, how much more of the scene's own light it returns, and a slight tilt per pane.
// Light is a share of whatever light the game has at that moment, so it follows the time of day. It never glows by itself.
// Glass keeps moving reflections: Klein repainted what the panes look at, and the game mirrors it from wherever the camera is.
// ?klein=off shows the building without any of it.
// The big pictures of a building are only in graphics memory while you are within reach of it. Further away an eighth of the size
// already has more detail than the screen can show, and that small copy stays.
import * as T from './vendor/three.module.js';
import {options} from './options.js';
import {picture,openPack,closePack} from './pack14.js';
import {cellKey} from './cells.js';
const Q=new URLSearchParams(location.search),IN=60,OUT=75; // metres from the front: bring in, let go
export const klein={on:Q.get('klein')!=='off',list:[],materials:0,split:0,stats:{loads:0,drops:0,full:0},update(){}};
const dress=(t,name,aniso)=>{t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=aniso;t.name=name;return t;};
const keyOf=(o,m)=>o.name+'|'+m.name+'|'+(m.metalness>.8?'mirror':m.transparent?'clear':'solid');
// Everything the shader reads from these two pictures goes through here, so they can be changed while the game runs.
export function kleinNode(b,which,node){b.nodes[which].push(node);return node;}
function show(b,which,t){const old=b[which];b[which]=t;for(const n of b.nodes[which])n.value=t;return old;}
async function small(dir,name){const t=await new T.TextureLoader().loadAsync(dir+name+'-small.webp');return t;}
export async function klein14(city,renderer,spot){
  if(!klein.on||!options.gpu||options.low)return;
  const only=Q.get('klein'),names=(await fetch('./assets/klein/buildings.json').then(r=>r.ok?r.json():[]).catch(()=>[])).filter(n=>!only||only==='on'||only.split(',').includes(n));
  for(const id of names)try{
    const dir='./assets/klein/'+id+'/',box=await fetch(dir+'building.json').then(r=>r.json()),guide=await new T.TextureLoader().loadAsync(dir+'guide.png'),a=options.mobile?4:8;
    guide.colorSpace=T.NoColorSpace;guide.flipY=false;guide.generateMipmaps=false;guide.minFilter=T.LinearFilter;guide.premultiplyAlpha=false;guide.name='Klein guide '+id;
    const [m,v]=await Promise.all([small(dir,'paint'),small(dir,'reflect-'+options.time).catch(()=>null)]);dress(m,'Klein '+id+' small',a);if(v)dress(v,'Klein reflections '+id+' small',1);
    const b={id,box,guide,map:m,view:v,tiny:{map:m,view:v},full:false,busy:false,nodes:{map:[],view:[]},lift:box.reflect?.lift?.[options.time]??1,dir,a};klein.list.push(b);
    if(!spot||reach(b,spot)<IN)await bring(b,null);
    claim(city,b,klein.list.length);
  }catch(e){console.warn('Klein projection unavailable:',id,e);}
  klein.update=(p,ms)=>{if(ms<klein.next)return;klein.next=ms+300;for(const b of klein.list){if(b.busy)continue;const d=reach(b,p);if(!b.full&&d<IN)again(b,renderer);else if(b.full&&d>OUT)drop(b);}};klein.next=0;
}
// Metres from a point to the painted part of a building.
export function reach(b,p){const [U,V]=b.box.frame,e=b.box.main,u=p.x*U[0]+p.z*U[1]+U[2],v=p.x*V[0]+p.z*V[1]+V[2],deep=Math.max(e.v1,...b.box.side.map(q=>q.v1));return Math.hypot(Math.max(e.u0-u,0,u-e.u1),Math.max(e.v0-v,0,v-deep));}
async function bring(b,renderer){
  const [m,v]=await Promise.all([picture(b.dir+'paint.webp',true),b.tiny.view?picture(b.dir+'reflect-'+options.time+'.webp',true):null]);
  dress(m,'Klein '+b.id,b.a);if(v)dress(v,'Klein reflections '+b.id,1);
  for(const [k,t] of [['map',m],['view',v]])if(t){if(renderer){renderer.initTexture(t);await new Promise(r=>requestAnimationFrame(r));}show(b,k,t);}
  b.full=true;klein.stats.loads++;klein.stats.full++;
}
async function again(b,renderer){b.busy=true;try{await openPack(renderer);await bring(b,renderer);}catch(e){console.warn('Klein pictures not loaded',b.id,e);}closePack();b.busy=false;}
function drop(b){for(const k of ['map','view'])if(b.tiny[k]){const t=show(b,k,b.tiny[k]);if(t!==b.tiny[k]){t.dispose();t.source?.data?.close?.();if(t.mipmaps)t.mipmaps=[];}}b.full=false;klein.stats.drops++;klein.stats.full--;}
// Marks every surface that belongs to this building. Buildings share parts (window frames, panes, storefront pieces drawn as copies of one
// shape). A part already painted as another building's is divided: this building's pieces become an object of their own.
function claim(city,b,n){
  const parts=new Set(b.box.parts),panes=new Set(b.box.glass),found=[];
  city.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material)){if(!m.isMeshStandardMaterial)continue;const k=keyOf(o,m),g=panes.has(k);if(g?b.view:parts.has(k)){found.push([o,m,g]);break;}}});
  const mark=(m,g)=>{m.userData.klein=n;if(g)m.userData.kleinGlass=1;klein.materials++;};
  for(const [o,m,g] of found){
    if(m.userData.klein===n)continue;
    if(!m.userData.klein){mark(m,g);continue;}
    if(Array.isArray(o.material))continue;
    const c=divide(o,b);if(!c)continue;
    const u=m.userData;m.userData={};c.material=m.clone();m.userData=u;c.material.userData={...u};delete c.material.userData.kleinGlass;mark(c.material,g);klein.split++;
  }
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
