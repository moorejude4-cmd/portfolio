// How the camera sees the street. The game's usual film curve is ACES. On the benchmark block it eases into
// AgX, which rolls off sunlit concrete and leaves the way the reference photos do and keeps detail in shade.
// The weight and the exposure share the renderer's one exposure number: tens carry the weight, the rest is EV.
import * as T from './vendor/three.module.js';
import {look} from './hours.js';
import {options} from './options.js';
const LIFT={day:1.62,overcast:1.6,golden:1.4,blue:1.45,night:1.35}[options.time]??1.5;
// World-space block rectangle, with a 22 m approach at each end.
export const weight=p=>{const dx=Math.max(-90-p.x,0,p.x+3),dz=Math.max(44-p.z,0,p.z-78);return 1-T.MathUtils.smoothstep(Math.hypot(dx,dz),0,22);};
export const pack=w=>look.ev+10*Math.round(w*100);
const chunk='tonemapping_pars_fragment',stock='vec3 CustomToneMapping( vec3 color ) { return color; }';
if(!T.ShaderChunk[chunk].includes(stock))console.warn('Film curve hook not found');
T.ShaderChunk[chunk]=T.ShaderChunk[chunk].replace('uniform float toneMappingExposure;','@@').replaceAll('toneMappingExposure','kcEV').replace('@@','uniform float toneMappingExposure;\n#define kcEV mod(toneMappingExposure,10.)')
  .replace(stock,`vec3 CustomToneMapping( vec3 color ) {
    float w=floor(toneMappingExposure*.1)*.01;
    vec3 base=ACESFilmicToneMapping(color);
    if(w<.005)return base;
    vec3 p=AgXToneMapping(color*${LIFT.toFixed(2)});
    float y=dot(p,vec3(.2126,.7152,.0722));
    p=max(vec3(0.),mix(vec3(y),p,1.10));            // measured against the street photos, which are far less saturated than the old 1.36
    p=mix(p,p*p*(3.-2.*p),.30);                      // a little contrast
    return mix(base,p,w);
  }`);
export const lift=LIFT;
export function camera14(renderer,scene,gpu){
  if(!gpu){renderer.toneMapping=T.CustomToneMapping;renderer.toneMappingExposure=pack(0);}
  return camera=>{const w=weight(camera.position);if(gpu)gpu.localWeight.value=w;else renderer.toneMappingExposure=pack(w);if(scene.fog?.isFogExp2)scene.fog.density*=1+.75*w;};
}
