// Mapillary 521383892230940, 2865351873775447 and the R2 recipes.
// All projections are visual estimates. Backing meshes retain collision.
import * as T from './vendor/three.module.js';
import {radial} from './hybrid.js';
const V=(...a)=>new T.Vector3(...a), up=V(0,1,0);
function add(owner,g,m,name){
  const o=new T.Mesh(g,m); o.name=name;o.castShadow=o.receiveShadow=true;
  radial(m,'fixture'); owner.add(o); return o;
}
function bars(owner,color,name){
  const matrices=[];
  return {line(a,b,h,d){
    const x=b.clone().sub(a),len=x.length();x.normalize();
    const z=x.clone().cross(Math.abs(x.y)>.999?V(1,0,0):up).normalize();
    matrices.push(new T.Matrix4().makeBasis(x,z.clone().cross(x),z).scale(V(len,h,d)).setPosition(a.clone().lerp(b,.5)));
  },finish(){
    if(!matrices.length)return;
    const m=new T.MeshStandardMaterial({color,roughness:.55,metalness:.18});
    radial(m,'fixture');
    const o=new T.InstancedMesh(new T.BoxGeometry(),m,matrices.length);
    matrices.forEach((x,i)=>o.setMatrixAt(i,x));o.name=name;
    o.castShadow=o.receiveShadow=true;owner.add(o);
  }};
}
function openings(name,row){
  if(name==='yard-house'){
    const e=row?390:464, a=[];
    function cut(l,t,r,b){a.push([(row?1024-r:l)/1024,t/512,(row?1024-l:r)/1024,b/512])}
    for(let i=0;i<3;i++){
      const x=51+i*Math.floor((e-78)/3),r=x+Math.floor((e-78)/3)-7;
      cut(x,384,r,498);if(row)cut(x,185,r,355);
      const l=e+Math.floor((1024-e)*i/3)+22,b=e+Math.floor((1024-e)*(i+1)/3)-16;
      cut(l,125,b,315);cut(l,329,b,466);
    }return a;
  }
  const [n,l,t,r,b]={'14th-north':[6,.13,.62,.79,.98],'14th-main-glass':[4,.06,.06,.96,.94],'14th-walnut':[3,.48,.025,.995,.82]}[name];
  return Array.from({length:n},(_,i)=>[(i+l)/n,t,(i+r)/n,b]);
}
export function relief(name,batch){
  const wall=name==='yard-house'||name.startsWith('14th-'),door=['midland-entry','mainstreet-doors'].includes(name);
  if(!wall&&!door&&!['midland','mainstreet'].includes(name))return;
  const pale=!wall&&!door;
  const trim=bars(batch.owner,pale?0xcaba9e:door?0x59442c:0x494543,name+' • reveals and drip edges');
  const v=batch.vertices,u=batch.uv,out=[],uv=[],colors=[];
  for(let j=0;j<v.length;j+=18){
    const points=Array.from({length:6},(_,k)=>V().fromArray(v,j+k*3));
    const top=Math.max(...points.map(p=>p.y)),bottom=Math.min(...points.map(p=>p.y));
    let a,b;
    if(wall){a=points[0];b=points[5]}
    else{
      const pair=points.slice(0,3).sort((p,q)=>q.z-p.z);
      a=pair[0].clone();b=pair[2].clone();a.y=b.y=top;
    }
    const axis=b.clone().sub(a),w=axis.length(),h=top-bottom;
    if(w<.1||h<.1)continue;
    const normal=axis.clone().normalize().cross(up);
    const P=(x,y,d)=>a.clone().addScaledVector(axis,x).addScaledVector(up,-h*y).addScaledVector(normal,d);
    const depth=wall?.165:door?.235:.16;
    function frame(l,t,r,b){
      for(const x of [l,r]){
        if(door&&Math.abs(w-1.08)<.01&&x!==(j%36===0?0:1))continue;
        const c=P(x,(t+b)/2,depth/2);
        trim.line(c.clone().addScaledVector(axis,-.043/w),c.clone().addScaledVector(axis,.043/w),h*(b-t)+.001,depth+.016);
      }
      trim.line(P(l-.06/w,t,depth*.58),P(r+.06/w,t,depth*.58),.113,depth*1.24);
      trim.line(P(l-.07/w,b,depth*.72),P(r+.07/w,b,depth*.72),door?.04:.092,depth*1.65);
      if(!door)trim.line(P(l,b+.065/h,.07),P(r,b+.065/h,.07),.045,.16);
    }
    if(!wall){frame(0,0,1,1);continue}
    const cuts=openings(name,j/18);
    // Cover the mirrored text baked into the old Main-facing atlas row.
    if(name==="yard-house"&&j===18)trim.line(P(.623,.719,.249),P(.995,.719,.249),.62,.118);
    cuts.forEach(c=>frame(...c));
    trim.line(P(0,0,.19),P(1,0,.19),.145,.43);
    trim.line(P(0,.023,.15),P(1,.023,.15),.06,.32);
    const grid=k=>[...new Set([0,1,...cuts.flatMap(c=>[c[k],c[k+2]])])].sort((a,b)=>a-b);
    const xs=grid(0),ys=grid(1),i=j*2/3;
    for(let s=1;s<xs.length;s++)for(let t=1;t<ys.length;t++){
      const L=xs[s-1],R=xs[s],A=ys[t-1],B=ys[t];
      const glass=cuts.some(([l,y,r,b])=>L>=l&&R<=r&&A>=y&&B<=b);
      for(const [x,y] of [[L,A],[L,B],[R,B],[L,A],[R,B],[R,A]]){
        out.push(...P(x,y,glass?0:depth).toArray());
        uv.push(u[i]+x*(u[i+10]-u[i]),u[i+1]+y*(u[i+3]-u[i+1]));
        const g=.91+.083*Math.sin(x*w*.61+y*2)+.052*Math.sin(x*32-y*3)-(y>.94?.12:0);
        colors.push(g,g*.985,g*.956);
      }
    }
  }
  if(wall){batch.vertices=out;batch.uv=uv;batch.colors=colors}
  trim.finish();
}

