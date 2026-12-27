from PIL import Image, ImageDraw, ImageFont, ImageFilter
import random, math
random.seed(7)
T='/home/claude/hd/tex/'
def font(sz,bold=True):
    for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']:
        try: return ImageFont.truetype(p,sz)
        except: pass
    return ImageFont.load_default()
# 1) Three Light grayscale horizontal mosaic (piano-key gradient). Texture covers W=2048 x H=512 -> mapped ~42m x 17.8m
def mosaic(path,W,H,rows,palette_fn,seed):
    random.seed(seed); im=Image.new('RGB',(W,H)); d=ImageDraw.Draw(im)
    rh=H/rows
    for r in range(rows):
        x=0
        while x<W:
            w=random.choice([1,1,2,2,3,4])*W/48
            t=(x+w/2)/W
            col=palette_fn(t,random.random())
            d.rectangle([x,r*rh,x+w-2,(r+1)*rh-2],fill=col)
            x+=w
    # thin joints
    im=im.filter(ImageFilter.GaussianBlur(0.6)); im.save(path)
def gray(t,r):
    # gradient light (west) -> dark (east) with strong randomness
    base=1-t
    v=min(1,max(0,base*0.75+ (r-0.5)*0.9+0.12))
    g=int(40+v*200); return (g,g,int(g*1.02))
def brass(t,r):
    v=0.35+r*0.65; return (int(120+v*110),int(85+v*85),int(35+v*45))
mosaic(T+'tl_mosaic.png',2048,512,26,gray,3)
mosaic(T+'tl_brass.png',2048,512,26,brass,5)
# 2) Lyrics-style panel: white with stacked words (only 'KANSAS CITY' + abstract lines, no song lyrics)
im=Image.new('RGB',(512,1024),(238,236,230)); d=ImageDraw.Draw(im)
y=20; f1=font(78); f2=font(30)
for i in range(22):
    if i%4==1:
        d.text((24,y),'KANSAS',font=f1,fill=(196,30,38)); y+=78; d.text((24,y),'CITY',font=f1,fill=(196,30,38)); y+=86
    else:
        # abstract black text lines (word-like blocks)
        x=24
        while x<480:
            w=random.randint(30,110); d.rectangle([x,y+8,min(x+w,488),y+30],fill=(30,30,30)); x+=w+14
        y+=40
    if y>1000: break
im.save(T+'tl_words.png')
# 3) North jazz mural (abstract, original): warm/cool shapes, piano keys, sax curve
im=Image.new('RGB',(2048,640),(24,32,58)); d=ImageDraw.Draw(im)
for i in range(60):
    x=random.randint(-100,2048); y=random.randint(-100,640); r=random.randint(40,220)
    c=random.choice([(232,176,60),(210,90,50),(70,120,190),(240,220,180),(150,60,110),(40,150,150)])
    d.ellipse([x-r,y-r,x+r,y+r],fill=c)
for k in range(40):  # piano key band
    x=k*52; d.rectangle([x,470,x+48,640],fill=(245,245,240))
    if k%7 not in (2,6): d.rectangle([x+34,470,x+62,570],fill=(15,15,15))
d.text((60,40),'KANSAS CITY JAZZ',font=font(110),fill=(250,240,220))
im=im.filter(ImageFilter.GaussianBlur(1.2)); im.save(T+'tl_mural.png')
# 4) Two Light billboard mural (abstract red sports-tone collage, no logos)
im=Image.new('RGB',(1024,640),(150,20,24)); d=ImageDraw.Draw(im)
for i in range(30):
    x=random.randint(0,1024); y=random.randint(0,640); w=random.randint(60,300); h=random.randint(60,300)
    d.rectangle([x,y,x+w,y+h],fill=random.choice([(200,30,36),(120,12,18),(230,190,60),(240,240,240),(30,60,120)]))
d.text((40,520),'KANSAS CITY',font=font(96),fill=(255,255,255))
im=im.filter(ImageFilter.GaussianBlur(1.0)); im.save(T+'2l_mural.png')
# 5) Signs
def sign(path,text,W,H,fg,bg,sz,vertical=False):
    im=Image.new('RGB',(W,H),bg); d=ImageDraw.Draw(im); f=font(sz)
    if vertical:
        y=20
        for ch in text:
            if ch==' ': y+=sz//2; continue
            bb=d.textbbox((0,0),ch,font=f); d.text(((W-(bb[2]-bb[0]))//2,y),ch,font=f,fill=fg); y+=int(sz*1.08)
    else:
        bb=d.textbbox((0,0),text,font=f); d.text(((W-(bb[2]-bb[0]))//2,(H-(bb[3]-bb[1]))//2-bb[1]),text,font=f,fill=fg)
    im.save(path)
sign(T+'2l_blade.png','TWO LIGHT',128,1024,(250,250,250),(28,30,34),96,vertical=True)
sign(T+'parking.png','PARKING',512,96,(255,255,255),(20,70,160),64)
sign(T+'tl_entry.png','THREE LIGHT',512,96,(235,235,235),(40,40,42),62)
sign(T+'2l_entry.png','TWO LIGHT',512,96,(235,235,235),(40,40,42),62)
# 6) storefront interior glow (warm, blurred shapes) for glass backing
im=Image.new('RGB',(512,256),(40,34,28)); d=ImageDraw.Draw(im)
for i in range(40):
    x=random.randint(0,512); y=random.randint(60,256); r=random.randint(10,60)
    d.ellipse([x-r,y-r,x+r,y+r],fill=random.choice([(200,150,90),(120,90,60),(230,200,150),(80,60,45)]))
im=im.filter(ImageFilter.GaussianBlur(14)); im.save(T+'interior.png')
print('ok')
