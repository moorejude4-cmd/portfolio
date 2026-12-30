// Things that never move, for the passes that need only their shape: shadows, and the depth pass for contact shading. What stands near each other goes through them
// together, in one draw call instead of hundreds. In the picture itself every thing is drawn as before. Same shapes, same shadow. Cut-outs, moving things, large
// instanced parts and (for depth) anything with bumps keep doing it themselves.
import * as T from './vendor/three.module.js';
import * as G from './vendor/three.webgpu.js';
import {cellKey,hash,moves} from './cells.js';
import {eastDetail} from './hybrid.js';
export const HIDDEN=4,SHAPE=6,PICTURE=7; // layers. 4: only the sun sees it, as in cells.js. 6: only the depth pass. 7: only the picture
export const stats={things:0,joined:0,deep:0,proxies:0,triangles:0,MB:0,ms:0,why:{}};
const BUMPS=['normalNode','normalMap','bumpMap','flatShading','polygonOffset','depthNode'],OWN=['positionNode','vertexNode','geometryNode','depthNode','maskShadowNode','castShadowNode','castShadowPositionNode','displacementMap','fragmentNode','clippingPlanes'],MOST=40000,SIDE=48;
export async function solidShapes(city,camera,renderer){
  const t0=performance.now(),known=new Set((await fetch('./assets/cells.json').then(r=>r.json())).keys),apart=new Set(eastDetail.map(e=>e.o)),groups=new Map(),c=new T.Vector3(),M=new T.Matrix4(),v=new T.Vector3();city.updateMatrixWorld(true);
  city.traverse(o=>{if(!o.isMesh)return;stats.things++;const m=o.material,g=o.geometry,no=k=>{stats.why[k]=(stats.why[k]||0)+1;};
    if(!o.visible||o.layers.mask!==1||o.isSkinnedMesh||o.isBatchedMesh||o.userData.indoor||apart.has(o)||moves(o))return no('moves');if(Array.isArray(m))return no('several materials');if(m.transparent||m.alphaTest>0||m.alphaHash||m.visible===false||m.transmission>0)return no('see through');if(OWN.some(k=>m[k])||o.customDepthMaterial||g.drawRange.start||isFinite(g.drawRange.count)||Object.keys(g.morphAttributes||{}).length)return no('own shape');
    if(!o.userData.kw)try{const k=cellKey(o,T);if(!k||!known.has(hash(k)))return no('not known to stand still');}catch{return no('not known to stand still');} // a wall stands still
    const P=g.attributes.position,n=(g.index?g.index.count:P.count)*(o.isInstancedMesh?o.count:1);if(n>MOST*3||!n)return no('large');
    if(o.isInstancedMesh){o.computeBoundingBox();o.boundingBox.getCenter(c);}else{if(!g.boundingBox)g.computeBoundingBox();g.boundingBox.getCenter(c);}c.applyMatrix4(o.matrixWorld);
    const N_=g.attributes.normal,deep=!!N_&&!!m.isMeshStandardNodeMaterial&&!BUMPS.some(k=>m[k])&&m.depthWrite&&m.depthTest;if(!deep&&!o.castShadow)return no('own shape');
    const mirrored=o.matrix.determinant()<0,k=[o.parent.uuid,deep,o.castShadow,m.maskNode?.id??'',m.shadowSide??'',m.side,mirrored,Math.floor(c.x/SIDE),Math.floor(c.z/SIDE)].join('|');let l=groups.get(k);if(!l)groups.set(k,l=[]);l.push(o);});
  const looks=new Map();
  for(const l of groups.values()){if(l.length<2){stats.why.alone=(stats.why.alone||0)+1;continue;}let nv=0,ni=0;
    for(const o of l){const g=o.geometry,k=o.isInstancedMesh?o.count:1;nv+=g.attributes.position.count*k;ni+=(g.index?g.index.count:g.attributes.position.count)*k;}
    const deep=l[0].isMesh&&!BUMPS.some(k=>l[0].material[k])&&!!l[0].material.isMeshStandardNodeMaterial&&!!l[0].geometry.attributes.normal&&l[0].material.depthWrite&&l[0].material.depthTest,cast=l[0].castShadow,p=new Float32Array(nv*3),nn=deep?new Int8Array(nv*4):null,ix=nv<65535?new Uint16Array(ni):new Uint32Array(ni);let a=0,b=0;
    for(const o of l){const g=o.geometry,P=g.attributes.position,X=g.index,N=X?X.count:P.count;o.updateMatrix();
      for(let q=0;q<(o.isInstancedMesh?o.count:1);q++){M.copy(o.matrix);let turn=false;if(o.isInstancedMesh){o.getMatrixAt(q,Q);turn=Q.determinant()<0;M.multiply(Q);}if(deep)NM.getNormalMatrix(M);
        for(let i=0;i<N;i++){const j=turn?i-i%3+2-i%3:i;ix[b++]=(X?X.getX(j):j)+a;}
        for(let i=0;i<P.count;i++){if(deep){v.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(NM);nn[4*a]=Math.round(v.x*127);nn[4*a+1]=Math.round(v.y*127);nn[4*a+2]=Math.round(v.z*127);}v.fromBufferAttribute(P,i).applyMatrix4(M);p[3*a]=v.x;p[3*a+1]=v.y;p[3*a+2]=v.z;a++;}}}
    const m0=l[0].material,key=[m0.maskNode?.id??'',m0.shadowSide??'',m0.side].join('|');let look=looks.get(key);
    if(!look){look=new G.MeshNormalNodeMaterial();look.name='shape';look.side=m0.side;look.shadowSide=m0.shadowSide;if(m0.maskNode)look.maskNode=m0.maskNode;looks.set(key,look);}
    // two bytes a coordinate: a step is 2 mm in a group 130 m tall. The object carries the size and the place
    const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<p.length;i++){const k=i%3;if(p[i]<lo[k])lo[k]=p[i];if(p[i]>hi[k])hi[k]=p[i];}const mid=lo.map((q,k)=>(q+hi[k])/2),half=Math.max(.01,...lo.map((q,k)=>(hi[k]-q)/2)),small=new Int16Array(nv*4);for(let i=0;i<nv;i++)for(let k=0;k<3;k++)small[4*i+k]=Math.round((p[3*i+k]-mid[k])/half*32767);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(small,4,true));if(nn)g.setAttribute('normal',new T.BufferAttribute(nn,4,true));g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();g.computeBoundingBox();
    const s=new T.Mesh(g,look);s.name='';s.castShadow=cast;s.receiveShadow=false;s.layers.mask=(cast?1<<HIDDEN:0)|(deep?1<<SHAPE:0);s.matrixAutoUpdate=false;s.position.set(...mid);s.scale.setScalar(half);s.updateMatrix();l[0].parent.add(s);s.updateMatrixWorld(true);for(const o of l){o.castShadow=false;if(deep)o.layers.set(PICTURE);}if(deep)stats.deep+=l.length;
    stats.joined+=l.length;stats.proxies++;stats.triangles+=ni/3;stats.MB+=(small.byteLength+ix.byteLength+(nn?.byteLength||0))/1048576;}
  stats.MB=+stats.MB.toFixed(1);stats.ms=Math.round(performance.now()-t0);camera.layers.enable(PICTURE);renderer.kcSolid=true;return stats;
}
const Q=new T.Matrix4(),NM=new T.Matrix3();