function board(kind){
  const c=document.createElement('canvas'),wide=kind==='led'||kind==='title';
  const w=c.width=wide?4096:1536,h=c.height=wide?256:384,g=c.getContext('2d');
  g.fillStyle=kind==='crest'?'#36534e':'#140f11';g.fillRect(0,0,w,h);
  function type(s,x,y,size,color='#fff1bf',font='bold'){
    g.font=font+' '+size+'px '+(kind==='title'?'serif':'sans-serif');
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(s,x,y);
  }
  if(kind==='led'){
    for(let i=0;i<4;i++){
      const x=512+i*1024;
      type(i%2?'Saturday Night':'Friday Night',x,105,105);
      type('NOW SHOWING      7:15     •     9:30',x,207,36,'#ed735a');
      g.fillStyle='#ddce98';g.fillRect(x-507,28,5,150);
    }
    g.fillStyle='#120e1166';for(let i=0;i<w;i+=5)g.fillRect(i,0,1,h);
    for(let i=0;i<h;i+=5)g.fillRect(0,i,w,1);
  }else if(kind==='title'){
    type('Mainstreet',w/2,139,202,'#fff3d6','italic bold');
  }else if(kind==='crest'){
    g.strokeStyle='#bda872';g.lineWidth=13;g.strokeRect(24,30,w-48,h-60);
    type('MIDLAND',w/2,202,192);
    for(const x of [56,1204]){g.fillStyle='#709089';g.fillRect(x,101,276,182);g.fillStyle='#2f4540';g.fillRect(x,178,276,24)}
  }else{
    type('LIVE MUSIC',768,99,92,'#e4c080');type('TONIGHT',768,256,121);
  }
  if(kind!=='led')for(const y of [11,h-11])for(let i=10;i<w;i+=21){
    g.fillStyle='#ffdd92';g.beginPath();g.arc(i,y,5,0,7);g.fill();
  }
  const t=new T.CanvasTexture(c);t.flipY=false;t.anisotropy=8;t.colorSpace=T.SRGBColorSpace;
  return t;
}
function faceMaterial(kind){
  const map=board(kind);
  return new T.MeshStandardMaterial({map,side:T.DoubleSide,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.58,roughness:.45});
}
function midland(owner){
  const P=(u,y,d)=>V(-200.5268+.0579013*u+.9983223*d,y,.1-.9983223*u+.0579013*d);
  office(owner,P);
  litCanopy(owner,P);returnBay(owner,P);
  shopfront(owner,P);
  const gold=bars(owner,0xd7ad64,'Midland • rolled brass trim'),verts=[],uv=[],returns=[];
  function point(t,y){
    const k=2*t-1;
    return P(33.7+k*5.02,y+.16*Math.cos(k*5.3),4.42+.61*Math.cos(k*1.57));
  }
  for(let i=0;i<48;i++){
    const a=i/48,b=(i+1)/48;
    for(const [x,y] of [[a,0],[b,0],[b,1],[a,0],[b,1],[a,1]]){
      verts.push(...point(x,4.08+y*2.26).toArray());uv.push(x,1-y);
    }
    for(const [h,h2] of [[4.08,3.995],[6.34,6.35]]){
      const u=point(a,h),v=point(b,h),w=P(28.68+b*10.04,h2,4.28),q=P(28.68+a*10.04,h2,4.28);
      returns.push(u,v,w,u,w,q);
    }
    for(const y of [4.08,4.23,6.21,6.34])gold.line(point(a,y),point(b,y),.078,.14);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  add(owner,geo,faceMaterial('crest'),'Midland • curved verdigris fascia');
  const rim=new T.BufferGeometry().setFromPoints(returns);rim.computeVertexNormals();
  add(owner,rim,new T.MeshStandardMaterial({color:0x766245,side:T.DoubleSide,metalness:.4,roughness:.5}),"Midland • closed curved returns");
  gold.finish();
}
export function fittings(o){
  const n=o.name;
  if(/^HD Midland Theatre - (terra|trim|frieze)$/.test(n)){
    o.material.color.multiplyScalar(n.endsWith("terra")?.63:.68);
    const p=o.geometry.attributes.position,tint=[];
    for(let k=0;k<p.count;k++){const y=p.getY(k),v=.83+.09*Math.sin(p.getZ(k)*1.4)+.055*Math.sin(p.getX(k)*2.8+y*.51);tint.push(v,v*.98,v*.945)}
    o.geometry.setAttribute("color",new T.Float32BufferAttribute(tint,3));o.material.vertexColors=true;
    if(n.endsWith("trim")){const tex=new T.TextureLoader().load("./assets/main7/stone.webp");tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;tex.colorSpace=T.SRGBColorSpace;o.material.map=tex;o.material.color.multiplyScalar(1.42);}
  }
  if(n==="HD Midland Theatre - crest")o.visible=false;
  if(n.endsWith(' - pyramid glass')){
    const m=o.material;
    Object.assign(m,{transparent:true,opacity:.46,depthWrite:false,metalness:.34,roughness:.085,envMapIntensity:1.55,side:T.FrontSide});
    m.color.set(0x76adb7);o.castShadow=false;
    const rails=bars(o.parent,0x374648,'One KC Place • glazing bars');
    const p=o.geometry.attributes.position,apices=[];
    for(let i=0;i<p.count;i++)if(p.getY(i)>4.6){
      const a=V().fromBufferAttribute(p,i);if(!apices.some(b=>a.distanceTo(b)<.1))apices.push(a);
    }
    for(const a of apices)for(let j=0;j<4;j++){
      const x=V(Math.cos(j*Math.PI/2+.017418),0,Math.sin(j*Math.PI/2+.017418)),z=x.clone().cross(up);
      const P=(u,y)=>a.clone().addScaledVector(x,u).addScaledVector(z,3).addScaledVector(up,y-4.7);
      for(const y of [.28,2.59])rails.line(P(-3,y),P(3,y),.085,.096);
      for(let k=-3;k<3;k++){
        rails.line(P(k,.25),P(k,2.6),.052,.065);
        if(k>-3)rails.line(P(k,2.6),a,.035,.044);
      }
      for(const t of [.33,.66])rails.line(P(-3,2.6).lerp(a,t),P(3,2.6).lerp(a,t),.046,.044);
    }
    rails.finish();
  }
  if(n.endsWith(" - marquee sign board")){o.visible=false;midland(o.parent)}
  if(n.endsWith(' - marquee led sign')||n.endsWith(' - marquee band sign')){
    const led=n.endsWith('led sign');o.material=faceMaterial(led?'led':'title');o.castShadow=true;
    if(led)bulbs(o.parent);
  }
  if(n.includes('marquee bulbs'))o.material.emissiveIntensity=.42;
}

// BlueGold73's frontal elevation shows rectangular paired office lights
// where the older left wing used two blind arches. Independent cladding
// preserves that original geometry, its collision and the central arch.
function photoSheet(owner,id,P,holes=[],depth=.15){
  const map=new T.TextureLoader().load('./assets/daylight/'+id+'.webp');
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.flipY=false;
  const coords=[],tex=[],color=[];
  const grid=i=>[...new Set([0,1,...holes.flatMap(h=>[h[i],h[i+2]])])].sort((a,b)=>a-b);
  const xs=grid(0),ys=grid(1);
  function quad(a,b,c,d,gain){
    for(const [x,y,dz] of [a,b,c,a,c,d]){
      coords.push(...P(x,y,dz).toArray());tex.push(x,y);
      const k=gain*(.965+.035*Math.cos(x*14+y*7));color.push(k,k,k);
    }
  }
  for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
    const l=xs[i-1],r=xs[i],t=ys[j-1],b=ys[j];
    const recess=holes.some(([x,y,X,Y])=>l>=x&&r<=X&&t>=y&&b<=Y);
    const z=recess?0:depth;
    quad([l,t,z],[l,b,z],[r,b,z],[r,t,z],recess?.84:1);
  }
  const ledges=bars(owner,0xc3b69e,id+' • sill nosings');
  for(const [l,t,r,b] of holes){
    for(const x of [l,r])quad([x,t,0],[x,t,depth],[x,b,depth],[x,b,0],.67);
    for(const y of [t,b])quad([l,y,0],[l,y,depth],[r,y,depth],[r,y,0],.76);
    ledges.line(P(l,b,depth),P(r,b,depth),.095,.23);
  }
  ledges.finish();
  const geo=new T.BufferGeometry();
  for(const [k,v,n] of [['position',coords,3],['uv',tex,2],['color',color,3]])geo.setAttribute(k,new T.Float32BufferAttribute(v,n));
  geo.computeVertexNormals();
  add(owner,geo,new T.MeshStandardMaterial({map,color:["office","mezzanine","cornice"].includes(id)?0xdfdcd4:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.79}),id+' • rectified elevation');
}
function office(owner,P){
  const holes=[];
  for(const [x,r] of [[.13,.269],[.319,.45],[.568,.711],[.757,.893]])
    for(const [y,b] of [[.15,.35],[.45,.643],[.751,.94]])holes.push([x,y,r,b]);
  photoSheet(owner,'office',(x,y,d)=>P(x*18.7,23.94-y*17.25,.35+d),holes,.165);
  photoSheet(owner,'mezzanine',(x,y,d)=>P(.1+27.9*x,5.88-2.82*y,.04+d),
    [.081,.317,.555,.787].map(x=>[x,.184,x+.154,.857]));
  photoSheet(owner,'cornice',(x,y,d)=>P(18.7+x*20.05,22.38-y*1.17,.28+d),[],.018);
  const coping=bars(owner,0xc4b9a7,'Midland • continuous cornice and belt course');
  for(const [l,r,y,d,h] of [[0,18.7,24,.54,.23],[0,28,6.58,.34,.14],[0,28,3.06,.24,.1],[18.7,48.7,22.39,.47,.12]])
    coping.line(P(l,y,d/2),P(r,y,d/2),h,d+.17);
  for(const x of [.56,9.35,18.12])coping.line(P(x-.46,15.3,.315),P(x+.46,15.3,.315),17.3,.65);
  for(const x of [.04,18.66])coping.line(P(x-.04,15.3,.26),P(x+.04,15.3,.26),17.3,.52);
  coping.finish();
}
export function extraSkins(batches){
  const yard=batches['yard-house'],north=batches['14th-north'];
  if(yard.owner){
    const p=V(-201.49551,10.35,19.01326),axis=V(-23.95974,0,-1.389664).normalize(),n=axis.clone().cross(up);
    cornerName(yard.owner,p,axis,n);
    yardCladding(yard.owner,p,axis,n);
    photoSheet(yard.owner,'silver',(x,y,d)=>p.clone().addScaledVector(axis,10.65*x).addScaledVector(up,-7.11*y).addScaledVector(n,.19+d),[],.012);
  }
  if(north.owner){
    const axis=V(26.67,0,1.62),n=axis.clone().normalize().cross(up);
    const shade=bars(north.owner,0x3d4142,'14th • folded awning edges');
    for(let i=0;i<2;i++){
      const P=(x,y,d)=>V(-186.04,8.39,151.88).addScaledVector(axis,(x+i)/2).addScaledVector(up,-3.23*y).addScaledVector(n,.21+d);
      photoSheet(north.owner,'awnings',P,[[.04,.407,.29,.985],[.375,.408,.626,.985],[.709,.408,.965,.985]],.1);
      for(let j=0;j<3;j++)shade.line(P((j+.08)/3,.397,.21),P((j+.91)/3,.397,.21),.082,.36);
    }shade.finish();
  }
}

