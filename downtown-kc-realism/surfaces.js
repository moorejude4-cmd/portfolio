// The custom surface steps of the WebGL version, written for WebGPU. gpu.js uses them when it converts a material.
// Each one mirrors a shader patch in another file. If you change one side, change the other.
import * as N from './vendor/three.tsl.js';
import {Vector3} from './vendor/three.module.js';
import {look} from './hours.js';
const {float,vec2,vec3,vec4,uniform,mix,smoothstep,wgslFn,fwidth,positionLocal:p}=N;
export const sunLight=uniform(new Vector3()),haze=uniform(0),hazeColor=uniform(new Vector3()),sway=uniform(0),sunDir=uniform(new Vector3());
// climate.js, roadKC
export const road=wgslFn(`fn roadKC(base:vec3f,site:vec2f,wearKC:f32,repairKC:vec3f,jfw:vec2f)->vec3f{
  let mainRoad=1.-smoothstep(7.,9.,abs(site.x+188.+site.y*.055));
  var col=(base*(1.+mainRoad*1.1)+.122*mainRoad)*(.29+wearKC*.94)*repairKC;
  let c14=site.y-164.45-(site.x+139.6)*.055;let cWa=site.x+91.2+.063*site.y;
  let on14=(1.-smoothstep(8.6,9.3,abs(c14)))*step(-188.,site.x)*step(site.x,-16.);
  let onWa=(1.-smoothstep(8.2,8.9,abs(cWa)))*step(23.,site.y)*step(site.y,268.4);
  let slab=max(on14,onWa);
  if(slab>.001){
    let jq=mix(vec2f(site.x+c14*.055,c14),vec2f(site.y-cWa*.063,cWa),step(on14,onWa-.001));
    let jg=vec2f(jq.x/4.6,jq.y/3.45);let jd=abs(fract(jg+.5)-.5)*vec2f(4.6,3.45);let ja=max(jfw,vec2f(.004));
    let joint=1.-min(smoothstep(.012,.02+ja.x,jd.x),smoothstep(.012,.02+ja.y,jd.y));
    let slabTone=fract(sin(dot(floor(jg+.5),vec2f(12.99,78.23)))*43758.5);
    var concrete=vec3f(.232,.229,.215)*(.87+.17*slabTone)*(.60+.52*wearKC)*mix(vec3f(1.),repairKC,.42);
    concrete*=1.-.42*joint*(1.-smoothstep(.05,.3,max(ja.x,ja.y)));
    concrete*=1.-.12*(1.-smoothstep(.0,.55,abs(abs(jq.y)-1.65)));
    col=mix(col,concrete,slab);
  }
  let road13=(1.-smoothstep(7.,8.,abs(site.y-12.6-(site.x+150.)*.054)))*step(-181.,site.x)*step(site.x,-101.);
  col=mix(col,col*1.75+.045,road13*(1.-slab));
  let grC=site.x-(7.4-.0573*(site.y-12.));let onGr=(1.-smoothstep(12.,13.,abs(grC)))*step(-140.,site.y)*step(site.y,262.);
  let on13=(1.-smoothstep(7.,8.,abs(site.y-20.8-(site.x+5.)*.056)))*step(-92.,site.x)*step(site.x,96.);
  let on12=step(site.y,-104.)*step(-174.,site.x);
  let west=step(site.x,-184.4)*max(step(site.y,-120.),1.-step(6.,abs(site.y-5.2-(site.x+285.)*.055)));
  let grey=max(max(max(max(onGr,on13),step(88.5,site.x)),on12),west);
  var aged=vec3f(.150,.149,.145)*(.62+.50*wearKC)*mix(vec3f(1.),repairKC,.6);
  aged*=1.-.16*(1.-smoothstep(.1,.9,abs(abs(grC)-3.8)))*onGr;
  return mix(col,aged,grey);
}`);
// crossblocks.js, arena()
const FRIT=out=>`(P:vec3f)->${out==='col'?'vec4f':'f32'}{
  let arc=atan2(P.z-163.9,P.x-95.8)*72.;let lift=P.y-3.;let band=min(4.,floor(lift/5.4));let h=lift-band*5.4;
  let lean=(fract(sin(dot(vec2f(band,3.),vec2f(127.1,311.7)))*43758.5453)-.5)*.11+.05;
  let along=(arc+h*lean)/1.55+fract(sin(dot(vec2f(band,9.),vec2f(127.1,311.7)))*43758.5453)*7.;
  let cell=floor(along);var q=fract(sin(dot(vec2f(cell,band),vec2f(127.1,311.7)))*43758.5453);
  let r=fract(sin(dot(vec2f(cell,band+17.),vec2f(127.1,311.7)))*43758.5453);
  let split=.5+.28*(r-.5);let f=fract(along);q=fract(q+step(split,f)*.47);let bright=.25+.10*band;
  let fw=max(fwidth(along),.0001);let fy=max(fwidth(lift),.0001);let far=smoothstep(.25,.9,fw);let clearPane=step(bright+.27,q);
  ${out==='glow'?'return mix(.05,.35+.65*r,clearPane)*(1.-far*.6);':`
  var pane=vec3f(.055,.08,.095);
  if(q<bright){pane=vec3f(.93,.95,.95)*(.88+.07*band);}else if(q<bright+.15){pane=vec3f(.60,.76,.77);}else if(q<bright+.27){pane=vec3f(.50,.56,.58);}
  pane*=1.16+.26*r;let jx=min(min(f,1.-f),abs(f-split));
  let joint=1.-min(smoothstep(.012,.012+fw*1.4,jx),smoothstep(.05,.05+fy*1.4,min(h,5.4-h)));
  return vec4f(mix(mix(pane,vec3f(.10,.12,.13),joint*.55),vec3f(.56,.62,.64)+.04*band,far*.7),clearPane);`}
}`;
const frit=wgslFn('fn fritKC'+FRIT('col')),fritGlow=wgslFn('fn fritGlowKC'+FRIT('glow'));
const base=wgslFn(`fn arenaBaseKC(P:vec3f)->vec4f{
  let arcB=atan2(P.z-163.9,P.x-95.8)*72.;let hB=fract(sin(floor(arcB/9.)*91.7)*4375.5);
  let glassB=step(.46,hB)*step(.35,P.y)*step(P.y,2.35);
  let gB=abs(fract(vec2f(arcB/1.5,P.y/1.17)+.5)-.5);let mB=1.-min(smoothstep(.02,.03,gB.x),smoothstep(.02,.03,gB.y));
  let sB=abs(fract(vec2f(arcB/1.8,P.y/.6)+.5)-.5);let jB=1.-min(smoothstep(.004,.012,sB.x),smoothstep(.01,.03,sB.y));
  let stoneB=vec3f(.62,.56,.45)*(1.-.22*jB)*(.9+.12*fract(sin(floor(arcB/1.8)*17.3+floor(P.y/.6)*7.1)*913.));
  let c=mix(stoneB,mix(vec3f(.10,.13,.145),vec3f(.55,.57,.57),mB),glassB);
  return vec4f(mix(c,vec3f(.86,.86,.83),step(2.45,P.y)),glassB*(1.-mB));
}`);
// skyline.js, nightWindows()
const rooms=wgslFn(`fn roomsKC(P:vec3f,Nn:vec3f,w:f32,h:f32,on:f32,low:f32)->vec4f{
  let rt=normalize(vec2f(Nn.z,-Nn.x)+vec2f(1e-4));let rq=vec2f(dot(P.xz,rt)/w,P.y/h);let rc=floor(rq);let rf=fract(rq);
  let rh=fract(sin(dot(rc,vec2f(12.99,78.23))+floor(rt.x*2.)*7.)*4375.5);let rv=fract(rh*57.3);
  let room=step(rh,on)*step(.08,rf.x)*step(rf.x,.92)*step(.12,rf.y)*step(rf.y,.80)*(1.-smoothstep(.3,.6,abs(Nn.y)))*step(low,P.y);
  return vec4f((.35+.65*rv)*vec3f(1.,.66+.16*rv,.36+.24*rv),room);
}`);
const behind=k=>{const d=N.positionWorld.sub(N.cameraPosition).normalize().dot(sunDir).max(0);return d.pow(k);};
const rgb=m=>(m.outputNode||N.output).rgb;
// Runs last in the converter, on top of what it already set.
export function finishSurface(m,source){
  const {port,through,nightRooms:t}=source.userData;
  if(port==='arenaFrit'){
    const c=frit(p);m.colorNode=vec4(c.rgb,1);m.roughnessNode=mix(float(.34),float(.07),c.a);m.metalnessNode=mix(float(.16),float(.82),c.a);m.emissiveNode=N.materialEmissive.mul(fritGlow(p));
  }else if(port==='arenaBase'){
    const c=base(p);m.colorNode=vec4(c.rgb,1);m.emissiveNode=N.materialEmissive.mul(c.a);
  }else if(port==='leaf'){
    // Both faces of a leaf card use the crown's normal, so no card turns black.
    const g=N.normalViewGeometry;
    if(source.normalMap){const b=N.normalMap(N.texture(source.normalMap),vec2(source.normalScale.x,source.normalScale.y)),f=N.negateOnBackSide(g),k=b.dot(f);m.normalNode=b.sub(f.mul(k)).add(g.mul(k)).normalize();}else m.normalNode=g;
    const spec=m.setupSpecular.bind(m);m.setupSpecular=(...a)=>{spec(...a);N.specularColor.mulAssign(.18);N.specularColorBlended.mulAssign(.18);N.specularF90.assign(.12);};
    const w=p.y.sub(1.6).max(0).mul(.011),a=sway.mul(1.5).add(p.x.mul(.31)).add(p.z.mul(.23)).add(p.y.mul(.7)).sin().add(sway.mul(3.3).add(p.x.mul(2.1)).add(p.z.mul(1.7)).sin().mul(.45));
    m.positionNode=p.add(vec3(a.mul(w),0,w.mul(.7).mul(sway.mul(1.9).add(p.x.mul(1.3)).sin())));
    m.outputNode=vec4(rgb(m).add(N.diffuseColor.rgb.mul(vec3(1,1.05,.45)).mul(sunLight).mul(behind(3)).mul(.10)),N.output.a);
  }else if(port==='skyline'){
    // Lighter than street haze and capped on clear days, so distant towers stay readable.
    const z=N.positionView.z,f=haze.mul(haze).mul(z).mul(z).mul(-.36).exp().oneMinus().min(haze.mul(160).add(.30).min(1));
    m.fog=false;m.outputNode=vec4(mix(rgb(m),hazeColor,f),N.output.a);
  }
  if(through!==undefined)m.outputNode=vec4(rgb(m).add(N.diffuseColor.rgb.mul(vec3(1,1.06,.5)).mul(sunLight).mul(behind(2)).mul(through)),N.output.a);
  if(t){
    const c=rooms(N.positionWorld,N.normalWorldGeometry,float(t[0]),float(t[1]),float(t[3]),float(t[4]||0));
    const lit=t[2]?c.a:c.a.mul(smoothstep(.06,.16,(m.colorNode||N.materialColor).rgb.dot(vec3(.3,.6,.1))).oneMinus());
    const add=c.rgb.mul(lit).mul(.35*look.dusk);m.emissiveNode=(m.emissiveNode||vec3(0)).add(add);
  }
}
export function updateSurfaces(scene,sun,direction,t){
  sunLight.value.set(sun.color.r,sun.color.g,sun.color.b).multiplyScalar(sun.intensity);sunDir.value.copy(direction);sway.value=t;
  const f=scene.fog;if(f){haze.value=f.density||0;hazeColor.value.set(f.color.r,f.color.g,f.color.b);}
}
