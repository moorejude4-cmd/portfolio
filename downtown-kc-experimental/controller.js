import {insideBuilding} from './street-spawn.js';
// Static triangle grid. Clip obstacle triangles to the player's vertical interval,
// then resolve the circular body against their horizontal cross-section.
const HEIGHT=1.8, R=.3, STEP=.22, EPS=1e-5, CELL=5;
const key=(x,z)=>x+','+z;
function clipY(poly,y,above) {
  const result=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i], b=poly[(i+1)%poly.length], ka=above?a.y>=y:a.y<=y, kb=above?b.y>=y:b.y<=y;
    if(ka)result.push(a);
    if(ka!==kb){const t=(y-a.y)/(b.y-a.y);result.push({x:a.x+(b.x-a.x)*t,y,z:a.z+(b.z-a.z)*t});}
  }
  return result;
}
function contains(tri,x,z){
  const [a,b,c]=tri.points;
  const s=(p,q)=>(q.x-p.x)*(z-p.z)-(q.z-p.z)*(x-p.x);
  const d=s(a,b),e=s(b,c),f=s(c,a);
  return (d>=-EPS&&e>=-EPS&&f>=-EPS)||(d<=EPS&&e<=EPS&&f<=EPS);
}
export class CollisionWorld {
  constructor(triangles,footprints=[]){
    this.footprints=footprints;
    this.cells=new Map();
    for(const tri of triangles){
      if(tri.collision===false)continue;
      const [a,b,c]=tri.points;tri.low=Math.min(a.y,b.y,c.y);tri.high=Math.max(a.y,b.y,c.y);
      tri.flat=tri.high-tri.low<.0001;
      const nY=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z);
      tri.top=tri.flat && nY>EPS;tri.ceiling=tri.flat && nY< -EPS;
      for(let i=Math.floor(Math.min(a.x,b.x,c.x)/CELL);i<=Math.floor(Math.max(a.x,b.x,c.x)/CELL);i++)
        for(let j=Math.floor(Math.min(a.z,b.z,c.z)/CELL);j<=Math.floor(Math.max(a.z,b.z,c.z)/CELL);j++){
          const k=key(i,j);if(!this.cells.has(k))this.cells.set(k,[]);this.cells.get(k).push(tri);
        }
    }
  }
  nearby(x,z,r=R){
    const found=new Set();
    for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)
      for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++)
        for(const t of this.cells.get(key(i,j))||[])found.add(t);
    return found;
  }
  validSpawn(x,z){
    if(insideBuilding(this.footprints,x,z))return false;
    const near=[...this.nearby(x,z,0)], y=this.floor(x,z,1);
    if(near.some(t=>t.building && t.top && contains(t,x,z)))return false;
    if(!near.some(t=>t.material==='Sidewalks material'&&t.top&&Math.abs(t.high-y)<.002&&contains(t,x,z)))return false;
    const clear=this.push(x,z,y,.22);
    return Math.hypot(clear.x-x,clear.z-z)<.001;
  }
  floor(x,z,limit){
    let best=-Infinity;
    for(const t of this.nearby(x,z,0))if(t.top&&t.high<=limit+EPS&&t.high>best&&contains(t,x,z))best=t.high;
    return best;
  }
  push(x,z,feet,step){
    for(let pass=0;pass<4;pass++){
      let moved=false;
      for(const t of this.nearby(x,z)){
        if(t.flat||t.high<=feet+step+EPS||t.low>=feet+HEIGHT-EPS)continue;
        const polygon=clipY(clipY(t.points,feet+.001,true),feet+HEIGHT-.001,false);
        if(!polygon.length)continue;
        let distance=Infinity, nx=0,nz=0;
        for(let i=0;i<polygon.length;i++){
          const a=polygon[i],b=polygon[(i+1)%polygon.length],dx=b.x-a.x,dz=b.z-a.z;
          const along=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
          const px=x-a.x-along*dx,pz=z-a.z-along*dz,d=Math.hypot(px,pz);
          if(d<distance){distance=d;nx=px;nz=pz;}
        }
        if(distance<R && distance>1e-9){
          const shift=(R+.0001-distance)/distance;x+=nx*shift;z+=nz*shift;moved=true;
        }
      }
      if(!moved)break;
    }
    return {x,z};
  }
}
export class Player {
  constructor(world,x,z){
    if(!world.validSpawn(x,z))throw Error("Spawn must be on a clear sidewalk outside building footprints.");
    this.world=world;this.x=x;this.z=z;this.y=world.floor(x,z,1);this.vy=0;this.grounded=true;
  }
  move(dt,vx,vz,jump=false){
    const w=this.world, step=this.grounded?STEP:0;
    const dest=w.push(this.x+vx*dt,this.z+vz*dt,this.y,step);
    if(Number.isFinite(w.floor(dest.x,dest.z,Infinity)) &&
      [[R,0],[-R,0],[0,R],[0,-R]].every(([dx,dz])=>Number.isFinite(w.floor(dest.x+dx,dest.z+dz,Infinity)))){
      this.x=dest.x;this.z=dest.z;
    }
    if(jump&&this.grounded){this.vy=5.4;this.grounded=false;}
    this.vy-=16*dt;let y=this.y+this.vy*dt;
    if(this.vy>0){
      for(const t of w.nearby(this.x,this.z)){
        if(t.ceiling&&t.low>=this.y+HEIGHT-EPS&&t.low<=y+HEIGHT&&contains(t,this.x,this.z)){
          y=t.low-HEIGHT;this.vy=0;
        }
      }
    }
    const floor=w.floor(this.x,this.z,this.y+step+.005);
    if(this.vy<=0&&y<=floor+.002){this.y=floor;this.vy=0;this.grounded=true;}
    else{this.y=y;this.grounded=false;}
  }
}
