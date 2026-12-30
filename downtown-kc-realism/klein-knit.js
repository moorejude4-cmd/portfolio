// Puts the pieces back together. Claiming a wall cuts its surfaces out of the objects they belong to, which made thousands of small objects, each a draw call of its
// own. Here all pieces of one object become one object again, exactly the triangles and copies that were cut. Every corner (or every copy of an instanced part)
// carries two numbers instead: its wall and its colour correction. So how many walls are painted no longer changes how many things are drawn.
import * as T from './vendor/three.module.js';
import {cellKey} from './cells.js';
export const stats={pieces:0,objects:0,kept:0,corners:0,bytes:0};
const flat=a=>a.isInterleavedBufferAttribute||a.data?.isInterleavedBuffer;
const signature=g=>Object.entries(g.attributes).filter(([k])=>k!=='kwt').map(([k,a])=>k+a.itemSize+a.array.constructor.name+(a.normalized?'n':'')+(a.isInstancedBufferAttribute?'i':'')).sort().join();
const marks=(n,inst)=>{const a=new Uint16Array(n*2);stats.bytes+=a.byteLength;return inst?new T.InstancedBufferAttribute(a,2):new T.BufferAttribute(a,2);};
const mark=(a,i,p,own,j)=>{if(own)a.setXY(i,own[0],own[1]);else a.setXY(i,p.getX(j),p.getY(j));};
const shell=g=>{const n=new T.BufferGeometry();n.index=g.index;for(const [k,a] of Object.entries(g.attributes))n.setAttribute(k,a);for(const q of g.groups)n.addGroup(q.start,q.count,q.materialIndex);n.drawRange={...g.drawRange};n.boundingBox=g.boundingBox;n.boundingSphere=g.boundingSphere;return n;};
// Several shapes with the same kinds of numbers as one
function weld(live,own){
  const parts=live.map(o=>{const g=o.geometry,ix=g.index,n=ix?ix.count:g.attributes.position.count,r=g.drawRange,from=r.start||0,to=Math.min(n,from+(isFinite(r.count)?r.count:n)),map=new Map(),order=[],index=new Uint32Array(to-from);
        for(let i=from;i<to;i++){const v=ix?ix.getX(i):i;let q=map.get(v);if(q===undefined){q=order.length;map.set(v,q);order.push(v);}index[i-from]=q;}return {o,g,order,index};});
  const nv=parts.reduce((s,p)=>s+p.order.length,0),ni=parts.reduce((s,p)=>s+p.index.length,0),g=new T.BufferGeometry(),A=parts[0].g.attributes;
  for(const [k,a0] of Object.entries(A)){if(k==='kwt')continue;const s=a0.itemSize,r=new a0.array.constructor(nv*s);let at=0;for(const p of parts){const a=p.g.attributes[k];if(flat(a)){for(const v of p.order)for(let j=0;j<s;j++)r[at++]=a.array[(a.data.stride*v)+a.offset+j];}else for(const v of p.order)for(let j=0;j<s;j++)r[at++]=a.array[v*s+j];}g.setAttribute(k,new T.BufferAttribute(r,s,a0.normalized));}
  const ix=nv<65535?new Uint16Array(ni):new Uint32Array(ni),a=own&&marks(nv,false);let iv=0,ii=0;for(const p of parts){const w=own&&own(p.o),q=p.g.attributes.kwt;for(let i=0;i<p.index.length;i++)ix[ii++]=p.index[i]+iv;if(a)for(let k=0;k<p.order.length;k++)mark(a,iv+k,q,w||(q?null:[0,0]),p.order[k]);iv+=p.order.length;}
  g.setIndex(new T.BufferAttribute(ix,1));if(a)g.setAttribute('kwt',a);g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}
// own(o): [wall, colour] when all of the piece belongs to one wall, null when its corners know already. same(m): what makes two materials one surface
export function knit(city,{own,same}){
  const groups=new Map(),shells=new Map();
  city.traverse(o=>{if(!o.isMesh||!o.userData.kw)return;const root=o.userData.root||o,ms=[].concat(o.material),g=o.geometry;
    const base=o.isInstancedMesh?[g.index?.uuid??'',...Object.values(g.attributes).filter(a=>!a.isInstancedBufferAttribute).map(a=>a.id??(a.id=++stats.n))].join():'';
    const k=[root.uuid,o.isInstancedMesh?1:0,base,ms.map(m=>same(m)).join('+'),o.instanceColor?1:0,signature(g),o.castShadow,o.receiveShadow,o.layers.mask,o.renderOrder,o.matrix.elements.map(v=>v.toFixed(5)).join()].join('|');
    let l=groups.get(k);if(!l)groups.set(k,l=[]);l.push(o);});
  for(const l of groups.values()){
    const live=l.filter(o=>o.visible&&(!o.isInstancedMesh||o.count));if(!live.length)continue;stats.pieces+=live.length;stats.objects++;
    const root=live[0].userData.root||live[0],host=live.includes(root)?root:live[0];
    if(live.length===1||Array.isArray(host.material)){ // nothing to join: only the two numbers
      for(const o of live){const g=o.geometry,w=own(o);if(!w&&g.attributes.kwt)continue;const n=o.isInstancedMesh?o.instanceMatrix.count:g.attributes.position.count,k=o.isInstancedMesh?null:g.uuid+w;let s=k&&shells.get(k);
        if(!s){s=shell(g);const a=marks(n,o.isInstancedMesh);for(let i=0;i<n;i++)mark(a,i,null,w||[0,0]);s.setAttribute('kwt',a);if(k)shells.set(k,s);}o.geometry=s;done(o);}
      stats.kept+=live.length;continue;}
    if(host.isInstancedMesh){
      const n=live.reduce((s,o)=>s+o.count,0),pick=f=>{const a0=f(live[0]),r=new a0.array.constructor(n*a0.itemSize);let at=0;for(const o of live){const a=f(o);r.set(a.array.subarray(0,o.count*a.itemSize),at);at+=o.count*a.itemSize;}return new T.InstancedBufferAttribute(r,a0.itemSize,a0.normalized);};
      const g=shell(live[0].geometry);for(const [k,a] of Object.entries(g.attributes))if(a.isInstancedBufferAttribute&&k!=='kwt')g.setAttribute(k,pick(o=>o.geometry.attributes[k]));
      const a=marks(n,true);let at=0;for(const o of live){const w=own(o),p=o.geometry.attributes.kwt;for(let i=0;i<o.count;i++)mark(a,at++,p,w||(p?null:[0,0]),i);}
      const im=pick(o=>o.instanceMatrix),ic=host.instanceColor&&pick(o=>o.instanceColor);g.setAttribute('kwt',a);host.geometry=g;host.instanceMatrix=im;if(ic)host.instanceColor=ic;host.count=n;host.boundingBox=host.boundingSphere=null;host.computeBoundingBox();host.computeBoundingSphere();
    }else{
      const g=weld(live,own);host.geometry=g;stats.corners+=g.attributes.position.count;
    }
    for(const o of l)if(o!==host){o.removeFromParent();o.userData.gone=1;}
    host.visible=true;done(host);
  }
  return stats;
}
// the numbers are in the geometry now. -1: some of it belongs to a wall
function done(o){o.userData.kw=-1;delete o.userData.kt;}
stats.n=0;
export const remember=o=>{const r=o.userData.root||o;if(!r.userData.cellKey)try{const k=cellKey(r,T);if(k)r.userData.cellKey=k;}catch{}return r;};
