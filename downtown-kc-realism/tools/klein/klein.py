"""FLUX.2 Klein on a graphics card. Skips pictures that already exist. Writes a log with prompt, seed, time and hash."""
import sys,json,os,time,hashlib
def load():
    import torch;from diffusers import Flux2KleinPipeline
    t=time.time();p=Flux2KleinPipeline.from_pretrained('black-forest-labs/FLUX.2-klein-4B',torch_dtype=torch.bfloat16).to('cuda');return p,round(time.time()-t,1)
def paint(p,J):
    """J: dicts with src (list of picture files as bytes), prompt, seed. Gives back the pictures as bytes."""
    import torch,io;from PIL import Image
    o=[]
    for j in J:
        t=time.time();src=[Image.open(io.BytesIO(f)).convert('RGB') for f in j['src']]
        im=p(prompt=j['prompt'],image=src if len(src)>1 else src[0],width=j.get('w',1344),height=j.get('h',896),num_inference_steps=4,guidance_scale=1.0,generator=torch.Generator('cuda').manual_seed(j['seed'])).images[0]
        b=io.BytesIO();im.save(b,'PNG',compress_level=1);o.append((b.getvalue(),round(time.time()-t,1)))
    return o