// Street shopfront run beneath the Midland mezzanine. See cpels23
// 521383892230940 and BlueGold73. Pier spacing and fabric slope estimated.
function shopfront(owner,P){
  const frames=bars(owner,0x35372f,'Midland • shopfront frames');
  const fabric=bars(owner,0x39423b,'Midland • awning valances');
  const panes=bars(owner,0x223331,'Midland • shop glazing');
  for(let j=0;j<4;j++){
    const l=.56+j*6.91,r=l+6.42;
    panes.line(P(l,1.49,.055),P(r,1.49,.055),2.53,.06);
    for(let k=0;k<=5;k++){
      const u=l+k*(r-l)/5;
      frames.line(P(u-.037,1.49,.145),P(u+.037,1.49,.145),2.56,.151);
    }
    for(const y of [.32,2.12,2.73])frames.line(P(l,y,.15),P(r,y,.15),.082,.136);
    fabric.line(P(l,2.42,1.19),P(r,2.42,1.19),.17,.07);
    for(let k=0;k<=4;k++){
      const x=l+(r-l)*k/4;
      frames.line(P(x,3.01,.1),P(x,2.49,1.2),.04,.045);
    }
    const a=P(l,3.02,.08),b=P(r,3.02,.08),c=P(r,2.5,1.23),d=P(l,2.5,1.23);
    const g=new T.BufferGeometry().setFromPoints([a,d,c,a,c,b]);g.computeVertexNormals();
    add(owner,g,new T.MeshStandardMaterial({side:T.DoubleSide,color:0x495047,roughness:.96}),'Midland • fabric canopy');
  }
  frames.finish();fabric.finish();panes.finish();
  const o=owner.getObjectByName('Midland • shop glazing');
  Object.assign(o.material,{metalness:.38,roughness:.14,envMapIntensity:1.3});
}

