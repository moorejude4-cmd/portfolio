// Light for 14th Street, Main to Walnut, computed offline in Blender Cycles (tools/overhaul/bake.py).
// Walls and ground read their own baked sheets. Everything without a sheet, and everything that moves, reads a grid of
// light probes baked in the same scene. Both REPLACE the game's sky and fill light here, so nothing is counted twice.
// The sun itself stays live, with live shadows. Units: irradiance / pi, the same as the game's materials expect.
import * as T from './vendor/three.module.js';
import {gridToLocal} from './geo-frame.js';
import {options} from './options.js';
const DIR='./assets/gi/',BAKED=['day','overcast','golden'];
export const gi={on:BAKED.includes(options.time)&&!new URLSearchParams(location.search).has('nogi'),probes:null,info:null,sheet:{},loaded:[],sampled:{sheets:0,probes:0}};
export const SHEET_RANGE=2.0; // sheets store sqrt(value / 2)
const inv=gridToLocal.clone().invert().elements,O=[-139.6,164.45],N=Math.hypot(1,.055);
// World x,z to street-aligned u,v as two dot products plus offsets.
const row=(a,b)=>[(inv[0]*a+inv[2]*b)/N,(inv[8]*a+inv[10]*b)/N,((inv[12]-O[0])*a+(inv[14]-O[1])*b)/N];
export const RU=row(1,.055),RV=row(-.055,1);
export async function loadGI(){
  if(!gi.on||gi.info)return;
  try{
    const [info,buf]=await Promise.all([fetch(DIR+'probes.json').then(r=>r.json()),fetch(DIR+'probes-'+options.time+'.bin').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();})]);
    const [nx,ny,nz]=info.shape,t=new T.Data3DTexture(new Uint16Array(buf),nx,ny,nz*6);
    t.format=T.RGBAFormat;t.type=T.HalfFloatType;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.ClampToEdgeWrapping;t.unpackAlignment=1;t.needsUpdate=true;t.name='14th light probes';
    gi.probes=t;gi.info=info;gi.loaded.push('probes-'+options.time);
  }catch(e){console.warn('Baked probes unavailable:',e);gi.on=false;}
}
export async function giSheet(part){
  if(!gi.on)return null;
  if(!gi.sheet[part])gi.sheet[part]=new T.TextureLoader().loadAsync(DIR+(options.mobile?'phone/':'')+part+'-'+options.time+'.webp').then(t=>{
    t.colorSpace=T.NoColorSpace;t.flipY=false;t.channel=1;t.anisotropy=options.mobile?2:4;t.premultiplyAlpha=false;t.name='14th baked light '+part;gi.loaded.push(part+'-'+options.time);return t;});
  return gi.sheet[part];
}
const V=(a,n=3)=>`vec${n}(${a.map(x=>x.toFixed(7)).join()})`;
export const glsl=()=>{const [nx,ny,nz]=gi.info.shape,u0=gi.info.U[0],v0=gi.info.V[0];return `
  precision highp sampler3D;uniform sampler3D giProbes;
  vec4 giFace(vec3 q,float f){return textureLod(giProbes,vec3((q.xy+.5)/vec2(${nx}.,${ny}.),(f*${nz}.+clamp(q.z,0.,${nz-1}.)+.5)/${nz*6}.),0.);}
  float giWeight(vec2 s,float y){return smoothstep(-57.,-51.,s.x)*(1.-smoothstep(33.,39.,s.x))*smoothstep(-16.8,-14.5,s.y)*(1.-smoothstep(16.5,18.8,s.y))*(1.-smoothstep(10.5,14.,y));}
  vec4 giAt(vec3 p,vec3 n,out float w){vec3 h=vec3(p.xz,1.);vec2 s=vec2(dot(h,${V(RU)}),dot(h,${V(RV)}));w=giWeight(s,p.y);if(w<=0.)return vec4(0.);
    p+=n*.22;h=vec3(p.xz,1.);s=vec2(dot(h,${V(RU)}),dot(h,${V(RV)}));
    vec3 q=vec3((s.x-(${u0.toFixed(1)}))*.5,log2(max(p.y,-.1)+.85)/.7,(s.y-(${v0.toFixed(1)}))*.5),k=n*n;
    return giFace(q,n.x>0.?0.:1.)*k.x+giFace(q,n.y>0.?2.:3.)*k.y+giFace(q,n.z>0.?4.:5.)*k.z;}
`;};
// WebGL: every ordinary material in the scene that has no baked sheet of its own.
export function giWebGL(scene){
  if(!gi.on||!gi.probes)return;const seen=new Set(),code=glsl();
  scene.traverse(o=>{for(const m of [].concat(o.material||[])){
    if(!m.isMeshStandardMaterial||seen.has(m))continue;seen.add(m);if(m.userData.b14?.gi)continue;gi.sampled.probes++;
    const prior=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();m.customProgramCacheKey=()=>key+'-gi'+(m.userData.leaf?'L':'')+(m.userData.probe||'');
    m.onBeforeCompile=(s,r)=>{prior(s,r);s.uniforms.giProbes={value:gi.probes};
      s.fragmentShader=code+s.fragmentShader.replace('#include <lights_fragment_end>',`
      {float giW;vec3 giP=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition,giN=normalize(transpose(mat3(viewMatrix))*normal);vec4 giL=giAt(giP,giN,giW);${m.userData.leaf?'float giW2;giL.rgb+=.42*giAt(giP,-giN,giW2).rgb;':''}
      irradiance=mix(irradiance,giL.rgb*PI,giW);iblIrradiance*=1.-giW;radiance*=mix(1.,${m.userData.probe==='specular'?'0.':'clamp(giL.a*1.15+.08,0.,1.)'},giW);}
      #include <lights_fragment_end>`);};m.needsUpdate=true;
  }});
}
