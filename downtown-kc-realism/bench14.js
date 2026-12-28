// 14th Street, Main to Walnut. The quality benchmark block (Phase 30).
// Ground outline, ramps, joints and castings: tools/bench14. Reference photos are listed there.
import * as T from './vendor/three.module.js';
import {options} from './options.js';
import {radial} from './hybrid.js';
import {look} from './hours.js';
import {picture} from './pack14.js';
import {gi as giState,giSheet,loadGI,SHEET_RANGE} from './gi14.js';
const ORG=[-139.6,164.45],N=Math.hypot(1,.055),UX=1/N,UZ=.055/N;
export const street=(x,z)=>{const a=x-ORG[0],b=z-ORG[1];return [a*UX+b*UZ,b*UX-a*UZ];};
const RECT=[-51.9,-12.1,34.1,13.1],RECESS=[-21.5,-24,12,-12.1];
const within=(R,u,v,m)=>u>R[0]-m&&u<R[2]+m&&v>R[1]-m&&v<R[3]+m;
export const inside=(x,z,m=0)=>{const [u,v]=street(x,z);return within(RECT,u,v,m)||within(RECESS,u,v,m);};
// Planters stand behind the poured curb strip, 160914405983535 and 210787554189247. Chipotle's terrace leaves less room.
export function setback(x,z){
  const [u,v]=street(x,z);if(u<-46||u>24||Math.abs(v)<4.6||Math.abs(v)>7.2)return [x,z];
  const d=v<0?-.12-.63*(1-T.MathUtils.smoothstep(u,7,11)):.75;return [x-d*UZ,z+d*UX];
}
export const onBlock=(x,z)=>{const [u,v]=street(x,z);return u>-46&&u<24.6&&Math.abs(v)<9;};
const loader=new T.TextureLoader(),DIR='./assets/textures/'+(options.mobile?'phone/':'');
export async function sheet(name,{srgb=false,wrap=true,channel=0,aniso=options.mobile?4:8}={}){
  const t=await picture(DIR+name);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
  if(wrap)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;t.channel=channel;return t;
}
// Splits a triangle against the block rectangle. Returns the parts that stay outside.
function outside(tri,R=RECT){
  if(R===RECT)return outside(tri,RECESS).flatMap(p=>outside(p,null));
  R=R||RECT;let poly=tri;const keep=[];
  for(const f of [p=>p.s[0]-R[0],p=>R[2]-p.s[0],p=>p.s[1]-R[1],p=>R[3]-p.s[1]]){
    const a=[],b=[];
    for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length],d=f(p),e=f(q);(d>=0?a:b).push(p);
      if(d>=0!==e>=0){const t=d/(d-e),m={v:p.v.map((c,k)=>c+(q.v[k]-c)*t),s:p.s.map((c,k)=>c+(q.s[k]-c)*t)};a.push(m);b.push(m);}
    }
    if(b.length>2)keep.push(b);if(a.length<3)return keep;poly=a;
  }
  return keep;
}
const RENDER=/^(District (concrete|band|asphalt|curb|curb face|double-line crosswalks|brick intersections)|Concrete sidewalks|Roadside curbs|OSM pedestrian paths.*|Plaza \d+|Road_.*|HD Road markings - double yellow canopy)$/;
function carve(mesh){
  const g=mesh.geometry,names=Object.keys(g.attributes),A=names.map(n=>g.attributes[n]),ix=g.index,n=ix?ix.count:A[0].count;
  const P=g.attributes.position,out=names.map(()=>[]);let cut=false;
  const put=p=>{let o=0;A.forEach((a,k)=>{for(let j=0;j<a.itemSize;j++)out[k].push(p.v[o++]);});};
  const read=i=>({v:A.flatMap(a=>Array.from({length:a.itemSize},(_,j)=>a.getComponent(i,j))),s:street(P.getX(i),P.getZ(i)),i});
  for(let k=0;k<n;k+=3){
    const t=[0,1,2].map(j=>read(ix?ix.getX(k+j):k+j)),u=t.map(p=>p.s[0]),v=t.map(p=>p.s[1]);
    if(mesh.name==='District curb face'&&inside(t.reduce((q,p)=>q+P.getX(p.i),0)/3,t.reduce((q,p)=>q+P.getZ(p.i),0)/3,.75)){cut=true;continue;}
    if(Math.max(...u)<=RECT[0]||Math.min(...u)>=RECT[2]||Math.max(...v)<=(Math.max(...u)>RECESS[0]&&Math.min(...u)<RECESS[2]?RECESS[1]:RECT[1])||Math.min(...v)>=RECT[3]){t.forEach(put);continue;}
    // Curb faces lie on the cut line. Judge them by their middle.
    cut=true;for(const p of outside(t))for(let j=2;j<p.length;j++){put(p[0]);put(p[j-1]);put(p[j]);}
  }
  if(!cut)return;
  const o=new T.BufferGeometry();names.forEach((m,k)=>o.setAttribute(m,new T.Float32BufferAttribute(out[k],A[k].itemSize)));mesh.geometry=o;
}
// One surface shader for the block, mirrored for WebGPU in gpu.js (userData.b14).
//   second: a texture multiplied over the map, 0.5 = unchanged, read with uv or uv1
//   light:  baked light on uv1. Red = open sky, green = sun by day, blue = low sun
// Light baked in Blender (tools/bench14/bake.py): open sky, sun reach and one bounce sheet per time of day.
async function lighting(part){
  await loadGI();if(giState.on){const sheet=await giSheet(part).catch(e=>{console.warn('Baked sheet unavailable:',e);return null;});if(sheet)return {gi:sheet,light:options.mobile&&options.low?await sheet14('b14-light-'+part+'.jpg'):null,bounce:null};}
  const [light,bounce]=await Promise.all([sheet14('b14-light-'+part+'.jpg'),
    ['day','golden','overcast'].includes(options.time)?sheet('b14-bounce-'+part+'-'+options.time+'.jpg',{srgb:true,wrap:false,}):null]);
  for(const t of [light,bounce])if(t)t.flipY=false;
  return {light,bounce};
}
const sheet14=async n=>{const t=await sheet(n,{wrap:false});t.flipY=false;return t;};
export const BOUNCE='2.70',BOUNCE_GROUND='2.00'; // sheet range 1.2, lifted 30% for light paths beyond the fourth bounce
let climateState=null;
export function surface(m,{second=null,secondUv='uv',scale=1,ground=true,light=null,bounce=null,gi=null,porous=.42}={}){
  m.userData.b14={second,secondUv,scale,ground,light,bounce,gi,porous};if(gi)giState.sampled.sheets++;m.userData.weatherSurface=ground?'road':'masonry';
  m.customProgramCacheKey=()=>'b14-'+[!!second,secondUv,scale,ground,!!light,!!bounce,!!gi,porous,options.time].join('-');
  m.onBeforeCompile=s=>{
    const {wet,clock,field,wear}=climateState;
    Object.assign(s.uniforms,{kcSecond:{value:second},kcField:{value:field},kcWear:{value:wear},wet,sSeconds:clock,kcLight:{value:light||gi},kcBounce:{value:bounce},kcGI:{value:gi}});
    s.vertexShader='#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\nvarying vec3 site;varying vec2 kcA,kcB;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsite=position;kcA=uv;kcB=uv1;');
    s.fragmentShader='uniform sampler2D kcSecond,kcField,kcWear,kcLight,kcBounce,kcGI;uniform float wet,sSeconds;varying vec3 site;varying vec2 kcA,kcB;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        ${second?`diffuseColor.rgb*=2.*texture2D(kcSecond,${secondUv==='uv'?'kcA':'kcB'}*${scale.toFixed(3)}).rgb;`:''}
        vec2 qKC=site.xz+site.y*vec2(.4,.62);
        float stainKC=sin(dot(qKC,vec2(.71,1.34))+.6*sin(qKC.y*3.3))*sin(qKC.y*.86+sin(qKC.x*2.11))*.5+.5;
        float poolKC=smoothstep(.38,.74,stainKC),waterKC=wet${ground&&(light||gi)?(gi?'*smoothstep(.07,.24,(texture2D(kcGI,kcB).a-.25)/.75)':'*smoothstep(.07,.24,texture2D(kcLight,kcB).r)'):''}; // dry under the canopies
        ${look.dusk?'vec3 sfKC=texture2D(kcField,(site.xz+vec2(350.,140.))*(5./2048.)).rgb;vec3 glowKC=(sfKC.g*vec3(.50,.375,.235)+sfKC.b*vec3(.74,.48,.27))'+(ground?'':'*exp(-.24*max(0.,site.y-.3))')+';':''} // walls take the light thrown back by the lit pavement
        float drySum=dot(diffuseColor.rgb,vec3(.3333));
        diffuseColor.rgb*=1.-waterKC*${ground?porous.toFixed(2):'.13'};`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor*=1.-.20*smoothstep(.22,.06,drySum);
        roughnessFactor=mix(roughnessFactor,.105,waterKC*${ground?'(.49+.47*poolKC)':'.17'});`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        ${ground?'vec2 rippleKC=vec2(texture2D(kcWear,site.xz*.27+sSeconds*.026).r,texture2D(kcWear,site.zx*.19-sSeconds*.013).r)-.7;normal=normalize(normal+waterKC*.042*vec3(rippleKC.x,0.,rippleKC.y));':''}`)
      .replace('#include <lights_fragment_end>',(gi?`{vec4 giT=texture2D(kcGI,kcB);irradiance=giT.rgb*giT.rgb*${(SHEET_RANGE*Math.PI).toFixed(5)}*(1.-.3*wet);iblIrradiance=vec3(0.);radiance*=clamp((giT.a-.25)/.75,0.,1.);}`:'')+'\n#include <lights_fragment_end>')
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
        ${light&&!gi?`vec3 blKC=texture2D(kcLight,kcB).rgb;
        reflectedLight.indirectDiffuse*=${ground?'.10+.90*pow(blKC.r,.80)':'.17+.83*pow(blKC.r,.62)'};reflectedLight.indirectSpecular*=mix(blKC.r,1.,.25);
        ${bounce?`reflectedLight.indirectDiffuse+=texture2D(kcBounce,kcB).rgb*${ground?BOUNCE_GROUND:BOUNCE}*BRDF_Lambert(diffuseColor.rgb);`:''}
        ${options.mobile&&options.low?`reflectedLight.directDiffuse*=${options.time==='golden'?'blKC.b':options.time==='day'?'blKC.g':'1.'};reflectedLight.directSpecular*=${options.time==='golden'?'blKC.b':options.time==='day'?'blKC.g':'1.'};`:''}`:''}`)
      .replace('#include <opaque_fragment>',(look.dusk?'outgoingLight+=glowKC*(diffuseColor.rgb+.024)*'+(look.dusk*(ground?.40:.30)).toFixed(3)+';':'')+'\n#include <opaque_fragment>');
  };
  return m;
}
export async function ground14(scene,triangles){
  const [info,buf,climate,refl]=await Promise.all([fetch('./assets/block14-ground.json').then(r=>r.json()),fetch('./assets/block14-ground.bin').then(r=>r.arrayBuffer()),import('./climate.js'),import('./reflections.js')]);
  climateState={wet:climate.wet,clock:climate.clock,field:climate.field,wear:refl.wear};
  const [atlas,grain,grainN,paver,paverN,paverO,curb,iron,ironN]=await Promise.all([
    sheet('b14-ground.jpg',{srgb:true,wrap:false,channel:1}),sheet('b14-grain.jpg'),sheet('b14-grain-normal.jpg'),
    sheet('b14-paver.jpg',{srgb:true}),sheet('b14-paver-normal.jpg'),sheet('b14-paver-orm.jpg'),
    sheet('b14-curb.jpg',{srgb:true}),sheet('b14-iron.png',{srgb:true,wrap:false}),sheet('b14-iron-normal.jpg',{wrap:false})]);
  for(const t of [atlas,curb,iron,ironN])t.flipY=false; // these sheets are laid out from the top
  scene.traverse(o=>{
    if(!o.isMesh)return;
    if(o.isInstancedMesh){
      if(!/^Parking bay marks/.test(o.name))return; // none on this block in 160914405983535 or 1061377184270500
      const M=new T.Matrix4(),Z=new T.Matrix4().makeScale(0,0,0);
      for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);if(inside(M.elements[12],M.elements[14]))o.setMatrixAt(i,Z);}
      o.instanceMatrix.needsUpdate=true;return;
    }
    if(RENDER.test(o.name))carve(o);
  });
  // Walking surface: same cut, then the new curb line and ramps.
  const kept=[];
  for(const t of triangles){
    const flat=Math.max(...t.points.map(p=>p.y))<.26&&Math.min(...t.points.map(p=>p.y))>.03;
    if(!flat||!t.points.some(p=>inside(p.x,p.z,-.001))&&!inside((t.points[0].x+t.points[1].x+t.points[2].x)/3,(t.points[0].z+t.points[1].z+t.points[2].z)/3)||/planter|trunk|car|fixture|block face|pole|lamp/i.test(t.name+t.material)){kept.push(t);continue;}
    for(const p of outside(t.points.map(p=>({v:p.toArray(),s:street(p.x,p.z)}))))for(let j=2;j<p.length;j++)kept.push({...t,points:[p[0],p[j-1],p[j]].map(q=>new T.Vector3(...q.v))});
  }
  triangles.length=0;for(const t of kept)triangles.push(t);
  await crossings14(scene,grain,grainN);
  const lit=await lighting('ground'),std=o=>new T.MeshStandardMaterial(o),mats={
    street:surface(std({map:atlas,normalMap:grainN,normalScale:new T.Vector2(.8,.8),roughness:.93}),{second:grain,...lit}),
    pavers:surface(std({map:paver,normalMap:paverN,normalScale:new T.Vector2(1.5,1.5),roughnessMap:paverO,aoMap:paverO,roughness:1}),{second:atlas,secondUv:'uv1',...lit}),
    curb:surface(std({map:curb,roughness:.93}),{...lit}),
    iron:surface(std({map:iron,normalMap:ironN,normalScale:new T.Vector2(1,-1),roughness:.62,metalness:.35,alphaTest:.5,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),{...lit,gi:null,light:lit.gi?null:lit.light})
  };
  let at=0;const take=(n,C=Float32Array)=>{const a=new C(buf,at,n);at+=n*4;return a;},made=[];
  for(const [key,{count,index}] of Object.entries(info.parts)){
    const g=new T.BufferGeometry();
    for(const [n,s] of [['position',3],['normal',3],['uv',2],['uv1',2]])g.setAttribute(n,new T.BufferAttribute(take(count*s),s));
    g.setIndex(new T.BufferAttribute(take(index,Uint32Array),1));
    const m=mats[key];m.name='14th '+key;m.userData.finish='b14';radial(m,'surface');
    const o=new T.Mesh(g,m);o.name='14th benchmark • '+key;o.receiveShadow=true;scene.add(o);made.push(o);
    if(key==='iron')continue;
    const p=g.attributes.position,ix=g.index,V=i=>new T.Vector3().fromBufferAttribute(p,i);
    for(let i=0;i<ix.count;i+=3){
      const t=[V(ix.getX(i)),V(ix.getX(i+1)),V(ix.getX(i+2))],ys=t.map(q=>q.y),low=Math.min(...ys),high=Math.max(...ys);
      if(key==='curb'&&high-low>.02)continue; // the walk handles the step itself
      if(high-low>1e-4)for(const q of t)q.y=(low+high)/2; // the walker expects level pieces, so ramps are fine steps
      triangles.push({name:'14th '+key,points:t,material:key==='street'?'Asphalt':'Sidewalks material',building:false,collision:true});
    }
  }
  return made;
}
// Walls on the block. Brick courses are true size (2.67 in rise); every face is cut from the scanned wall.
// Colors read from 266853268474716, 505041097513363 and 496193674907322.
const ZONE=[-48,-27,31,27];
const near=(x,z)=>within(ZONE,...street(x,z),0);
function claim(o,test){
  const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=g.attributes.position,a=[],b=[];
  for(let i=0;i<p.count;i+=3)(test((p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3)?a:b).push(i,i+1,i+2);
  if(!a.length)return null;
  const pick=ix=>{const q=new T.BufferGeometry();for(const [k,t] of Object.entries(g.attributes)){const v=new Float32Array(ix.length*t.itemSize);let n=0;for(const i of ix)for(let j=0;j<t.itemSize;j++)v[n++]=t.getComponent(i,j);q.setAttribute(k,new T.BufferAttribute(v,t.itemSize));}return q;};
  if(b.length)o.geometry=pick(b);else o.visible=false;
  return pick(a);
}
const facet=o=>{if(!o.geometry.attributes.normal){if(o.geometry.index)o.geometry=o.geometry.toNonIndexed();o.geometry.computeVertexNormals();}};
const flatUv1=g=>{if(!g.attributes.uv1)g.setAttribute('uv1',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));};
export async function walls14(city){
  if(!climateState)return;
  const {mapMeters}=await import('./finishes.js');
  const [brick,brickN,brickO,stone,stoneN,slow]=await Promise.all([sheet('b14-brick.jpg',{srgb:true}),sheet('b14-brick-normal.jpg'),sheet('b14-brick-orm.jpg'),sheet('b14-stone.jpg',{srgb:true}),sheet('b14-stone-normal.jpg'),sheet('b14-wall.jpg')]);
  const lit=await lighting('walls'),{light,bounce}=lit,paint=await sheet('b14-paint.jpg',{srgb:true});
  const [plan,bin]=await Promise.all([fetch('./assets/block14-walls.json').then(r=>r.json()),fetch('./assets/block14-walls.bin').then(r=>r.arrayBuffer())]),charts=new Map();let at=0;
  for(const [n,c] of plan){const k=n+'|'+c;if(!charts.has(k))charts.set(k,[]);charts.get(k).push(new Float32Array(bin,at,c*2));at+=c*8;}
  // The baked sheet only fits the exact wall it was made for. Anything else keeps plain light.
  const chart=o=>{
    if(o.geometry.index)o.geometry=o.geometry.toNonIndexed();
    const g=o.geometry,a=charts.get(o.name+'|'+g.attributes.position.count)?.shift();
    if(a)g.setAttribute('uv1',new T.BufferAttribute(a,2));else{console.warn('No baked light for',o.name,g.attributes.position.count);flatUv1(g);const c=plainOf(o.material);o.material=c;}
  };
  const plainOf=m=>{const c=m.clone();surface(c,{...m.userData.b14,light:null,bounce:null,gi:null});radial(c,"fixture");return c;};
  const make=(name,o,opt)=>{const m=surface(new T.MeshStandardMaterial(o),{ground:false,...lit,...opt});m.name=name;m.userData.finish='b14';radial(m,'fixture');return m;};
  const masonry=(name,o={})=>make(name,{map:brick,normalMap:brickN,normalScale:new T.Vector2(1.45,1.45),roughnessMap:brickO,aoMap:brickO,roughness:1,side:T.DoubleSide,...o},{second:slow,scale:2.032/12});
  const plain=masonry('14th brick'),shaded=masonry('14th brick, weathered',{vertexColors:true});
  const cast=make('14th cast stone',{map:stone,color:new T.Color(.93,.96,1.06),normalMap:stoneN,normalScale:new T.Vector2(.9,.9),roughness:.9,side:T.DoubleSide},{second:slow,scale:4.8/12});
  details14(city);corner14(city,make('14th planter stone',{map:stone,normalMap:stoneN,normalScale:new T.Vector2(.9,.9),roughness:.9,side:T.DoubleSide,color:new T.Color(.97,1,1.08)},{second:slow,scale:4.8/12,light:null,bounce:null,gi:null}));
  const coat=make('14th painted brick',{map:paint,normalMap:brickN,normalScale:new T.Vector2(.8,.8),aoMap:brickO,roughness:.72,vertexColors:true,side:T.DoubleSide},{second:slow,scale:2.032/12,light:null,bounce:null,gi:null});
  const all=[];city.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)all.push(o);});
  for(const o of all){
    if(/^Building (14367343|186583315|195846019)$/.test(o.name)&&o.material.userData.finish==='heritage'){facet(o);o.material=plain;chart(o);mapMeters(o.geometry,2.032);}
    else if(/^HD Building (14367343|186583315) - stone$|Chipotle stone steps$/.test(o.name)||o.name==='Building 195846019'&&o.material.userData.finish==='ashlar'){facet(o);o.material=cast;chart(o);mapMeters(o.geometry,4.8);}
    else if(o.name==='Cross blocks • painted'){
      const g=claim(o,near);if(!g)continue;mapMeters(g,2.032);const c=g.attributes.color;for(let i=0;i<c.count;i++){const v=Math.min(1.06,Math.pow(c.getZ(i)/.235,.55));c.setXYZ(i,v,v,v);}
      flatUv1(g);const q=new T.Mesh(g,coat);q.name='14th benchmark • painted brick';q.castShadow=q.receiveShadow=true;o.parent.add(q);
    }else if(o.name==='Cross blocks • brick'||o.name==='Cross blocks • stone'){
      const g=claim(o,near);if(!g)continue;const isStone=o.name.endsWith('stone');mapMeters(g,isStone?4.8:2.032);
      const c=g.attributes.color;for(let i=0;i<c.count;i++){const v=Math.min(1.06,Math.pow(c.getY(i),.55));c.setXYZ(i,v,v,v);}
      if(isStone)g.deleteAttribute('color');
      const q=new T.Mesh(g,isStone?cast:shaded);q.name='14th benchmark • '+(isStone?'stone':'brick');q.castShadow=q.receiveShadow=true;chart(q);o.parent.add(q);
    }
  }
}
// ---- planters, flowers and big leaves -----------------------------------------------------------
// Flower and leaf sheets are renders of real plant geometry (tools/bench14/plants.py).
export const pic=(name,srgb=true,wrap=false)=>{const t=loader.load(DIR+name);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;if(wrap)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=options.mobile?2:4;return t;};
// Cut-out sheets that stay airy with distance. Ordinary mipmaps average a half-open leaf picture into a solid
// card, so every smaller level is cut again against fixed noise and keeps the same share of gaps.
const airySheets=new Map();
export function airy(name){
  if(airySheets.has(name))return airySheets.get(name);
  const t=new T.Texture();airySheets.set(name,t);t.colorSpace=T.SRGBColorSpace;t.anisotropy=options.mobile?2:4;t.generateMipmaps=false;t.minFilter=T.LinearMipmapLinearFilter;
  const im=new Image();im.crossOrigin="anonymous";im.onload=()=>{
    const levels=[];let seed=7;const r=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
    for(let s=options.mobile?512:1024;s>=1;s>>=1){
      const c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';
      const from=levels.length?levels.at(-1).soft:im;g.drawImage(from,0,0,s,s);const d=g.getImageData(0,0,s,s),a=d.data,soft=document.createElement('canvas');soft.width=soft.height=s;soft.getContext('2d').drawImage(c,0,0);
      const first=!levels.length;for(let i=0;i<a.length;i+=4){const k=1/Math.max(.08,a[i+3]/255);if(!first){const n=.26+.48*r();a[i+3]=Math.max(1,Math.min(255,((a[i+3]/255-n)*2.6+.5)*255));}}
      const out=new T.DataTexture(new Uint8Array(a.buffer),s,s);levels.push({soft,data:out.image.data,width:s,height:s});
    }
    // Bottom-up rows, like every other picture in the scene.
    const maps=levels.map(({data,width:w,height:h,soft})=>{soft.width=soft.height=0;const o=new Uint8Array(data.length);for(let y=0;y<h;y++)o.set(data.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4);return {data:o,width:w,height:h};});
    t.isDataTexture=true;t.flipY=false;t.unpackAlignment=1;t.image=maps[0];t.mipmaps=maps;t.needsUpdate=true;
  };im.src=DIR+name;return t;
}
const join=list=>{ // merge plain position/normal/uv geometries, indexed output
  const p=[],n=[],u=[],ix=[];for(const g of list){const o=p.length/3,a=g.attributes;p.push(...a.position.array);n.push(...a.normal.array);u.push(...a.uv.array);const i=g.index?g.index.array:Array.from({length:a.position.count},(_,k)=>k);for(const k of i)ix.push(k+o);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return g;
};
const cell=(g,i)=>{const u=g.attributes.uv;for(let k=0;k<u.count;k++)u.setXY(k,(u.getX(k)+i%2)/2,(u.getY(k)+(i<2?1:0))/2);return g;};
let kit14=null;
export function planterKit(seeded){
  if(kit14)return kit14;
  const r=seeded(3014),low=options.low;
  // A clump is a low dome of tilted cards. Cells: 0 white, 1 magenta, 2 pale pink, 3 leaves only.
  const clump=cells=>{
    const l=cells.map((c,i)=>{const a=i*2*Math.PI/cells.length+.4*r(),g=new T.PlaneGeometry(.64,.56,2,2),p=g.attributes.position;
      for(let k=0;k<p.count;k++){const v=p.getY(k)/.56+.5,x=p.getX(k);p.setZ(k,-.16*(1-v)*(1-v)*1.2-.30*x*x);} // bends down at the outer edge
      cell(g,c);g.rotateX(-.98+.18*r());g.translate(0,.07+.05*r(),.10);g.rotateY(a);g.computeVertexNormals();return g;});
    const g=join(l),n=g.attributes.normal,p=g.attributes.position,v=new T.Vector3();
    for(let k=0;k<n.count;k++){v.set(p.getX(k)*1.6,.62,p.getZ(k)*1.6).normalize();n.setXYZ(k,v.x,v.y,v.z);}return g;
  };
  const petal=new T.MeshStandardMaterial({map:airy('b14-flowers.webp'),normalMap:pic('b14-flowers-normal.jpg',false),normalScale:new T.Vector2(.7,.7),alphaTest:.5,side:T.DoubleSide,roughness:.78,color:giState.on?new T.Color(1.18,1.22,1.12):new T.Color(2.0,1.95,1.95),envMapIntensity:.8});
  sunThrough(petal,.07);
  // Elephant ears: heart-shaped blades cut from one scanned leaf, folded on the midrib, hung from tall stalks.
  const ear=new T.MeshStandardMaterial({map:pic('b14-ear.jpg'),normalMap:pic('b14-ear-normal.jpg',false),normalScale:new T.Vector2(.8,.8),side:T.DoubleSide,roughness:.52,color:giState.on?new T.Color(1.12,1.22,1.0):new T.Color(.50,.62,.42),envMapIntensity:.55});
  sunThrough(ear,.09);
  const blade=(len,wide,droop,fold)=>{
    const NU=low?3:5,NV=low?5:7,p=[],u=[],ix=[];
    for(let j=0;j<=NV;j++){const t=j/NV,w=wide*(t<.30?.62+.38*Math.sin(t/.30*Math.PI/2):Math.pow(Math.cos((t-.30)/.70*Math.PI/2),.72)),s=Math.max(.02,Math.sin(Math.acos(Math.min(1,Math.abs(2*t-1)*.985))));
      for(let i=0;i<=NU;i++){const q=i/NU*2-1,x=q*w,lobe=t<.12?-.16*len*(Math.abs(q)*(1-t/.12)):0,y=t*len+lobe;
        p.push(x,-droop*len*t*t+fold*Math.abs(x)*.55-.05*len*Math.sin(q*q*2.6)*Math.sin(t*3)+.012*Math.sin(t*21+q*3)*Math.abs(q),y);u.push((.5+q*.485*s)*.9375,Math.min(.985,Math.max(.015,1-t)));}}
    for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const o=j*(NU+1)+i;ix.push(o,o+NU+1,o+1,o+1,o+NU+1,o+NU+2);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g;
  };
  const stalk=(a,b,c,r0,r1)=>{const p=[],u=[],ix=[],n=[];for(let j=0;j<=5;j++){const t=j/5,q=a.clone().multiplyScalar((1-t)*(1-t)).add(b.clone().multiplyScalar(2*t*(1-t))).add(c.clone().multiplyScalar(t*t)),R=r0+(r1-r0)*t;for(let k=0;k<5;k++){const w=k/5*6.2832;p.push(q.x+Math.cos(w)*R,q.y,q.z+Math.sin(w)*R);n.push(Math.cos(w),.1,Math.sin(w));u.push(.955+.03*(k%2),t);}}
    for(let j=0;j<5;j++)for(let k=0;k<5;k++){const o=j*5+k,e=j*5+(k+1)%5;ix.push(o,o+5,e,e,o+5,e+5);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return g;};
  const plant=(n,seed)=>{const q=seeded(seed),l=[];for(let i=0;i<n;i++){
    const a=i*2.39996+.5*q(),h=.42+.62*Math.pow((i+.5)/n,.8)+.12*q(),out=.40-.20*(i/n)+.10*q(),tip=new T.Vector3(Math.sin(a)*out,h,Math.cos(a)*out),L=(.30+.22*q())*(1-.18*i/n),g=blade(L,L*.40,.20+.25*q(),.35);
    g.translate(0,0,-.12*L);g.rotateX(.62+.5*q());g.rotateY(a+.25*(q()-.5));g.translate(tip.x,tip.y,tip.z);l.push(g,stalk(new T.Vector3(Math.sin(a)*.03,0,Math.cos(a)*.03),new T.Vector3(Math.sin(a)*out*.25,h*.72,Math.cos(a)*out*.25),tip,.013,.007));}
    return join(l);};
  // Planter: folded metal with rounded edges, a turned-in lip and pressed wave lines.
  const box=(()=>{const w=.9,d=.6,H=.56,b=.012,p=[],n=[],u=[],ix=[];const quad=(A,N,U)=>{const o=p.length/3;A.forEach((v,i)=>{p.push(...v);n.push(...N[i]);u.push(...U[i]);});ix.push(o,o+1,o+2,o,o+2,o+3);};
    const s2=Math.SQRT1_2;let run=0;
    for(const [ax,az,bx,bz,nx,nz] of [[-w,d,w,d,0,1],[w,d,w,-d,1,0],[w,-d,-w,-d,0,-1],[-w,-d,-w,d,-1,0]]){
      const L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,P=(s,y,o)=>[ax+ux*s+nx*o,y,az+uz*s+nz*o],N=[nx,0,nz],up=[0,1,0],di=[nx*s2,s2,nz*s2],U=(s,y)=>[(run+s*1.28)/2.4,y/.6];
      quad([P(b,0,0),P(L-b,0,0),P(L-b,H-b,0),P(b,H-b,0)],[N,N,N,N],[U(b,0),U(L-b,0),U(L-b,H-b),U(b,H-b)]);
      quad([P(b,H-b,0),P(L-b,H-b,0),P(L-b,H,-b),P(b,H,-b)],[N,N,up,up],[U(b,H-b),U(L-b,H-b),U(L-b,H),U(b,H)]);
      quad([P(b,H,-b),P(L-b,H,-b),P(L-b-.03,H,-b-.035),P(b+.03,H,-b-.035)],[up,up,up,up],[U(b,H),U(L-b,H),U(L-b,H),U(b,H)]);
      const I=[-nx,0,-nz];quad([P(L-b-.03,H-.14,-b-.035),P(b+.03,H-.14,-b-.035),P(b+.03,H,-b-.035),P(L-b-.03,H,-b-.035)],[I,I,I,I],[U(0,.1),U(L,.1),U(L,.2),U(0,.2)]);
      const nx2=bx/w*s2,nz2=bz/d*s2; // rounded corner to the next side
      const M=[nx2,0,nz2],e=P(L-b,0,0),[qx,qz]=[bx-(bx/w)*0,bz-(bz/d)*b];const f=nx?[bx-(bx/w)*b,0,bz]:[bx,0,bz-(bz/d)*b],N2=nx?[0,0,Math.sign(bz)]:[Math.sign(bx),0,0];
      quad([[e[0],0,e[2]],[f[0],0,f[2]],[f[0],H-b*.5,f[2]],[e[0],H-b*.5,e[2]]],[N,N2,N2,N],[U(L-b,0),U(L,0),U(L,H),U(L-b,H)]);run+=L*1.28;}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return g;})();
  const metal=new T.MeshStandardMaterial({map:pic('b14-planter.jpg',true,true),normalMap:pic('b14-planter-normal.jpg',false,true),normalScale:new T.Vector2(1,1),roughness:.58,metalness:.12,side:T.DoubleSide,envMapIntensity:.8});
  const mulch=new T.MeshStandardMaterial({map:pic('b14-mulch.jpg',true,true),normalMap:pic('b14-mulch-normal.jpg',false,true),roughness:.98});
  return kit14={white:clump(low?[0,0,2]:[0,0,2,0,0]),pink:clump(low?[1,1,2]:[1,1,2,1,1]),green:clump(low?[3,3,3]:[3,3,3,3,3]),petal,ears:[plant(low?6:11,51),plant(low?5:9,87)],ear,box,metal,mulch};
}
// Light coming through a leaf when looking toward the sun.
function sunThrough(m,k){m.userData.leaf=true;
  const prior=m.onBeforeCompile.bind(m);m.customProgramCacheKey=()=>'b14-through-'+k;m.userData.through=k;
  m.onBeforeCompile=(s,r)=>{prior(s,r);s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
      { float back=pow(max(0.,dot(-geometryViewDir,directionalLights[0].direction)),2.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,1.06,.5)*directionalLights[0].color*back*${k.toFixed(2)}; }
    #endif`);};
}

// Moves the instances on this block into their own mesh with their own material.
export function splitInstances(o,mat,name){
  const M=new T.Matrix4(),C=new T.Color(),a=[],b=[];for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);(near(M.elements[12],M.elements[14])?a:b).push(i);}
  if(!a.length)return null;
  const make=(ix,m)=>{const q=new T.InstancedMesh(o.geometry,m,ix.length);ix.forEach((i,k)=>{o.getMatrixAt(i,M);q.setMatrixAt(k,M);if(o.instanceColor){o.getColorAt(i,C);q.setColorAt(k,C);}});q.castShadow=o.castShadow;q.receiveShadow=o.receiveShadow;q.computeBoundingSphere();return q;};
  const q=make(a,mat);q.name=name;o.parent.add(q);
  // The rest keep their mesh: hide the moved ones in place.
  const Z=new T.Matrix4().makeScale(0,0,0);for(const i of a)o.setMatrixAt(i,Z);o.instanceMatrix.needsUpdate=true;return q;
}
// The crossings at both ends of the block are smooth red concrete around a gray center, not brick:
// 505041097513363, 3032143457019894, 253361733200413. Sheets: tools/bench14/crossing.py.
async function crossings14(scene,grain,grainN){
  const [red,mid]=await Promise.all([sheet('b14-red.jpg',{srgb:true}),sheet('b14-cross.jpg',{srgb:true,wrap:false})]);
  const all=[];scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)all.push(o);});
  const spot=(x,z)=>Math.hypot(x+98.4,z-167)<26||Math.hypot(x+196,z-161.3)<26;
  const std=(map,scale,o={})=>surface(new T.MeshStandardMaterial({map,normalMap:grainN,normalScale:new T.Vector2(.5,.5),roughness:.93,...o}),{second:grain,scale});
  for(const o of all){
    if(o.name==='District brick intersections'){
      const g=claim(o,spot);if(!g)continue;const p=g.attributes.position,u=[];for(let i=0;i<p.count;i++){const [a,b]=street(p.getX(i),p.getZ(i));u.push(a/6,b/6);}
      g.setAttribute('uv',new T.Float32BufferAttribute(u,2));flatUv1(g);
      const m=std(red,2.5,{color:new T.Color(.80,.74,.72),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});m.name='14th red concrete';m.userData.finish='b14';radial(m,'surface');
      const q=new T.Mesh(g,m);q.name='14th benchmark • red concrete';q.receiveShadow=true;o.parent.add(q);
    }else if(o.name==='14th and Walnut • concrete center'){
      flatUv1(o.geometry);const m=std(mid,4,{color:new T.Color(.88,.88,.88),polygonOffset:true,polygonOffsetFactor:-9,polygonOffsetUnits:-9});m.name='14th crossing center';m.userData.finish='b14';radial(m,'surface');o.material=m;
    }else if(o.name==='District double-line crosswalks'){
      // One line each side: the center's own frame is the inner line.
      const g=claim(o,(x,z)=>x>-105.9&&x<-90.9&&z>161.2&&z<172.8);g?.dispose();
    }
  }
}
// Chipotle's corner: low cast-stone planter walls either side of the steps, packed with elephant ears, red coleus and
// trailing dark vine on the south side and clipped shrubs on the north. 505041097513363, 3032143457019894.
function corner14(city,stone){
  const line=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;return (s,d)=>[a[0]+ux*s-uz*d,a[1]+uz*s+ux*d];};
  const E=line([-109.86,159.0],[-109.45,151.6]),S=line([-128.4,157.85],[-109.86,158.98]);
  const P=[],N=[],U=[],push=(a,b,c,d,n,uv)=>{const v=[a,b,c,d],e=(i,j)=>v[j].map((q,k)=>q-v[i][k]),s=e(0,1),t=e(0,2),f=(s[1]*t[2]-s[2]*t[1])*n[0]+(s[2]*t[0]-s[0]*t[2])*n[1]+(s[0]*t[1]-s[1]*t[0])*n[2];for(const i of f>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]){P.push(...v[i]);N.push(...n);U.push(...uv[i]);}};
  const soil=[],Y0=.19;
  // pts run around the open side of a bed; the building closes the rest.
  function wall(pts,top,back){
    let run=0;const T_=.17,b=.018,seg=pts.slice(1).map((q,i)=>{const p=pts[i],L=Math.hypot(q[0]-p[0],q[1]-p[1]),u=[(q[0]-p[0])/L,(q[1]-p[1])/L];return {L,u,n:[-u[1],u[0]]};});
    const c=[pts.reduce((a,p)=>a+p[0],0)/pts.length,pts.reduce((a,p)=>a+p[1],0)/pts.length];
    seg.forEach((g,i)=>{const p=pts[i];if((p[0]-c[0])*g.n[0]+(p[1]-c[1])*g.n[1]<0)g.n=[-g.n[0],-g.n[1]];});
    const off=(i,d)=>{const a=seg[Math.max(0,i-1)],e=seg[Math.min(seg.length-1,i)],k=a===e?1:1/(1+a.n[0]*e.n[0]+a.n[1]*e.n[1]),n=a===e?a.n:[(a.n[0]+e.n[0])*k,(a.n[1]+e.n[1])*k];return [pts[i][0]-n[0]*d,pts[i][1]-n[1]*d];};
    seg.forEach((g,i)=>{const r=(d,y)=>[off(i,d),off(i+1,d)].map(([x,z])=>[x,y,z]),n=[g.n[0],0,g.n[1]],u=[run/4.8,(run+g.L)/4.8],q=(A,B,n,v0,v1)=>push(A[0],A[1],B[1],B[0],n,[[u[0],v0],[u[1],v0],[u[1],v1],[u[0],v1]]),h=(top-Y0)/4.8;run+=g.L;
      q(r(0,Y0),r(0,top-b),n,.255-h,.248);q(r(0,top-b),r(b,top),[n[0]*.7,.71,n[2]*.7],.246,.248);q(r(b,top),r(T_-b,top),[0,1,0],.10,.135);q(r(T_-b,top),r(T_,top-b),[-n[0]*.7,.71,-n[2]*.7],.246,.248);q(r(T_,top-b),r(T_,top-.16),n.map(v=>-v),.20,.235);
    });
    const poly=[...pts.map((_,i)=>off(i,T_)),...back],c0=T.ShapeUtils.triangulateShape(poly.map(p=>new T.Vector2(...p)),[]);
    for(const t of c0){const [A,B,C]=t.map(i=>poly[i]);if((B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])>0)t.reverse();for(const i of t)soil.push(poly[i][0],top-.09,poly[i][1]);}
  }
  const O=E(-.95,1.9),south=[S(13.6,0),S(13.6,.95),O,E(1.45,1.9),E(1.45,0)],north=[E(3.95,0),E(3.95,1.72),E(7.38,1.72)];
  wall(south,.93,[E(0,0)]);wall(north,.70,[E(7.38,0)]);
  const g=new T.BufferGeometry();for(const [k,a,n] of [['position',P,3],['normal',N,3],['uv',U,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));flatUv1(g);
  const w=new T.Mesh(g,stone);w.name='14th benchmark • planter walls';w.castShadow=w.receiveShadow=true;city.add(w);
  const rnd=s=>()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;},k=planterKit(rnd),r=rnd(505),low=options.low;
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(soil,3));sg.setAttribute('uv',new T.Float32BufferAttribute(soil.filter((_,i)=>i%3!==1),2));sg.setAttribute('normal',new T.Float32BufferAttribute(soil.map((_,i)=>i%3===1?1:0),3));
  const sm=k.mulch.clone();sm.side=T.DoubleSide;radial(sm,'fixture');const so=new T.Mesh(sg,sm);so.name='14th benchmark • planter soil';so.receiveShadow=true;city.add(so);
  const lists={green:[],ear0:[],ear1:[]},M=new T.Matrix4(),Q=new T.Quaternion(),R=new T.Euler();
  const put=(key,x,y,z,s,c,tx=0,tz=0)=>{R.set(tx,r()*6.283,tz,'ZXY');lists[key].push([M.compose(new T.Vector3(x,y,z),Q.setFromEuler(R),new T.Vector3(s,s,s)).clone(),new T.Color().setRGB(...c)]);};
  const red=()=>{const v=.8+.5*r();return [2.6*v,.22*v,.75*v];},plum=()=>{const v=.7+.5*r();return [.62*v,.20*v,1.05*v];};
  // Beds run along the two outer walls; ears stand behind, coleus in the middle, dark vine over the edge.
  const rows=[[(s,d)=>S(13.8+s,d),4.7,.95],[(s,d)=>E(-.75+s,d),2.1,1.9]];
  rows.forEach(([at,L,D],i)=>{
    const n=q=>Math.max(2,Math.round(L*q*(low?.5:1)));
    for(let j=0,m=n(6.5);j<m;j++){const [x,z]=at((j+.5)/m*L+.1*(r()-.5),D-.12-.08*r());put('green',x,.90+.06*r(),z,.62+.3*r(),plum());}
    for(let j=0,m=n(9);j<m;j++){const [x,z]=at((j+.5)/m*L+.12*(r()-.5),D-.03),f=r();put('green',x,.90-.34*f*f,z,.52-.2*f,plum());}
    for(let j=0,m=n(i?11:7);j<m;j++){const [x,z]=at((j+.5)/m*L+.12*(r()-.5),D-.30-(i?.7:.2)*r());put('green',x,1.04+.14*r(),z,.66+.3*r(),red());}
    for(let j=0,m=n(i?1.7:1.3);j<m;j++){const [x,z]=at((j+.5)/m*L+.2*(r()-.5),i?.75+.35*r():.36+.12*r());const v=.86+.2*r();put('ear'+(r()<.5?0:1),x,.86,z,1.05+.55*r(),[.86*v,.98*v,.84*v]);}
  });
  // Two clipped globes and a loose light green shrub between them.
  const globe=(s,d,R0,h,c,loose)=>{const [x,z]=E(s,d),n=low?16:loose?20:34;for(let i=0;i<n;i++){const y=1-(i+.5)/n*1.35,q=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996,j=loose?.75+.5*r():.96+.06*r(),nx=Math.cos(a)*q,nz=Math.sin(a)*q;
    M.compose(new T.Vector3(x+nx*R0*j*.8,.68+h*(.46+.42*y*j),z+nz*R0*j*.8),Q.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(nx,y+.02,nz).normalize()),new T.Vector3().setScalar(R0*(loose?1.1:.95)));const v=.8+.35*r();lists.green.push([M.clone(),new T.Color().setRGB(c[0]*v,c[1]*v,c[2]*v)]);}};
  globe(4.65,1.0,.40,.72,[.62,.86,.55]);globe(5.75,.95,.46,.66,[1.05,1.25,.62],true);globe(6.8,1.0,.40,.72,[.62,.86,.55]);
  for(const [key,l] of Object.entries(lists)){if(!l.length)continue;const mat=key==='green'?k.petal:k.ear,q=new T.InstancedMesh(key==='green'?k.green:k.ears[+key[3]],mat,l.length);l.forEach(([m,c],i)=>{q.setMatrixAt(i,m);q.setColorAt(i,c);});q.name='14th benchmark • corner plants '+key;q.castShadow=q.receiveShadow=true;q.computeBoundingSphere();city.add(q);}
}
// Frames for plain panes: every window rectangle gets a perimeter, a transom and mullions, set in the opening.
function frames(city){
  const cube=new T.BoxGeometry(),list=[],M=new T.Matrix4(),Q=new T.Quaternion(),Y=new T.Vector3(0,1,0);
  city.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||!/^Building (14367343|186583315|195846019)$/.test(o.name)||o.material.userData.finish!=='pane')return;
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=g.attributes.position,V=i=>new T.Vector3().fromBufferAttribute(p,i),used=new Set();
    for(let i=0;i+5<p.count;i+=6){
      const v=[0,1,2,3,4,5].map(k=>V(i+k)),y0=Math.min(...v.map(q=>q.y)),y1=Math.max(...v.map(q=>q.y)),n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();if(Math.abs(n.y)>.3||y1-y0<.7||y1-y0>6)continue;
      const ax=new T.Vector3(n.z,0,-n.x).normalize(),s=v.map(q=>q.dot(ax)),a=Math.min(...s),b=Math.max(...s);if(b-a<.6||b-a>9)continue;
      const mid=v[0].clone().addScaledVector(ax,(a+b)/2-v[0].dot(ax));if(!near(mid.x,mid.z))continue;const key=[mid.x.toFixed(1),y0.toFixed(1),mid.z.toFixed(1)].join();if(used.has(key))continue;used.add(key);
      const yaw=Math.atan2(-ax.z,ax.x),W=b-a,H=y1-y0,bar=(ds,y,w,h,d)=>{Q.setFromAxisAngle(Y,yaw);M.compose(mid.clone().addScaledVector(ax,ds).setY(y),Q,new T.Vector3(w,h,d));list.push(M.clone());};
      const e=.065;bar(-W/2+e/2,(y0+y1)/2,e,H,.12);bar(W/2-e/2,(y0+y1)/2,e,H,.12);bar(0,y0+e/2,W,e,.12);bar(0,y1-e/2,W,e,.12);
      const n2=Math.max(1,Math.round(W/1.15));for(let k=1;k<n2;k++)bar(-W/2+W*k/n2,(y0+y1)/2,.05,H,.09);
      if(H>1.7)bar(0,y0+H*.70,W,.05,.09);
    }
  });
  if(!list.length)return;
  const m=new T.MeshStandardMaterial({color:0x24272a,roughness:.42,metalness:.15});radial(m,'fixture');const q=new T.InstancedMesh(cube,m,list.length);list.forEach((a,i)=>q.setMatrixAt(i,a));q.name='14th benchmark • window frames';q.castShadow=false;q.receiveShadow=true;q.computeBoundingSphere();city.add(q);
}
export function details14(city){
  const all=[];city.traverse(o=>{if(o.isMesh)all.push(o);});
  // Black street paint is a glossy coating over steel, not bare metal: it picks up the sky along its edges.
  const paint=new T.MeshStandardMaterial({color:0xffffff,roughness:.36,metalness:0,envMapIntensity:1.15});radial(paint,'fixture');
  for(const o of all){
    if(o.isInstancedMesh&&o.name==='Cross blocks • metal detail')splitInstances(o,paint,'14th benchmark • painted metal');
    else if(/^HD Building (14367343|186583315) - soffit$/.test(o.name)){const m=o.material.clone();m.color.set(0xa9aba6);m.emissive.set(0xfff0d8);m.emissiveIntensity=.03+1.3*look.dusk;m.roughness=.35;radial(m,'fixture');o.material=m;}
    else if(/^HD Building (14367343|186583315) - canopy$/.test(o.name)){const m=o.material.clone();m.roughness=.48;m.metalness=.05;m.color.set(0x2f4338);radial(m,'fixture');o.material=m;}
  }
  // Storefront and upper glass on the block get their own copy so the street reflection applies.
  for(const o of all){
    if(o.isInstancedMesh)continue;
    if(/^Cross blocks • (glass|shop|dining)$/.test(o.name)){const g=claim(o,near);if(!g)continue;const m=o.material.clone();m.userData.finish='glass14';m.vertexColors=true;radial(m,'fixture');const q=new T.Mesh(g,m);q.name='14th benchmark • '+o.name.split('• ')[1];q.receiveShadow=true;o.parent.add(q);}
    else if(giState.on&&o.name==='Cross blocks • glass • Main south'){ // frosted wall beside the hotel: reflects this street, not the open sky
      const g=claim(o,near);if(!g)continue;const m=o.material.clone();m.userData.finish='glass14';m.metalness=.15;m.roughness=.3;m.emissiveIntensity=0;radial(m,'fixture');const q=new T.Mesh(g,m);q.name='14th benchmark • frosted glass';q.receiveShadow=true;o.parent.add(q);}
    else if(o.name==='HD Building 195846019 - Chipotle glass'){ // dark, slightly green shopfront glass, 505041097513363
      const m=new T.MeshStandardMaterial({color:0x223032,roughness:.12,metalness:.1,side:T.DoubleSide,envMapIntensity:.6});m.userData={finish:'glass14',interior:true};radial(m,'fixture');facet(o);o.material=m;}
    else if(o.name==='Dining panorama'&&near(o.geometry.attributes.position.getX(0),o.geometry.attributes.position.getZ(0))){o.material=o.material.clone();o.material.userData.finish='glass14';radial(o.material,'fixture');}
  }
  frames(city);
}
