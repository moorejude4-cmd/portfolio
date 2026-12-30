// Shadows of things that never move. A shadow needs only the shape, so what stands near each other casts it together, in one draw call instead of hundreds. The things
// themselves are drawn as before and only stop casting. Same shapes, same shadow. Cut-outs, moving things and large instanced parts keep casting for themselves.
import * as T from './vendor/three.module.js';
import * as G from './vendor/three.webgpu.js';
import {cellKey,hash} from './cells.js';
import {eastDetail} from './hybrid.js';
export const HIDDEN=4; // seen by the sun, not by the camera. The same layer cells.js uses
export const stats={casters:0,joined:0,proxies:0,triangles:0,MB:0,ms:0};
const OWN=['positionNode','vertexNode','geometryNode','depthNode','maskShadowNode','castShadowNode','castShadowPositionNode','displacementMap','fragmentNode','clippingPlanes'],MOST=40000,SIDE=36;
export async function solidShadows(city){
  const t0=performance.now(),known=new Set((await fetch('./assets/cells.json').then(r=>r.json())).keys),apart=new Set(eastDetail.map(e=>e.o)),groups=new Map(),c=new T.Vector3(),M=new T.Matrix4(),v=new T.Vector3();city.updateMatrixWorld(true);
  city.traverse(o=>{if(!o.isMesh||!o.castShadow)return;stats.casters++;const m=o.material,g=o.geometry;
    if(!o.visible||o.layers.mask!==1||o.isSkinnedMesh||o.isBatchedMesh||apart.has(o)||Array.isArray(m)||m.transparent||m.alphaTest>0||m.alphaHash||m.visible===false||m.transmission>0||OWN.some(k=>m[k])||o.customDepthMaterial||g.drawRange.start||isFinite(g.drawRange.count)||Object.keys(g.morphAttributes||{}).length)return;
    try{const k=cellKey(o,T);if(!k||!known.has(hash(k)))return;}catch{return;}
    const P=g.attributes.position,n=(g.index?g.index.count:P.count)*(o.isInstancedMesh?o.count:1);if(n>MOST*3||!n)return;
    if(o.isInstancedMesh){o.computeBoundingBox();o.boundingBox.getCenter(c);}else{if(!g.boundingBox)g.computeBoundingBox();g.boundingBox.getCenter(c);}c.applyMatrix4(o.matrixWorld);
    const mirrored=o.matrix.determinant()<0,k=[o.parent.uuid,m.maskNode?.id??'',m.shadowSide??'',m.side,mirrored,Math.floor(c.x/SIDE),Math.floor(c.z/SIDE)].join('|');let l=groups.get(k);if(!l)groups.set(k,l=[]);l.push(o);});
  const looks=new Map();
  for(const l of groups.values()){if(l.length<2)continue;let nv=0,ni=0;
    for(const o of l){const g=o.geometry,k=o.isInstancedMesh?o.count:1;nv+=g.attributes.position.count*k;ni+=(g.index?g.index.count:g.attributes.position.count)*k;}
    const p=new Float32Array(nv*3),ix=nv<65535?new Uint16Array(ni):new Uint32Array(ni);let a=0,b=0;
    for(const o of l){const g=o.geometry,P=g.attributes.position,X=g.index,N=X?X.count:P.count;o.updateMatrix();
      for(let q=0;q<(o.isInstancedMesh?o.count:1);q++){M.copy(o.matrix);let turn=false;if(o.isInstancedMesh){o.getMatrixAt(q,Q);turn=Q.determinant()<0;M.multiply(Q);}
        for(let i=0;i<N;i++){const j=turn?i-i%3+2-i%3:i;ix[b++]=(X?X.getX(j):j)+a;}
        for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(M);p[3*a]=v.x;p[3*a+1]=v.y;p[3*a+2]=v.z;a++;}}}
    const m0=l[0].material,key=[m0.maskNode?.id??'',m0.shadowSide??'',m0.side].join('|');let look=looks.get(key);
    if(!look){look=new G.MeshBasicNodeMaterial();look.name='shadow shape';look.side=m0.side;look.shadowSide=m0.shadowSide;if(m0.maskNode)look.maskNode=m0.maskNode;looks.set(key,look);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();g.computeBoundingBox();
    const s=new T.Mesh(g,look);s.name='';s.castShadow=true;s.receiveShadow=false;s.layers.set(HIDDEN);s.matrixAutoUpdate=false;l[0].parent.add(s);s.updateMatrixWorld(true);for(const o of l)o.castShadow=false;
    stats.joined+=l.length;stats.proxies++;stats.triangles+=ni/3;stats.MB+=(p.byteLength+ix.byteLength)/1048576;}
  stats.MB=+stats.MB.toFixed(1);stats.ms=Math.round(performance.now()-t0);return stats;
}
const Q=new T.Matrix4();
