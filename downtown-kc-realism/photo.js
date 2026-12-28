// How the camera sees the street. The game's usual film curve is ACES. On the benchmark block it eases into
// AgX, which rolls off sunlit concrete and leaves the way the reference photos do and keeps detail in shade.
// The weight and the exposure share the renderer's one exposure number: tens carry the weight, the rest is EV.
import * as T from './vendor/three.module.js';
import {look} from './hours.js';
import {options} from './options.js';
import {gi,meterAt} from './gi14.js';
// Camera settings for the block: exposure, white balance, colour, contrast. With the baked light the camera meters for the
// shade under the canopies and balances out the blue of open sky, the way the reference photos were taken. This is only
// the camera. The light itself comes from the bake (gi14.js), and ?film14=2.15,1,1,1,1.3,.3 shows it through the old settings.
const Q=new URLSearchParams(location.search).get('film14'),OLD=[{day:2.15,overcast:2.1,golden:1.4,blue:1.45,night:1.35}[options.time]??1.5,1,1,1,1.3,.3];
const NEW={day:[9.5,1.06,1,.91,1.27,.8],overcast:[8,1.05,1,.93,1.27,.8],golden:[6,1.02,1,.95,1.22,.6]}[options.time];
export const film14=Q?Q.split(',').map(Number):gi.on&&NEW||OLD;
const LIFT=film14[0],WB=film14.slice(1,4),SAT=film14[4],PUNCH=film14[5];
// World-space block rectangle, with a 22 m approach at each end.
export const weight=p=>{const dx=Math.max(-90-p.x,0,p.x+3),dz=Math.max(44-p.z,0,p.z-78);return 1-T.MathUtils.smoothstep(Math.hypot(dx,dz),0,22);};
// One number carries both the weight (0 to 100) and the metered exposure (in twentieths) into the WebGL film curve.
export const pack=(w,x=LIFT)=>Math.round(w*100)+1000*Math.round(x*20);
// The meter: average baked light in front of the camera plus its share of sun, eased like an eye adjusting.
const METER={day:[1.15,3.6],overcast:[1.25,4.2],golden:[.62,2.6]}[options.time],ahead=new T.Vector3();let seen=0,at=0;
export function meter(camera){
  if(!gi.on||!METER||Q)return LIFT;camera.getWorldDirection(ahead);let sum=0,n=0;
  for(const d of [1,4,8,13]){const m=meterAt(camera.position.x+ahead.x*d,Math.max(.6,camera.position.y+ahead.y*d),camera.position.z+ahead.z*d);if(m){const w=1/(1+d*.06);sum+=w*(m[0]+.30*look.key/Math.PI*m[1]);n+=w;}}
  const goal=n?T.MathUtils.clamp(METER[0]/(sum/n),METER[1],LIFT):METER[1],now=performance.now(),dt=Math.min(.1,(now-at)/1000);at=now;
  seen=seen&&!window.__snap?seen+(goal-seen)*(1-Math.exp(-dt*2.6)):goal;return seen;
}
const chunk='tonemapping_pars_fragment',stock='vec3 CustomToneMapping( vec3 color ) { return color; }';
if(!T.ShaderChunk[chunk].includes(stock))console.warn('Film curve hook not found');
T.ShaderChunk[chunk]=T.ShaderChunk[chunk].replace('uniform float toneMappingExposure;','@@').replaceAll('toneMappingExposure','kcEV').replace('@@','uniform float toneMappingExposure;\n#define kcEV '+look.ev.toFixed(4))
  .replace(stock,`vec3 CustomToneMapping( vec3 color ) {
    float x=floor(toneMappingExposure*.001),w=(toneMappingExposure-x*1000.)*.01;
    vec3 base=ACESFilmicToneMapping(color);
    if(w<.005)return base;
    vec3 p=AgXToneMapping(color*x*.05*vec3(${WB.map(x=>x.toFixed(3)).join()}));
    float y=dot(p,vec3(.2126,.7152,.0722));
    p=max(vec3(0.),mix(vec3(y),p,${SAT.toFixed(2)}));            // measured against the street photos, which are far less saturated than the old 1.36
    p=mix(p,p*p*(3.-2.*p),${PUNCH.toFixed(2)});                      // a little contrast
    return mix(base,p,w);
  }`);
export const lift=LIFT;
// Metres left before the block's own look starts, from outside.
export const wayIn=p=>Math.max(0,Math.hypot(Math.max(-90-p.x,0,p.x+3),Math.max(44-p.z,0,p.z-78))-22);
// Shortest way out of the block's own look, in metres.
export const wayOut=p=>{let d=Infinity;for(let a=0;a<48;a++)for(let r=0;r<160;r+=2)if(weight({x:p.x+Math.cos(a*.1309)*r,z:p.z+Math.sin(a*.1309)*r})<=.004){d=Math.min(d,r);break;}return d;};
export function camera14(renderer,scene,gpu){
  if(!gpu){renderer.toneMapping=T.CustomToneMapping;renderer.toneMappingExposure=pack(0);}
  return camera=>{const w=weight(camera.position);const x=w>.004?meter(camera):LIFT;if(gpu){gpu.localWeight.value=w;gpu.localLift.value=x;}else renderer.toneMappingExposure=pack(w,x);if(scene.fog?.isFogExp2)scene.fog.density*=1+.75*w;};
}
