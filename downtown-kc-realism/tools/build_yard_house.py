"""Rebuild the Main and 13th Yard House facade atlas from CC BY-SA 4.0 imagery.
Mapillary 315400829994476, 4077661635652652 (cpels23), 610284723263084
(eric64113). Read the credited 2048px JPEGs from argv[1]. Requires Pillow,
OpenCV, numpy, and basisu. Coordinates reference resized crops of the originals.
"""
import os
import subprocess
import sys
import tempfile
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

root = Path(__file__).resolve().parents[1]
sources = Path(sys.argv[1])
def detail(image, crop, width):
    im = Image.open(sources / (image + '.jpg')).convert('RGB').crop(crop)
    return im.resize((width, round(im.height * width / im.width)), Image.Resampling.LANCZOS)

corner = detail('315400829994476', (1298,0,2048,850),570)
north = detail('610284723263084',(0,0,600,900),430)
distant = detail('4077661635652652',(1120,100,1770,750),650)
def rectify(im, points, size):
    w,h=size
    matrix=cv2.getPerspectiveTransform(np.float32(points),np.float32([(0,0),(w-1,0),(w-1,h-1),(0,h-1)]))
    return Image.fromarray(cv2.warpPerspective(np.asarray(im),matrix,(w,h)))
# Sample only clear architectural details. Exclude all signage, trees, people,
# glazing with identifiable faces, lights and overhead wires from the crops.
louver=corner.crop((380,61,486,225))
silver=corner.crop((381,235,480,427))
pier=corner.crop((350,60,369,387))
glass=corner.crop((380,480,423,599))
glass2=corner.crop((476,479,532,592))
coping=rectify(distant,[(280,122),(353,121),(353,190),(280,194)],(74,72))
brick=rectify(north,[(86,61),(118,88),(118,193),(86,178)],(56,140))
upper=rectify(corner,[(62,366),(81,354),(81,454),(62,470)],(24,110))
sill=north.crop((82,516,124,548))
W,H=1024,512
color=Image.new('RGB',(W,H*2))
mask=Image.new('L',color.size)
font=ImageFont.truetype('DejaVuSans-Bold.ttf',17)
for row,front in enumerate([True,False]):
    canvas=Image.new('RGB',(W,H))
    glazing=Image.new('L',(W,H))
    marks=ImageDraw.Draw(glazing)
    def put(im,l,t,r,b):
        canvas.paste(im.resize((r-l,b-t),Image.Resampling.LANCZOS),(l,t))
    edge=464 if front else 390
    # Silver-clad corner and recessed storefront. Module widths are estimated.
    put(pier,0,0,edge,H)
    put(coping,0,0,edge,34)
    for i in range(3):
        a=51+i*((edge-78)//3)
        b=a+(edge-78)//3-7
        put(louver,a,36,b,184)
        put(silver if front else glass,a,185,b,355)
        put(glass if i%2==0 else glass2,a,384,b,498)
        marks.rectangle((a,384,b,498),fill=255)
        if not front:marks.rectangle((a,185,b,355),fill=255)
    # Plain-text sign on a dark fascia, sampled sign lettering is excluded.
    d=ImageDraw.Draw(canvas)
    d.rectangle((42,355,edge-16,383),fill=(32,32,32))
    d.text(((edge+26)//2,369),'YARD HOUSE',font=font,fill=(220,216,204),anchor='mm')
    # Brick wing with tall strip windows, pale base, and horizontal lintels.
    bays=3
    for i in range(bays):
        a=edge+(W-edge)*i//bays;b=edge+(W-edge)*(i+1)//bays
        put(brick,a,0,b,H)
        put(sill,a,461,b,H)
        l=a+22;r=b-16
        put(upper,l,125,r,315)
        put(glass2,l,329,r,466)
        marks.rectangle((l,125,r,314),fill=255)
        marks.rectangle((l,329,r,465),fill=255)
        d.rectangle((l-3,315,r+3,328),fill=(48,44,40))
        for cut in [1,2]:
            x=l+(r-l)*cut//3
            d.rectangle((x,125,x+2,465),fill=(77,74,69))
    if not front:
        canvas=ImageOps.mirror(canvas)
        glazing=ImageOps.mirror(glazing)
    color.paste(canvas,(0,H*row));mask.paste(glazing,(0,H*row))
gray=np.float32(color.convert('L'))/255
glass_mask=np.asarray(mask)>0
relief=(gray-cv2.GaussianBlur(gray,(0,0),4))*(~glass_mask)
dx=cv2.Sobel(relief,cv2.CV_32F,1,0)*.22
dy=cv2.Sobel(relief,cv2.CV_32F,0,1)*.22
norm=np.stack([-dx,dy,np.ones_like(dx)],axis=2)
norm/=np.linalg.norm(norm,axis=2,keepdims=True)
rough=np.uint8(np.where(glass_mask,73,187))
dest=root/'assets/photo-facades/yard-house'
dest.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as temp:
    for name,im in [('albedo',color),('normal',Image.fromarray(np.uint8((norm+1)*127.5))),('roughness',Image.fromarray(rough))]:
        png=Path(temp)/(name+'.png')
        im.save(png)
        subprocess.run([os.getenv('BASISU','basisu'),'-ktx2','-uastc','-mipmap',*(['-linear'] if name!='albedo' else []),'-file',str(png),'-output_file',str(dest/(name+'.ktx2'))],check=True)
