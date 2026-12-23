// Phase 21. Oak Street from 12th to the I-670 bridge, plus the ground east of the arena.
// The base map ends at Oak's west walk. Lines here come from a bundle solve over ten
// 2026 photos with known positions, anchored on the court building. See PHASE_21.md.
import {subtractCells} from './grand-street.js';
export const oakW=z=>205.4-.0565*z,OAK=22.5,oakE=z=>oakW(z)+OAK;
export const oak=(u,z)=>oakW(z)+u; // metres from the west curb
export const oakYaw=Math.atan2(-.0565,1);
const Z0=-206,Z1=334,EAST=392;
export const n13=x=>26.7+.056*(x-200),s13=x=>n13(x)+10.7;      // 13th St edges
export const nTr=x=>266.6+.06*(x-89),sTr=x=>nTr(x)+13.4;       // Truman Rd North Drive edges
export const OAK_GAPS_W=[[-123.4,-113.0],[-23,-13],[n13(203),s13(203)],[132.5,141.5],[nTr(190),sTr(190)]],OAK_GAPS_E=[[-122.2,-111.7],[1.5,8.5],[n13(227),s13(227)],[137,147.5],[nTr(213),sTr(213)]];

export function carveOak(p,n,u,idx){
  const cells=[];for(let z=Z0;z<Z1;z+=39)cells.push([z,Math.min(Z1,z+39),oakW(z)-1.6,oakW(Math.min(Z1,z+39))-1.6,EAST,EAST]);
  return subtractCells([[p,3],[n,3],[u,2]],0,2,idx,cells,[190,EAST]);
}
export function gradeOak(data){
  const add=(label,pts)=>{const [P,I]=data.surfaces[label],o=P.length;P.push(...pts);
    for(let k=2;k<pts.length;k++){const [a,b,c]=[pts[0],pts[k-1],pts[k]],up=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);I.push(...(up>0?[o,o+k-1,o+k]:[o,o+k,o+k-1]));}};
  // One asphalt sheet under everything, raised islands on top.
  for(let z=Z0;z<Z1-.01;z+=6){const e=Math.min(Z1,z+6);
    add('asphalt',[[oakW(z)-1.6,z],[oakW(z)+OAK,z],[oakW(e)+OAK,e],[oakW(e)-1.6,e]]);
    for(const [a,b] of [[OAK,60],[60,110],[110,EAST-215]])add('asphalt',[[oakW(z)+a,z],[a>100?EAST:oakW(z)+b,z],[a>100?EAST:oakW(e)+b,e],[oakW(e)+a,e]]);}
  // Plain ground past both ends, inside the live imagery radius.
  for(const [a,b,x] of [[Z1,452,89.2],[-292,-200,30]])add('asphalt',[[x,a],[EAST,a],[EAST,b],[x,b]]);
  // Lots east and south of the arena, and Truman east of the old map edge.
  for(const [z0,z1,x0] of [[130.2,144,171.2],[144,176,89.2],[176,208,89.2],[208,240,89.2],[240,262,89.2],[262,298,89.2],[298,Z1,89.2]])
    add('asphalt',[[x0,z0],[oakW(z0)-1.6,z0],[oakW(z1)-1.6,z1],[x0,z1]]);
  const island=(pts,label='concrete')=>{add(label,pts);pts.forEach((p,i)=>data.curbFaces.push([...p,...pts[(i+1)%pts.length]]));};
  // Walks along both curbs, broken at each opening, with a paler curb stone.
  for(const [gaps,at,w,z0,z1] of [[OAK_GAPS_W,z=>oakW(z),-1,Z0+6,Z1-4],[OAK_GAPS_E,z=>oakE(z),1,Z0+6,Z1-4]]){
    let a=z0;for(const [g0,g1] of [...gaps,[z1,z1]]){
      for(let z=a;z<g0-.01;z+=18){const e=Math.min(g0,z+18),back=w<0&&z<129?6.1:5.6,r=z===a&&a>z0?1.2:0,q=e===g0&&g0<z1?1.2:0;
        add('curb',[[at(z)+w*r,z],[at(e)+w*q,e],[at(e)+w*(q+.18),e],[at(z)+w*(r+.18),z]]);
        add('concrete',[[at(z)+w*(r+.18),z],[at(e)+w*(q+.18),e],[at(e)+w*back,e],[at(z)+w*back,z]]);
        data.curbFaces.push([at(z)+w*r,z,at(e)+w*q,e]);
        if(back<6)data.curbFaces.push([at(z)+w*back,z,at(e)+w*back,e]);}
      if(a>z0)data.curbFaces.push([at(a)+w*1.2,a,at(a)+w*5.6,a]);if(g0<z1)data.curbFaces.push([at(g0)+w*1.2,g0,at(g0)+w*5.6,g0]);
      a=g1;}
  }
  const E=(z,d)=>oakE(z)+5.6+d;
  // Courthouse terrace, Kessler walks, the corner plaza and the AT&T apron.
  island([[E(-106,0),-106],[334,-101],[334,-36],[E(-38,0),-38]]);
  island([[E(s13(230),0),s13(230)],[282,s13(282)],[282,58],[E(57,0),57]]);
  add('concrete',[[176,s13(176)],[oakW(38)-6.1,s13(199)],[oakW(54)-6.1,54.4],[183,54.4],[176,50]]);
  island([[E(102,0),102],[252,103],[252,136],[E(137,0),137]]);
  island([[E(147.5,0),147.5],[314,152],[314,284],[E(nTr(215)-.2,0),nTr(215)-.2]]);
  // North walk of 13th to the courthouse lot.
  island([[E(8.5,0),14],[330,19.5],[330,n13(330)],[E(n13(227),0),n13(233)]]);
  // Truman walks, west part along the arena lot.
  island([[92,nTr(92)-3.6],[oakW(260)-5.6,nTr(184)-3.6],[oakW(264)-5.6,nTr(184)],[92,nTr(92)]]);
  island([[92,sTr(92)],[oakW(290)-5.6,sTr(184)],[oakW(294)-5.6,sTr(184)+3.4],[92,sTr(92)+3.4]]);
  const t=(z,s)=>data.trees.push([s<0?oakW(z)-1.35:oakE(z)+1.35,z,Math.PI/2-oakYaw]);
  // Trees read off 1230578515720303, 1483512706712418, 1607377320163946, 2779546439052801.
  for(const z of [-78,-48,50,63,77,92,152,163,177,192,224])t(z,-1);for(const z of [-68,-52,-30,-18,59,74,156,172])t(z,1);
}
