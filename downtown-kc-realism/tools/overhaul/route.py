from kc import *
g=Game(mode='webgl',phone=True,size=(300,400),log=False)
r=g.pg.evaluate("""()=>{const p=__d.player,W=p.world,start=[p.x,p.z],pts=[],V=5,dt=1/90;
 const way=[[-70,70.6],[-87.5,71],[-91.5,62],[-92,50],[-93.5,42],[-93.5,20],[-93,0],[-92.6,-20],[-92,-48],[-92.6,-20],[-93,0],[-93.5,20],[-93.5,42],[-92,50],[-91.5,62],[-87.5,71],[-70,70.6],start,[-30,71.4],[-9,72],[-30,71.4],start];
 let t=0,log=[];const add=()=>pts.push([+t.toFixed(3),+p.x.toFixed(3),+p.z.toFixed(3)]);add();
 for(const [x,z] of way){let stuck=0,side=0,n=0,done=false;while(n++<90*40){const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.6){done=true;break;}const a=Math.atan2(dz,dx)+side,ox=p.x,oz=p.z;p.move(dt,Math.cos(a)*V,Math.sin(a)*V);t+=dt;if(Math.hypot(p.x-ox,p.z-oz)<V*dt*.35){stuck++;if(stuck>6){side=(side<=0?1:-1)*Math.min(1.5,Math.abs(side)+.35);stuck=0;}}else if(side&&n%40===0)side*=.6;if(n%9===0)add();}
  log.push([x,z,done,+t.toFixed(1),+p.x.toFixed(1),+p.z.toFixed(1),+p.y.toFixed(2)]);}
 add();return {pts,log,t}}""");g.close()
for l in r['log']:print(l)
print('seconds',r['t'],'points',len(r['pts']));json.dump(r,open('perf/route.json','w'))
