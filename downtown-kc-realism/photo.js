// How the camera sees the street. The game's usual film curve is ACES. On the benchmark block it eases into
// AgX, which rolls off sunlit concrete and leaves the way the reference photos do and keeps detail in shade.
// The weight and the exposure share the renderer's one exposure number: tens carry the weight, the rest is EV.
import * as T from './vendor/three.module.js';
import {look} from './hours.js';
import {options} from './options.js';
import {gi} from './gi14.js';
// Camera settings for the block: exposure, white balance, colour, contrast. With the baked light the camera meters for the
// shade under the canopies and balances out the blue of open sky, the way the reference photos were taken. This is only
// the camera. The light itself comes from the bake (gi14.js), and ?film14=2.15,1,1,1,1.3,.3 shows it through the old settings.
const Q=new URLSearchParams(location.search).get('film14'),OLD=[{day:2.15,overcast:2.1,golden:1.4,blue:1.45,night:1.35}[options.time]??1.5,1,1,1,1.3,.3];
const NEW={day:[9.5,1.06,1,.91,1.27,.8],overcast:[8,1.05,1,.93,1.27,.8],golden:[6,1.02,1,.95,1.22,.6]}[options.time];
export const film14=Q?Q.split(',').map(Number):gi.on&&NEW||OLD;
const LIFT=film14[0],WB=film14.slice(1,4),SAT=film14[4],PUNCH=film14[5];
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
    vec3 p=AgXToneMapping(color*${LIFT.toFixed(2)}*vec3(${WB.map(x=>x.toFixed(3)).join()}));
    float y=dot(p,vec3(.2126,.7152,.0722));
    p=max(vec3(0.),mix(vec3(y),p,${SAT.toFixed(2)}));            // measured against the street photos, which are far less saturated than the old 1.36
    p=mix(p,p*p*(3.-2.*p),${PUNCH.toFixed(2)});                      // a little contrast
    return mix(base,p,w);
  }`);
export const lift=LIFT;
export function camera14(renderer,scene,gpu){
  if(!gpu){renderer.toneMapping=T.CustomToneMapping;renderer.toneMappingExposure=pack(0);}
  return camera=>{const w=weight(camera.position);if(gpu)gpu.localWeight.value=w;else renderer.toneMappingExposure=pack(w);if(scene.fog?.isFogExp2)scene.fog.density*=1+.75*w;};
}
