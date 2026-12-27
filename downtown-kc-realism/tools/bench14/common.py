# Street-aligned frame for 14th, Main to Walnut. u runs east, v runs south, metres.
import json,os,numpy as np
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'))
n=np.hypot(1,.055);U=np.array([1,.055])/n;W=np.array([-.055,1])/n;O=np.array([-139.6,164.45])
def to(p):return (np.asarray(p,float)-O)@np.stack([U,W],1)
def back(q):q=np.asarray(q,float);return O+q[...,:1]*U+q[...,1:2]*W
RECT=(-51.9,-12.1,34.1,13.1)                 # everything inside is rebuilt
AW,AH=4096,1536;PX=86.4/AW;A0=(-52.1,-12.3)  # ground sheet, 2.1 cm per pixel
def sheet_uv(u,v):
    """Place on the ground sheet, 0-1 from the top left. The recess between the north buildings sits below the street at half size."""
    if v<-12.1-1e-6:return ((8+(u+21.5)/(2*PX))/AW,(1236+(v+24)/(2*PX))/AH)
    return ((u-A0[0])/(AW*PX),(v-A0[1])/(AH*PX))
