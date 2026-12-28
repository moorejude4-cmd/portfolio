import {pacer} from './game/pace14.js';let s=7;const rnd=()=>((s=(s*48271)%2147483647)/2147483647)*2-1;let ok=true;
for(const hz of [60,59.94,90,120,144,30])for(const cap of [30,60,0])for(const jit of [0,1.5,3]){const p=pacer();let n=0,t0=1000;const N=hz*60|0;for(let i=0;i<N;i++)if(p(t0+i*1000/hz+rnd()*jit,cap))n++;const got=n/60,want=cap?Math.min(cap,hz):hz,bad=Math.abs(got-want)/want>.02;ok&&=!bad;if(bad||jit===3)console.log(bad?'BAD':'ok ',`screen ${hz} Hz, cap ${cap||'native'}, jitter ${jit} ms: ${got.toFixed(1)} FPS`);}
console.log(ok?'ALL GOOD':'FAILED');
