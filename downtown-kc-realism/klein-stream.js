// Which wall gets which size of its picture. Plain decisions, no graphics: the game and tools/klein/streamtest.mjs run the same lines.
// Three sizes. 2: all of it. 1: half, from the distance where a dot of the half picture is no bigger than a dot of the screen, so nothing is lost. 0: the far copy, an eighth.
export const REACH={desktop:{in:60,out:75,max:44,layers:24},phone:{in:28,out:36,max:10,layers:8,tiny:1}}; // metres: bring, let go. Walls at a time, nearest first. Most layers of 4096 x 4096
const KEEP=1.25; // a wall that got close keeps its size a little longer, so nobody standing on the line makes it go back and forth
// Metres from which half the picture is enough. dots: height of the drawn image in pixels per metre at one metre, that is height/2/tan(fov/2)
// The camera hangs behind the walker, so 4 m more
export const sharp=(box,dots)=>4+2*dots*(box.main.u1-box.main.u0)/box.main.rect[2];
export const cells=(w,h,pad=16)=>Math.ceil((w+2*pad)/64)*Math.ceil((h+2*pad)/64);
export const half=n=>n<=64?n:Math.round(n/2);
// Phones have little room: from here on half of the far copy, a sixteenth, is enough by the same rule
export const speck=(box,dots)=>4+16*dots*(box.main.u1-box.main.u0)/box.main.rect[2];
export const farSize=(box,d,R,dots,now=0)=>R.tiny&&d>speck(box,dots)*(now===8?KEEP:1)?16:8;
// l: [metres, wall] sorted, nearest first. wall.tier now, wall.busy, wall.wait, wall.left: how far away it was when it made room. Closer than that it may ask at once. Gives what to let go and what to load
export function choose(l,R,dots,ms,most=4){
  const drop=[],load=[];let on=0;for(let i=l.length-1;i>=0;i--){const [d,b]=l[i];if(!b.busy&&b.tier&&(d>R.out||i>=R.max+3))drop.push(b);}
  for(let i=0;i<l.length&&i<R.max&&on<most;i++){const [d,b]=l[i];if(d>=R.in)break;if(b.busy){on++;continue;}const s=sharp(b.box,dots),want=d<s?2:1;if(b.tier<want&&!(b.wait>ms&&!(d<b.left-3))&&!drop.includes(b)){on++;load.push([b,want]);}}
  if(!on)for(const [d,b] of l)if(b.tier===2&&!b.busy&&d>sharp(b.box,dots)*KEEP&&d<=R.out&&!drop.includes(b)){load.push([b,1]);break;}
  return {drop,load,on};
}
// No room for wall b, d metres away: which other wall has to shrink or go. Only ones farther away, never a nearer one
export function evict(l,b,d,dots){
  for(let i=l.length-1;i>=0;i--){const [e,q]=l[i];if(e<=d+2)break;if(q!==b&&!q.busy&&q.tier===2&&e>sharp(q.box,dots))return [q,1];}
  for(let i=l.length-1;i>=0;i--){const [e,q]=l[i];if(e<=d+2)return null;if(q!==b&&!q.busy&&q.tier)return [q,0];}
  return null;
}
// Layers of the array: the fullest place of the city decides
export function layers(L,R,reach,dots,spare=0){
  const small=L.reduce((n,b)=>{const k=R.tiny?12:8;return n+cells(b.box.size[0]/k,b.box.size[1]/k,8)+9;},0);let big=spare*1900;
  for(const w of L){const [U,V]=w.box.frame,e=w.box.main,u=(e.u0+e.u1)/2-U[2],v=e.v0-6-V[2],p={x:u*U[0]+v*V[0],z:u*U[1]+v*V[1]},seen=new Set();let n=spare*1900,l=L.map(b=>[reach(b,p),b]).filter(q=>q[0]<R.out).sort((x,y)=>x[0]-y[0]).slice(0,R.max);
    for(const [d,b] of l){const [x,y]=b.box.size;n+=d<sharp(b.box,dots)*KEEP?cells(x,y):cells(half(x),half(y));if(b.box.reflect&&!seen.has(b.sky)){seen.add(b.sky);n+=441;}}big=Math.max(big,n);}
  return Math.min(R.layers,Math.ceil(big/(R.tiny?.72:.85)/4096)+Math.ceil(small/.9/4096));
}
