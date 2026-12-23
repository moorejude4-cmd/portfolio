// Main Street. Mapillary 521383892230940, 523027652029896, 1102605483483068,
// 340212347514726, 160089439387272, 490512065427363. See CREDITS.md.
// Drawing coordinates are in the unrotated city grid. No collision changes.
import * as T from './vendor/three.module.js';
import {radial} from './hybrid.js';
import {mainNB,mainSB} from './traffic.js';
export function tracks(city,tram){
  // Inventory's west track terminates at 13th. Visual continuation through
  // the north block follows the southbound rail between the lane stripes.
  const west=[[-175.57,-290],[-184.04,-136],[-185.62,-109],[-186.45,-84],[-187.2,-64],[-188.12,-48],[-189.12,-31],[-190.24,-14],[-191.14,6],tram[5][0]];
  // The northbound line eases off the curb between 13th and Truman, see traffic.js.
  const east=[];for(let z=-290;z<520;z+=4)east.push([mainNB(z),z]);east.push([mainNB(520),520]);
  tram=tram.slice(3);
  const beds=[],steel=[],stripe=[],shine=[];
  function quad(a,b,left,right,y,out){
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
    if(L<.005)return;
    for(const [p,d] of [[a,left],[b,left],[b,right],[a,left],[b,right],[a,right]])
      out.push(p[0]-dz*d/L,y,p[1]+dx*d/L);
  }
  for(const line of [...tram,west,east])for(let j=1;j<line.length;j++){
    const a=line[j-1],b=line[j];
    for(const k of [-1,1]){
      const g=.7175*k;
      quad(a,b,g-.098,g+.098,.078,beds);
      quad(a,b,g-.042+.022*k,g+.042+.022*k,.081,steel);
      quad(a,b,g-.014+.015*k,g+.014+.015*k,.083,shine);
    }
  }
  function mark(path){for(let i=1;i<path.length;i++)quad(path[i-1],path[i],-.067,.067,.072,stripe)}
  mark([[-187.02,-83],[-188.73,-62],[-189.84,-44],[-190.86,-29],[-191.78,-12],[-192.39,1]]);
  mark([[-184.96,-30],[-185.63,-15],[-186.05,-4],[-186.38,1.69]]);
  mark([[-194.24,33],[-195.21,50],[-196.08,65]]);
  // Double yellow left of the southbound track. 2206559206146790, 160341316031058.
  const gold=[];const run=(f,a,b)=>{for(let z=a;z<b;z+=4){const e=Math.min(b,z+4);quad([f(z),z],[f(e),e],-.052,.052,.0725,gold);}};
  for(const [a,b] of [[20,109],[121.5,150.8],[172.6,187]])for(const o of [1.83,2.09])run(z=>mainSB(z)+o,a,b);
  // South of 14th the center line swaps sides behind three posts, with a left turn lane at each end.
  // 325269485833225, 470261554065664, 195069639119214 and 302396531329507.
  run(z=>mainSB(z)+1.83,187,243.4);run(z=>mainSB(z)+2.09,221,243.4);for(const o of [-1.75,-2.01])run(z=>mainNB(z)+o,201.5,243.4);
  mark([[-198.1,100],[-199.1,117],[-200.4,141]]);
  function arrow(x,z,sign,turn=1){
    const p=(u,v)=>[x+sign*(turn*u-.059*v),z+sign*(v+.059*turn*u)];
    let prev=p(0,-1.8),q=p(0,.22);quad(prev,q,-.155,.155,.073,stripe);
    for(let i=1;i<=12;i++){
      const t=i*Math.PI/24;prev=q;q=p(.82*(Math.cos(t)-1),.22+.82*Math.sin(t));
      quad(prev,q,-.158,.158,.073,stripe);
    }
    for(const [a,b] of [[-.66,.48],[-1.6,1.04],[-.66,1.6]]){
      const [X,Z]=p(a,b);stripe.push(X,.073,Z);
    }
  }
  arrow(-191.77,-33,1);arrow(-183.44,-32,-1);arrow(-194.19,40,1);
  // Main facing south. 301627078120131, 930885734152943.
  arrow(-181.4,-68,1,-1);
  arrow(-193.29,-8.5,1);
  quad([-195.28,1.1],[-189.3,1.46],-.16,.16,.073,stripe);
  // 160341316031058 and 195249649093059.
  mark([[-198.65,111],[-198.9,115.9],[-199.2,121]]);
  const mid=z=>(mainSB(z)+mainNB(z))/2;
  mark([[-205.75,229],[-206.77,246]]);mark([[-202.5,174],[-203.2,193]]);
  for(let z=173;z<186;z+=4.6)mark([[mainNB(z)-1.75,z],[mainNB(z+2.6)-1.75,z+2.6]]);
  arrow(mid(180)+.3,180,-1,-1);arrow(mid(211)-.3,211,1,-1);arrow(mid(236)-.3,236,1,-1);
  quad([-210.1,245.45],[-201.55,245.95],-.16,.16,.073,stripe);
  for(const [data,name,color,metalness,roughness,emissive] of [
    [beds,'Flangeways',0x191918,.12,.82,0],[steel,'Steel rail heads',0xc2c4c1,.77,.19,0x484842],
    [shine,'Polished running edges',0xf3eee5,.54,.13,0x99978b],[stripe,'Main lane lines and turns',0xf9f7ea,0,.86,0],[gold,'Main center line',0xe6b93a,0,.8,0]]){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.computeVertexNormals();
    const m=new T.MeshStandardMaterial({color,roughness,metalness,emissive,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1.4,polygonOffsetUnits:-2});
    if(data===stripe||data===gold)m.userData.paint=true;
    radial(m,'surface');const o=new T.Mesh(g,m);o.name=name;o.receiveShadow=true;city.add(o);
  }
}

