// Phase 23. The base map runs raised sidewalk straight across the road at four western corners:
// Baltimore at 12th and 13th, and the west legs of Main at 12th and 13th. Cut it out and pave it.
import * as T from './vendor/three.module.js';
import {subtractCells} from './grand-street.js';
// [x0, x1, north at x0, north at x1, south at x0, south at x1]
const CELLS=[[-293.4,-276.6,.2,1.1,9.6,10.5],[-289,-282.6,9.7,10,21.6,21.6],[-287.9,-281.3,-6.6,-6.6,.8,1.2],[-285,-270.2,-147.7,-147.5,-135.7,-135.5],[-281.2,-274.4,-135.8,-135.6,-130.2,-130.2],[-199.8,-193.8,6.3,6.7,14.4,14.8],[-194.5,-184.6,-146.8,-145.6,-134.9,-134.2]];
export const carveWest=(p,n,u,idx)=>subtractCells([[p,3],[n,3],[u,2]],2,0,idx,CELLS,[-150,25]);
// Trees and planters keep a meter clear of the new paving.
export const nearWest=(x,z)=>CELLS.some(([a,b,n0,n1,s0,s1])=>x>a-1&&x<b+1&&z>Math.min(n0,n1)-1&&z<Math.max(s0,s1)+1);
const inside=(x,z)=>CELLS.some(([a,b,n0,n1,s0,s1])=>{const t=(x-a)/(b-a);return t>-.02&&t<1.02&&z>n0+(n1-n0)*t-.15&&z<s0+(s1-s0)*t+.15;});
export function carveWestGeometry(g){
  const list=['position','normal','uv'].filter(k=>g.attributes[k]),arrays=list.map(k=>[Array.from(g.attributes[k].array),g.attributes[k].itemSize]);
  const idx=subtractCells(arrays,2,0,g.index?Array.from(g.index.array):Array.from({length:g.attributes.position.count},(_,i)=>i),CELLS,[-150,25]);
  const o=new T.BufferGeometry();list.forEach((k,i)=>o.setAttribute(k,new T.Float32BufferAttribute(arrays[i][0],arrays[i][1])));o.setIndex(idx);return o;
}
export function gradeWest(data){
  for(const k of ['concrete','band','curb']){const s=data.surfaces[k];if(!s)continue;const flat=s[0].flat(),idx=subtractCells([[flat,2]],1,0,s[1],CELLS,[-150,25]);s[0]=[];for(let i=0;i<flat.length;i+=2)s[0].push([flat[i],flat[i+1]]);s[1]=idx;}
  data.curbFaces=data.curbFaces.filter(([a,b,c,d])=>!inside((a+c)/2,(b+d)/2));
  const [P,I]=data.surfaces.asphalt,add=q=>{const o=P.length;P.push(...q);const [a,b,c]=q,up=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);I.push(...(up>0?[o,o+1,o+2,o,o+2,o+3]:[o,o+2,o+1,o,o+3,o+2]));};
  for(const [a,b,n0,n1,s0,s1] of CELLS)add([[a,n0],[b,n1],[b,s1],[a,s0]]);
  // Slivers of open sky between the mapped walks and the buildings.
  const [Q,J]=data.surfaces.concrete,fill=q=>{const o=Q.length;Q.push(...q);const [a,b,c]=q,up=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);J.push(...(up>0?[o,o+1,o+2,o,o+2,o+3]:[o,o+2,o+1,o,o+3,o+2]));};
  fill([[-183.6,-292],[-178,-292],[-188.4,-147],[-191.2,-147]]);fill([[-168.4,-292],[-159,-292],[-166,-160],[-168.6,-160]]);fill([[-168.6,-160],[-166,-160],[-167,-146],[-169.6,-146]]);
  fill([[-194.5,-148.6],[-186.9,-148.6],[-186.9,-145.8],[-194.5,-146.7]]);fill([[-194.4,-134.3],[-186.3,-133.9],[-187.2,-117],[-194.4,-117]]);
  fill([[-294,13.2],[-289.2,13.2],[-289.2,22.4],[-294,22.4]]);fill([[-280.7,13.4],[-199.4,15.4],[-199.4,22.6],[-280.7,22.4]]);
  // Main runs on north of the mapped edge.
  for(let z=-292;z<-236;z+=7){const x=q=>-181.6-.055*(q+130)+.3;add([[x(z)-6.6,z],[x(z)+6.6,z],[x(z+7)+6.6,z+7],[x(z+7)-6.6,z+7]]);}
}