// Extra joint staining on the multi-bay skins. Use metre coordinates so
// adjacent repeats of an image never share the same dark runs.
export function runoff(geo,material){
  const p=geo.attributes.position,uv=[];
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const g=c.getContext('2d');g.fillStyle='#fcfcfc';g.fillRect(0,0,1024,512);
  let seed=457;
  const sample=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let j=0;j<170;j++){
    const x=sample()*1024,y=sample()*512,h=12+sample()**3*142,w=1+sample()**4*20;
    const grad=g.createLinearGradient(x,y,x,y+h);
    grad.addColorStop(0,'#46372800');grad.addColorStop(.17,'#46372850');grad.addColorStop(1,'#46372800');
    g.fillStyle=grad;g.fillRect(x,y,w,h);
  }
  const map=new T.CanvasTexture(c);map.channel=1;map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.anisotropy=4;
  for(let i=0;i<p.count;i++)uv.push((p.getX(i)-p.getZ(i))/18,p.getY(i)/9);
  geo.setAttribute('uv1',new T.Float32BufferAttribute(uv,2));material.aoMap=map;material.aoMapIntensity=.93;
}

function cornerName(owner,p,axis,n){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=1024;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#1d1919';ctx.fillRect(0,0,128,1024);
  ctx.strokeStyle='#9e7855';ctx.lineWidth=7;ctx.strokeRect(6,6,116,1012);
  ctx.font='bold 84px serif';ctx.textAlign='center';ctx.fillStyle='#e6c08a';
  [...'YARD HOUSE'].forEach((c,i)=>ctx.fillText(c,64,94+i*97));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const plate=add(owner,new T.BoxGeometry(.68,6.26,.19),new T.MeshStandardMaterial({map,metalness:.19,roughness:.46}),'Yard House • corner blade sign');
  const uv=plate.geometry.attributes.uv;
  for(let i=0;i<16;i++)uv.setXY(i,.1,.5);
  plate.position.copy(p).addScaledVector(axis,.29).addScaledVector(n,.51);plate.position.y=6.57;
  plate.rotation.y=Math.atan2(n.x,n.z);
}
function bulbs(owner){
  const housing=bars(owner,0x312524,'Mainstreet • bronze lamp channels');
  const m=new T.MeshStandardMaterial({color:0xffdeb3,emissive:0xffad55,emissiveIntensity:2.2});
  radial(m,'fixture');
  const lamps=new T.InstancedMesh(new T.SphereGeometry(.048,6,4),m,320);
  const at=(i,y,r)=>{const a=(i*150/160-30)*Math.PI/180;return V(-214.79+r*Math.cos(a),y,171.96-r*Math.sin(a))};
  let k=0;
  for(const y of [4.06,5.95])for(let j=0;j<160;j++){
    if(j%4===0)housing.line(at(j,y,11.046),at(j+4,y,11.046),.196,.074);
    lamps.setMatrixAt(k++,new T.Matrix4().setPosition(at(j+.5,y,11.104)));
  }
  housing.finish();lamps.name='Mainstreet • perimeter lamps';owner.add(lamps);
}

