// Main eastbound, based on lvl5 246861377196014. Local +Z faces the driver.
// Use ordinary instanced geometry on both backends, including the LED pictograms.
import * as T from './vendor/three.module.js';
import {phase} from './traffic.js';
import {clock} from './signals.js';

export function mainSignal(at,{box,tube,face,steel,black,lettering}){
  const disk=new T.CylinderGeometry(.5,.5,1,16).rotateX(Math.PI/2);
  const hood=new T.CylinderGeometry(.5,.5,1,14,1,true,-Math.PI*.62,Math.PI*1.24)
    .rotateX(-Math.PI/2);

  function led(hex){
    return new T.MeshStandardMaterial({color:0x17191a,roughness:.27,emissive:hex,emissiveIntensity:0});
  }
  const bulbs=[led(0xff3023),led(0xffac24),led(0x25ffad)],walk=led(0xfff9e7),hand=led(0xff6321);
  at('mast',tube,steel,0,3.29,0,.205,6.58,.205);
  for(const [y,w,h] of [[.21,.39,.42],[.45,.34,.08],[.55,.27,.13],[3.16,.24,.08],[4.48,.24,.08],[6.25,.28,.32],[6.58,.25,.055]])
    at('mast collar',tube,steel,0,y,0,w,h,w);
  at('mast foot',box,steel,0,.042,0,.47,.084,.47);
  at('mast arm',box,steel,-1.86,6.25,0,3.8,.15,.16);
  at('blade frame',box,black,-1.44,5.82,0,2.27,.51,.09);
  at('blade',face,lettering,-1.44,5.82,.048,2.2,.47,1,'Main St');
  for(const u of [-.53,-2.32,-3.08])at('clamp',box,steel,u,6.155,0,.072,.32,.17);
  for(const [u,y] of [[-3.08,5.49],[0,3.83]]){
    at('case',box,black,u,y,.17,.47,1.31,.30);
    for(let i=0;i<3;i++){
      const h=y+.415-i*.415;
      at('trim',disk,steel,u,h,.328,.39,.39,.06);
      at('hood',hood,black,u,h,.47,.37,.37,.25);
      at('light',disk,bulbs[i],u,h,.37,.31,.31,.03);
    }
  }
  at('crossing box',box,black,.33,2.61,0,.47,.53,.32);
  at('visor',box,steel,.33,2.89,.09,.51,.04,.52);
  at('push button',box,steel,0,1.06,.11,.14,.24,.10);
  at('button',disk,black,0,1.07,.18,.084,.084,.045);
  walk.userData.glyph=hand.userData.glyph=true;
  const glyphs=[['   ##  ','   ##  ','  ###  ',' # ##  ','#  # # ','  ##  #','  # #  ',' #   # ','#    # '],
    ['   #   ','  #### ','  #### ','  #### ','# #### ',' ##### ','  #### ','  #### ','   ##  ']];
  glyphs.forEach((rows,j)=>rows.forEach((line,r)=>[...line].forEach((c,i)=>{
    if(c==='#')at('indicator',box,j?hand:walk,.33+(i-3)*.045,2.61+(4-r)*.044,.171,.041,.041,.015);
  })));
  // Eastbound phase of the shared signal clock.
  return ()=>{
    const p=phase('M14','EW',clock.t),active='ryg'.indexOf(p.car);
    bulbs.forEach((m,i)=>m.emissiveIntensity=i===active?3.5:0);
    walk.emissiveIntensity=p.walk==='walk'?2.3:0;
    hand.emissiveIntensity=p.walk==='walk'||(p.walk==='count'&&clock.t%1>.55)?0:2.8;
  };
}

// Clip the four independent square UV islands to the octagonal outline from
// build_extras.py. Sample an unprinted corner for unlettered metal backs.
export function stopFaces(g){
  const {position:p,uv}=g.attributes;
  if(!uv||p.count!==16)return;
  const xyz=[],st=[],index=[];
  for(let base=0;base<16;base+=4){
    const corners=[];
    for(let i=base;i<base+4;i++)corners[Math.round(uv.getX(i))+2*Math.round(uv.getY(i))]=new T.Vector3().fromBufferAttribute(p,i);
    if(!corners[0]||!corners[1]||!corners[2])return;
    const [origin,right,up]=corners;
    right.sub(origin);up.sub(origin);
    const back=new T.Vector3().fromBufferAttribute(g.attributes.normal,base).normalize().multiplyScalar(-.023);
    const start=xyz.length/3;
    for(let side=0;side<2;side++)for(let k=0;k<8;k++){
      const a=(1+2*k)*Math.PI/8,u=.5+.5*Math.cos(a),v=.5+.5*Math.sin(a);
      const q=origin.clone().addScaledVector(right,u).addScaledVector(up,v).addScaledVector(back,side);
      xyz.push(...q.toArray());st.push(side?.02:u,side?.02:v);
      const i=start+k,j=start+(k+1)%8;
      if(!side)index.push(i,i+8,j,j,i+8,j+8);
      if(k>0&&k<7)index.push(start+side*8,(side?j:i)+side*8,(side?i:j)+side*8);
    }
  }
  // glTF v runs downward. Restore front winding for lighting.
  index.reverse();
  g.setIndex(index);g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.deleteAttribute('normal');g.deleteAttribute('tangent');g.copy(g.toNonIndexed());g.computeVertexNormals();
}
