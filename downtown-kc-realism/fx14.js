// FLUX wear on every painted, metal, rubber and cloth surface of 14th Street that has no picture of its own, plus fallen leaves and small debris.
// fx-metal: R green painted steel, G black powder coat, B aluminum, A soffit paint. fx-cloth: R rubber, G car paint, B awning canvas, A street grime.
import * as T from './vendor/three.module.js';
import {options} from './options.js';
import {picture} from './pack14.js';
const DIR='./assets/textures/'+(options.mobile?'phone/':'');
const RULES=[ // name, picture, channel, metres per repeat, strength, roughness response, dust
 [/canopy|green/i,'metal',0,1.7,.30,.45,.10],[/^Parked cars .*paint$|Traffic.*paint|body paint/i,'cloth',1,.9,.09,.5,.20],[/wheels|tire/i,'cloth',0,.42,.35,.3,.25],
 [/silver rails|aluminum|table metal|Steel rail|running edges/i,'metal',2,.9,.22,.5,.06],[/soffit/i,'metal',3,1.9,.13,.4,.05],
 [/umbrella|cloth|awning|banner|canvas/i,'cloth',2,.55,.30,.1,.10],
 [/window frames|painted metal|metal detail|paint detail|lamp iron|lamp_iron|poles|arms and housings|mullions|rails|trim|hood|pendant (shade|cage)|handle|rod|tall lamps$|reveals|nosings|frames|housing|Window return|indicator|bollard|hydrant|yellowRod|litter baskets|kiosk|meter|drip/i,'metal',1,.8,.32,.5,.16]];
export const fx={assigned:[],litter:0};
export async function fx14(scene,city){
  const L=new T.TextureLoader(),load=async n=>{const t=await picture(DIR+n);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;t.premultiplyAlpha=false;t.anisotropy=options.mobile?2:4;t.name=n;return t;};
  try{
    const [metal,cloth,leaf,spots]=await Promise.all([load('fx-metal.png'),load('fx-cloth.png'),L.loadAsync(DIR+'fx-litter.webp'),fetch('./assets/litter14.json').then(r=>r.json())]),pic={metal,cloth};
    const seen=new Set();
    scene.traverse(o=>{if(!o.isMesh||/^avaturn|shrub|evergreen|yellow|zebra|wood|timber|wire|bulb|sign|ETFE|patina|bronze|brass/i.test(o.name))return;for(const m of [].concat(o.material)){
      if(!m.isMeshStandardMaterial||m.map||m.userData.b14||m.transparent||seen.has(m))continue;const r=RULES.find(r=>r[0].test(o.name));if(!r)continue;seen.add(m);
      m.userData.fx={tex:pic[r[1]],ch:r[2],scale:r[3],k:r[4],rough:r[5],dust:r[6],wheel:/wheels/i.test(o.name),local:/paint|wheels/i.test(o.name)&&/cars|traffic/i.test(o.name)};fx.assigned.push(o.name);
      if(/canopy|green/i.test(o.name)&&o.name.startsWith('HD Building')){m.roughness=.62;}
    }});
    await walk(city,L);
    leaf.colorSpace=T.SRGBColorSpace;leaf.anisotropy=4;
    const p=[],u=[],n=[],ix=[];
    for(const [x,y,z,a,s,k,t] of spots){const b=p.length/3,c=Math.cos(a)*s,d=Math.sin(a)*s,U=(k%4)/4,V=1-((k>>2)+1)/8;
      for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(x+i*c-j*d,y+.006+(j>0?t:0)+(i>0?t*.5:0),z+i*d+j*c);n.push(0,1,0);u.push(U+(i+1)/8,V+(1-j)/16);}ix.push(b,b+2,b+1,b,b+3,b+2);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);
    const m=new T.MeshStandardMaterial({map:leaf,alphaTest:.45,roughness:.92,side:T.DoubleSide,color:0xd8cfc4}),o=new T.Mesh(g,m);o.name='14th fallen leaves and debris';o.receiveShadow=true;city.add(o);fx.litter=spots.length;
  }catch(e){console.warn('Surface wear unavailable:',e);}
}
// WebGL version of the same wear.
export function wearWebGL(scene){
  const seen=new Set();scene.traverse(o=>{for(const m of [].concat(o.material||[])){const f=m.userData?.fx;if(!f||seen.has(m))continue;seen.add(m);
    const prior=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();m.customProgramCacheKey=()=>key+'-fx'+[f.ch,f.scale,f.k,f.rough,f.local,f.dust,f.wheel].join('_');
    m.onBeforeCompile=(s,r)=>{prior(s,r);s.uniforms.fxTex={value:f.tex};
      s.vertexShader='varying vec3 fxP,fxN;\n'+s.vertexShader.replace('#include <project_vertex>',f.local?'#include <project_vertex>\nfxP=position;fxN=normal;':'#include <project_vertex>\nfxP=(transpose(mat3(viewMatrix))*mvPosition.xyz+cameraPosition);fxN=normalize(transpose(mat3(viewMatrix))*transformedNormal);');
      s.fragmentShader='uniform sampler2D fxTex;varying vec3 fxP,fxN;float fxV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        {vec3 a=abs(fxN);a=a*a*a;a/=max(a.x+a.y+a.z,.0001);vec3 q=fxP/${f.scale.toFixed(3)};fxV=(texture2D(fxTex,q.zy).${'rgba'[f.ch]}*a.x+texture2D(fxTex,q.xz).${'rgba'[f.ch]}*a.y+texture2D(fxTex,q.xy).${'rgba'[f.ch]}*a.z-.5)*${(2*f.k).toFixed(3)};diffuseColor.rgb*=max(.2,1.+fxV);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.30,.26),smoothstep(.40,.82,fxV*${(.5/f.k).toFixed(4)}+.5)*${f.dust.toFixed(3)}${f.local&&!f.wheel?'*(smoothstep(.95,.18,fxP.y)*.8+.2)':''});}`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(1.-fxV*${f.rough.toFixed(2)}),.05,1.);`);};m.needsUpdate=true;}});
}

// The raised walk along Bristol's side: 14th's survey stops at the curb wall, so this strip was only bare base ground.
async function walk(city,L){
  const get=async(n,c)=>{const t=await picture(DIR+n);t.wrapS=t.wrapT=T.RepeatWrapping;if(c)t.colorSpace=T.SRGBColorSpace;t.anisotropy=options.mobile?4:8;return t;};
  const [map,normalMap]=await Promise.all([get('fx-walk.jpg',true),get('fx-walk-normal.jpg')]).catch(()=>[]);if(!map)return;
  const O=[-139.6,164.45],n=Math.hypot(1,.055),p=[],u=[],q=[[-46.1,13],[30,13],[30,18.5],[-46.1,18.5]];
  for(const [a,b] of q){p.push(O[0]+(a-.055*b)/n,.014,O[1]+(b+.055*a)/n);u.push(a/3.05,b/3.05);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex([0,2,1,0,3,2]);
  const m=new T.Mesh(g,new T.MeshStandardMaterial({map,normalMap,roughness:.93}));m.name='14th raised walk';m.receiveShadow=true;city.add(m);
}