function litCanopy(owner,P){
  const metal=bars(owner,0x47605a,'Midland • patina on perimeter');
  const lights=[];
  for(const s of [-1,1]){
    const u=33.7+s*4.97;
    const p=(x,y)=>P(u,y,x);
    const geo=new T.BufferGeometry().setFromPoints([p(.05,4.24),p(4.32,4.24),p(4.32,6.12),p(.05,6.12)]);
    geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
    geo.setAttribute('uv',new T.Float32BufferAttribute(s<0?[0,1,1,1,1,0,0,0]:[1,1,0,1,0,0,1,0],2));
    add(owner,geo,faceMaterial('reader'),'Midland • end display');
    for(const y of [4.13,6.21])metal.line(p(.01,y),p(4.47,y),.25,.21);
    for(const x of [.13,4.22]){
      metal.line(p(x-.135,5.17),p(x+.135,5.17),2.22,.25);
    }
    for(let i=0;i<30;i++)lights.push(p(i*.14+.13,3.984));
  }
  for(let i=0;i<64;i++)for(const d of [.43,3.91])lights.push(P(28.84+i*.154,3.965,d));
  const soffit=add(owner,new T.BoxGeometry(10,.118,4.34),new T.MeshStandardMaterial({color:0x725b39,roughness:.55}),'Midland • coffered underside');
  soffit.rotation.y=1.51286;soffit.position.copy(P(33.7,4.053,2.17));
  const lm=new T.MeshStandardMaterial({color:0xffe1a4,emissive:0xffb64b,emissiveIntensity:3.7});radial(lm,'fixture');
  const bulbs=new T.InstancedMesh(new T.SphereGeometry(.059,6,4),lm,lights.length);
  lights.forEach((p,i)=>bulbs.setMatrixAt(i,new T.Matrix4().setPosition(p)));
  bulbs.name='Midland • warm perimeter bulbs';owner.add(bulbs);metal.finish();
}
// Split render triangles only. world.js keeps the source geometry for collision.
export function garageCut(g,label){
  const wall=label.endsWith(' - terra');
  const U=p=>.0579013*(p.x+200.5268)-.9983223*(p.z-.1);
  const D=p=>.9983223*(p.x+200.5268)+.0579013*(p.z-.1);
  const planes=wall?[p=>U(p)-39.74,p=>47.95-U(p),p=>3.55-p.y,p=>D(p)+.35]:
    [p=>U(p)-39.8+.39*(D(p)-3.45),p=>47.9-U(p)+.39*(D(p)-3.45),p=>D(p)-3.45,p=>7-D(p)];
  const src=g.index?g.toNonIndexed():g,out={},attrs=Object.entries(src.attributes);
  for(const [k] of attrs)out[k]=[];
  function emit(poly){
    for(let j=2;j<poly.length;j++)for(const v of [poly[0],poly[j-1],poly[j]])
      for(const [k] of attrs)out[k].push(...v[k]);
  }
  for(let i=0;i<src.attributes.position.count;i+=3){
    let poly=[i,i+1,i+2].map(j=>Object.fromEntries(attrs.map(([k,a])=>[k,Array.from(a.array.slice(j*a.itemSize,(j+1)*a.itemSize))])));
    for(const plane of planes){
      const inside=[],outside=[];
      for(let j=0;j<poly.length;j++){
        const a=poly[j],b=poly[(j+1)%poly.length],x=plane(V(...a.position)),y=plane(V(...b.position));
        (x>=0?inside:outside).push(a);
        if((x>=0)!=(y>=0)){
          const v={};for(const [k] of attrs)v[k]=a[k].map((n,t)=>n+(b[k][t]-n)*x/(x-y));
          inside.push(v);outside.push(v);
        }
      }
      emit(outside);poly=inside;if(!poly.length)break;
    }
  }
  const geo=new T.BufferGeometry();
  for(const [k,a] of attrs)geo.setAttribute(k,new T.Float32BufferAttribute(out[k],a.itemSize));
  return geo;
}
function lettering(owner,P,x,y,d,w,h,lines,bg,ink,name){
  const c=document.createElement('canvas');c.width=1536;c.height=Math.round(1536*h/w);
  const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle=ctx.strokeStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
  if(lines.length>1){ctx.lineWidth=24;ctx.strokeRect(40,40,1456,c.height-80)}
  ctx.font='bold '+Math.round(c.height*.74/lines.length)+'px Arial';
  lines.forEach((s,i)=>ctx.fillText(s,768,c.height*(i+.5)/lines.length,1360));
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const a=P(x+w/2,y,d),b=P(x-w/2,y,d);
  const o=add(owner,new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,side:T.DoubleSide,emissiveMap:map,emissive:0x555555}),name);
  o.position.copy(P(x,y,d));o.rotation.y=Math.atan2(b.z-a.z,a.x-b.x);
}
function returnBay(owner,P){
  const trim=bars(owner,0xc09a78,'Midland • garage coping');
  const shadow=bars(owner,0x161617,'Midland • tunnel');
  shadow.line(P(39.6,1.85,-3.15),P(48,1.85,-3.15),3.7,.24);
  shadow.line(P(39.6,3.49,-1.37),P(48,3.49,-1.37),.21,3.48);
  trim.line(P(39.48,3.99,.16),P(48.2,3.99,.16),.91,.6);
  shadow.line(P(39.72,3.19,.18),P(47.98,3.19,.18),.52,.39);
  lettering(owner,P,43.85,3.19,.39,2.17,.45,['EXIT ONLY'],'#171718','#fffbe7','Midland • EXIT ONLY');
  const map=new T.TextureLoader().load('./assets/main7/masonry.webp');
  map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
  function faces(name,m,quads){
    const pos=[],uv=[];
    for(const q of quads)for(const i of [0,1,2,0,2,3]){
      const [u,y,d]=q[i];pos.push(P(u,y,d));uv.push((u+d)/2.4,(y-d*.08)/2.4);
    }
    const g=new T.BufferGeometry().setFromPoints(pos);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
    add(owner,g,new T.MeshStandardMaterial({...m,side:T.DoubleSide}),name);
  }
  const walls=[];
  for(const [u,s] of [[39.74,-1],[47.95,1]]){
    for(const x of [u,u+s*.34])walls.push([[x,.21,-3.1],[x,.21,2.94],[x,.53,2.94],[x,3.57,.12]],
      [[x,.21,-3.1],[x,3.57,.12],[x,3.57,-3.1],[x,.21,-3.1]]);
    walls.push([[u,.21,2.94],[u,.53,2.94],[u+s*.34,.53,2.94],[u+s*.34,.21,2.94]]);
    trim.line(P(u+s*.17,.53,2.94),P(u+s*.17,3.57,.12),.11,.41);
  }
  faces('Midland • brick cheeks',{map,color:0xd9c2b9},walls);
  const road=(u,d)=>[u,d<0?.23:d<4?.218:.069,d];
  const apron=[];
  for(const [a,b] of [[-3.1,3.45],[3.45,5.82]])apron.push([road(39.8,a),road(47.9,a),road(47.9,b),road(39.8,b)]);
  for(const [u,s] of [[39.8,-1],[47.9,1]])apron.push([road(u,3.45),road(u,5.82),[u+s*.93,.222,5.82],[u+s*.93,.222,5.82]]);
  faces('Midland • flared apron',{color:0x878380},apron);
  const t=new T.TextureLoader().load('./assets/main7/return.webp');t.colorSpace=T.SRGBColorSpace;
  faces('Midland • rear photo lining',{map:t,color:0x272729},[[[39.75,.23,-2.99],[47.94,.23,-2.99],[47.94,3.44,-2.99],[39.75,3.44,-2.99]]]);
  trim.finish();shadow.finish();
}
// Aqua07 490512065427363 and cpels23 315400829994476. The corner turns
// from a dark louver above silver panels into tall black fins on Main.
function yardCladding(owner,p,axis,n){
  const metal=bars(owner,0x29282a,'Yard House • folded reveal trims');
  function sheet(id,P,l,r,b,t){
    const pos=[P(l,b),P(r,b),P(r,t),P(l,t)],g=new T.BufferGeometry().setFromPoints(pos);
    g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
    g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
    const map=new T.TextureLoader().load('./assets/main7/'+id+'.webp');map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const m=new T.MeshStandardMaterial({map,side:T.DoubleSide,metalness:.34,roughness:.47});
    if(id==='panel')m.color.set(0x49494b);
    add(owner,g,m,'Yard House • '+id);
    for(const y of [t,b])metal.line(P(l,y,.035),P(r,y,.035),.062,.095);
  }
  const Q=(u,y,d=0)=>p.clone().addScaledVector(axis,u).addScaledVector(n,.27+d).setY(y);
  const S=(u,y,d=0)=>p.clone().addScaledVector(n,-u).addScaledVector(axis,-.265-d).setY(y);
  for(let k=0;k<3;k++){
    const l=1.1+k*2.94;
    sheet('louver',Q,l,l+2.9,6.68,9.72);
    sheet('panel',Q,l,l+2.9,3.38,6.64);
    const x=.94+k*2.62;
    sheet('louver',S,x+2.56,x,6.69,9.7);
    metal.line(S(x-.073,6.53,.09),S(x+.073,6.53,.09),6.36,.34);
  }
  for(let j=0;j<23;j++)metal.line(Q(1.1,6.76+j*.13,.03),Q(9.87,6.76+j*.13,.03),.033,.08);
  const windows=bars(owner,0x577080,'Yard House • upper windows');
  for(const [F,stride,start] of [[Q,2.94,1.1],[S,2.62,.94]]){
    for(let i=0;i<3;i++){
      const a=start+stride*i+.23,b=a+stride-.48;
      windows.line(F(a,5.26,.106),F(b,5.26,.106),2.46,.08);
      for(const x of [a,(a+b)/2,b])metal.line(F(x-.044,5.26,.19),F(x+.044,5.26,.19),2.59,.13);
      for(const y of [4.01,5.94,6.51])metal.line(F(a,y,.19),F(b,y,.19),.083,.15);
    }
  }
  windows.finish();
  Object.assign(owner.getObjectByName('Yard House • upper windows').material,{metalness:.68,roughness:.14,envMapIntensity:1.3});
  const map=new T.TextureLoader().load('./assets/main7/oval9.webp');
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const plate=add(owner,new T.CylinderGeometry(1,1,.15,64).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:0x211e1d}),'Yard House • hanging oval');
  plate.position.copy(S(.84,7.16,1.07));plate.scale.set(1.31,.72,1);
  plate.rotation.y=Math.atan2(-axis.x+n.x,-axis.z+n.z);
  for(const sign of [-1,1]){
    const disc=add(owner,new T.CircleGeometry(1,64),new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0x777777}),'Yard House • oval lettering');
    disc.position.copy(plate.position);disc.rotation.y=plate.rotation.y;disc.translateZ(sign*.079);if(sign<0)disc.rotateY(Math.PI);disc.scale.copy(plate.scale);
    const q=plate.localToWorld(V(sign*.43,.89,0));
    owner.worldToLocal(q);
    metal.line(q,q.clone().setY(8.47),.036,.036);
    metal.line(q.clone().setY(8.47),S(.84,8.47,.03),.077,.077);
  }
  // 160089439387272, 490512065427363. 13th Street fascia, Main Street brick surround.
  const brick=new T.TextureLoader().load('./assets/main7/masonry.webp');
  brick.wrapS=brick.wrapT=T.RepeatWrapping;brick.colorSpace=T.SRGBColorSpace;
  const reds=bars(owner,0xffe7dc,'Yard House • Main brick surround');
  reds.line(S(8.73,9.02,.18),S(17.1,9.02,.18),1.63,.38);
  for(const x of [8.86,16.94])reds.line(S(x-.27,4.21,.18),S(x+.27,4.21,.18),8,.39);
  reds.finish();
  const surround=owner.getObjectByName('Yard House • Main brick surround');
  brick.repeat.set(3.3,2.7);surround.material.map=brick;
  for(const x of [1.02,3.58,6.2,8.53])metal.line(S(x-.06,6.5,.23),S(x+.06,6.5,.23),6.18,.21);
  metal.line(Q(.82,3.21,.38),Q(10.06,3.21,.38),.47,.93);
  lettering(owner,Q,5.44,3.21,.86,8.97,.43,["World's Largest Selection Craft Beer"],'#1f1e20','#f9f6ed','Yard House • awning');
  metal.line(S(.1,3.21,.35),S(8.7,3.21,.35),.46,.88);
  lettering(owner,S,4.4,3.21,.81,6.8,.42,['Yard House'],'#1f1e20','#f9f6ed','Yard House • Main awning');
  const pole=(x,y,d)=>Q(x-4.36,y,d+2.09);
  metal.line(pole(0,.215,0),pole(0,6.2,0),.2,.2);
  metal.line(pole(0,.22,0),pole(0,.8,0),.42,.42);
  metal.line(pole(-.58,3.49,0),pole(.59,3.49,0),1.29,.125);
  lettering(owner,pole,0,3.49,.14,1.14,1.26,['RIGHT LANE','MUST','TURN RIGHT'],'#efefea','#15171a','Main • mandatory right turn');
  metal.line(pole(-.25,5.06,.09),pole(.25,5.06,.09),1.35,.35);
  for(let i=0;i<3;i++){
    const lens=add(owner,new T.CircleGeometry(.143,16),new T.MeshStandardMaterial({color:0x202121,emissive:i===2?0x00cc82:0x090909}),'13th • signal lens');
    lens.position.copy(pole(0,5.46-i*.405,.28));lens.rotation.y=Math.atan2(n.x,n.z);
  }
  metal.finish();
}