// North edge of 13th. Keep the rails and paint above the paving.
export function brickWalk(city){
  const p=(x,z)=>new T.Vector3(x,.0765,z+.058*(x+188.5));
  const g=new T.BufferGeometry().setFromPoints([p(-195.6,1.9),p(-181.2,1.9),p(-181.2,5.6),p(-195.6,5.6)]);
  g.setIndex([0,2,1,0,3,2]);g.computeVertexNormals();
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,6,0,6,1.54,0,1.54],2));
  const map=new T.TextureLoader().load('./assets/main7/masonry.webp');
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
  const m=new T.MeshStandardMaterial({map,color:0xffeded,roughness:.92});
  radial(m,'surface');
  const walk=new T.Mesh(g,m);walk.name='13th • brick crossing';walk.receiveShadow=true;city.add(walk);
  const paint=new T.MeshStandardMaterial({color:0xe4e0d6});
  radial(paint,'surface');
  for(const z of [1.86,5.64]){
    const line=new T.Mesh(new T.BoxGeometry(14.42,.003,.104),paint);
    line.position.copy(p(-188.4,z));line.position.y=.077;line.rotation.y=-Math.atan(.058);
    line.receiveShadow=true;city.add(line);
  }
}

// Main midblock crossing. Slim reflective posts, instanced by material.
export function refuge(city){
  const places=[99,102,105,108,111,116.4,119.4,122.4].map(z=>[-192.63-.057*(z-78),z]).concat([[mainSB(188)+2.05,188],[(mainSB(194.5)+mainNB(194.5))/2,194.5],[mainNB(201)-1.95,201]]);
  for(const [r,h,y,color] of [[.145,.055,.102,0xe8a32e],[.044,.99,.60,0xffba24],[.046,.12,.93,0xfff9d8]]){
    const mat=new T.MeshStandardMaterial({color});radial(mat,'fixture');
    const o=new T.InstancedMesh(new T.CylinderGeometry(r,r,h,8),mat,places.length);
    places.forEach(([x,z],i)=>o.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y,z)));
    o.name='Main • refuge delineators';city.add(o);
  }
  const c=document.createElement('canvas');c.width=c.height=256;
  const g=c.getContext('2d');g.fillStyle='#ee9f21';g.fillRect(0,0,256,256);
  g.strokeStyle=g.fillStyle='#211f1e';g.lineWidth=6;g.strokeRect(6,6,244,244);
  g.translate(128,128);g.rotate(-Math.PI/4);g.lineCap='round';g.lineWidth=15;
  g.beginPath();g.arc(5,-69,14,0,7);g.fill();
  for(const pts of [[[3,-43],[-6,6],[-43,69]],[[-6,6],[32,35],[38,70]],[[2,-40],[-31,-9],[-55,-3]],[[5,-39],[38,-19],[43,8]]]){
    g.beginPath();for(const p of pts)g.lineTo(...p);g.stroke();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const face=new T.MeshStandardMaterial({map});radial(face,'fixture');
  const metal=new T.MeshStandardMaterial({color:0x595653});radial(metal,'fixture');
  for(const [x,z,a] of [[-202.28,111.5,Math.PI+.26],[-184.18,115.6,.25]]){
    const pole=new T.Mesh(new T.CylinderGeometry(.047,.047,3.44,8),metal);
    pole.position.set(x,1.88,z);city.add(pole);
    const sign=new T.Mesh(new T.PlaneGeometry(.98,.98),face);
    sign.rotation.order='YXZ';sign.rotation.y=a;sign.rotation.z=Math.PI/4;
    sign.position.set(x,3.22,z);sign.translateZ(.063);city.add(sign);
  }
}
