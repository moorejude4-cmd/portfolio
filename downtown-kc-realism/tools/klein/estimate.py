"""Hours and dollars for many walls, worked out from the measured pieces of the 29 December run. A calculation, not a run."""
CARD,CAM,HEAD,SMALL=.00066,.00049/4,.00005,.00007 # dollars a second for: the graphics card's machine, one camera machine, the coordinator, one processor job
PAINT,STREET=4.19,1.99 # measured seconds per Klein picture
def go(paint,sets,hours,fronts,cam_front,retry,busy,redo,cams,small,cam_set=124.):
    card=(paint*retry*PAINT+sets*6*hours*STREET)*redo;cam=(fronts*cam_front+sets*cam_set)*redo;cpu=fronts*small*redo;t=max(card/busy,cam/cams/busy)
    return dict(hours=round(t/3600,1),dollars=round(t*(CARD+CAM*cams+HEAD)+cpu*SMALL),card_h=round(card/3600,1),camera_h=round(cam/3600,1))
if __name__=='__main__':r=481/.38;print('the 29 December run worked out the same way:',round(r),'s and $',round(r*(CARD+4*CAM+HEAD),2),'| measured 1,329 s and about $1.51')
