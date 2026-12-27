import * as T from './vendor/three.module.js';
const meters={asphalt:2.1,concrete:2,brick:3,terra:2.08,dark:1.05};
export function mapMeters(geom,size){
  const p=geom.attributes.position,n=geom.attributes.normal,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i),x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const h=Math.hypot(nx,nz)||1;
    uv[2*i]=(Math.abs(ny)>.72?x:(nz*x-nx*z)/h)/size;
    uv[2*i+1]=(Math.abs(ny)>.72?-z:y)/size;
  }
  geom.setAttribute('uv',new T.BufferAttribute(uv,2));
}
function detail(mat,body){
  mat.userData.detail=body;const key=body;
  mat.customProgramCacheKey=()=>key;
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 kcPoint; varying vec3 kcNormal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n kcPoint=position; kcNormal=normal;');
    s.fragmentShader='varying vec3 kcPoint; varying vec3 kcNormal;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+body);
  };
}
export async function finishes(){
  const loader=new T.TextureLoader(),sets={},cache=new Map();
  await Promise.all(Object.keys(meters).map(async id=>{
    const [map,normalMap,orm]=await Promise.all(['color','normal','orm'].map(async channel=>{
      const t=await loader.loadAsync('./assets/textures/'+id+'-'+channel+'.jpg');
      t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;
      if(channel==='color')t.colorSpace=T.SRGBColorSpace;
      return t;
    }));sets[id]={map,normalMap,aoMap:orm,roughnessMap:orm,normalScale:new T.Vector2(.48,.48),aoMapIntensity:.68};
  }));
  for(const [kind,source] of [['heritage','brick'],['pavement','concrete']]){
    const map=await loader.loadAsync('./assets/textures/'+kind+'-color.jpg');
    map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
    sets[kind]={...sets[source],map,aoMapIntensity:.30,normalScale:new T.Vector2(.32,.32)};
  }
  
  function get(kind,name='',tag='',top=0){
    if(['limestone','wing','cream'].includes(kind))kind='ashlar';
    if(kind==='deco')kind='decoStone';
    const storefront=name==='1300-1358 Main Street'&&kind==='heritage';
    const image=({historic:'brick',district:'brick',cast:'concrete',podium:'none'})[kind]||kind;
    const hashed=Array.from(name).reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,0);
    const brick=['#fff4e8','#d7b6a5','#c8a79c','#e7cbb7'][hashed%4];
    const color=kind==='historic'||kind==='district'?brick:kind==='cream'?'#fff3d4':kind==='terra'?'#ffcd9f':'#ffffff';
    const tinted=tag && (/^#[\da-f]{3,6}$/i.test(tag)||tag in T.Color.NAMES);
    const tone=new T.Color(color);
    if(tinted)tone.lerp(new T.Color(tag),.28);
    if(kind==='heritage')tone.set(['#ffffff','#fff7f4','#f9f6ff','#fffaf0'][hashed%4]);
    if(kind==='pavement')tone.set(0xffffff);
    if(kind==='podium')tone.set(0xc5c5c1);
    if(kind==='ashlar'||kind==='decoStone')tone.set(0xd9cfb8);
    // Tan stone on 13th in eric64113 495229485134206.
    if(kind==='ashlar'&&/Copaken|1346430620$/.test(name))tone.set(0xc6b79a);
    const hotel=kind==='heritage'&&name.startsWith('Building part 134643161');
    const key=[kind,tone.getHex(),hotel?top:0,storefront].join(':');
    if(cache.has(key))return cache.get(key);
    const colors={glass:0x91adc1,arena:0xa2c1c7,green:0x3d6b63,clear:0xb1d3ce,pane:0x485c67,heritagePane:0x465862,warmPane:0x4e585b};
    let mat;
    const windowPane=kind==='heritagePane'||kind==='warmPane';
    if(kind in colors){
      mat=new T.MeshPhysicalMaterial({color:colors[kind],side:T.DoubleSide,metalness:windowPane?.28:kind==='clear'?.25:.9,
        roughness:windowPane?.25:kind==='arena'?.05:kind==='pane'?.13:.08,envMapIntensity:windowPane?.55:kind==='arena'?1.7:1.25,
        transparent:kind==='clear',opacity:kind==='clear'?.45:1,depthWrite:kind!=='clear'});
      if(kind==='arena'){
        mat.emissive.set(0xffb36c);mat.emissiveIntensity=0;
      }
      if(kind==='warmPane'){mat.emissive.set(0xffbb77);mat.emissiveIntensity=.47;}
      if(kind!=='pane'&&!windowPane)detail(mat,`float u=dot(kcPoint.xz,normalize(vec2(kcNormal.z,-kcNormal.x)+vec2(0.00001)));
        vec2 grid=vec2(u/1.48,kcPoint.y/3.58);vec2 edge=abs(fract(grid+.5)-.5);
        vec2 fw=fwidth(grid)+.001;float bars=1.-min(smoothstep(.012,.012+fw.x,edge.x),smoothstep(.008,.008+fw.y,edge.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.095,.107,.115),bars*.75);`);
    }else{
      const screen=kind==='screen';
      mat=new T.MeshStandardMaterial({...(sets[image]||{}),color:tone,side:T.DoubleSide,metalness:screen||kind==='metal'?.63:0,roughness:screen?.42:1});
      if(kind==='lantern'){mat.color.set(0xffb580);mat.emissive.set(0xff5520);mat.emissiveIntensity=4;}
      if(kind==='ashlar'||kind==='decoStone')detail(mat,`
        vec3 n=normalize(kcNormal);float u=abs(n.y)>.7?kcPoint.x:dot(kcPoint.xz,normalize(vec2(n.z,-n.x)+vec2(.000001)));
        float v=abs(n.y)>.7?kcPoint.z:kcPoint.y; float row=floor(v/.60);
        vec2 grid=vec2(u/1.2+mod(row,2.)*.5,v/.60);
        vec2 edge=abs(fract(grid+.5)-.5);
        vec2 aa=clamp(fwidth(grid),vec2(.0001),vec2(.06));
        vec2 mask=smoothstep(vec2(.0015),vec2(.0015)+aa,edge);
        diffuseColor.rgb*=.84+.16*min(mask.x,mask.y);
        ${kind==='decoStone'?'diffuseColor.rgb*=.93+.07*smoothstep(.015,.12,abs(fract(u/.72)-.5));':''}`);
      if(kind==='terra')detail(mat,`vec2 q=abs(fract(vec2(dot(kcPoint.xz,vec2(kcNormal.z,-kcNormal.x))/1.15,kcPoint.y/.48)+.5)-.5);
        diffuseColor.rgb=mix(vec3(.14,.084,.06),diffuseColor.rgb,smoothstep(.003,.014+min(fwidth(q.x),.05),min(q.x,q.y)));`);
      if(kind==='deco')detail(mat,'float p=abs(fract(dot(kcPoint.xz,vec2(kcNormal.z,-kcNormal.x))/.72)-.5);diffuseColor.rgb*=.87+.13*smoothstep(.02,.10,p);');
      if(hotel)detail(mat,'if(kcPoint.y>'+Number(top-.7).toFixed(2)+')diffuseColor.rgb=vec3(.79,.70,.55);');
      if(storefront)detail(mat,'if(kcPoint.y<.52) diffuseColor.rgb=vec3(.57,.51,.41);');
      if(kind==='pavement'){mat.roughnessMap=null;mat.roughness=1;mat.envMapIntensity=.45;}
      if(kind==='concrete'||kind==='pavement')detail(mat,`
        vec2 local14=kcPoint.xz+vec2(149.,-164.);
        float span14=1.-smoothstep(1.,1.12,max(abs(local14.x)/38.,abs(local14.y)/14.));
        vec2 slab14=mix(kcPoint.xz,vec2(local14.x+.052*local14.y,local14.y-.052*local14.x),step(.001,span14))/1.5;
        vec2 q=abs(fract(slab14+.5)-.5);
        float edge14=min(q.x,q.y);
        float fw14=min(.08,max(fwidth(slab14.x),fwidth(slab14.y)));
        float seam14=1.-smoothstep(.001,.006+fw14,edge14);
        float tone14=fract(dot(floor(slab14),vec2(.347,.617)));
        float slabGain14=(.87+.19*tone14)*(1.-.18*(1.-smoothstep(.003,.047,edge14)));
        vec2 q0=abs(fract(kcPoint.xz/1.5+.5)-.5);
        diffuseColor.rgb*=mix(.75+.25*smoothstep(.0015,.006+fwidth(q0.x),min(q0.x,q0.y)),
          slabGain14*(1.-.51*seam14),span14);`);
    }
    mat.userData.finish=kind;mat.userData.meters=kind==='heritage'?.96:kind==='pavement'?2:meters[image]||1;cache.set(key,mat);return mat;
  }
  return get;
}
