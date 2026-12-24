// Phase 22. 12th Street from Main to Oak, and the ground north of it.
// Lines come from the surveyed south walk, the dispensary and Bonfils footprints,
// and 24 frames of a February 2024 drive with known positions. See PHASE_22.md.
import {subtractCells,curbW,curbE} from './grand-street.js';
import {oakW,oakE} from './oak-street.js';
export const S=x=>-128+.053*(x+69.5),WIDE=10.1,N=x=>S(x)-WIDE;   // south and north curbs
export const yaw12=-Math.atan(.053);
export const mainE=z=>-173.3-.055*(z+130),walW=z=>-88.4-.055*(z+130),walE=z=>-78.2-.055*(z+130),mcW=z=>114.5-.055*(z+130),mcE=z=>121.7-.055*(z+130);
const X0=-173.3,X1=334,NW=5.3,SW=5.7,TOP=-292;
export const RECESS=[151,199,4.4]; // angled parking bay by the courthouse lawn
// Openings in each curb line: cross streets, the 1201 Walnut garage drive, the corner lot drive.
export const GAPS_N=[[-87.9,-77.6],[5.9,25.6],[114.8,122.1],[212.3,234.9]],GAPS_S=[[-88.5,-78.3],[-47.8,-36.8],[5.3,24.9],[63.2,71],[113.9,121.1],[211.8,234.3]];
const inside=(x,z)=>x>X0-.2&&x<X1&&z>N(x)-NW&&z<S(x)+SW;

const CELLS=[];for(let x=X0;x<X1;x+=40){const e=Math.min(X1,x+40);CELLS.push([x,e,N(x)-NW,N(e)-NW,S(x)+SW,S(e)+SW]);}
// subtractCells works on strips along its second axis, so x and z trade places here.
export const carveTwelfth=(p,n,u,idx)=>subtractCells([[p,3],[n,3],[u,2]],2,0,idx,CELLS,[-150,-96]);

// Yellow center lines stop at the junctions.
export const inTwelfth=(x,z)=>x>-190&&x<X1&&z>N(x)-4.4&&z<S(x)+4.6;

