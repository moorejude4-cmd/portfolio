import {film14} from './photo.js';
import {gi,RU,RV,SHEET_RANGE} from './gi14.js';
import {wind} from './street-trees.js';
import {klein,kleinNode} from './klein14.js';
import {road as roadSurface,finishSurface,updateSurfaces} from './surfaces.js';
import {repair} from "./street-repairs.js";
import {roomMap} from './rooms.js';
import {look} from './hours.js';
import {probes,probe14,wear} from './reflections.js';
import {wet,field} from './climate.js';
import {CSMShadowNode} from './vendor/addons/csm/CSMShadowNode.js';
// Three r187. One depth-tested MRT supplies emission and normals without material swaps.
import * as G from './vendor/three.webgpu.js';
import * as N from './vendor/three.tsl.js';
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
  if(!navigator.gpu||!await navigator.gpu.requestAdapter())throw Error('No WebGPU adapter');
  const r=new G.WebGPURenderer({canvas,antialias:false,powerPreference:'high-performance',trackTimestamp:!!watch});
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
  const P=fx.local?N.positionGeometry:positionWorld,nn=(fx.local?N.normalGeometry:N.normalWorldGeometry).abs(),w0=nn.mul(nn).mul(nn),k=w0.div(w0.x.add(w0.y).add(w0.z).max(.0001)),c='xyzw'[fx.ch],S=P.mul(1/fx.scale);
  const v=N.texture(fx.tex,S.zy)[c].mul(k.x).add(N.texture(fx.tex,S.xz)[c].mul(k.y)).add(N.texture(fx.tex,S.xy)[c].mul(k.z)),d=v.sub(.5).mul(2).mul(fx.k),base=m.colorNode||materialColor;
  m.colorNode=vec4(base.rgb.mul(d.add(1).max(.2)),base.a);m.roughnessNode=(m.roughnessNode||N.materialRoughness).mul(d.mul(-fx.rough).add(1)).clamp(.05,1);
  // Dust and scuffs lie on top of the finish, after car and vertex colours, heavier near the road.
  const low=fx.local&&!fx.wheel?smoothstep(.95,.18,N.positionGeometry.y).mul(.8).add(.2):float(1),amt=smoothstep(.40,.82,v).mul(fx.dust).mul(low).mul(rain.mul(.8).oneMinus()),base2=m.setupDiffuseColor.bind(m),key=m.customProgramCacheKey?.bind(m)||(()=>'');
  m.customProgramCacheKey=()=>key()+'-wear'+[fx.ch,fx.scale,fx.dust,fx.local,fx.wheel].join('_');
  m.setupDiffuseColor=(...a)=>{base2(...a);N.diffuseColor.rgb.assign(mix(N.diffuseColor.rgb,vec3(.33,.30,.26),amt));};
}
// Klein's paint for a building, see klein14.js. Everything is placed by position in the building's own frame:
// u along the front, v into the building, y up.
export const kleinTest=uniform(0),kleinShine=uniform(1); // measuring only, see tools/klein
const kleinFrame=b=>{const [a,c]=b.box.frame,h=vec3(positionWorld.x,positionWorld.z,1);return {u:h.dot(vec3(...a)),v:h.dot(vec3(...c)),y:positionWorld.y,ru:vec3(a[0],0,a[1]),rv:vec3(c[0],0,c[1])};};
const kleinWithin=(q,a,b)=>q.greaterThanEqual(a).and(q.lessThanEqual(b));
function kleinPaint(m,b,key_){
  const {box}=b,{u,v,y,ru,rv}=kleinFrame(b),nn=N.normalWorldGeometry,nu=nn.dot(ru),front=abs(nn.dot(rv)).greaterThan(.6),[W,H]=box.size;
  const patch=(q,a,c)=>{const [x,t,w,h]=q.rect;if(q.turn)[a,c]=[c,a];return vec2(a.clamp(.5/w,1-.5/w).mul(w).add(x).div(W),c.clamp(.5/h,1-.5/h).mul(h).add(t).div(H));};
  // Thin edges around windows and frames have no picture of their own. They take the paint of the solid part they belong to.
  const e=box.main,uu=front.select(u,u.sub(nu.mul(.045))),yy=front.select(y,y.sub(nn.y.mul(.045)));
  let st=patch(e,uu.sub(e.u0).div(e.u1-e.u0),float(e.y1).sub(yy).div(e.y1-e.y0)),own=float(0),edge=float(1);const f=box.fade||[0,0];if(f[0])edge=edge.mul(smoothstep(0,f[0],u.sub(e.u0)));if(f[1])edge=edge.mul(smoothstep(0,f[1],float(e.u1).sub(u))); // where the same wall runs on past the building the paint ends gradually
  for(const q of box.front){if(q.back)continue;const hit=kleinWithin(u,q.u0-.05,q.u1+.05).and(kleinWithin(y,q.y0-.05,q.y1+.05)).and(kleinWithin(v,q.v0-.12,q.v1+.35));st=hit.select(patch(q,uu.sub(q.u0).div(q.u1-q.u0),float(q.y1).sub(yy).div(q.y1-q.y0)),st);own=hit.select(float(1),own);const lo=!(box.claim>2)||q.u0<=e.u0+.1&&f[0],hi=!(box.claim>2)||q.u1>=e.u1-.1&&f[1];let g=float(1);if(lo)g=g.mul(smoothstep(0,1.2,u.sub(q.u0)));if(hi)g=g.mul(smoothstep(0,1.2,float(q.u1).sub(u)));edge=hit.select(g,edge);} // a ledge that runs on past the building takes its paint gradually
  for(const q of box.side){const off=q.lean?u.sub(q.at).sub(v.sub(q.v0).mul(q.lean)):u.sub(q.at),facing=nu.mul(q.sign).greaterThan(.6),vv=q.wall?facing.select(v,v.sub(nn.dot(rv).mul(.045))):v; // a whole wall around the corner also covers its window edges
    const hit=(q.wall?facing.or(v.greaterThan(q.v0+.3)).and(abs(off).lessThan(.45)):facing.and(abs(off).lessThan(.07))).and(kleinWithin(y,q.y0-.02,q.y1+.02)).and(kleinWithin(v,q.v0-.02,q.v1+.02));st=hit.select(patch(q,vv.sub(q.v0).div(q.v1-q.v0),float(q.y1).sub(y).div(q.y1-q.y0)),st);own=hit.select(float(1),own);edge=hit.select(float(1),edge);}
  const tucked=box.front.filter(q=>q.back);
  if(tucked.length){ // wall behind a ledge that sticks out: deeper than the ledge that the sheet shows there
    const free=own.lessThan(.5),ledge=N.texture(b.guide,vec2(st.x,st.y.mul(.5).min(.498))).level(0).r.mul(e.v1-e.v0).add(e.v0);
    for(const q of tucked){const hit=(box.claim>2?free.and(abs(nn.y).lessThan(.6)):free).and(v.greaterThan(ledge.add(q.back))).and(kleinWithin(u,q.u0,q.u1)).and(kleinWithin(y,q.y0,q.y1)).and(kleinWithin(v,q.v0-.2,q.v1+.3));st=hit.select(patch(q,uu.sub(q.u0).div(q.u1-q.u0),float(q.y1).sub(yy).div(q.y1-q.y0)),st);own=hit.select(float(1),own);}
  }
  const g=N.texture(b.guide,vec2(st.x,st.y.mul(.5).min(.498))).level(0),near=g.r.mul(e.v1-e.v0).add(e.v0),far=g.g.mul(e.v1-e.v0).add(e.v0);
  const covers=own.greaterThan(.5).or(kleinWithin(u,e.u0-.02,e.u1+.02).and(kleinWithin(y,e.y0,e.y1+.05)).and(v.greaterThan(near.sub(.3))).and(v.lessThan(far.add(.3))));
  const on=box.bare?covers.and(front.or(own.greaterThan(.5)).or(v.lessThan(near.add(.1)))):covers; // the inside of a deep recess that no picture shows keeps the game's own surface, stretched paint would show as streaks
  // What no picture shows (reveals, soffits, the wall behind an awning) keeps the game's texture in the colour of the same material's paint.
  const tone=box.tone?.[key_],body=tone?kleinWithin(u,e.u0-.02,e.u1+.02).and(kleinWithin(y,e.y0,e.y1+.3)).and(kleinWithin(v,e.v0+1.1,e.v1+.6)):null,shade=c=>tone?body.select(c.mul(mix(vec3(1,1,1),vec3(...tone),edge)),c):c;
  const paint=kleinNode(b,'map',N.texture(b.map,st)).rgb,base=m.setupDiffuseColor.bind(m),lights=m.setupLightingModel.bind(m),key=m.customProgramCacheKey?.bind(m)||(()=>'');
  m.setupDiffuseColor=(...a)=>{base(...a);const raw=shade(N.diffuseColor.rgb).toVar();N.diffuseColor.rgb.assign(on.select(mix(raw,paint,edge),raw));};
  // The baked light carries faint coloured blotches. The added share follows its brightness and only part of its colour.
  m.setupLightingModel=q=>{const L=lights(q),go=L.indirect.bind(L);L.indirect=builder=>{go(builder);const d=builder.context.reflectedLight.indirectDiffuse,W3=vec3(.2126,.7152,.0722),c=N.diffuseColor.rgb,even=c.mul(d.dot(W3).div(N.max(c.dot(W3),.002)));d.addAssign(mix(d,even,.7).mul((tone?on.or(body):on).select(g.b.mul(box.gain*(box.hours?.[options.time]??1)).add(kleinTest).mul(edge),float(0))));};return L;};
  m.customProgramCacheKey=()=>key()+'-klein-'+b.id;
}
// What a pane of this building mirrors: Klein's view of the street, met by the real reflected ray. Two heights, street floor and upstairs.
function kleinMirror(b){
  const {box}=b,r=box.reflect,{u,v,y,ru,rv}=kleinFrame(b),e=box.main,[W,H]=box.size,[x,t,w,h]=e.rect;
  const on=kleinWithin(u,e.u0-.02,e.u1+.02).and(kleinWithin(y,.2,e.y1)).and(kleinWithin(v,e.v0-.2,e.v1+.6));
  const tilt=N.texture(b.guide,vec2(u.sub(e.u0).div(e.u1-e.u0).mul(w).add(x).div(W),float(e.y1).sub(y).div(e.y1-e.y0).mul(h).add(t).div(H).mul(.5).add(.5))).level(0).r;
  const n0=N.normalWorld,lean=tilt.mul(6.2832*3),n=n0.add(ru.mul(lean.sin().mul(.011).add(u.mul(1.7).add(y.mul(.9)).sin().mul(.0035)))).add(vec3(0,1,0).mul(lean.cos().mul(.009).add(y.mul(2.3).add(u.mul(.6)).sin().mul(.003)))).normalize();
  const look=positionWorld.sub(N.cameraPosition).normalize(),d=N.reflect(look,n),du=d.dot(ru),dv=min(d.dot(rv),-.02),dy=d.y;
  const low=y.lessThan(r.split),row=(q,i)=>{ // the ray runs to the far side of the street, or to its roof line or the ground, whichever is first
    const s=min(float(r.far[i]).sub(v).div(dv),dy.greaterThan(0).select(float(r.top).sub(y).div(N.max(dy,.001)),float(r.floor).sub(y).div(min(dy,-.001)))),hu=u.add(du.mul(s)).sub(q.u),hv=v.add(dv.mul(s)).sub(q.v),hy=y.add(dy.mul(s)).sub(q.y);
    const az=N.atan(hu,hv.negate().max(.001)),el=N.atan(hy,hu.mul(hu).add(hv.mul(hv)).sqrt());
    return vec2(az.div(r.az*2).add(.5).clamp(.002,.998),float(r.el[1]).sub(el).div(r.el[1]-r.el[0]).clamp(.004,.996).add(i).div(2));};
  const seen=kleinNode(b,'view',N.texture(b.view,low.select(row(r.rows[0],0),row(r.rows[1],1)))).level(0).rgb.mul(b.lift).mul(kleinShine);
  const face=look.negate().dot(n0).clamp(),base=low.select(float(r.base[0]),float(r.base[1]));
  return {on,seen,share:base.add(base.oneMinus().mul(face.oneMinus().pow(5)))};
}
// Everything convert() reads from a material when it writes nodes. Two materials with the same recipe get the same nodes,
// so three.js builds one shader for both instead of the same text twice. Colours, maps and roughness are looked up per
// object while drawing and stay each material's own.
export const recipeStats={recipes:0,reused:0,own:0};
const NODE_INPUTS=['hybridMode','detail','labelAtlas','fx','leaf','probe','b14','weatherSurface','room','port','through','nightRooms','klein','kleinGlass'];
function recipe(source){
  const u=source.userData;if(u.labelAtlas)return null; // sign sheets read their own material directly
  let plain=true;const show=v=>{if(v?.isTexture)return 't:'+v.uuid;if(Array.isArray(v))return v.map(show);if(v&&typeof v==='object'){if(Object.getPrototypeOf(v)!==Object.prototype)plain=false;return Object.fromEntries(Object.keys(v).sort().map(k=>[k,show(v[k])]));}if(typeof v==='function')plain=false;return v;};
  const text=JSON.stringify([source.type,!!source.transparent,!!source.aoMap,!!source.emissive,u.detail?u.finish:u.finish==='asphalt',u.port==='leaf'&&source.normalMap?[source.normalMap.uuid,source.normalScale.x,source.normalScale.y]:0,NODE_INPUTS.map(k=>show(u[k])??null)]);
  return plain?text:null;
}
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
      m.maskNode=masks[key]??=stream.lessThan(.5).or(key==='tiles'?d.greaterThanEqual(22500):key==='surface'?d.lessThan(22500):d.lessThanEqual(28900));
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
      const near=road&&gi.on?2:3,[main,street,court]=probes.slice(0,near).map(t=>N.texture(t,uv).level(lod).rgb); // asphalt is at the 16-picture limit and never sits in the court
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
          const mirror=source.userData.kleinGlass?kleinMirror(klein.list[source.userData.klein-1]):null;let hot=mix(at(i0),at(i0.add(1)),smoothstep(.2,.8,k.sub(i0))),a0=N.output.a,F1=F;if(mirror){hot=mirror.on.select(mirror.seen,hot);F1=mirror.on.select(mirror.share,F);}
          if(m.transparent){const A=a0.oneMinus().mul(F1.oneMinus()).oneMinus();shown=here.select(lit.mul(a0).mul(F1.oneMinus()).add(hot.mul(F1)).div(A.max(.001)),shown);alpha=here.select(A,a0);}
          else shown=here.select(mix(lit,hot,F1),shown);
        }else{
        const t=N.max(vec3(-4,26,72.5).sub(B).div(W),vec3(-92.5,.06,49.5).sub(B).div(W)),n=B.add(W.mul(min(t.x,min(t.y,t.z)))).sub(vec3(-48.4,3.2,61.1)).normalize();
        const c=N.texture(probes[3],vec2(N.atan(n.z,n.x).mul(.15915494).add(.5),N.asin(n.y.clamp(-1,1)).mul(.31830989).add(.5))).level(.6).rgb.mul(1.55),hot=c.add(c.mul(c).mul(.5));
        let seen=hot.mul(look.probe),F1=F;if(source.userData.kleinGlass){const q=kleinMirror(klein.list[source.userData.klein-1]);seen=q.on.select(q.seen,seen);F1=q.on.select(q.share,F);}
        if(m.transparent){const a0=N.output.a,A=a0.oneMinus().mul(F1.oneMinus()).oneMinus();shown=here.and(float(source.userData.kleinGlass?1:0).greaterThan(.5)).select(lit.mul(a0).mul(F1.oneMinus()).add(seen.mul(F1)).div(A.max(.001)),here.select(mix(lit,seen,F1),shown));alpha=here.and(float(source.userData.kleinGlass?1:0).greaterThan(.5)).select(A,a0);}
        else shown=here.select(mix(lit,seen,F1),shown);}
      }
      m.outputNode=vec4(shown,alpha);
    }else if(source.userData.kleinGlass&&!m.transparent){ // panes of buildings that were built separately and have no street probe of their own
      const q=kleinMirror(klein.list[source.userData.klein-1]);m.outputNode=vec4(q.on.select(mix(lit,q.seen,q.share),lit),N.output.a);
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
    if(source.userData.klein&&!source.userData.kleinGlass&&m.isMeshStandardNodeMaterial)kleinPaint(m,klein.list[source.userData.klein-1],source.userData.kleinKey);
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
