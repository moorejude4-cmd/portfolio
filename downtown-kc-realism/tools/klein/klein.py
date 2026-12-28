"""FLUX.2 Klein on a graphics card. python klein.py JOBS.json   Skips pictures that already exist. Writes a log with prompt, seed, time and hash."""
import sys,json,os,time,hashlib,torch
from PIL import Image
from diffusers import Flux2KleinPipeline
J=json.load(open(sys.argv[1]));J=[j for j in J if not os.path.exists(j['out'])]
if J:
    t0=time.time();p=Flux2KleinPipeline.from_pretrained('black-forest-labs/FLUX.2-klein-4B',torch_dtype=torch.bfloat16).to('cuda');print('model',round(time.time()-t0),'s',flush=True);L=open(os.path.dirname(sys.argv[1])+'/klein_log.jsonl','a')
    for j in J:
        t=time.time();src=[Image.open(f).convert('RGB') for f in j['src']];os.makedirs(os.path.dirname(j['out']),exist_ok=True)
        im=p(prompt=j['prompt'],image=src if len(src)>1 else src[0],width=j.get('w',1344),height=j.get('h',896),num_inference_steps=4,guidance_scale=1.0,generator=torch.Generator('cuda').manual_seed(j['seed'])).images[0];im.save(j['out'])
        L.write(json.dumps(dict(name=os.path.basename(j['out']),seed=j['seed'],prompt=j['prompt'],sec=round(time.time()-t,1),model='FLUX.2-klein-4B',sha256=hashlib.sha256(open(j['out'],'rb').read()).hexdigest()))+'\n');L.flush();print(os.path.basename(j['out']),round(time.time()-t,1),flush=True)
print('klein finished',len(J),'pictures',flush=True)