export function gradeTwelfth(data){
  for(const s of Object.values(data.surfaces)){
    const flat=s[0].flat(),idx=subtractCells([[flat,2]],1,0,s[1],CELLS,[-150,-96]);
    s[0]=[];for(let i=0;i<flat.length;i+=2)s[0].push([flat[i],flat[i+1]]);s[1]=idx;
  }
  // Long faces from Grand and Oak can reach into the junction, so clip them instead of testing the middle.
  data.curbFaces=data.curbFaces.flatMap(([x,z,X,Z])=>{const n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/.5)),keep=[];let a=-1;
    for(let i=0;i<=n;i++){const t=(i+.5)/n,out=i<n&&!inside(x+(X-x)*t,z+(Z-z)*t);if(out&&a<0)a=i;if(!out&&a>=0){keep.push([x+(X-x)*a/n,z+(Z-z)*a/n,x+(X-x)*i/n,z+(Z-z)*i/n]);a=-1;}}
    return keep;});
  const add=(label,pts)=>{const [P,I]=data.surfaces[label],o=P.length;P.push(...pts);
    for(let k=2;k<pts.length;k++){const [a,b,c]=[pts[0],pts[k-1],pts[k]],up=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);I.push(...(up>0?[o,o+k-1,o+k]:[o,o+k,o+k-1]));}};
  const face=(a,b)=>data.curbFaces.push([...a,...b]);
  // Roadbed under the whole corridor, walks sit on top.
  for(let x=X0;x<X1-.01;x+=6){const e=Math.min(X1,x+6);
    for(const [a,b] of [[-NW,WIDE/2],[WIDE/2,WIDE+SW]])add('asphalt',[[x,N(x)+a],[e,N(e)+a],[e,N(e)+b],[x,N(x)+b]]);}
  // Cross streets north of 12th that the base map leaves out.
  for(let z=TOP;z<-137;z+=6){const e=Math.min(-137,z+6);add('asphalt',[[curbW(z)-1.3,z],[curbE(z)+1.3,z],[curbE(e)+1.3,e],[curbW(e)-1.3,e]]);}
  add('asphalt',[[mainE(-137)-1,-137.5],[mainE(-137)+4,-137.5],[X0+4,-133],[X0-.5,-133]]);
  // Walks. d is depth behind the curb. Corners are clipped by r.
  const walk=(at,s,gaps,x0,deep)=>{
    let a=x0;for(const [g0,g1] of [...gaps,[X1,X1]]){
      const cut=[a,...(s>0?[RECESS[0],RECESS[0]+3.2,RECESS[1]-3.2,RECESS[1]]:[]).filter(q=>q>a+.5&&q<g0-.5),g0].sort((p,q)=>p-q),stops=[];
      for(let i=1;i<cut.length;i++)for(let x=cut[i-1];x<cut[i]-.01;x+=14)stops.push([x,Math.min(cut[i],x+14)]);
      const bay=x=>s>0?RECESS[2]*Math.max(0,Math.min(1,(x-RECESS[0])/3.2,(RECESS[1]-x)/3.2)):0,off=(x,first,last)=>bay(x)+((x===a&&first||x===g0&&last)?1.6:0);
      for(const [x,e] of stops){const c0=off(x,true,false),c1=off(e,false,g0<X1),p=[x,at(x)+s*c0],q=[e,at(e)+s*c1];
        add('curb',[p,q,[q[0],q[1]+s*.17],[p[0],p[1]+s*.17]]);
        add('concrete',[[p[0],p[1]+s*.17],[q[0],q[1]+s*.17],[e,at(e)+s*deep(e)],[x,at(x)+s*deep(x)]]);face(p,q);}
      if(a>x0||s)face([a,at(a)+s*1.6],[a,at(a)+s*deep(a)]);if(g0<X1)face([g0,at(g0)+s*1.6],[g0,at(g0)+s*deep(g0)]);
      a=g1;}
  };
  walk(N,-1,GAPS_N,-172.7,()=>NW);
  walk(S,1,GAPS_S,-173.3,x=>x>RECESS[0]-8&&x<211?10.2:SW);
  // Raised ground under the blocks north of 12th.
  const block=(l,r)=>{for(let z=TOP;z<-125;z+=28){const e=z+28,q=[[l(z),z],[r(z),z]];
    if(e<-146)add('concrete',[...q,[r(e),e],[l(e),e]]);else{add('concrete',[...q,[r(-140),N(r(-140))-NW],[l(-140),N(l(-140))-NW]]);break;}}};
  add('concrete',[[-290,-292],[mainE(-292)-18.6,-292],[mainE(-150)-18.6,-150],[-290,-150]]);
  block(z=>mainE(z)+4.6,z=>walW(z)-2.7);block(z=>walE(z)+2.6,z=>curbW(z)-.2);block(z=>curbE(z)+.2,z=>mcW(z)-2.4);block(z=>mcE(z)+2.6,z=>oakW(z)-.2);block(z=>oakE(z)+.2,z=>392);
  for(const [f,s] of [[curbW,-1],[curbE,1]])for(let z=-206;z<-140;z+=11)add('curb',[[f(z),z],[f(z)+s*.2,z],[f(z+11)+s*.2,z+11],[f(z+11),z+11]]),face([f(z),z],[f(z+11),z+11]);
  // Ground under the south frontages.
  for(const [a,b,d] of [[-168.7,-94.2,17],[-76,4,9]])add('concrete',[[a,S(a)+SW-.02],[b,S(b)+SW-.02],[b,S(b)+d+2],[a,S(a)+d+4]]);
  // Corner lot at Grand, the service yard behind the bank, and the courthouse lawn walk.
  add('asphalt',[[31,S(31)+SW],[86,S(86)+SW],[86,-70],[31,-73]]);
  const gone=inside;
  data.trees=data.trees.filter(([x,z])=>!gone(x,z));data.otherTrees=data.otherTrees.filter(([x,z])=>!gone(x,z));
  data.parking=data.parking.filter(([x,z])=>!gone(x,z));data.barriers=data.barriers.filter(([x,z])=>!gone(x,z));
  // Street trees in the black curb planters: 387464913907036, 3655531924764457, 917896779808070, 945852873717513.
  const t=(x,s)=>data.trees.push([x,s<0?N(x)-1.45:S(x)+1.45,yaw12]);
  for(const x of [-157,-151.5,-137,-126,-116])t(x,-1);for(const x of [-160.5,-154,-27.5,-19,-9.5])t(x,1);
  // Oppenstein Park: big shade trees in two rows. 368125629434545, 388936613866722.
  for(const [x,z] of [[-71,-142.6],[-63.5,-144.4],[-54.5,-143.9],[-46,-144.6],[-69,-152],[-60,-153.5],[-51,-153],[-68,-163],[-58,-165],[-49,-172],[-66,-176]])data.trees.push([x,z,x]);
}
