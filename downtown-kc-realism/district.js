import {gradeWest,nearWest} from './west-corners.js';
import {mainNB,mainSB,walnut,balt,truN} from './traffic.js';
import {southSolids} from './main-south.js';
import {onPlatform,platformTriangles,buildPlatforms} from './platforms.js';
import {options} from './options.js';
import {setback,planterKit,onBlock} from './bench14.js';
import {plantTrees,treePlan} from './street-trees.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import {districtMaterials,seeded} from './district-materials.js';
import {gardenKit,petals,solids} from './crossblocks.js';
import {gradeGrand} from './grand-street.js';
import {gradeOak} from './oak-street.js';
import {gradeTwelfth} from './twelfth-street.js';
import {twelfthSolids} from './twelfth.js';
import {oakSolids} from './oak.js';
import {grandSolids} from './grand.js';

const up=new T.Vector3(0,1,0),unit=new T.Vector3(1,1,1);
function matrix(x,y,z,yaw=0,sx=1,sy=sx,sz=sx){
  return new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(up,yaw),new T.Vector3(sx,sy,sz));
}
function beam(a,b,r1,r2,sides=7){
  const dir=b.clone().sub(a),g=new T.CylinderGeometry(r2,r1,dir.length(),sides);
  return g.applyMatrix4(new T.Matrix4().compose(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(up,dir.normalize()),unit));
}
function ginkgo(){
  const rng=seeded(398),wood=[],cards=[];
  const vec=(x,y,z)=>new T.Vector3(x,y,z);
  wood.push(beam(vec(0,0,0),vec(.04,5.9,0),.14,.044,8));
  for(let i=0;i<7;i++){
    const a=i*2.4,r=.58+rng()*.38,h=2.1+i*.42,end=vec(r*Math.cos(a),h+1.46,r*Math.sin(a));
    wood.push(beam(vec(.025,h,0),end,.068,.019));
  }
  for(let i=0;i<24;i++){
    const v=(i+.5)/24,a=i*2.4+rng()*.28,r=(.46+rng()*1.06)*Math.pow(Math.sin(Math.PI*v),.62);
    const x=r*Math.cos(a),z=r*Math.sin(a),y=3.12+v*3.65,w=1.26+1.12*Math.sin(Math.PI*v);
    for(const turn of [0,Math.PI/2]){
      const card=new T.PlaneGeometry(w,1.8+rng()*.32);
      card.rotateX((rng()-.5)*.75);card.rotateZ((rng()-.5)*.55);
      card.rotateY(a+turn);card.translate(x,y,z);cards.push(card);
    }
  }
  // Canopy normals follow the crown instead of the crossed leaf planes.
  const foliage=mergeGeometries(cards),pos=foliage.attributes.position,norm=foliage.attributes.normal;
  for(let i=0;i<pos.count;i++){
    const v=vec(pos.getX(i),.6+(pos.getY(i)-4.5)*.39,pos.getZ(i)).normalize();
    norm.setXYZ(i,v.x,v.y,v.z);
  }
  return [mergeGeometries(wood),foliage];
}
function geometry(pos,index,uv){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g;
}
export function installDistrict(scene,data,triangles,drawMaps){
  const fresh=!data.grand;if(fresh)gradeOak(data);
  gradeGrand(data);if(fresh)gradeTwelfth(data);if(fresh)gradeWest(data);
  const m=districtMaterials(drawMaps),rand=seeded(1492),batches=new Map(),meshes=[];
  const box=new T.BoxGeometry(),shrub=mergeGeometries(Array.from({length:6},(_,i)=>new T.PlaneGeometry(1.96,2.34).rotateX(-.6+.22*i).rotateY(i*2.40))),[wood,leaves]=ginkgo();
  // The software path also uses indexed geometry.
  if(!shrub.index)shrub.setIndex(Array.from({length:shrub.attributes.position.count},(_,i)=>i));
  function mesh(g,mat,name,shadow=false){
    const o=new T.Mesh(g,mat);o.name=name;o.castShadow=shadow;o.receiveShadow=true;scene.add(o);meshes.push(o);return o;
  }
  function instance(key,g,mat,M,color=null,shadow=false){
    const e=M.elements,cell=Math.floor(e[12]/80)+','+Math.floor(e[14]/80);
    const id=key+' '+cell;
    if(!batches.has(id))batches.set(id,{g,mat,transforms:[],colors:[],shadow});
    const batch=batches.get(id);batch.transforms.push(M);batch.colors.push(color);
  }
  function boxAt(key,mat,x,y,z,w,h,d,a=0){instance(key,box,mat,matrix(x,y,z,a,w,h,d));}
  function triangle(name,pts,material){triangles.push({name,points:pts,material,collision:true});}
  function collider(name,M){
    const v=[];for(const y of [-.5,.5])for(const [x,z] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]])v.push(new T.Vector3(x,y,z).applyMatrix4(M));
    for(const [a,b,c] of [[4,6,5],[4,7,6],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]])triangle(name,[v[a],v[b],v[c]],'District fixture');
  }
  // Brick furnishing strips stop at the curb: these ran on across Truman and 13th at Baltimore.
  const across=(x,z)=>x<20&&x>-296&&Math.abs(z-truN(x))<6.7||x<-278&&x>-296&&Math.abs(z-5.2-(x+285)*.055)<5;
  {const [p,ix]=data.surfaces.band,keep=[];for(let j=0;j<ix.length;j+=3){const t=[p[ix[j]],p[ix[j+1]],p[ix[j+2]]];if(!across((t[0][0]+t[1][0]+t[2][0])/3,(t[0][1]+t[1][1]+t[2][1])/3))keep.push(ix[j],ix[j+1],ix[j+2]);}data.surfaces.band=[p,keep];
    data.curbFaces=data.curbFaces.filter(([a,b,c,d])=>!across((a+c)/2,(b+d)/2));}
  for(const [label,[pts,idx]] of Object.entries(data.surfaces)){
    const y=label==='asphalt'?.064:.224;
    const tile=label==='concrete'?1.5:label==='band'?1.68:2;
    const pos=[],uv=[],v=[];
    for(const [x,z] of pts){pos.push(x,y,z);uv.push(x/tile,-z/tile);v.push(new T.Vector3(x,y,z));}
    mesh(geometry(pos,idx,uv),m[label],'District '+label);
    for(let j=0;j<idx.length;j+=3)triangle('District '+label,[v[idx[j]],v[idx[j+1]],v[idx[j+2]]],label==='asphalt'?'Asphalt':'Sidewalks material');
  }
  const walls=[],indices=[],uv=[];
  for(const [x,z,X,Z] of data.curbFaces){
    const off=walls.length/3;walls.push(x,.064,z,x,.224,z,X,.224,Z,X,.064,Z);indices.push(off,off+1,off+2,off,off+2,off+3);uv.push(0,0,0,1,1,1,1,0);
  }
  m.curb.side=T.DoubleSide;mesh(geometry(walls,indices,uv),m.curb,'District curb face');
  const tub=mergeGeometries([
    new T.BoxGeometry(1.8,.45,.028).translate(0,.225,.586),new T.BoxGeometry(1.8,.45,.028).translate(0,.225,-.586),
    new T.BoxGeometry(.028,.45,1.15).translate(.886,.225,0),new T.BoxGeometry(.028,.45,1.15).translate(-.886,.225,0)
  ]);
  const bareBaltimore=(x,z)=>z>12&&z<148&&Math.abs(x+284.87+.054*z)<6;
  function planter(x,y,z,a){
    if(z<-105)return; // 12th draws its own black curb planters
    if(x>180){ // Oak has low concrete tree wells with shrubs
      const c=Math.cos(a),s=Math.sin(a);for(const [u,v,w,d] of [[0,.62,2.6,.14],[0,-.62,2.6,.14],[1.23,0,.14,1.1],[-1.23,0,.14,1.1]])boxAt('Tree wells',m.curb,x+u*c+v*s,y+.09,z-u*s+v*c,w,.2,d,a);
      boxAt('Planter soil',m.soil,x,y+.05,z,2.35,.12,1.1,a);
      for(const u of [-.75,.7]){const q=new T.Vector3(u,.22,0).applyMatrix4(matrix(x,y,z,a));instance('Shrubs',shrub,m.shrub,matrix(q.x,q.y,q.z,rand()*6.28,.42,.26+rand()*.12,.38),new T.Color(.8,.85,.75));}
      return;
    }
    if(bareBaltimore(x,z)){
      // Four shrubs with four seeded draws each. Preserve all later placements.
      for(let i=0;i<16;i++)rand();
      return;
    }
    instance('Perforated aluminum planters',tub,m.bronze,matrix(x,y,z,a));
    boxAt('Planter soil',m.soil,x,y+.29,z,1.735,.13,1.135,a);
    const base=matrix(x,y,z,a);
    for(const [u,v] of [[-.54,-.22],[.49,.16],[.18,-.29],[-.27,.25]]){
      const pt=new T.Vector3(u,.42,v).applyMatrix4(base);
      instance('Shrubs',shrub,m.shrub,matrix(pt.x,pt.y,pt.z,rand()*6.28,.33,.18+rand()*.12,.26),new T.Color().setRGB(.78+rand()*.2,.82+rand()*.16,.75));
    }
    collider('District planter',matrix(x,y+.225,z,a,1.8,.45,1.2));
  }
  if(drawMaps)for(const [x0,z0,x1,z1,side,out,h] of [...solids,...grandSolids,...oakSolids,...twelfthSolids,...southSolids]){
    const dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz),k=out/2*side;
    collider('Cross block face',matrix((x0+x1)/2-dz/l*k,h/2+.05,(z0+z1)/2+dx/l*k,Math.atan2(-dz,dx),l,h,out));
  }
  const edgeCluster=shrub.clone();
  // 14th, Main to Walnut. Longer planters close the gaps between trees, with
  // elephant ears and trailing flowers. lvl5 160914405983535, 1061377184270500.
  const bed=seeded(18014);
  function garden(x,y,z,a,dry=false){
    const kit=gardenKit(),north=z<164.45+(x+139.6)*.055,ux=Math.cos(a),uz=-Math.sin(a);
    for(const t of [0,2.72,5.44]){
      const X=x+ux*t,Z=z+uz*t;if(X>-115&&X<-89||X>-20||x>-66&&north)continue;
      if(t&&!dry){
        const M=matrix(X,y,Z,a,1.3,1.12,t>3?.965:.982); // Offset faces where runs overlap.
        instance('Perforated aluminum planters',tub,m.bronze,M);
        boxAt('Planter soil',m.soil,X,y+.36,Z,2.26,.13,1.135,a);
        collider('District planter',matrix(X,y+.25,Z,a,2.34,.5,1.2));
      }
      const w=t?1.05:.8,top=y+(t?.42:.36);
      const place=(key,g,mat,u,v,h,s,c)=>dry?bed():instance(key,g,mat,matrix(X+ux*u-uz*v,top+h,Z+uz*u+ux*v,bed()*6.28,s),new T.Color(c),true);
      const street=north?1:-1;
      if(x>-89){
        // Walnut to Grand: low hedge with burgundy and rust foliage. 583983445915653, 210282154035998.
        for(let k=0;k<(options.low?5:14);k++){
          const edge=k%2,u=(bed()-.5)*2*w,v=edge?street*(.36+bed()*.14):(bed()-.62)*street*.55;
          place('Trailing flowers',kit.leafy,kit.leafMat,u,v,edge?-.03:.02,.62+bed()*.3,edge?[0x8c3a2c,0x7a2630,0xb06a35][(bed()*3)|0]:[0x6f9440,0x7fa04c,0x5f8238][(bed()*3)|0]);
        }
        continue;
      }
      for(let k=0;k<(options.low?3:8);k++){
        const u=(k/(options.low?2:7)-.5)*2*w+(bed()-.5)*.14,c=petals[(bed()*petals.length)|0];
        place('Trailing flowers',kit.tuft,kit.bloomMat,u,street*(.42+bed()*.14),-.02-bed()*.1,.74+bed()*.36,c);
      }
      for(let k=0;k<(options.low?0:4);k++)place('Trailing flowers',kit.tuft,kit.bloomMat,(bed()-.5)*2*w,-street*(.2+bed()*.3),.02,.8+bed()*.3,[0x7fa04c,0x93ad5a,0xffffff][(bed()*3)|0]);
      if(t&&!options.low)for(let k=0;k<3;k++)place('Elephant ears',kit.ear,kit.earMat,(k-1)*.72+(bed()-.5)*.3,-street*(.08+bed()*.2),-.12,.72+bed()*.62,[0xffffff,0xe6f0d8,0xf6f3d2][(bed()*3)|0]);
    }
  }
  // Phase 30, Main to Walnut. Tall pressed-metal planters packed with vinca and elephant ears,
  // 160914405983535 and 210787554189247. Own random stream, so the rest of the district stays as it was.
  const leafy=seeded(30014);
  function garden14(x,y,z,a){
    const k=planterKit(seeded),north=z<164.45+(x+139.6)*.055,street=north?1:-1,ux=Math.cos(a),uz=-Math.sin(a),r=leafy;
    for(const t of [0,2.72,5.44]){
      const X=x+ux*t,Z=z+uz*t;if(X>-115)continue;
      const L=t?1.3:1,half=.9*L,run=(r()*4)|0,M=matrix(X,y,Z,a,L,1,t>3?.985:1);
      instance('Planter boxes 14',k.box,k.metal,M,null,true);
      boxAt('Planter mulch 14',k.mulch,X,y+.455,Z,half*2-.08,.05,1.1,a);collider('District planter',matrix(X,y+.28,Z,a,half*2,.56,1.2));
      const put=(key,g,mat,u,v,h,s,c,tilt=0)=>instance(key,g,mat,matrix(X+ux*u-uz*v,y+h,Z+uz*u+ux*v,r()*6.28,s*(.92+.16*r()),s,s*(.92+.16*r())),c,true);
      const tone=()=>{const v=.84+.26*r();return new T.Color(v*(.98+.05*r()),v,v*(.95+.08*r()));},n=options.low?4:t?8:6;
      const bloom=i=>{const w=(run+(i>n*.55?1:0))%4;return w===1?'pink':w===3?'green':'white';};
      for(let i=0;i<n;i++){const u=(i+.5)/n*2-1,b=bloom(i);put('Vinca '+b,k[b],k.petal,u*(half-.16)+(r()-.5)*.08,street*(.40+.12*r()),.47+.07*r(),.80+.30*r(),tone());}
      for(let i=0;i<(options.low?2:t?6:4);i++){const u=r()*2-1,b=r()<.42?'green':bloom((u+1)*n/2);put('Vinca '+b,k[b],k.petal,u*(half-.2),street*(.12-.34*r()),.50+.08*r(),.78+.34*r(),tone());}
      for(let i=0;i<(options.low?1:t?5:4);i++)put('Vinca green',k.green,k.petal,(r()*2-1)*(half-.18),-street*(.38+.12*r()),.46+.06*r(),.72+.3*r(),tone());
      const big=t?options.low?1:3:options.low?0:2;
      for(let i=0;i<big;i++){const u=t?((i+.5)/big*2-1)*(half-.35)+(r()-.5)*.2:(i?.62:-.62);{const w=r()*2|0;put('Elephant ears 14 '+w,k.ears[w],k.ear,u,-street*(.02+.16*r()),.44,(t?1.0:.78)+.42*r(),new T.Color().setRGB(.80+.3*r(),.86+.25*r(),.76+.25*r()));}}
    }
  }
  // Phase 27: a flat steel grate in the walk instead of a planter box, 807650479873923, or a planter with
  // clipped boxwood, 154298829994844.
  const planted=[];let boxwood=null;
  function pit(kind,x,y,z,a){
    if(kind==='grate'){
      boxAt('Tree pit slabs',m.concrete,x,y+.002,z,1.72,.012,1.72,a);boxAt('Tree pit grates',m.frame,x,y+.008,z,1.26,.012,1.26,a);
      const c=Math.cos(a),s=Math.sin(a);for(let k=-3;k<4;k++)boxAt('Tree pit soil',m.soil,x+c*k*.165,y+.012,z-s*k*.165,.045,.012,1.12,a);
      boxAt('Tree pit soil',m.soil,x,y+.013,z,.42,.012,.42,a);return;
    }
    if(!boxwood){
      const g=new T.BoxGeometry(1,1,1,9,3,6),p=g.attributes.position,r=seeded(2790),c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');q.fillStyle='#2b3c20';q.fillRect(0,0,256,256);
      for(let i=0;i<2600;i++){q.fillStyle=['#3f5a2c','#4d6b35','#5c7c3f','#33482a','#6b8a49'][r()*5|0];q.beginPath();q.ellipse(r()*256,r()*256,2+r()*2.4,1.2+r()*1.4,r()*3.1,0,6.3);q.fill();}
      const n=new Map();for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join();if(!n.has(k))n.set(k,1+(r()-.5)*.09);const f=n.get(k);p.setXYZ(i,p.getX(i)*f,p.getY(i)*(p.getY(i)>0?f:1),p.getZ(i)*f);}g.computeVertexNormals();
      const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;const mat=new T.MeshStandardMaterial({map,roughness:.95});boxwood={g,mat};
    }
    instance('Perforated aluminum planters',tub,m.bronze,matrix(x,y,z,a,1.42,1.05,1.08));boxAt('Planter soil',m.soil,x,y+.34,z,2.45,.13,1.2,a);
    instance('Clipped boxwood',boxwood.g,boxwood.mat,matrix(x,y+.55,z,a,2.36,.44,1.10),new T.Color(1,1,1),true);
    collider('District planter',matrix(x,y+.25,z,a,2.55,.5,1.3));
  }
  function tree(x,y,z,a){
    if(nearWest(x,z)||onPlatform(x,z,1.1)||x<-202&&x>-212&&z>172&&z<246||x>-193&&x<-190&&z>172&&z<179||x>-196&&x<-188&&z>209&&z<249||x>-190&&x<-112&&z>251.5&&z<257){for(let i=0;i<21;i++)rand();return;} // no trees on the theater side, 325269485833225, or along Three Light in the architect's photo
    // Keep planters off the northbound track and Walnut's southbound lane.
    if(z>20&&z<256){const e=mainNB(z)+2.65,w=walnut(z)-3.35;if(x>mainNB(z)-1.2&&x<e)x=e;if(x>w&&x<walnut(z))x=w;}
    // West of Baltimore, on the office frontage. Skip the planter, tree and their colliders.
    if(x< -303 && x> -352 && z>157 && z<192){for(let i=0;i<21;i++)rand();return;}
    // Open patio frontage without trees on the north side, 186668873321441.
    if(x>-66 && x<-20 && z>160 && z<167.5){for(let i=0;i<21;i++)rand();return;}
    const plan=drawMaps?treePlan(x,z):null;
    if(drawMaps)[x,z]=setback(x,z);
    if(drawMaps){
      if(!plan){for(let i=0;i<21;i++)rand();return;}
      const raised=plan.pit!=='grate'&&!bareBaltimore(x,z);
      if(plan.pit==='grate'||plan.pit==='hedge'){pit(plan.pit,x,y,z,a);for(let i=0;i<16;i++)rand();}else if(onBlock(x,z))for(let i=0;i<16;i++)rand();else planter(x,y,z,a);
      for(let i=0;i<5;i++)rand();
      if(x>-183&&x<-18&&Math.abs(z-164.45-(x+139.6)*.055)<7&&(x<-114||x>-89)){const own=onBlock(x,z);garden(x,y,z,a,own);if(own)garden14(x,y,z,a);}
      if(x>-225&&x<-160&&z>-110&&z<256){const d=Math.min(Math.abs(x-mainNB(z)),Math.abs(x-mainSB(z)));plan.room=d-1.75;} // kept clear of the streetcar
      planted.push([x,raised&&x<150?y+(onBlock(x,z)?.40:.35):y+.02,z,a,plan]);collider('Ginkgo trunk',matrix(x,y+2.8,z,0,.27,5.6,.27));return;
    }
    planter(x,y,z,a);const s=(.85+rand()*.30)*(z<-105?(z<-138&&x>-78&&x<-38?1.35:.66):x>-21&&x<20&&z>30||x>180?.8:1),M=matrix(x,bareBaltimore(x,z)?y:y+.35,z,rand()*Math.PI*2,s);
    // Broader, more varied crowns in the 14th Street photo (lvl5 246861377196014).
    const avenue=x>-183&&x<-18&&Math.abs(z-164.45-(x+139.6)*.055)<7;
    if(avenue&&(x<-114||x>-89)&&drawMaps)garden(x,y,z,a);
    if(avenue)M.scale(new T.Vector3(1.34+.12*Math.sin(x),1,1.23));
    // Extra edge clusters and hanging shoots in the historical Main to Walnut
    // view only. Keep a separate RNG to preserve the rest of the district.
    if(avenue&&x<-114&&!options.low){
      const rng=seeded(1068+Math.round(-37*x+z));
      for(let k=0;k<11;k++){
        const t=k*2.4+.4*rng(),height=3.27+3.04*rng();
        const r=(.82+.73*rng())*(1-.18*Math.abs(height-4.72));
        const q=new T.Vector3(Math.sin(t)*r,height,Math.cos(t)*r).applyMatrix4(M);
        instance('Ginkgo tips',edgeCluster,m.leaf,matrix(q.x,q.y,q.z,t,.46+rng()*.29,.53+rng()*.24,.42),
          new T.Color().setRGB(.54+.28*rng(),.69+.24*rng(),.48+.29*rng()));
      }
      const base=matrix(x,y,z,a);
      for(let k=0;k<10;k++){
        const u=rng()*1.53-.765,v=(k%2?1:-1)*(.39+rng()*.09);
        const q=new T.Vector3(u,.50,v).applyMatrix4(base);
        instance('Shrubs',shrub,m.shrub,matrix(q.x,q.y,q.z,rng()*6.28,.24,.19+rng()*.25,.25),
          new T.Color().setRGB(.53+.24*rng(),.58+.26*rng(),.38+.33*rng()));
      }
    }
    instance('Ginkgo trunks and branches',wood,m.bark,M,null,true);
    instance('Ginkgo leaf clusters',leaves,m.leaf,M,new T.Color().setRGB(.84+rand()*.16,.88+rand()*.12,.74+rand()*.19).multiplyScalar(avenue?.78:1),true);
    collider('Ginkgo trunk',matrix(x,y+2.8*s,z,0,.23*s,5.6*s,.23*s));
  }
  // Two trees beside the Chipotle terrace move 32 cm toward the curb so the walk stays open.
  platformTriangles((name,pts,material)=>triangles.push({name,points:pts,material,collision:true}));buildPlatforms(scene);
  for(const [x,z,a] of data.trees)tree(x,.224,z+(x>-131&&x<-112&&z>158&&z<160.5?.32:0),a);
  for(const [x,z,y] of data.otherTrees)tree(x,y,z,0);
  if(drawMaps)meshes.push(...plantTrees(scene,planted));
  // Event closure planters stay out of the driving lanes.
  for(const [x,z,a] of data.barriers)if(!(z>20&&z<246&&(Math.abs(x-mainNB(z))<2.2||x>walnut(z)-3.6&&x<walnut(z)+3.9)))planter(x,.065,z,a);
  for(const [x,z,a] of data.parking){
    if(x>-84&&x<-26&&Math.abs(z-163.8-(x+81)*.063)<.6)continue; // no curb parking on the north side here
    // Photos show no curb parking beside the northbound track or on Walnut's west side.
    if(z>13&&z<246&&(Math.abs(x-mainNB(z))<2.4||onPlatform(x,z,1)||x<-199&&x>-208&&z>170||z>24&&x<walnut(z)-1.2&&x>walnut(z)-4.4))continue;
    const M=matrix(x,0,z,a);
    for(const u of [-3.08,3.08]){
      for(const side of [-1,1]){
        const pt=new T.Vector3(u,.082,side*.74).applyMatrix4(M);
        boxAt('Parking bay marks',m.paint,pt.x,pt.y,pt.z,.075,.006,.51,a);
        const arm=new T.Vector3(u-Math.sign(u)*.24,.082,side*.96).applyMatrix4(M);
        boxAt('Parking bay marks',m.paint,arm.x,arm.y,arm.z,.49,.006,.07,a);
      }
    }
  }
  // Buildings rebuilt in HD with their own ground floors (assets/*_hd.glb) keep their real base, not generic glazing.
  const HD_GROUND=[[-214,-206.5,172,229],[-189,-185,177,211],[-285,-247.5,106,151.5],[-283,-199,12,104],[-342,-293,10,104],[-182,-127.4,1,6],[-129,-104,20,26],[-115,-110,177.5,212],[-94,-90,181,216],[-124,-111,176,180],[-111.5,-108.8,143.8,152],[-88.5,-15,157,163],[-20,-5,31,163],[-71,-5,27,33],[-21.5,-16.2,182.5,221],[-77,-4,-90,13.4],[20,97,28,66]]; // Hilton President stone ground floor; 1300 Main block and P&L Apartments (block1300_hd.glb, plapts_hd.glb)
  // The raised Chipotle glazing replaces the four display bays facing 14th
  // and the first Walnut bay. Their old entrance canopies would cut the glass.
  const chipotlePatio=scene.getObjectByName('HD Building 195846019 - Chipotle glass');
  for(const [x,z,a,w,nx,nz,door] of data.fronts){
    if(chipotlePatio && x>=-126 && x<=-111.5 && z>=153.5 && z<=156.1)continue;
    if(HD_GROUND.some(([x0,x1,z0,z1])=>x>x0&&x<x1&&z>z0&&z<z1))continue;
    const base=.224,h=3.32,px=x+.06*nx,pz=z+.06*nz;
    boxAt('Storefront glass',m.shop,x,base+h/2,z,w,h,.065,a);
    for(const u of [-w/2,0,w/2])boxAt('Storefront mullions',m.frame,px+Math.cos(a)*u,base+h/2,pz-Math.sin(a)*u,.065,h+.06,.085,a);
    for(const y of [.12,2.35,h])boxAt('Storefront rails',m.frame,px,base+y,pz,w,.082,.085,a);
    if(door){
      boxAt('Storefront entrance canopy',m.frame,x+nx*.69,3.03,z+nz*.69,w*.8,.105,1.37,a);
      boxAt('Entrance pull',m.white,px+nx*.07+.14*Math.cos(a),1.36,pz+nz*.07-.14*Math.sin(a),.035,.48,.045,a);
    }
  }
  // 14th & Main SE: the real thing is the silver kiosk in street_details_hd.glb (Mapillary 2019), not a lantern tower.
  const TOWERS_REMOVED=[[-188,169],[-94,174],[0,16]]; // no lantern at 14th and Walnut in 278205684040075 or 583983445915653
  for(const [x,z] of data.towers){
    if(TOWERS_REMOVED.some(([a,b])=>Math.hypot(x-a,z-b)<3))continue;
    boxAt('Corner tower plinth',m.frame,x,1.95,z,.94,3.46,.94);
    boxAt('Corner tower shaft',m.frame,x,6.97,z,.63,6.58,.63);
    boxAt('Corner tower lantern',m.lantern,x,12.67,z,.83,4.82,.83);
    for(const dx of [-.43,.43])for(const dz of [-.43,.43])boxAt('Lantern uprights',m.frame,x+dx,12.67,z+dz,.046,4.9,.046);
    for(const y of [10.26,12.67,15.08])boxAt('Lantern rings',m.frame,x,y,z,.91,.058,.91);
    collider('Corner tower',matrix(x,7.65,z,0,.94,15,.94));
  }
  // Cross sections are sampled from the polygon of the named Kansas City Live! venue.
  const positions=[],ix=[],tex=[],steel=[],rows=[];
  for(const [left,right,z] of data.stations){
    const row=[];
    for(let j=0;j<=18;j++){
      const f=j/18,p=new T.Vector3(left+(right-left)*f,11.7+3.4*Math.sin(Math.PI*f),z);
      row.push(p);positions.push(p.x,p.y,p.z);tex.push(f,z/50);
      if(rows.length&&j){
        const i=positions.length/3-1;ix.push(i-20,i,i-19,i-20,i-1,i);
      }
    }rows.push(row);
  }
  rows.forEach((row,r)=>{
    if(r%2===0||r===rows.length-1){
      for(let j=1;j<row.length;j++)steel.push(beam(row[j-1],row[j],.105,.105));
      for(const p of [row[0],row.at(-1)]){
        steel.push(beam(new T.Vector3(p.x,.20,p.z),p,.13,.10));
        collider('Canopy column',matrix(p.x,5.95,p.z,0,.25,11.5,.25));
      }
    }
    if(r)for(const j of [0,9,18])steel.push(beam(rows[r-1][j],row[j],.08,.08));
  });
  mesh(geometry(positions,ix,tex),m.etfe,'KC Live! ETFE canopy',true);
  mesh(mergeGeometries(steel),m.white,'KC Live! steel arches',true);
  const start=rows[0][0],end=rows.at(-1)[0],dx=end.x-start.x,dz=end.z-start.z,a=Math.atan2(-dz,dx);
  const ribbon=mesh(new T.BoxGeometry(Math.hypot(dx,dz),.64,.20),m.led,'KC Live! LED ribbon');
  ribbon.position.set((end.x+start.x)/2+.25,8.65,(end.z+start.z)/2);ribbon.rotation.y=a;
  m.led.map?.repeat.set(18,1);
  for(const [name,b] of batches){
    const obj=new T.InstancedMesh(b.g,b.mat,b.transforms.length);obj.name=name;obj.receiveShadow=true;obj.castShadow=b.shadow;
    b.transforms.forEach((M,i)=>{obj.setMatrixAt(i,M);if(b.colors[i])obj.setColorAt(i,b.colors[i]);});
    obj.computeBoundingSphere();scene.add(obj);meshes.push(obj);
  }
  return meshes;
}
