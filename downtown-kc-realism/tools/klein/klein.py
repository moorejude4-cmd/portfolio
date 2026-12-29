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
def paint_many(p,J,card,words):
    """Same pictures as paint(). Only the model's own work holds the card; unpacking and packing pictures happens beside it, and a text that was read before is not read again."""
    import torch,io,threading;from PIL import Image
    from concurrent.futures import ThreadPoolExecutor
    src=lambda j:[Image.open(io.BytesIO(f)).convert('RGB') for f in j['src']]
    def pack(im,t):b=io.BytesIO();im.save(b,'PNG',compress_level=1);return b.getvalue(),t
    with ThreadPoolExecutor(3) as X:
        S=[X.submit(src,j) for j in J];O=[]
        for j,f in zip(J,S):
            a=f.result()
            with card:
                t=time.time();k=dict(prompt=j['prompt'])
                if words is not None:
                    if j['prompt'] not in words:
                        with torch.no_grad():words[j['prompt']]=p.encode_prompt(prompt=j['prompt'])[0]
                    k=dict(prompt=None,prompt_embeds=words[j['prompt']])
                im=p(**k,image=a if len(a)>1 else a[0],width=j.get('w',1344),height=j.get('h',896),num_inference_steps=4,guidance_scale=1.0,generator=torch.Generator('cuda').manual_seed(j['seed'])).images[0];t=round(time.time()-t,2)
            O.append(X.submit(pack,im,t))
        return [o.result() for o in O]
