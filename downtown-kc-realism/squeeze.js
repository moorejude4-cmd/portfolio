// Phase 33. Packs pictures into BC7 on the graphics chip as they load: one byte per pixel instead of four, same size, same mip levels.
// Desktop WebGPU only. Each picture is measured after packing. One that would lose visible detail keeps its original.
const CODE=/*wgsl*/`
struct U{w:u32,h:u32,row:u32,srgb:u32};
@group(0) @binding(0) var src:texture_2d<f32>;
@group(0) @binding(1) var<storage,read_write> dst:array<vec4u>;
@group(0) @binding(2) var<storage,read_write> err:array<atomic<u32>>;
@group(0) @binding(3) var<uniform> u:U;
const W=array<f32,16>(0.,4.,9.,13.,17.,21.,26.,30.,34.,38.,43.,47.,51.,55.,60.,64.);
fn enc(c:vec3f)->vec3f{return select(1.055*pow(max(c,vec3f(1e-9)),vec3f(1./2.4))-.055,c*12.92,c<=vec3f(.0031308));}
struct Fit{e:f32,a:vec4u,b:vec4u,p:vec2u,i:array<u32,16>};
var<private> px:array<vec4f,16>;
fn quant(c:vec4f,p:f32)->vec4u{return vec4u(clamp(round((c-p)*.5),vec4f(0.),vec4f(127.)));}
fn score(a:vec4u,b:vec4u,p:vec2u)->Fit{
  var f:Fit;f.a=a;f.b=b;f.p=p;f.e=0.;let A=vec4f(a*2u+p.x);let B=vec4f(b*2u+p.y);let d=B-A;let l=dot(d,d);
  for(var k=0;k<16;k++){
    var i=0;if(l>0.){i=i32(clamp(round(dot(px[k]-A,d)/l*15.),0.,15.));}
    var best=1e9;var bi=0;
    for(var j=max(0,i-1);j<=min(15,i+1);j++){let c=floor((A*(64.-W[j])+B*W[j]+32.)/64.);let q=px[k]-c;let e=dot(q,q);if(e<best){best=e;bi=j;}}
    f.e+=best;f.i[k]=u32(bi);
  }
  return f;
}
fn pick(a:vec4f,b:vec4f,solid:bool)->Fit{
  if(solid){return score(vec4u(quant(a,1.).xyz,127u),vec4u(quant(b,1.).xyz,127u),vec2u(1u));}
  var r=score(quant(a,0.),quant(b,0.),vec2u(0u));
  for(var m=1u;m<4u;m++){let p=vec2u(m&1u,m>>1u);let t=score(quant(a,f32(p.x)),quant(b,f32(p.y)),p);if(t.e<r.e){r=t;}}
  return r;
}
var<private> out:vec4u;
fn put(v:u32,at:u32,n:u32){let w=at>>5u;let s=at&31u;out[w]|=v<<s;if(s+n>32u){out[w+1u]|=v>>(32u-s);}}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) g:vec3u){
  if(g.x*4u>=u.w||g.y*4u>=u.h){return;}
  var mean=vec4f(0.);var lo=255.;
  for(var k=0u;k<16u;k++){
    let q=min(g.xy*4u+vec2u(k&3u,k>>2u),vec2u(u.w,u.h)-1u);var c=textureLoad(src,q,0);if(u.srgb==1u){c=vec4f(enc(c.rgb),c.a);}
    px[k]=round(clamp(c,vec4f(0.),vec4f(1.))*255.);mean+=px[k];lo=min(lo,px[k].a);
  }
  mean/=16.;let solid=lo>=255.;
  var M=mat4x4f();for(var k=0;k<16;k++){let d=px[k]-mean;M[0]+=d*d.x;M[1]+=d*d.y;M[2]+=d*d.z;M[3]+=d*d.w;}
  var ax=vec4f(M[0].x,M[1].y,M[2].z,M[3].w);
  {var j=0;for(var k=1;k<4;k++){if(ax[k]>ax[j]){j=k;}}ax=M[j];}
  for(var n=0;n<8;n++){let v=M*ax;let s=max(max(abs(v.x),abs(v.y)),max(abs(v.z),abs(v.w)));if(s<=0.){break;}ax=v/s;}
  let l=length(ax);if(l>0.){ax/=l;}
  var t0=1e9;var t1=-1e9;for(var k=0;k<16;k++){let t=dot(px[k]-mean,ax);t0=min(t0,t);t1=max(t1,t);}
  var best=pick(clamp(mean+ax*t0,vec4f(0.),vec4f(255.)),clamp(mean+ax*t1,vec4f(0.),vec4f(255.)),solid);
  for(var n=0;n<3;n++){ // least squares: best end colors for the chosen steps
    var aa=0.;var ab=0.;var bb=0.;var ac=vec4f(0.);var bc=vec4f(0.);
    for(var k=0;k<16;k++){let b=W[best.i[k]]/64.;let a=1.-b;aa+=a*a;ab+=a*b;bb+=b*b;ac+=px[k]*a;bc+=px[k]*b;}
    let det=aa*bb-ab*ab;if(abs(det)<1e-4){break;}
    let t=pick(clamp((ac*bb-bc*ab)/det,vec4f(0.),vec4f(255.)),clamp((bc*aa-ac*ab)/det,vec4f(0.),vec4f(255.)),solid);
    if(t.e>=best.e){break;}best=t;
  }
  if(best.i[0]>7u){let a=best.a;best.a=best.b;best.b=a;best.p=best.p.yx;for(var k=0;k<16;k++){best.i[k]=15u-best.i[k];}}
  out=vec4u(0u);put(64u,0u,7u);var at=7u;
  for(var c=0;c<4;c++){put(best.a[c],at,7u);put(best.b[c],at+7u,7u);at+=14u;}
  put(best.p.x,63u,1u);put(best.p.y,64u,1u);put(best.i[0],65u,3u);at=68u;for(var k=1;k<16;k++){put(best.i[k],at,4u);at+=4u;}
  dst[g.y*u.row+g.x]=out;
  atomicAdd(&err[0],u32(min(best.e,60000.)+.5));if(best.e>1600.){atomicAdd(&err[1],1u);}
}`;
export const report={packed:0,kept:0,before:0,after:0,list:[]};
// The same packing, straight into one place of a texture array. `from`: a plain picture with all its sizes, sides a multiple of 64. Gives the quality in dB.
export function squeezeInto(renderer){
  const dev=renderer.backend.device,mod=dev.createShaderModule({code:CODE}),pipe=dev.createComputePipeline({layout:'auto',compute:{module:mod,entryPoint:'main'}}),pow4=v=>v+3>>2;
  return async(from,to,x,y,layer,levels)=>{
    const w=from.width,h=from.height,srgb=from.format.endsWith('srgb'),bufs=[],e=dev.createCommandEncoder(),errs=dev.createBuffer({size:8,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),back=dev.createBuffer({size:8,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});e.clearBuffer(errs);
    for(let l=0;l<Math.min(levels,from.mipLevelCount);l++){
      const a=Math.max(1,w>>l),b=Math.max(1,h>>l),row=Math.ceil(pow4(a)/16)*16,o=dev.createBuffer({size:row*pow4(b)*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),q=dev.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM,mappedAtCreation:true});new Uint32Array(q.getMappedRange()).set([a,b,row,+srgb]);q.unmap();bufs.push(o,q);
      const c=e.beginComputePass();c.setPipeline(pipe);c.setBindGroup(0,dev.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:from.createView({baseMipLevel:l,mipLevelCount:1})},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:errs}},{binding:3,resource:{buffer:q}}]}));c.dispatchWorkgroups(Math.ceil(pow4(a)/8),Math.ceil(pow4(b)/8));c.end();
      e.copyBufferToTexture({buffer:o,bytesPerRow:row*16,rowsPerImage:pow4(b)},{texture:to,mipLevel:l,origin:{x:x>>l,y:y>>l,z:layer}},[pow4(a)*4,pow4(b)*4]);if(l===0)e.copyBufferToBuffer(errs,0,back,0,8);
    }
    dev.queue.submit([e.finish()]);await back.mapAsync(GPUMapMode.READ);const [sum]=new Uint32Array(back.getMappedRange()).slice();back.unmap();for(const b of [...bufs,errs,back])b.destroy();return sum?10*Math.log10(255*255*4*w*h/sum):99;
  };
}
export function squeezer(renderer){
  const be=renderer.backend,dev=be.device;if(!dev?.features.has('texture-compression-bc'))return null;
  const mod=dev.createShaderModule({code:CODE}),pipe=dev.createComputePipeline({layout:'auto',compute:{module:mod,entryPoint:'main'}});
  const errs=dev.createBuffer({size:8,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),back=dev.createBuffer({size:8,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});
  const done=new Set(),pow4=v=>v+3>>2;
  async function pack(t,min){
    if(done.has(t))return;done.add(t);
    if(!t.isTexture||t.isCompressedTexture||t.isDataTexture||t.isCubeTexture||t.isRenderTargetTexture||t.isDepthTexture||t.isStorageTexture||t.isVideoTexture||t.isArrayTexture)return;
    const im=t.image,w=im?.naturalWidth||im?.width,h=im?.naturalHeight||im?.height;if(!w||!h||w%4||h%4||w*h<16384)return;
    renderer.initTexture(t);const d=be.get(t),old=d.texture;if(!old||!/^rgba8unorm/.test(old.format))return;
    const srgb=old.format.endsWith('srgb'),levels=old.mipLevelCount,bufs=[],e=dev.createCommandEncoder();
    const now=dev.createTexture({label:t.name||'packed',size:[w,h],mipLevelCount:levels,format:srgb?'bc7-rgba-unorm-srgb':'bc7-rgba-unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});
    e.clearBuffer(errs);
    for(let l=0;l<levels;l++){
      const a=Math.max(1,w>>l),b=Math.max(1,h>>l),row=Math.ceil(pow4(a)/16)*16,n=row*pow4(b)*16;
      const o=dev.createBuffer({size:n,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),q=dev.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM,mappedAtCreation:true});new Uint32Array(q.getMappedRange()).set([a,b,row,+srgb]);q.unmap();bufs.push(o,q);
      const c=e.beginComputePass();c.setPipeline(pipe);c.setBindGroup(0,dev.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:old.createView({baseMipLevel:l,mipLevelCount:1})},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:errs}},{binding:3,resource:{buffer:q}}]}));
      c.dispatchWorkgroups(Math.ceil(pow4(a)/8),Math.ceil(pow4(b)/8));c.end();
      e.copyBufferToTexture({buffer:o,bytesPerRow:row*16,rowsPerImage:pow4(b)},{texture:now,mipLevel:l},[pow4(a)*4,pow4(b)*4]);
      if(l===0)e.copyBufferToBuffer(errs,0,back,0,8);
    }
    dev.queue.submit([e.finish()]);await back.mapAsync(GPUMapMode.READ);const [sum,rough]=new Uint32Array(back.getMappedRange()).slice();back.unmap();for(const b of bufs)b.destroy();
    const px=w*h,db=sum?10*Math.log10(255*255*4*px/sum):99,bad=rough/(px/16),full=px*4*(levels>1?1.333:1);
    report.before+=full;const keep=db<min||bad>.02;report.list.push([t.name||(im.src||im.constructor.name).split('/').slice(-1)[0].slice(0,40),w,h,+db.toFixed(1),+(bad*100).toFixed(2),keep?'kept':'packed']);
    if(keep){now.destroy();report.kept++;report.after+=full;return;}
    old.destroy();d.texture=now;d.textureDescriptorGPU={...d.textureDescriptorGPU,format:now.format};report.packed++;report.after+=full/4;
    // If the game redraws this picture later, start over from the original kind.
    let v=t.version;Object.defineProperty(t,'version',{configurable:true,get:()=>v,set(x){delete t.version;t.version=x;t.dispose();}});
  }
  return async(scene,{min=39}={})=>{
    const list=new Set();scene.traverse(o=>{for(const m of [].concat(o.material||[]))for(const v of [...Object.values(m),...Object.values(m.userData?.b14||{})])if(v?.isTexture)list.add(v);});
    for(const t of list)await pack(t,min).catch?.(e=>console.warn('Picture kept as it was',e.message));
    report.mb=[report.before,report.after].map(b=>Math.round(b/1048576));return report;
  };
}
