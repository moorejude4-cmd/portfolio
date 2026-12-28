// Frame-rate cap. Keeps its own timetable instead of counting from the last frame, so a frame that comes a hair early
// or late neither drops a 60 target to 30 nor lets the average drift.
export function pacer(){
  let next=0,step=0;
  return (now,fps)=>{ // true: draw this one
    if(!fps)return next=0,true;                       // browser native: every frame the browser offers
    const gap=1000/fps;if(gap!==step){step=gap;next=0;}
    if(!next){next=now+gap;return true;}
    if(now<next-gap*.25)return false;                 // a quarter of a frame of slack absorbs scheduling jitter
    next+=gap;if(now-next>gap)next=now+gap;           // fell behind by more than a frame: start a fresh timetable, no catching up
    return true;
  };
}
