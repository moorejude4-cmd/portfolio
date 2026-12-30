import {film14} from './photo.js';
import {gi,RU,RV,SHEET_RANGE} from './gi14.js';
import {wind} from './street-trees.js';
import {klein} from './klein14.js';
import {STRIDE,HEAD,PAINT,GUIDE} from './klein-store.js';
import {road as roadSurface,finishSurface,updateSurfaces} from './surfaces.js';
import {repair} from "./street-repairs.js";
import {roomMap} from './rooms.js';
import {look} from './hours.js';
import {probes,probeStack,probe14,wear} from './reflections.js';
import {wet,field} from './climate.js';
import {CSMShadowNode} from './vendor/addons/csm/CSMShadowNode.js';
// Three r187. One depth-tested MRT supplies emission and normals without material swaps.
import * as G from './vendor/three.webgpu.js';
import * as N from './vendor/three.tsl.js';
const {Vector2,Vector3,Vector4}=G;
import {bloom} from './vendor/addons/tsl/display/BloomNode.js';
import {ao} from './vendor/addons/tsl/display/GTAONode.js';
import {smaa} from './vendor/addons/tsl/display/SMAANode.js';
import {HDRLoader} from './vendor/addons/loaders/HDRLoader.js';
import {options,retryGL} from './options.js';
import {playerXZ,live} from './hybrid.js';
import {sunDirection} from './live-render.js';
const {float,vec2,vec3,vec4,uniform,mix,smoothstep,positionWorld,positionLocal:p,normalLocal:n,materialColor,abs,fract,fwidth,min}=N;
const rain=uniform(0);
export const localLift=uniform(film14[0]); // metered exposure, see photo.js
export const localWeight=uniform(0); // how far into the 14th Street block the camera is, see photo.js
let skyNode;
const center=uniform(playerXZ.value),stream=uniform(0);
export async function openGPU(canvas,watch){
  const card=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'})??await navigator.gpu?.requestAdapter();if(!card)throw Error('No WebGPU adapter');
  // A wall with baked light, wear and Klein's paint can need 17 pictures at once. The standard allows 16 unless more is asked for.
  const most=k=>Math.max(16,Math.min(24,card.limits[k]||16)),requiredLimits={maxSampledTexturesPerShaderStage:most('maxSampledTexturesPerShaderStage'),maxSamplersPerShaderStage:most('maxSamplersPerShaderStage')};
  const r=new G.WebGPURenderer({canvas,requiredLimits,antialias:false,powerPreference:'high-performance',trackTimestamp:!!watch});
  await r.init();
  if(!r.backend.isWebGPUBackend)throw Error('No native backend');
  // three keeps the device but not the adapter it came from, so the diagnostics ask the browser for the same one again.
  if(watch)r.kcAdapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance',featureLevel:'compatibility'}).catch(()=>null);
  watch?.watchDevice(r);
  r.onDeviceLost=retryGL;
  r.backend.device.addEventListener('uncapturederror',e=>{console.error(e.error.message);retryGL(e.error);},{once:true});
  return r;
}
export async function environment(scene){
  const sky=await new HDRLoader().loadAsync('./assets/kloofendal_48d_partly_cloudy_puresky_2k.hdr');
  sky.mapping=G.EquirectangularReflectionMapping;
  const d=p.normalize(),mu=d.dot(uniform(sunDirection));
  const coord=vec2(N.atan(d.z,d.x).mul(.15915494).add(.5),N.asin(d.y).mul(.31830989).add(.5));
  const hdr=min(N.texture(sky,coord).rgb,vec3(14));
  const air=N.max(.13,d.y.add(.13)).reciprocal();
  const ray=vec3(-.038,-.084,-.17).mul(air).exp().oneMinus().mul(mu.mul(mu).mul(.4).add(.4));
  const mie=N.max(.06,float(1.64).sub(mu.mul(1.6))).pow(1.5).reciprocal().mul(.005);
  const cloud=vec3(.57,.65,.73).mul(min(1,hdr.dot(vec3(.24,.65,.11))).add(.47));
  skyNode.colorNode=mix(hdr.mul(1.54).add(ray).add(vec3(1,.78,.53).mul(mie)),cloud,rain);
  if(look.sky){
    const gradient=mix(vec3(...look.low),vec3(...look.high),smoothstep(0,.53,d.y));
    const clouds=hdr.dot(vec3(.21,.72,.07)).clamp().mul(.47).add(.76);
    skyNode.colorNode=gradient.mul(clouds).add(vec3(...look.disk).mul(mu.max(0).pow(9)).mul(rain.oneMinus())).mul(mix(float(1),float(.62),rain));
  }
  scene.environment=sky;
  if(options.mobile){ // Reflections use a half-size copy on phones. The sky you see keeps its full size.
    const {data,width:W,height:H}=sky.image,w=W>>1,h=H>>1,out=new Uint16Array(w*h*4),half=sky.type===G.HalfFloatType,r=half?G.DataUtils.fromHalfFloat:v=>v;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let k=0;k<4;k++){let v=0;for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]])v+=r(data[((y*2+b)*W+x*2+a)*4+k]);out[(y*w+x)*4+k]=G.DataUtils.toHalfFloat(Math.min(65000,v/4));}
    const e=new G.DataTexture(out,w,h,G.RGBAFormat,G.HalfFloatType);e.mapping=G.EquirectangularReflectionMapping;e.colorSpace=sky.colorSpace;e.minFilter=e.magFilter=G.LinearFilter;e.flipY=sky.flipY;e.needsUpdate=true;scene.environment=e;
  }
  scene.environmentRotation.y=Math.atan2(sunDirection.x,sunDirection.z)-.972544;
}
export function skyMaterial(){
  const m=new G.MeshBasicNodeMaterial({side:G.BackSide,depthWrite:false,fog:false});
  const d=p.normalize(),mu=d.dot(uniform(sunDirection));
  m.colorNode=mix(vec3(.84,.89,.89),vec3(.16,.47,.76),smoothstep(-.035,.85,d.y)).add(vec3(1,.83,.62).mul(smoothstep(.9994,.99986,mu)));
  skyNode=m;return m;
}
function trim(kind,body){
  const u=p.xz.dot(vec2(n.z,n.x.negate()).add(.00001).normalize());
  let rgb=materialColor.rgb;
  if(body.includes('bars=')){
    const grid=vec2(u.div(1.48),p.y.div(3.58)),edge=abs(fract(grid.add(.5)).sub(.5)),fw=fwidth(grid).add(.001);
    const bars=min(smoothstep(.012,fw.x.add(.012),edge.x),smoothstep(.008,fw.y.add(.008),edge.y)).oneMinus();
    rgb=mix(rgb,vec3(.095,.107,.115),bars.mul(.75));
  }else if(kind==='ashlar'||kind==='decoStone'){
    const top=abs(n.y).greaterThan(.7),x=top.select(p.x,u),y=top.select(p.z,p.y).div(.6);
    const grid=vec2(x.div(1.2).add(N.mod(y.floor(),2).mul(.5)),y);
    const edge=abs(fract(grid.add(.5)).sub(.5)),mask=smoothstep(vec2(.0015),fwidth(grid).clamp(.0001,.06).add(.0015),edge);
    rgb=rgb.mul(min(mask.x,mask.y).mul(.16).add(.84));
    if(kind==='decoStone')rgb=rgb.mul(smoothstep(.015,.12,abs(fract(x.div(.72)).sub(.5))).mul(.07).add(.93));
  }else if(kind==='terra'){
    const q=abs(fract(vec2(u.div(1.15),p.y.div(.48)).add(.5)).sub(.5));
    rgb=mix(vec3(.14,.084,.06),rgb,smoothstep(.003,min(fwidth(q.x),.05).add(.014),min(q.x,q.y)));
  }else if(['pavement','concrete'].includes(kind)){
    const q=abs(fract(p.xz.div(1.5).add(.5)).sub(.5));
    const local=p.xz.add(vec2(149,-164));
    const span=smoothstep(1,1.12,N.max(abs(local.x).div(38),abs(local.y).div(14))).oneMinus();
    const slab=vec2(local.x.add(local.y.mul(.052)),local.y.sub(local.x.mul(.052))).div(1.5);
    const dist=abs(fract(slab.add(.5)).sub(.5)),edge=min(dist.x,dist.y);
    const fw=min(.08,N.max(fwidth(slab.x),fwidth(slab.y)));
    const seam=smoothstep(.001,fw.add(.006),edge).oneMinus();
    const tone=fract(slab.floor().dot(vec2(.347,.617)));
    const block=tone.mul(.19).add(.87).mul(smoothstep(.003,.047,edge).mul(.18).add(.82));
    const old=smoothstep(.0015,fwidth(q.x).add(.006),min(q.x,q.y)).mul(.25).add(.75);
    rgb=rgb.mul(mix(old,block.mul(seam.mul(.51).oneMinus()),span));
  }else if(body.includes('kcPoint.y>'))rgb=p.y.greaterThan(parseFloat(body.split('>')[1])).select(vec3(.79,.70,.55),rgb);
  else if(body.includes('kcPoint.y<'))rgb=p.y.lessThan(.52).select(vec3(.57,.51,.41),rgb);
  return vec4(rgb,materialColor.a);
}
// ---- baked light (gi14.js), WebGPU side
let giNode=null;
function probeLight(leaf){ // returns {rgb, sky, w} at the shaded point
  if(giNode)return giNode[leaf?1:0];const [nx,ny,nz]=gi.info.shape,P0=positionWorld,nn=N.normalWorld,h=q=>vec3(q.x,q.z,1),ru=vec3(...RU),rv=vec3(...RV);
  const face=(q,f)=>N.texture3D(gi.probes,vec3(q.x.add(.5).div(nx),q.y.add(.5).div(ny),f.mul(nz).add(q.z.clamp(0,nz-1)).add(.5).div(nz*6))).level(0);
  const s0=vec2(h(P0).dot(ru),h(P0).dot(rv));
  const w=smoothstep(-57,-51,s0.x).mul(smoothstep(33,39,s0.x).oneMinus()).mul(smoothstep(-16.8,-14.5,s0.y)).mul(smoothstep(16.5,18.8,s0.y).oneMinus()).mul(smoothstep(10.5,14,P0.y).oneMinus());
  const P=P0.add(nn.mul(.22)),q=vec3(h(P).dot(ru).sub(gi.info.U[0]).mul(.5),N.log2(P.y.max(-.1).add(.85)).div(.7),h(P).dot(rv).sub(gi.info.V[0]).mul(.5)),k=nn.mul(nn);
  const back=face(q,nn.x.greaterThan(0).select(float(1),float(0))).mul(k.x).add(face(q,nn.y.greaterThan(0).select(float(3),float(2))).mul(k.y)).add(face(q,nn.z.greaterThan(0).select(float(5),float(4))).mul(k.z)); // light through thin leaves
  const v=face(q,nn.x.greaterThan(0).select(float(0),float(1))).mul(k.x).add(face(q,nn.y.greaterThan(0).select(float(2),float(3))).mul(k.y)).add(face(q,nn.z.greaterThan(0).select(float(4),float(5))).mul(k.z));
  return (giNode=[{v,w},{v:vec4(v.rgb.add(back.rgb.mul(.42)),v.a),w}])[leaf?1:0];
}
function bakedLight(m,source){
  if(!gi.on||!gi.probes||!m.isMeshStandardNodeMaterial)return;
  const sheet=source.userData.b14?.gi,base=m.setupLightingModel.bind(m),key=m.customProgramCacheKey?.bind(m)||(()=>'');
  m.customProgramCacheKey=()=>key()+'-gi-'+(sheet?sheet.uuid:'probe')+(source.userData.leaf?'L':'')+(source.userData.probe||'');gi.sampled[sheet?'sheets':'probes']++;
  m.setupLightingModel=b=>{const L=base(b),go=L.indirect.bind(L);
    L.indirect=builder=>{const c=builder.context,dim=rain.mul(.3).oneMinus();let rgb,sky,w;
      if(sheet){const t=N.texture(sheet,N.uv(1));rgb=t.rgb.mul(t.rgb).mul(SHEET_RANGE);sky=t.a.sub(.25).div(.75).clamp();w=float(1);}
      else{const g=probeLight(source.userData.leaf);const v=g.v.toVar();rgb=v.rgb;sky=source.userData.probe==='specular'?float(0):v.a.mul(1.15).add(.08).clamp();w=g.w;}
      c.irradiance.assign(mix(c.irradiance,rgb.mul(Math.PI).mul(dim),w));c.iblIrradiance.assign(c.iblIrradiance.mul(w.oneMinus()));c.radiance.assign(c.radiance.mul(mix(float(1),sky,w)));
      go(builder);};return L;};
}
// Fine wear on painted steel, aluminum, car paint, rubber and cloth, from FLUX materials packed eight to two pictures.
function wearDetail(m,fx){
  const P=fx.local?N.positionGeometry:positionWorld,nn=(fx.local?N.normalGeometry:N.normalWorldGeometry).abs(),w0=nn.mul(nn).mul(nn),k=w0.div(w0.x.add(w0.y).add(w0.z).max(.0001)),c=uniform(new Vector4(...[0,1,2,3].map(i=>i===fx.ch?1:0))),S=P.mul(uniform(1/fx.scale)); // numbers that differ from one finish to the next are uniforms, so one shader serves them all
  const v=N.texture(fx.tex,S.zy).dot(c).mul(k.x).add(N.texture(fx.tex,S.xz).dot(c).mul(k.y)).add(N.texture(fx.tex,S.xy).dot(c).mul(k.z)),d=v.sub(.5).mul(2).mul(uniform(fx.k)),base=m.colorNode||materialColor;
  m.colorNode=vec4(base.rgb.mul(d.add(1).max(.2)),base.a);m.roughnessNode=(m.roughnessNode||N.materialRoughness).mul(d.mul(uniform(-fx.rough)).add(1)).clamp(.05,1);
  // Dust and scuffs lie on top of the finish, after car and vertex colours, heavier near the road.
  const low=fx.local&&!fx.wheel?smoothstep(.95,.18,N.positionGeometry.y).mul(.8).add(.2):float(1),amt=smoothstep(.40,.82,v).mul(uniform(fx.dust)).mul(low).mul(rain.mul(.8).oneMinus()),base2=m.setupDiffuseColor.bind(m),key=m.customProgramCacheKey?.bind(m)||(()=>'');
  m.customProgramCacheKey=()=>key()+'-wear'+[fx.ch,fx.scale,fx.dust,fx.local,fx.wheel].join('_');
  m.setupDiffuseColor=(...a)=>{base2(...a);N.diffuseColor.rgb.assign(mix(N.diffuseColor.rgb,vec3(.33,.30,.26),amt));};
}
// Klein's paint for a building, see klein14.js. Everything is placed by position in the building's own frame:
// u along the front, v into the building, y up.
export const kleinTest=uniform(0),kleinShine=uniform(1); // measuring only, see tools/klein
// Every wall is a row in one table and a place in two texture arrays, see klein-store.js. The object says which row. So one material, and one shader, draws
// that kind of surface on every building of the city, and it always needs the same two pictures.
// Every corner carries the number of its wall and of its colour correction (klein-knit.js), so one object can lie on many walls. Row 0 is no wall
const kleinMark=N.varying(vec2(N.attribute('kwt','uvec2')),'vKleinMark').setInterpolation('flat'),kleinWhich=N.uint(kleinMark.x.add(.5));
let table_=null;const table=()=>table_??=N.storage(klein.store.table,'vec4',klein.store.table.count).toReadOnly(),kleinRow=k=>table().element(kleinWhich.mul(STRIDE).add(k)),kleinTone=()=>table().element(N.uint(kleinMark.y.add(.5)).add(klein.store.toneAt)).toVar();
const kleinWithin=(q,a,b)=>q.greaterThanEqual(a).and(q.lessThanEqual(b)),yes=f=>f.greaterThan(.5),bit=(f,n)=>N.fract(N.floor(f.add(.01).div(n)).mul(.5)).greaterThan(.25);
const place=(rect,uv,side)=>rect.xy.add(uv.clamp(vec2(.5).div(rect.zw),vec2(1).sub(vec2(.5).div(rect.zw))).mul(rect.zw)).div(side); // a spot of a wall's own picture in the shared one, never past its edge
const kleinGuide=uv=>N.texture(klein.store.guide,place(kleinRow(8),uv,GUIDE)).depth(N.int(kleinRow(10).y.max(0))).level(0);
function kleinSolve(){
  const A=kleinRow(0).toVar(),C=kleinRow(1).toVar(),E=kleinRow(2).toVar(),F=kleinRow(3).toVar(),Z=kleinRow(5).toVar(),Y=kleinRow(6).toVar(),h=vec3(positionWorld.x,positionWorld.z,1),u=h.dot(A.xyz).toVar(),v=h.dot(C.xyz).toVar(),y=positionWorld.y,ru=vec3(A.x,0,A.y),rv=vec3(C.x,0,C.y);
  const nn=N.normalWorldGeometry,nu=nn.dot(ru).toVar(),front=abs(nn.dot(rv)).greaterThan(.6),late=yes(A.w),far=N.int(kleinRow(10).y).lessThan(0);
  const patch=(r,turn,a,c)=>{const p=turn.select(c,a),s=turn.select(a,c);return vec2(p.clamp(float(.5).div(r.z),float(1).sub(float(.5).div(r.z))).mul(r.z).add(r.x),s.clamp(float(.5).div(r.w),float(1).sub(float(.5).div(r.w))).mul(r.w).add(r.y)).div(Z.xy);};
  // Thin edges around windows and frames have no picture of their own. They take the paint of the solid part they belong to.
  const uu=front.select(u,u.sub(nu.mul(.045))).toVar(),yy=front.select(y,y.sub(nn.y.mul(.045))).toVar(),flat=(p,r,turn)=>patch(r,turn,uu.sub(p.x).div(p.y.sub(p.x)),p.w.sub(yy).div(p.w.sub(p.z))),rise=(a,f,on)=>on.select(smoothstep(0,f.max(1e-4),a),float(1));
  const st=flat(E,kleinRow(4),N.bool(false)).toVar(),own=float(0).toVar(),round=float(0).toVar(),lies=float(0).toVar(),dx=N.dFdx(vec3(u,y,v)).toVar(),dy=N.dFdy(vec3(u,y,v)).toVar(),edge=rise(u.sub(E.x),Y.y,Y.y.greaterThan(0)).mul(rise(E.y.sub(u),Y.z,Y.z.greaterThan(0))).toVar(); // where the same wall runs on past the building the paint ends gradually
  const each=(from,count,fn)=>N.Loop({start:N.int(0),end:count,type:'int',condition:'<'},({i})=>{const k=N.uint(from.add(i).mul(3).add(HEAD));fn(kleinRow(k).toVar(),kleinRow(k.add(1)).toVar(),kleinRow(k.add(2)).toVar());}),nf=N.int(Z.z),ns=N.int(Z.w),nb=N.int(Y.x);
  each(N.int(0),nf,(p,q,r)=>{const hit=kleinWithin(u,p.x.sub(.05),p.y.add(.05)).and(kleinWithin(y,p.z.sub(.05),p.w.add(.05))).and(kleinWithin(v,q.x.sub(.12),q.y.add(.35)));N.If(hit,()=>{st.assign(flat(p,r,bit(q.w,1)));own.assign(1);round.assign(0);lies.assign(bit(q.w,1).select(float(1),float(0)));edge.assign(rise(u.sub(p.x),float(1.2),bit(q.w,2)).mul(rise(p.y.sub(u),float(1.2),bit(q.w,4))));});}); // a ledge that runs on past the building takes its paint gradually
  each(nf,ns,(p,q,r)=>{const wall=bit(p.w,1),off=u.sub(p.x).sub(v.sub(q.z).mul(p.y)),facing=nu.mul(p.z).greaterThan(.6),vv=wall.and(facing.not()).select(v.sub(nn.dot(rv).mul(.045)),v); // a whole wall around the corner also covers its window edges
    const hit=wall.select(facing.or(v.greaterThan(q.z.add(.3))).and(abs(off).lessThan(.45)),facing.and(abs(off).lessThan(.07))).and(kleinWithin(y,q.x.sub(.02),q.y.add(.02))).and(kleinWithin(v,q.z.sub(.02),q.w.add(.02)));N.If(hit,()=>{st.assign(patch(r,bit(p.w,2),vv.sub(q.z).div(q.w.sub(q.z)),q.y.sub(y).div(q.y.sub(q.x))));own.assign(1);round.assign(1);lies.assign(bit(p.w,2).select(float(1),float(0)));edge.assign(1);});});
  const half=()=>vec2(st.x,st.y.mul(.5).min(.498));
  N.If(nb.greaterThan(0),()=>{ // wall behind a ledge that sticks out: deeper than the ledge that the sheet shows there
    const free=own.lessThan(.5).and(late.not().or(abs(nn.y).lessThan(.6))).toVar(),ledge=kleinGuide(half()).r.mul(F.y.sub(F.x)).add(F.x).toVar();
    each(nf.add(ns),nb,(p,q,r)=>{const hit=free.and(v.greaterThan(ledge.add(q.z))).and(kleinWithin(u,p.x,p.y)).and(kleinWithin(y,p.z,p.w)).and(kleinWithin(v,q.x.sub(.2),q.y.add(.3)));N.If(hit,()=>{st.assign(flat(p,r,bit(q.w,1)));own.assign(1);round.assign(0);lies.assign(bit(q.w,1).select(float(1),float(0)));});});});
  const g=kleinGuide(half()).toVar(),near=g.r.mul(F.y.sub(F.x)).add(F.x),deep=g.g.mul(F.y.sub(F.x)).add(F.x),across=kleinWithin(u,E.x.sub(.02),E.y.add(.02));
  const covers=own.greaterThan(.5).or(across.and(kleinWithin(y,E.z,E.w.add(.05))).and(v.greaterThan(near.sub(.3))).and(v.lessThan(deep.add(.3))));
  const on=covers.and(yes(C.w).not().or(front.or(own.greaterThan(.5)).or(v.lessThan(near.add(.1))))).and(far.not()).toVar(); // the inside of a deep recess that no picture shows keeps the game's own surface, stretched paint would show as streaks
  // What no picture shows (reveals, soffits, the wall behind an awning) keeps the game's texture in the colour of the same material's paint.
  const tone=kleinTone(),body=yes(tone.w).and(far.not()).and(across).and(kleinWithin(y,E.z,E.w.add(.3))).and(kleinWithin(v,F.x.add(1.1),F.y.add(.6))).toVar();
  // How fine the picture has to be follows the wall itself, not the place on the sheet: that jumps from patch to patch, and every jump drew a line.
  const fine=d=>{const a=round.greaterThan(.5).select(d.z,d.x),b=d.y.negate();return lies.greaterThan(.5).select(vec2(b,a),vec2(a,b)).mul(kleinRow(4).z.div(E.y.sub(E.x))).div(Z.xy).mul(kleinRow(7).zw).div(PAINT);};
  const paint=N.texture(klein.store.paint,place(kleinRow(7),st,PAINT)).depth(N.int(kleinRow(10).x)).grad(fine(dx),fine(dy)).rgb.toVar();
  return {on,body,edge,paint,tone,light:g.b.mul(F.z)};
}
function kleinPaint(m){
  const base=m.setupDiffuseColor.bind(m),lights=m.setupLightingModel.bind(m),key=m.customProgramCacheKey?.bind(m)||(()=>''),found=new WeakMap(); // one shader text is worked out at a time, but more than one can be on the way
  m.setupDiffuseColor=(b,...a)=>{base(b,...a);const s=kleinSolve();found.set(b,s);const c=N.diffuseColor.rgb,raw=s.body.select(c.mul(mix(vec3(1,1,1),s.tone.xyz,s.edge)),c).toVar();N.diffuseColor.rgb.assign(s.on.select(mix(raw,s.paint,s.edge),raw));};
  // The baked light carries faint coloured blotches. The added share follows its brightness and only part of its colour.
  m.setupLightingModel=q=>{const L=lights(q),go=L.indirect.bind(L);L.indirect=builder=>{go(builder);const s=found.get(builder),d=builder.context.reflectedLight.indirectDiffuse,W3=vec3(.2126,.7152,.0722),c=N.diffuseColor.rgb,even=c.mul(d.dot(W3).div(N.max(c.dot(W3),.002)));d.addAssign(mix(d,even,.7).mul(s.on.or(s.body).select(s.light.add(kleinTest).mul(s.edge),float(0))));};return L;};
  m.customProgramCacheKey=()=>key()+'-klein';
}
// What a pane of this building mirrors: Klein's view of the street, met by the real reflected ray. Two heights, street floor and upstairs.
function kleinMirror(){
  const A=kleinRow(0),C=kleinRow(1),E=kleinRow(2),F=kleinRow(3),k=kleinRow(4),Z=kleinRow(5),L=kleinRow(10),K=kleinRow(11),B=kleinRow(12),h=vec3(positionWorld.x,positionWorld.z,1),u=h.dot(A.xyz),v=h.dot(C.xyz),y=positionWorld.y,ru=vec3(A.x,0,A.y),rv=vec3(C.x,0,C.y);
  const on=kleinWithin(u,E.x.sub(.02),E.y.add(.02)).and(kleinWithin(y,.2,E.w)).and(kleinWithin(v,F.x.sub(.2),F.y.add(.6))).and(L.z.greaterThan(-.5));
  const tilt=kleinGuide(vec2(u.sub(E.x).div(E.y.sub(E.x)).mul(k.z).add(k.x).div(Z.x),E.w.sub(y).div(E.w.sub(E.z)).mul(k.w).add(k.y).div(Z.y).mul(.5).add(.5))).r;
  const n0=N.normalWorld,lean=tilt.mul(6.2832*3),n=n0.add(ru.mul(lean.sin().mul(.011).add(u.mul(1.7).add(y.mul(.9)).sin().mul(.0035)))).add(vec3(0,1,0).mul(lean.cos().mul(.009).add(y.mul(2.3).add(u.mul(.6)).sin().mul(.003)))).normalize();
  const look=positionWorld.sub(N.cameraPosition).normalize(),d=N.reflect(look,n),du=d.dot(ru),dv=min(d.dot(rv),-.02),dy=d.y;
  const low=y.lessThan(L.w),q=low.select(kleinRow(13),kleinRow(14)); // the ray runs to the far side of the street, or to its roof line or the ground, whichever is first
  const s=min(q.w.sub(v).div(dv),dy.greaterThan(0).select(K.x.sub(y).div(N.max(dy,.001)),K.y.sub(y).div(min(dy,-.001)))),hu=u.add(du.mul(s)).sub(q.x),hv=v.add(dv.mul(s)).sub(q.y),hy=y.add(dy.mul(s)).sub(q.z);
  const az=N.atan(hu,hv.negate().max(.001)),el=N.atan(hy,hu.mul(hu).add(hv.mul(hv)).sqrt()),st=vec2(az.div(K.z.mul(2)).add(.5).clamp(.002,.998),B.y.sub(el).div(B.y.sub(B.x)).clamp(.004,.996).add(low.select(float(0),float(1))).div(2));
  const seen=N.texture(klein.store.paint,place(kleinRow(9),st,PAINT)).depth(N.int(L.z.max(0))).level(0).rgb.mul(F.w).mul(kleinShine),face=look.negate().dot(n0).clamp(),base=low.select(B.z,B.w);
  return {on,seen,share:base.add(base.oneMinus().mul(face.oneMinus().pow(5)))};
}
// Klein's finished materials on walls that have no picture of their own. A square of brick, stone, concrete or painted wall is laid out in three overlapping
// shuffled copies (Heitz and Neyret, 2018, in its simple form), so it does not repeat to the eye. Only its detail is used: every wall keeps its own colour.
const hash2=q=>vec2(N.sin(q.dot(vec2(127.1,311.7))),N.sin(q.dot(vec2(269.5,183.3)))).mul(43758.5453).fract();
const num=x=>uniform(x),vec=(...a)=>uniform(new Vector3(...a));
function reusePaint(m,o){
  const nn=N.normalWorldGeometry,p=positionWorld,flat=vec2(nn.x,nn.z),s=p.x.mul(nn.z).sub(p.z.mul(nn.x)).div(flat.length().max(.05)),upright=smoothstep(.55,.8,flat.length()),size=num(o.metres),row=num(o.row||0),part=size.mul(.62);
  const uv0=vec2(s,p.y),a=uv0.x.div(part),b=uv0.y.div(part),q=vec2(a.sub(b.mul(.57735)),b.mul(1.1547)),i=q.floor(),f=q.fract(),h=float(1).sub(f.x).sub(f.y),up=h.greaterThan(0),dx=N.dFdx(uv0).div(size),dy=N.dFdy(uv0).div(size);
  const one=(at,w)=>{const d=hash2(at).mul(size),e=vec2(row.greaterThan(0).select(d.x.div(row.mul(3)).round().mul(row.mul(3)),d.x),row.greaterThan(0).select(d.y.div(row).round().mul(row),d.y)),k=w.clamp(.0001,1).pow(9);return vec4(N.texture(o.tile,uv0.add(e).div(size)).grad(dx,dy).rgb.mul(k),k);};
  const sum=one(up.select(i,i.add(1)),abs(h)).add(one(up.select(i.add(vec2(1,0)),i.add(vec2(0,1))),up.select(f.x,float(1).sub(f.x)))).add(one(up.select(i.add(vec2(0,1)),i.add(vec2(1,0))),up.select(f.y,float(1).sub(f.y))));
  const slow=N.mx_noise_float(vec3(p.x.mul(.21),p.y.mul(.33),p.z.mul(.21))).mul(.09).add(1),detail=sum.rgb.div(sum.a).div(vec(...o.mean)).pow(num(o.k??.85)).mul(slow),base=m.setupDiffuseColor.bind(m),key=m.customProgramCacheKey?.bind(m)||(()=>'');
  m.setupDiffuseColor=(...x)=>{base(...x);N.diffuseColor.rgb.mulAssign(mix(vec3(1,1,1),detail,upright));};m.customProgramCacheKey=()=>key()+'-reuse-'+o.name;
}
// Everything convert() reads from a material when it writes nodes. Two materials with the same recipe get the same nodes,
// so three.js builds one shader for both instead of the same text twice. Colours, maps and roughness are looked up per
// object while drawing and stay each material's own.
export const recipeStats={recipes:0,reused:0,own:0};
const NODE_INPUTS=['hybridMode','detail','labelAtlas','fx','leaf','probe','b14','weatherSurface','room','port','through','nightRooms','klein','kleinGlass','reuse'];
function recipe(source){
  const u=source.userData;if(u.labelAtlas)return null; // sign sheets read their own material directly
  let plain=true;const show=v=>{if(v?.isTexture)return 't:'+v.uuid;if(Array.isArray(v))return v.map(show);if(v&&typeof v==='object'){if(Object.getPrototypeOf(v)!==Object.prototype)plain=false;return Object.fromEntries(Object.keys(v).sort().map(k=>[k,show(v[k])]));}if(typeof v==='function')plain=false;return v;};
  const text=JSON.stringify([source.type,!!source.transparent,!!source.aoMap,!!source.emissive,u.detail?u.finish:u.finish==='asphalt',u.port==='leaf'&&source.normalMap?[source.normalMap.uuid,source.normalScale.x,source.normalScale.y]:0,NODE_INPUTS.map(k=>show(u[k])??null)]);
  return plain?text:null;
}
// flipped like the single pictures were, which are stored from the bottom up
const view=(i,uv)=>probeStack.map?N.texture(probeStack.map,vec2(uv.x,uv.y.oneMinus())).depth(N.int(i)):N.texture(probes[i],uv);
export function materials(renderer){
  const cache=new WeakMap(),recipes=new Map(),shared=recipeStats,masks={};
  function convert(source){
    if(source.isNodeMaterial)return source;
    if(cache.has(source))return cache.get(source);
    const m=renderer.library.fromMaterial(source);
    if(!m)throw Error('Unmapped GPU material '+source.type);
    delete m.customProgramCacheKey;delete m.onBeforeCompile;
    const {hybridMode:mode,finish,detail,labelAtlas}=source.userData;
    if(mode){
      const d=positionWorld.xz.sub(center).lengthSq(),key=['tiles','surface'].includes(mode)?mode:'fixture'; // one mask per kind, so shaders can be shared
      const side=key==='tiles'?-1:1;m.maskNode=masks[key]??=stream.lessThan(.5).or(d.sub(uniform(key==='fixture'?28900:22500)).mul(uniform(side)).lessThanEqual(0));
    }
    if(detail)m.colorNode=trim(finish,detail);
    if(source.userData.fx&&!labelAtlas)wearDetail(m,source.userData.fx);
    bakedLight(m,source);
    let pool=float(1),water=rain,streetGlow,bounced;
    const b14=source.userData.b14;
    if(b14){ // 14th Street benchmark block. Same steps as surface() in bench14.js.
      let rgb=materialColor.rgb;
      if(b14.second){const t=N.texture(b14.second,N.uv(b14.secondUv==='uv'?0:1).mul(b14.scale));rgb=rgb.mul(t.rgb.mul(2));}
      const q=p.xz.add(vec2(.4,.62).mul(p.y)),stain=q.dot(vec2(.71,1.34)).add(q.y.mul(3.3).sin().mul(.6)).sin().mul(q.y.mul(.86).add(q.x.mul(2.11).sin()).sin()).mul(.5).add(.5);
      const skyMask=b14.gi?N.texture(b14.gi,N.uv(1)).a.sub(.25).div(.75):b14.light?N.texture(b14.light,N.uv(1)).r:null;
      if(b14.ground&&skyMask)water=rain.mul(smoothstep(.07,.24,skyMask));
      pool=smoothstep(.38,.74,stain);const dry=rgb.dot(vec3(.3333));
      m.colorNode=vec4(rgb.mul(water.mul(b14.ground?b14.porous:.13).oneMinus()),materialColor.a);
      m.roughnessNode=mix(N.materialRoughness.mul(smoothstep(.22,.06,dry).mul(.20).oneMinus()),.105,water.mul(b14.ground?pool.mul(.47).add(.49):.17));
      if(look.dusk){const sf=N.texture(field,p.xz.add(vec2(350,140)).mul(5/2048)).rgb;streetGlow=sf.g.mul(vec3(.50,.375,.235)).add(sf.b.mul(vec3(.74,.48,.27))).mul(look.dusk*(b14.ground?.40:.30));if(!b14.ground)streetGlow=streetGlow.mul(N.max(0,p.y.sub(.3)).mul(-.24).exp());}
      m.userData={...source.userData,baked14:!!(b14.light||b14.gi)};if(b14.gi){if(source.aoMap)m.aoNode=N.materialAO;}else if(b14.light){const sky=N.texture(b14.light,N.uv(1)).r.pow(b14.ground?.80:.62).mul(b14.ground?.90:.83).add(b14.ground?.10:.17);m.aoNode=source.aoMap?sky.mul(N.materialAO):sky;}
    }else if(source.userData.weatherSurface){
      const road=source.userData.weatherSurface==='road',q=p.xz.add(vec2(.4,.62).mul(p.y));
      const stain=q.dot(vec2(.71,1.34)).add(q.y.mul(3.3).sin().mul(.6)).sin().mul(q.y.mul(.86).add(q.x.mul(2.11).sin()).sin()).mul(.5).add(.5);
      water=rain.mul(smoothstep(0,1.5,N.max(abs(p.x.add(49)).sub(13),abs(p.z.sub(101)).sub(24))));
      const gain=stain.mul(.25).add(.77).mul(water.mul(road?.42:.13).oneMinus());
      let worn=(m.colorNode||materialColor).rgb;
      if(road){
        const sf=N.texture(field,p.xz.add(vec2(350,140)).mul(5/2048)).rgb;
        if(look.dusk)streetGlow=sf.g.mul(vec3(.54,.356,.175)).add(sf.b.mul(vec3(.84,.46,.19))).mul(look.dusk);
        worn=worn.mul(N.max(.22,sf.r.sub(.69).mul(1.7).add(1))).mul(N.texture(wear,p.xz.mul(.39)).r.mul(.60).add(.58));
        if(finish==='asphalt')worn=roadSurface(worn,p.xz,N.texture(wear,p.xz.mul(.1333)).r,N.texture(repair,p.xz.div(32)).rgb,fwidth(p.xz));
      }
      pool=smoothstep(.38,.74,stain);
      m.colorNode=vec4(worn.mul(gain),(m.colorNode||materialColor).a);
      m.roughnessNode=mix(N.materialRoughness,.105,water.mul(road?smoothstep(.38,.74,stain).mul(.47).add(.49):.17));
    }
    if(b14?.bounce&&!b14.gi)bounced=N.texture(b14.bounce,N.uv(1)).rgb.mul((b14.ground?2.00:2.70)/Math.PI).mul(m.colorNode.rgb);
    const lit=bounced?N.output.rgb.add(bounced).add(streetGlow?streetGlow.mul(m.colorNode.rgb.add(.024)):0):streetGlow?N.output.rgb.add(streetGlow.mul(m.colorNode.rgb.add(.024))):N.output.rgb;
    if(streetGlow||bounced)m.outputNode=vec4(lit,N.output.a);
    if(source.userData.probe){
      const road=source.userData.probe==='road',d=N.reflectVector;
      const uv=vec2(N.atan(d.z,d.x).mul(.15915494).add(.5),N.asin(d.y.clamp(-1,1)).mul(.31830989).add(.5));
      const lod=road?N.roughness.mul(4).add(1):1.25;
      const near=road&&gi.on?2:3,[main,street,court]=probes.slice(0,near).map((t,i)=>view(i,uv).level(lod).rgb); // asphalt never sits in the court
      const along=mix(main,street,smoothstep(-55,21,positionWorld.z)),image=court?mix(along,court,smoothstep(18,37,positionWorld.xz.sub(vec2(50,-4)).length()).oneMinus()):along;
      const fres=N.positionViewDirection.dot(N.normalView).clamp().oneMinus().pow(3);
      const gain=road?water.mul(fres.mul(.48).add(.052)).mul(pool.mul(.71).add(.29)):fres.mul(.34).add(.125);
      let shown=mix(lit,image.mul((road?.66:.78)*look.probe),gain);
      let alpha=N.output.a;
      if(!road){ // Same street projection and glazing as reflections.js.
        const P=positionWorld,here=P.x.greaterThan(-90).and(P.x.lessThan(-1)).and(P.z.greaterThan(43)).and(P.z.lessThan(80));
        const B=P.clamp(vec3(-92.4,.07,49.6),vec3(-4.1,25.9,72.4)),W=d.add(vec3(P.y.mul(2.9).add(P.x.mul(1.3)).sin(),P.x.mul(2.3).add(P.z.mul(2.1)).sin(),P.y.mul(2.2).add(P.x.mul(.9)).cos()).mul(.007)).normalize();
        const F=N.positionViewDirection.dot(N.normalView).clamp().oneMinus().pow(4).mul(.80).add(.085);
        if(probe14.map){
          const south=P.z.greaterThan(P.x.add(50.504).mul(.0375).add(60.19)).select(float(1),float(0)),k=P.x.sub(probe14.at[0][0]).div(20).clamp(0,1.999),i0=k.floor(),dir=d.add(W.sub(d).mul(.43)).normalize();
          const at=i=>{const c=vec3(-70.1330,1.7500,49.8450).add(vec3(19.9890,0.0000,0.7510).mul(i)).add(vec3(-0.7200,0.0000,19.1900).mul(south)),s2=south.mul(2).sub(1),street=c.z.sub(s2.mul(4.6)),wall=c.z.add(s2.mul(4.4)),lo=vec3(-92.5,.2,min(street,wall)),hi=vec3(-4,26,N.max(street,wall)),b=P.clamp(lo.add(.05),hi.sub(.05)),
            t=N.max(hi.sub(b).div(dir),lo.sub(b).div(dir)),n=b.add(dir.mul(min(t.x,min(t.y,t.z)))).sub(c).normalize(),
            s=N.texture(probe14.map,vec2(N.atan(n.z,n.x).mul(.15915494).add(.5),N.asin(n.y.clamp(-1,1)).mul(.31830989).add(.5).clamp(.004,.996).add(i).add(south.mul(3)).div(6))).level(.3).rgb;return s.mul(s).mul(4);};
          const mirror=source.userData.kleinGlass?kleinMirror():null;let hot=mix(at(i0),at(i0.add(1)),smoothstep(.2,.8,k.sub(i0))),a0=N.output.a,F1=F;if(mirror){hot=mirror.on.select(mirror.seen,hot);F1=mirror.on.select(mirror.share,F);}
          if(m.transparent){const A=a0.oneMinus().mul(F1.oneMinus()).oneMinus();shown=here.select(lit.mul(a0).mul(F1.oneMinus()).add(hot.mul(F1)).div(A.max(.001)),shown);alpha=here.select(A,a0);}
          else shown=here.select(mix(lit,hot,F1),shown);
        }else{
        const t=N.max(vec3(-4,26,72.5).sub(B).div(W),vec3(-92.5,.06,49.5).sub(B).div(W)),n=B.add(W.mul(min(t.x,min(t.y,t.z)))).sub(vec3(-48.4,3.2,61.1)).normalize();
        const c=view(3,vec2(N.atan(n.z,n.x).mul(.15915494).add(.5),N.asin(n.y.clamp(-1,1)).mul(.31830989).add(.5))).level(.6).rgb.mul(1.55),hot=c.add(c.mul(c).mul(.5));
        let seen=hot.mul(look.probe),F1=F;if(source.userData.kleinGlass){const q=kleinMirror();seen=q.on.select(q.seen,seen);F1=q.on.select(q.share,F);}
        if(m.transparent){const a0=N.output.a,A=a0.oneMinus().mul(F1.oneMinus()).oneMinus();shown=here.and(float(source.userData.kleinGlass?1:0).greaterThan(.5)).select(lit.mul(a0).mul(F1.oneMinus()).add(seen.mul(F1)).div(A.max(.001)),here.select(mix(lit,seen,F1),shown));alpha=here.and(float(source.userData.kleinGlass?1:0).greaterThan(.5)).select(A,a0);}
        else shown=here.select(mix(lit,seen,F1),shown);}
      }
      m.outputNode=vec4(shown,alpha);
    }else if(source.userData.kleinGlass&&!m.transparent){ // panes of buildings that were built separately and have no street probe of their own
      const q=kleinMirror();m.outputNode=vec4(q.on.select(mix(lit,q.seen,q.share),lit),N.output.a);
    }
    if(source.userData.room){
      const nn=N.normalWorldGeometry,view=N.cameraPosition.sub(positionWorld).normalize();
      const ax=vec2(nn.z,nn.x.negate()).add(.00001).normalize();
      const st=vec2(positionWorld.xz.dot(ax),positionWorld.y.sub(.15)).sub(vec2(view.xz.dot(ax),view.y).mul(2.18)).div(vec2(29.6,14.32));
      const shade=smoothstep(.19,.76,view.dot(nn).abs()).mul(.7).add(.3).mul(smoothstep(.2,.65,nn.y.abs()).oneMinus());
      const coef=source.userData.room==='mask'?shade.mul(smoothstep(.33,.54,N.materialRoughness).oneMinus()):shade;
      const rgb=(m.outputNode||N.output).rgb;
      m.outputNode=vec4(mix(rgb,rgb.mul(.57).add(N.texture(roomMap,st).rgb.mul((gi.on?.15:.43)+look.dusk*1.05)),coef),N.output.a);
    }
    if(labelAtlas){
      const rect=N.attribute('labelRect','vec4'),sample=N.texture(source.map,rect.xy.add(N.uv().mul(rect.zw)));
      m.colorNode=sample;m.emissiveNode=sample.rgb.mul(N.reference('emissiveIntensity','float',source));
    }else if(source.emissive)m.emissiveNode=N.materialEmissive;
    // The original street and arena animation code still owns these scalar values.
    if(source.emissive)Object.defineProperty(m,'emissiveIntensity',{get:()=>source.emissiveIntensity,configurable:true});
    finishSurface(m,source);
    if(source.userData.reuse&&!source.userData.klein&&m.isMeshStandardNodeMaterial)reusePaint(m,source.userData.reuse);
    if(source.userData.klein&&!source.userData.kleinGlass&&m.isMeshStandardNodeMaterial)kleinPaint(m);
    if(!source.map&&!source.alphaMap&&!(source.alphaTest>0)&&!source.transparent&&!labelAtlas&&!source.userData.port)m.kcSolid=true; // its colour never makes a hole in its shadow, see lab31.js
    const text=recipe(source);
    if(text){const first=recipes.get(text);if(first){for(const [k,v] of first)m[k]=v;shared.reused++;}else{recipes.set(text,Object.entries(m).filter(([k,v])=>k.endsWith('Node')&&v?.isNode));shared.recipes++;}}else shared.own++;
    cache.set(source,m);return m;
  }
  return obj=>{if(obj.material)obj.material=Array.isArray(obj.material)?obj.material.map(convert):convert(obj.material);};
}
export async function pipeline(renderer,scene,camera,sun){
  if(options.high){
    sun.shadow.bias=-.00015;sun.shadow.camera.far=450;
    sun.shadow.shadowNode=new CSMShadowNode(sun,{cascades:options.ultra?3:2,maxFar:145,lightMargin:215,mode:'practical'});
  }
  if(options.low)return {resize(){},render(){updateSurfaces(scene,sun,sunDirection,wind.value);rain.value=wet.value;stream.value=live.value;renderer.render(scene,camera);}};
  const pipe=new G.RenderPipeline(renderer);
  const pass=N.pass(scene,camera,{samples:0});
  // Four half-float attachments total 32 bytes/sample, including motion vectors.
  const buffers={output:N.output,emission:N.emissive,surface:vec4(N.normalView,N.roughness)};
  if(options.ultra)buffers.velocity=N.velocity;
  pass.setMRT(N.mrt(buffers));
  const color=pass.getTextureNode(),depth=pass.getTextureNode('depth'),surface=pass.getTextureNode('surface');
  const glow=bloom(pass.getTextureNode('emission'),.16,.35,1.05);
  let result=color.rgb;
  if(options.ultra){
    const [{ssgi},{ssr},{traa}]=await Promise.all([
      import('./vendor/addons/tsl/display/SSGINode.js'),import('./vendor/addons/tsl/display/SSRNode.js'),
      import('./vendor/addons/tsl/display/TRAANode.js')]);
    const bounce=ssgi(color,depth,surface,camera);
    bounce.resolutionScale=.5;bounce.sliceCount.value=2;bounce.stepCount.value=8;
    bounce.radius.value=3;bounce.giIntensity.value=2.2;bounce.aoIntensity.value=.82;
    bounce.thickness.value=.42;bounce.useScreenSpaceSampling.value=false;
    const gloss=smoothstep(.13,.54,surface.a).oneMinus();
    const reflection=ssr(color,depth,surface,{camera,metalnessNode:gloss,roughnessNode:surface.a});
    reflection.resolutionScale=.5;reflection.maxDistance.value=30;reflection.thickness.value=.28;
    reflection.quality.value=.36;reflection.intensity.value=.48;
    result=result.mul(mix(float(1),bounce.getAONode().r,.74)).add(bounce.getGINode().rgb.mul(.36));
    result=result.add(reflection.rgb.mul(gloss).mul(.65)).add(glow.rgb);
    result=traa(vec4(result,1),depth,pass.getTextureNode('velocity'),camera).rgb;
  }else{
    if(options.high){
      const contact=ao(depth,surface,camera);contact.resolutionScale=.5;contact.radius.value=1.15;contact.samples.value=8;
      result=result.mul(mix(float(1),contact.r,.62));
    }
    result=smaa(vec4(result.add(glow.rgb),1)).rgb;
  }
  const finish=result=>{
    const graded=mix(vec3(N.luminance(result)),result,.94).mul(vec3(1.01,1,.986)).add(vec3(.003,.004,.005));
    // ACES everywhere, AgX inside the benchmark block. Same steps as CustomToneMapping in photo.js.
    const base=N.acesFilmicToneMapping(graded,float(look.ev)),film=N.agxToneMapping(result.mul(vec3(...film14.slice(1,4))).mul(localLift),float(look.ev));
    const vivid=mix(vec3(N.luminance(film)),film,film14[4]).max(0),punch=mix(vivid,vivid.mul(vivid).mul(vec3(3).sub(vivid.mul(2))),film14[5]);
    return N.renderOutput(vec4(mix(base,punch,localWeight),1),G.NoToneMapping,G.SRGBColorSpace);
  };
  pipe.outputColorTransform=false;pipe.outputNode=finish(result);
  let draw={resize(){},render(){pipe.render();}},prime=false;const stock=()=>pipe.render(),city=[{name:'city',pass}];
  if(options.lab.size)draw=await (await import('./lab31.js')).lab({renderer,scene,camera,finish,near:localWeight,stock:draw.render});
  // The block and the city each have their own set of drawing surfaces. On a phone that is over 50 MB for a view nobody is
  // looking at. Five seconds after a switch the unused set is let go. three makes it again when that view is next drawn.
  const drawn={block:new Map(),city:new Map()};let who=null,since=0,freed=0;
  if(options.mobile&&draw.passes&&renderer._textures?.updateRenderTarget){const t=renderer._textures,up=t.updateRenderTarget;t.updateRenderTarget=function(target,...a){if(who&&target)drawn[who].set(target,1);return up.call(this,target,...a);};}
  const release=now=>{
    if(!options.mobile||!draw.passes)return;const busy=who;if(release.busy!==busy){release.busy=busy;since=now;return;}if(renderer.kcPreparing){since=now;return;}if(now-since<5000)return;since=now;
    const idle=busy==='block'?'city':'block',W=renderer.domElement.width,H=renderer.domElement.height;
    for(const t of drawn[idle].keys()){if(drawn[busy].has(t)||t.isCubeRenderTarget||t.texture?.mapping===G.CubeUVReflectionMapping||t.width>W+2||t.height>H+2||Math.abs(t.width/t.height-W/H)>.12)continue;if(renderer._textures.get(t).initialized){t.dispose();freed++;}}
  };
  const tick=options.labstats?(await import('./lab-stats.js')).stats(renderer):null;
  return {resize(){draw.resize();},
    // Which passes draw the block and which the rest of the city, for warm14.js.
    passes:()=>[...(draw.passes?.()||[]),...city],near:()=>draw.passes&&localWeight.value>0?draw.passes().map(p=>p.name):['city'],
    // Builds the city pipeline's own screen effects ahead of the first step out of the block. The camera sees nothing for that one draw, and the real frame follows at once.
    // With `full` it draws the city once for real, so the last pieces of that pass exist too.
    prime(full){prime=draw.passes?full&&localWeight.value>0?2:1:0;},
    render(){if(prime){const m=camera.layers.mask;if(prime===1)camera.layers.mask=0;prime=0;who='city';try{stock();}finally{camera.layers.mask=m;}}
      updateSurfaces(scene,sun,sunDirection,wind.value);rain.value=wet.value;stream.value=live.value;who=draw.passes&&localWeight.value>0?'block':'city';try{draw.render();}finally{release(performance.now());who=null;}tick?.();}};
}