// aqua07 930885734152943. Follow the existing stone podium's north curve.
// Stop at the tangent where the lower wall disappears behind street trees.
export function curvedFront(city){
  const arc=[[-177.68,45.77],[-174.37,35.61],[-173.71,34.36],[-169.96,27.3],[-166.08,22.9],[-162.55,20.56],[-158.94,19.93],[-155.53,20.49]];
  const mullions=bars(city,0xaaaead,'13th • curved facade mullions');
  const panes=bars(city,0x496369,'13th • lobby glazing');
  const bands=bars(city,0xc1c1ba,'13th • curved fascia');
  for(let i=1;i<arc.length;i++){
    const [x,z]=arc[i-1],[X,Z]=arc[i],dx=X-x,dz=Z-z,len=Math.hypot(dx,dz);
    const P=(u,y,d)=>V(x+(u*dx+d*dz)/len,y,z+(u*dz-d*dx)/len);
    for(const [b,t] of [[.56,4.8],[5.26,8.56],[9.82,13.58]]){
      panes.line(P(0,(t+b)/2,.095),P(len,(t+b)/2,.095),t-b,.13);
      for(const y of [b,t])mullions.line(P(0,y,.178),P(len,y,.178),.098,.12);
    }
    for(const [y,h,d] of [[5,.48,.45],[9.19,1.2,.24],[14.24,1.25,.23]])bands.line(P(-.05,y,d),P(len+.05,y,d),h,2*d);
    const count=Math.round(len/1.56)||1;
    for(let j=0;j<count;j++){
      const u=len*j/count;
      mullions.line(P(u-.053,9.84,.285),P(u+.053,9.84,.285),9.62,.28);
      mullions.line(P(u-.041,2.59,.196),P(u+.041,2.59,.196),4.4,.11);
      if(j%3===0)bands.line(P(u-.21,2.51,.55),P(u+.21,2.51,.55),4.55,.47);
    }
  }
  panes.finish();bands.finish();mullions.finish();
  Object.assign(city.getObjectByName('13th • lobby glazing').material,{metalness:.52,roughness:.2});
}
